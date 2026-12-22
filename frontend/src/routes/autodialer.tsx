import { createFileRoute } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Check,
  CheckCircle2,
  Columns3,
  Download,
  Filter,
  KanbanSquare,
  LayoutList,
  MoreHorizontal,
  Pause,
  PhoneCall,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Users,
  Zap,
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
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  Empty,
  FormDrawer,
  KanbanBoard,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  SegmentedControl,
  StatusPill,
  TabBar,
  meta,
  type KanbanCol,
  type ProCol,
} from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { WaCall } from "@/components/crm/wa-call";
import { ConfirmModal } from "@/components/crm/confirm-modal";
import { EditableCell } from "@/components/crm/editable-cell";
import { useAuth, errorMessage } from "@/lib/api/auth";
import {
  useCreateDialerCampaign,
  useDeleteDialerCampaign,
  useDialerCampaign,
  useDialerCampaigns,
  useDialerLive,
  useMembers,
  useSaveDialerOutcome,
  useUpdateDialerCampaign,
  type DialerCampaignDto,
  type DialerContactDto,
} from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { downloadCsv } from "@/lib/api/export";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import { SOURCES } from "@/lib/crm-data";

export const Route = createFileRoute("/autodialer")({
  head: () =>
    meta(
      "AutoDialer",
      "Run outbound dialing campaigns across CRM leads and cold data with live monitoring.",
    ),
  component: AutoDialer,
});

/* ------------------------------------------------------------------ */
/* Types & constants                                                   */
/* ------------------------------------------------------------------ */

type CampaignStatus = DialerCampaignDto["status"];
const CAMPAIGN_STATUSES: readonly CampaignStatus[] = ["Draft", "Running", "Paused", "Completed"];
const STATUS_TONE: Record<CampaignStatus, "gray" | "blue" | "orange" | "green"> = {
  Draft: "gray",
  Running: "blue",
  Paused: "orange",
  Completed: "green",
};

const SOURCE_TYPES = [
  { value: "leads", label: "CRM LEADS" },
  { value: "cold-data", label: "COLD DATA" },
  { value: "customers", label: "CUSTOMERS" },
  { value: "quotations", label: "QUOTATIONS" },
] as const;
type SourceModule = (typeof SOURCE_TYPES)[number]["value"];

const QUICK_VIEWS = [
  "My campaigns",
  "Running now",
  "Cold data",
  "CRM leads",
  "Has pending numbers",
  "Unassigned",
];
const QUICK_NONE = "None";

const CONTACT_STATUSES = [
  "pending",
  "calling",
  "connected",
  "no-answer",
  "busy",
  "callback",
  "not-interested",
  "done",
] as const;
const CONTACT_LABEL: Record<string, string> = {
  pending: "Pending",
  calling: "Calling",
  connected: "Connected",
  "no-answer": "No answer",
  busy: "Busy",
  callback: "Callback",
  "not-interested": "Not interested",
  done: "Done",
};
const CONTACT_TONE: Record<string, "gray" | "blue" | "green" | "orange" | "violet" | "red"> = {
  pending: "gray",
  calling: "blue",
  connected: "green",
  "no-answer": "orange",
  busy: "orange",
  callback: "violet",
  "not-interested": "red",
  done: "gray",
};

const OUTCOME_OPTIONS: { value: string; label: string }[] = [
  { value: "connected", label: "Connected" },
  { value: "no-answer", label: "No answer" },
  { value: "busy", label: "Busy" },
  { value: "callback", label: "Callback" },
  { value: "not-interested", label: "Not interested" },
  { value: "done", label: "Done" },
];

type MemberLite = { id: string; name: string };

type CampaignRow = {
  id: string;
  name: string;
  sourceModule: string;
  type: string;
  status: CampaignStatus;
  total: number;
  done: number;
  connected: number;
  pending: number;
  progressPercent: number;
  assignedTo: string;
  staff: string;
  staffIds: string[];
  by: string;
  filter: Record<string, unknown>;
  startedAt: string | null;
  completedAt: string | null;
  createdAt: string;
  createdDay: string;
};

function sourceLabel(sourceModule: string): string {
  return SOURCE_TYPES.find((t) => t.value === sourceModule)?.label ?? sourceModule.toUpperCase();
}

function staffNames(assignedTo: string, members: MemberLite[]): string {
  const tokens = assignedTo
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
  if (!tokens.length) return "Unassigned";
  return tokens
    .map((token) => members.find((m) => m.id === token)?.name ?? token)
    .join(", ");
}

function staffIdsOf(assignedTo: string, members: MemberLite[]): string[] {
  return assignedTo
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean)
    .map((token) => members.find((m) => m.id === token || m.name === token)?.id ?? token);
}

function toRow(c: DialerCampaignDto, members: MemberLite[]): CampaignRow {
  const createdIso = c.createdAt || new Date().toISOString();
  return {
    id: c.id,
    name: c.name,
    sourceModule: c.sourceModule,
    type: sourceLabel(c.sourceModule),
    status: c.status,
    total: c.total,
    done: c.done,
    connected: c.connected,
    pending: c.pending,
    progressPercent:
      c.progressPercent ?? (c.total > 0 ? Math.round((c.done / c.total) * 100) : 0),
    assignedTo: c.assignedTo,
    staff: staffNames(c.assignedTo, members),
    staffIds: staffIdsOf(c.assignedTo, members),
    by: c.by,
    filter: c.filter ?? {},
    startedAt: c.startedAt,
    completedAt: c.completedAt,
    createdAt: createdIso,
    createdDay: createdIso.slice(0, 10),
  };
}

function telHref(phone: string): string {
  return `tel:${phone.replace(/[^+\d*#]/g, "")}`;
}

function filterText(filter: Record<string, unknown>): string {
  const entries = Object.entries(filter).filter(([, v]) => v !== "" && v != null);
  if (!entries.length) return "All records with a phone number";
  return entries.map(([k, v]) => `${k}: ${String(v)}`).join(" · ");
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function AutoDialer() {
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const queryClient = useQueryClient();
  const { openLead } = useLeadDetails();
  const campaignsQuery = useDialerCampaigns();
  const membersQuery = useMembers({ active: true });
  const createCampaign = useCreateDialerCampaign();
  const updateCampaign = useUpdateDialerCampaign();
  const deleteCampaign = useDeleteDialerCampaign();
  const saveOutcome = useSaveDialerOutcome();

  const members = useMemo<MemberLite[]>(
    () => (membersQuery.data ?? []).filter((m) => m.active).map((m) => ({ id: m.id, name: m.name })),
    [membersQuery.data],
  );
  const memberNames = useMemo(() => members.map((m) => m.name), [members]);

  const items = useMemo<CampaignRow[]>(
    () => (campaignsQuery.data?.items ?? []).map((c) => toRow(c, members)),
    [campaignsQuery.data, members],
  );

  const [view, setView] = useState<"table" | "kanban">("table");
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [typeFilter, setTypeFilter] = useState("All types");
  const [staffFilter, setStaffFilter] = useState("All staff");
  const [creatorFilter, setCreatorFilter] = useState("All creators");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const deferredQ = useDeferredValue(q);

  const [openState, setOpenState] = useState<{ id: string; tab: DrawerTab } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [callState, setCallState] = useState<{
    campaign: CampaignRow;
    contact: DialerContactDto;
    remaining: number;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:autodialer:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (saved["view"] === "table" || saved["view"] === "kanban") setView(saved["view"]);
      if (typeof saved["tab"] === "string") setTab(saved["tab"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["typeFilter"] === "string") setTypeFilter(saved["typeFilter"]);
      if (typeof saved["staffFilter"] === "string") setStaffFilter(saved["staffFilter"]);
      if (typeof saved["creatorFilter"] === "string") setCreatorFilter(saved["creatorFilter"]);
      if (typeof saved["from"] === "string") setFrom(saved["from"]);
      if (typeof saved["to"] === "string") setTo(saved["to"]);
      if (Array.isArray(saved["hiddenCols"])) {
        setHiddenCols(
          new Set(saved["hiddenCols"].filter((v): v is string => typeof v === "string")),
        );
      }
    } catch {
      /* ignore a malformed saved view */
    }
  }, []);

  const creators = useMemo(
    () => Array.from(new Set(items.map((c) => c.by).filter(Boolean))).sort(),
    [items],
  );
  const typeOptions = useMemo(
    () => Array.from(new Set([...SOURCE_TYPES.map((t) => t.label), ...items.map((c) => c.type)])),
    [items],
  );

  const tabDefs = useMemo(() => {
    const defs: { key: string; label: string; fn: (c: CampaignRow) => boolean }[] = [
      { key: "All", label: "All campaigns", fn: () => true },
      ...CAMPAIGN_STATUSES.map((status) => ({
        key: status,
        label: status,
        fn: (c: CampaignRow) => c.status === status,
      })),
    ];
    return defs.map((def) => ({ ...def, count: items.filter(def.fn).length }));
  }, [items]);

  const activeTab = tabDefs.find((t) => t.key === tab) ?? tabDefs[0]!;

  const rows = useMemo(() => {
    const query = deferredQ.trim().toLowerCase();
    return items
      .filter(activeTab.fn)
      .filter((c) => typeFilter === "All types" || c.type === typeFilter)
      .filter((c) => staffFilter === "All staff" || c.staff === staffFilter)
      .filter((c) => creatorFilter === "All creators" || c.by === creatorFilter)
      .filter((c) => !from || c.createdDay >= from)
      .filter((c) => !to || c.createdDay <= to)
      .filter((c) => {
        if (quickFilter === "My campaigns") return c.by === me;
        if (quickFilter === "Running now") return c.status === "Running";
        if (quickFilter === "Cold data") return c.sourceModule === "cold-data";
        if (quickFilter === "CRM leads") return c.sourceModule === "leads";
        if (quickFilter === "Has pending numbers") return c.pending > 0;
        if (quickFilter === "Unassigned") return c.staff === "Unassigned";
        return true;
      })
      .filter((c) => {
        if (!query) return true;
        return [c.name, c.type, c.staff, c.by, c.status, filterText(c.filter)]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    items,
    activeTab,
    typeFilter,
    staffFilter,
    creatorFilter,
    from,
    to,
    quickFilter,
    me,
    deferredQ,
  ]);

  const running = useMemo(() => items.filter((c) => c.status === "Running"), [items]);

  /* ---- mutations ---- */
  const setCampaignStatus = async (
    campaign: CampaignRow,
    status: CampaignStatus,
    quiet = false,
  ) => {
    try {
      await updateCampaign.mutateAsync({ id: campaign.id, input: { status } });
      if (!quiet) {
        const verb =
          status === "Running"
            ? `Started "${campaign.name}"`
            : status === "Paused"
              ? `Paused "${campaign.name}"`
              : status === "Completed"
                ? `Completed "${campaign.name}"`
                : `Moved "${campaign.name}" to Draft`;
        toast.success(verb);
      }
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    }
  };

  const bulkStatus = async (ids: string[], status: CampaignStatus) => {
    const targets = items.filter((c) => ids.includes(c.id));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((c) => updateCampaign.mutateAsync({ id: c.id, input: { status } })),
      );
      toast.success(`${targets.length} campaign${targets.length > 1 ? "s" : ""} marked ${status}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const bulkAssign = async (ids: string[], assignedTo: string, label: string) => {
    const targets = items.filter((c) => ids.includes(c.id));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((c) =>
          updateCampaign.mutateAsync({ id: c.id, input: { assignedTo } }),
        ),
      );
      toast.success(
        label === "Unassigned"
          ? `${targets.length} campaign${targets.length > 1 ? "s" : ""} unassigned`
          : `${targets.length} campaign${targets.length > 1 ? "s" : ""} assigned to ${label}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeCampaigns = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteCampaign.mutateAsync(id)));
      toast.success(`${ids.length} campaign${ids.length > 1 ? "s" : ""} deleted`);
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const askDelete = (ids: string[], label: string) => {
    if (!ids.length) return;
    setConfirmDelete({
      title: `Delete ${ids.length > 1 ? `${ids.length} campaigns` : "campaign"}?`,
      description: `"${label}" and its call queue will be removed permanently. Call logs stay on the leads.`,
      run: () => removeCampaigns(ids),
    });
  };

  const exportRows = (list: CampaignRow[]) => {
    if (!list.length) {
      toast.error("No campaigns to export");
      return;
    }
    downloadCsv(
      "dialer-campaigns.csv",
      [
        { key: "name", label: "Campaign" },
        { key: "type", label: "Type" },
        { key: "status", label: "Status" },
        { key: "done", label: "Done" },
        { key: "total", label: "Total" },
        { key: "connected", label: "Connected" },
        { key: "pending", label: "Pending" },
        { key: "progressPercent", label: "Progress %" },
        { key: "staff", label: "Assigned Staff" },
        { key: "by", label: "Created By" },
        { key: "createdAt", label: "Created" },
      ],
      list.map((c) => ({
        name: c.name,
        type: c.type,
        status: c.status,
        done: c.done,
        total: c.total,
        connected: c.connected,
        pending: c.pending,
        progressPercent: c.progressPercent,
        staff: c.staff,
        by: c.by,
        createdAt: formatDateTime(c.createdAt),
      })),
    );
    toast.success(`${list.length} campaign${list.length === 1 ? "" : "s"} exported`);
  };

  const startNext = async (campaign: CampaignRow) => {
    try {
      const result = await api.get<{ contact: DialerContactDto | null; remaining: number }>(
        `/dialer/${campaign.id}/next`,
      );
      if (!result.contact) {
        toast("No pending numbers remain in this campaign.");
        return;
      }
      setCallState({ campaign, contact: result.contact, remaining: result.remaining });
      void queryClient.invalidateQueries({ queryKey: ["dialer"] });
      if (result.contact.phone) {
        window.location.assign(telHref(result.contact.phone));
      }
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const submitOutcome = async (
    status: string,
    notes: string,
    durationMinutes: number,
  ) => {
    if (!callState) return;
    try {
      await saveOutcome.mutateAsync({
        campaignId: callState.campaign.id,
        contactId: callState.contact.id,
        status,
        outcome: CONTACT_LABEL[status] ?? status,
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        durationMinutes,
      });
      toast.success(
        `Call outcome saved for ${callState.contact.name}: ${CONTACT_LABEL[status] ?? status}`,
      );
      setCallState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- columns ---- */
  const cols: ProCol<CampaignRow>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r, i) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "name",
      label: "Campaign",
      hideable: false,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="min-w-[190px]">
          <p className="max-w-[240px] truncate text-[13.5px] font-semibold text-foreground">
            {r.name}
          </p>
          <p className="text-[11.5px] text-muted-foreground">
            Created {timeAgo(r.createdAt)} by {r.by || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "type",
      label: "Type",
      sortValue: (r) => r.type,
      render: (r) => (
        <Pill tone={r.sourceModule === "cold-data" ? "blue" : "violet"}>{r.type}</Pill>
      ),
    },
    {
      key: "progress",
      label: "Progress",
      sortValue: (r) => r.progressPercent,
      render: (r) => (
        <div className="w-40">
          <div className="flex justify-between text-[11.5px] text-muted-foreground">
            <span>
              {r.done}/{r.total}
            </span>
            <span>{r.progressPercent}%</span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.min(100, Math.max(0, r.progressPercent))}%` }}
            />
          </div>
        </div>
      ),
    },
    {
      key: "connected",
      label: "Connected",
      sortValue: (r) => r.connected,
      render: (r) => <span className="text-[13px] tabular-nums">{r.connected}</span>,
    },
    {
      key: "pending",
      label: "Pending",
      sortValue: (r) => r.pending,
      render: (r) => (
        <span
          className={
            r.pending > 0
              ? "text-[13px] font-medium tabular-nums text-foreground"
              : "text-[13px] tabular-nums text-muted-foreground"
          }
        >
          {r.pending}
        </span>
      ),
    },
    {
      key: "staff",
      label: "Assigned Staff",
      sortValue: (r) => r.staff,
      render: (r) =>
        r.staff === "Unassigned" ? (
          <Pill tone="gray">Unassigned</Pill>
        ) : (
          <Pill tone="violet">{r.staff}</Pill>
        ),
    },
    {
      key: "status",
      label: "Status",
      sortValue: (r) => r.status,
      render: (r) => (
        <EditableCell
          title="Change campaign status"
          options={CAMPAIGN_STATUSES}
          onPick={(v) => void setCampaignStatus(r, v as CampaignStatus)}
          renderOption={(v) => <StatusPill v={v} />}
        >
          <StatusPill v={r.status} />
        </EditableCell>
      ),
    },
    {
      key: "created",
      label: "Created",
      sortValue: (r) => r.createdAt,
      render: (r) => (
        <span className="text-[12.5px] text-muted-foreground">
          {formatDateTime(r.createdAt)}
        </span>
      ),
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          {r.status === "Running" && (
            <Button
              size="sm"
              variant="outline"
              className="h-7 px-2 text-[11.5px]"
              onClick={() => void startNext(r)}
              title="Get next pending contact and open the phone app"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              Call Next
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label={`Actions for ${r.name}`}
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-52">
              <DropdownMenuLabel>Campaign</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenState({ id: r.id, tab: "Overview" })}>
                Open details
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setOpenState({ id: r.id, tab: "Queue" })}
              >
                Call queue
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setOpenState({ id: r.id, tab: "Live" })}>
                Live monitoring
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              {r.status === "Running" ? (
                <DropdownMenuItem onClick={() => void setCampaignStatus(r, "Paused")}>
                  Pause campaign
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => void setCampaignStatus(r, "Running")}>
                  {r.status === "Completed" ? "Restart campaign" : "Start campaign"}
                </DropdownMenuItem>
              )}
              {r.status === "Running" && (
                <DropdownMenuItem onClick={() => void startNext(r)}>
                  Call next contact
                </DropdownMenuItem>
              )}
              {r.status !== "Completed" && (
                <DropdownMenuItem onClick={() => void setCampaignStatus(r, "Completed")}>
                  Mark completed
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => askDelete([r.id], r.name)}
              >
                Delete campaign
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const visibleCols = cols.filter((c) => !hiddenCols.has(c.key));

  const kanbanColumns: KanbanCol[] = CAMPAIGN_STATUSES.map((status) => ({
    key: status,
    title: status,
    tone: STATUS_TONE[status],
  }));

  /* ---- bulk actions ---- */
  const bulkActions = (ids: (string | number)[], clear: () => void) => {
    const idList = ids.map(String);
    return (
      <>
        <Button
          size="sm"
          onClick={() => {
            void bulkStatus(idList, "Running");
            clear();
          }}
        >
          <Play className="h-3.5 w-3.5" />
          Start
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void bulkStatus(idList, "Paused");
            clear();
          }}
        >
          <Pause className="h-3.5 w-3.5" />
          Pause
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void bulkStatus(idList, "Completed");
            clear();
          }}
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          Complete
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Users className="h-3.5 w-3.5" />
              Assign Staff
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="max-h-64 overflow-y-auto">
            <DropdownMenuLabel>Assign to</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => {
                void bulkAssign(idList, "", "Unassigned");
                clear();
              }}
            >
              Unassigned
            </DropdownMenuItem>
            {members.map((member) => (
              <DropdownMenuItem
                key={member.id}
                onClick={() => {
                  void bulkAssign(idList, member.id, member.name);
                  clear();
                }}
              >
                {member.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            exportRows(items.filter((c) => idList.includes(c.id)));
            clear();
          }}
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="text-destructive"
          onClick={() => {
            clear();
            askDelete(idList, `${idList.length} selected campaigns`);
          }}
        >
          <Trash2 className="h-3.5 w-3.5" />
          Delete
        </Button>
      </>
    );
  };

  const clearFilters = () => {
    setQ("");
    setTypeFilter("All types");
    setStaffFilter("All staff");
    setCreatorFilter("All creators");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter(QUICK_NONE);
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:autodialer:saved-view",
      JSON.stringify({
        view,
        tab,
        q,
        quickFilter,
        typeFilter,
        staffFilter,
        creatorFilter,
        from,
        to,
        hiddenCols: Array.from(hiddenCols),
      }),
    );
    toast.success("AutoDialer view saved on this device");
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const activeQuick =
    quickFilter !== QUICK_NONE ? quickFilter : activeTab.key !== "All" ? activeTab.label : "";

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search campaign, staff, creator, filter..."
          value={q}
          onChange={setQ}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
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
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Columns3 className="h-4 w-4" />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Show columns</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {cols
              .filter((c) => c.hideable !== false)
              .map((c) => (
                <DropdownMenuItem key={c.key} onClick={() => toggleColumn(c.key)}>
                  <span
                    className={
                      "mr-2 grid h-4 w-4 place-items-center rounded border " +
                      (!hiddenCols.has(c.key) ? "bg-primary text-primary-foreground" : "")
                    }
                  >
                    {!hiddenCols.has(c.key) && <Check className="h-3 w-3" />}
                  </span>
                  {c.label}
                </DropdownMenuItem>
              ))}
            {hiddenCols.size > 0 && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => setHiddenCols(new Set())}>
                  Show all columns
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Zap className="h-3.5 w-3.5" />
              Quick{activeQuick ? ` · ${activeQuick}` : ""}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="max-h-96 w-56 overflow-y-auto">
            <DropdownMenuLabel>State</DropdownMenuLabel>
            {tabDefs.map((t) => (
              <DropdownMenuItem
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  if (quickFilter !== QUICK_NONE) setQuickFilter(QUICK_NONE);
                }}
              >
                {t.label}
                <span className="ml-auto pl-2 text-[11px] text-muted-foreground">{t.count}</span>
                {tab === t.key && quickFilter === QUICK_NONE && (
                  <Check className="ml-1 h-3.5 w-3.5 text-primary" />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Quick views</DropdownMenuLabel>
            {QUICK_VIEWS.map((f) => (
              <DropdownMenuItem
                key={f}
                onClick={() => {
                  setQuickFilter(f);
                  setTab("All");
                }}
              >
                {f}
                {quickFilter === f && <Check className="ml-auto h-3.5 w-3.5 text-primary" />}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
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
            setTab(values["State"] ?? "All");
            const nextType = values["Type"] ?? "All";
            setTypeFilter(nextType === "All" ? "All types" : nextType);
            const nextStaff = values["Assigned Staff"] ?? "All";
            setStaffFilter(nextStaff === "All" ? "All staff" : nextStaff);
            const nextCreator = values["Created By"] ?? "All";
            setCreatorFilter(nextCreator === "All" ? "All creators" : nextCreator);
            setFrom(values["From"] ?? "");
            setTo(values["To"] ?? "");
          }}
          sections={[
            {
              title: "Campaign Filters",
              fields: [
                {
                  label: "State",
                  type: "select",
                  options: tabDefs.map((t) => t.key),
                  value: activeTab.key,
                },
                {
                  label: "Type",
                  type: "select",
                  options: ["All", ...typeOptions],
                  value: typeFilter === "All types" ? "All" : typeFilter,
                },
                {
                  label: "Assigned Staff",
                  type: "select",
                  options: ["All", "Unassigned", ...memberNames],
                  value: staffFilter === "All staff" ? "All" : staffFilter,
                },
                {
                  label: "Created By",
                  type: "select",
                  options: ["All", ...creators],
                  value: creatorFilter === "All creators" ? "All" : creatorFilter,
                },
                { label: "From", type: "date", value: from },
                { label: "To", type: "date", value: to },
              ],
            },
          ]}
        />
        <Button size="sm" variant="outline" onClick={clearFilters}>
          <RotateCcw className="h-4 w-4" />
          Reset
        </Button>
      </div>
    </div>
  );

  const drawerItem = openState ? (items.find((c) => c.id === openState.id) ?? null) : null;

  return (
    <div>
      <PageHeader
        title="AutoDialer"
        subtitle="Manage a click-to-call queue, save call outcomes and review live campaign stats."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void campaignsQuery.refetch();
                void membersQuery.refetch();
              }}
              title="Refresh campaigns"
              aria-label="Refresh campaigns"
            >
              <RefreshCw
                className={
                  campaignsQuery.isFetching || membersQuery.isFetching
                    ? "h-4 w-4 animate-spin"
                    : "h-4 w-4"
                }
              />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={saveView}
              title="Save current view"
              aria-label="Save current view"
            >
              <Save className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportRows(rows)}
              title="Export current list"
            >
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create Campaign
            </Button>
          </>
        }
      />

      {campaignsQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading dialer campaigns…</p>
      )}
      {campaignsQuery.isError && (
        <p
          role="alert"
          className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          Could not load dialer campaigns from the workspace API.
        </p>
      )}

      {running.length > 0 && (
        <Card
          title={`Live Now · ${running.length} campaign${running.length === 1 ? "" : "s"} running`}
          className="mb-4"
        >
          <div className="space-y-4">
            {running.map((campaign) => (
              <LiveCampaign
                key={campaign.id}
                campaign={campaign}
                onCallNext={() => void startNext(campaign)}
              />
            ))}
          </div>
        </Card>
      )}

      <TabBar
        tabs={tabDefs.map((t) => `${t.label} (${t.count})`)}
        value={`${activeTab.label} (${activeTab.count})`}
        onChange={(value) => {
          const label = value.replace(/ \(\d+\)$/, "");
          const picked = tabDefs.find((t) => t.label === label);
          if (picked) setTab(picked.key);
        }}
        className="mb-4"
      />

      {view === "table" ? (
        <DataTablePro<CampaignRow>
          cols={visibleCols}
          rows={rows}
          getRowId={(c) => c.id}
          bulkActions={bulkActions}
          onRowClick={(c) => setOpenState({ id: c.id, tab: "Overview" })}
          label="campaigns"
          empty="No campaigns match your filters."
          toolbar={toolbar}
        />
      ) : (
        <div>
          <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
            {toolbar}
          </div>
          <div className="mb-3 text-xs text-muted-foreground">
            Drag a card to change campaign status. Showing {rows.length} campaign
            {rows.length === 1 ? "" : "s"}.
          </div>
          <KanbanBoard<CampaignRow>
            columns={kanbanColumns}
            items={rows}
            getColumn={(c) => c.status}
            getKey={(c) => c.id}
            onMove={(key, to) => {
              const row = items.find((c) => c.id === String(key));
              if (row && row.status !== to) void setCampaignStatus(row, to as CampaignStatus);
            }}
            onCardClick={(c) => setOpenState({ id: c.id, tab: "Overview" })}
            renderCard={(c) => (
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate text-xs font-semibold text-foreground">{c.name}</p>
                  <Pill tone={c.sourceModule === "cold-data" ? "blue" : "violet"}>{c.type}</Pill>
                </div>
                <div className="mt-2">
                  <div className="flex justify-between text-[10.5px] text-muted-foreground">
                    <span>
                      {c.done}/{c.total} called
                    </span>
                    <span>{c.progressPercent}%</span>
                  </div>
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${Math.min(100, Math.max(0, c.progressPercent))}%` }}
                    />
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] text-muted-foreground">
                  <span>{c.connected} connected</span>
                  <span>·</span>
                  <span>{c.pending} pending</span>
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Pill tone={c.staff === "Unassigned" ? "gray" : "violet"}>{c.staff}</Pill>
                  <span className="truncate text-[10.5px] text-muted-foreground">{c.by}</span>
                </div>
              </div>
            )}
          />
        </div>
      )}

      {createOpen && (
        <CreateCampaignModal
          members={members}
          pending={createCampaign.isPending || updateCampaign.isPending}
          onClose={() => setCreateOpen(false)}
          onCreate={async (input, startNow) => {
            try {
              const campaign = await createCampaign.mutateAsync(input);
              if (startNow) {
                await updateCampaign.mutateAsync({ id: campaign.id, input: { status: "Running" } });
              }
              toast.success(
                `${startNow ? "Started" : "Created"} campaign "${campaign.name}" with ${campaign.total} contacts`,
              );
              setCreateOpen(false);
            } catch (error) {
              toast.error(errorMessage(error));
            }
          }}
        />
      )}

      {callState && (
        <CallOutcomeModal
          contact={callState.contact}
          campaignName={callState.campaign.name}
          remaining={callState.remaining}
          pending={saveOutcome.isPending}
          onClose={() => setCallState(null)}
          onSave={(status, notes, duration) => void submitOutcome(status, notes, duration)}
        />
      )}

      {drawerItem && openState && (
        <CampaignDrawer
          key={`${drawerItem.id}:${openState.tab}`}
          campaign={drawerItem}
          initialTab={openState.tab}
          members={members}
          onClose={() => setOpenState(null)}
          onStatus={(status) => void setCampaignStatus(drawerItem, status)}
          onCallNext={() => void startNext(drawerItem)}
          onDelete={() => {
            setOpenState(null);
            askDelete([drawerItem.id], drawerItem.name);
          }}
          onOpenLead={(recordId) => openLead(recordId)}
          onSaved={() => void campaignsQuery.refetch()}
        />
      )}

      <ConfirmModal
        open={!!confirmDelete}
        title={confirmDelete?.title ?? "Delete"}
        description={confirmDelete?.description ?? ""}
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (confirmDelete) await confirmDelete.run();
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Live strip per running campaign                                     */
/* ------------------------------------------------------------------ */

function LiveCampaign({
  campaign,
  onCallNext,
}: {
  campaign: CampaignRow;
  onCallNext: () => void;
}) {
  const live = useDialerLive(campaign.id);
  return (
    <div className="rounded-[14px] border border-border/70 bg-muted/20 p-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold">{campaign.name}</p>
          <StatusPill v="Running" />
          <span className="text-[11.5px] text-muted-foreground">
            {campaign.done}/{campaign.total} called · {campaign.connected} connected
          </span>
        </div>
        <Button size="sm" onClick={onCallNext}>
          <PhoneCall className="h-3.5 w-3.5" />
          Call Next
        </Button>
      </div>
      <div className="space-y-2">
        {(live.data?.agents ?? []).map((agent) => {
          const pct = agent.total ? Math.round((agent.done / agent.total) * 100) : 0;
          return (
            <div
              key={agent.agent}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border/60 bg-card p-2.5 text-sm"
            >
              <span className="w-32 truncate font-medium">{agent.agent}</span>
              <div className="min-w-[140px] flex-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <span className="text-xs text-muted-foreground">
                {agent.done}/{agent.total} done · {pct}%
              </span>
              <span className="text-xs text-muted-foreground">{agent.connected} connected</span>
            </div>
          );
        })}
        {live.isLoading && <p className="text-xs text-muted-foreground">Loading live stats…</p>}
        {!live.isLoading && !live.data?.agents.length && (
          <p className="text-xs text-muted-foreground">No calls assigned yet.</p>
        )}
        {live.isError && (
          <p className="text-xs text-destructive">Live agent stats are unavailable.</p>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Create campaign dialog                                              */
/* ------------------------------------------------------------------ */

function CreateCampaignModal({
  members,
  pending,
  onClose,
  onCreate,
}: {
  members: MemberLite[];
  pending: boolean;
  onClose: () => void;
  onCreate: (
    input: {
      name: string;
      sourceModule: SourceModule;
      filter?: Record<string, unknown>;
      assignedTo?: string;
      limit?: number;
    },
    startNow: boolean,
  ) => Promise<void>;
}) {
  const [name, setName] = useState(`Campaign — ${new Date().toLocaleDateString("en-IN")}`);
  const [sourceModule, setSourceModule] = useState<SourceModule>("leads");
  const [statusFilter, setStatusFilter] = useState("All");
  const [sourceFilter, setSourceFilter] = useState("All");
  const [memberId, setMemberId] = useState("");
  const [limit, setLimit] = useState("200");
  const [startNow, setStartNow] = useState(true);
  const [busy, setBusy] = useState(false);

  const statusOptions =
    sourceModule === "leads"
      ? [
          "All",
          "New",
          "Call Back",
          "No Answer",
          "Interested",
          "Follow Up",
          "Quotation Sent",
          "Converted",
        ]
      : sourceModule === "cold-data"
        ? ["All", "Not Called", "Called", "No Answer", "Interested"]
        : sourceModule === "quotations"
          ? ["All", "Draft", "Sent", "Approved", "Rejected"]
          : ["All"];

  useEffect(() => {
    if (!statusOptions.includes(statusFilter)) setStatusFilter("All");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceModule]);

  const submit = async () => {
    if (name.trim().length < 2) {
      toast.error("Enter a campaign name");
      return;
    }
    const limitNum = Math.round(Number(limit));
    if (!Number.isFinite(limitNum) || limitNum < 1 || limitNum > 2000) {
      toast.error("Total contacts must be between 1 and 2000");
      return;
    }
    const filter: Record<string, unknown> = {};
    if (statusFilter !== "All") filter["status"] = statusFilter;
    if (sourceModule === "leads" && sourceFilter !== "All") filter["source"] = sourceFilter;
    setBusy(true);
    try {
      const input: {
        name: string;
        sourceModule: SourceModule;
        filter?: Record<string, unknown>;
        assignedTo?: string;
        limit?: number;
      } = { name: name.trim(), sourceModule, filter, limit: limitNum };
      if (memberId) input.assignedTo = memberId;
      await onCreate(input, startNow);
    } finally {
      setBusy(false);
    }
  };

  const disabled = busy || pending;

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o && !disabled) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Create Dialer Campaign</DialogTitle>
          <DialogDescription>
            Builds a call queue from saved records that have a phone number. Calls are opened on
            your device phone app.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-1.5 text-sm sm:col-span-2">
            Campaign Name *
            <Input autoFocus value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block space-y-1.5 text-sm">
            Data Type
            <NativeSelect
              value={sourceLabel(sourceModule)}
              onChange={(value) => {
                const picked = SOURCE_TYPES.find((t) => t.label === value);
                if (picked) setSourceModule(picked.value);
              }}
              options={SOURCE_TYPES.map((t) => t.label)}
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Assigned Staff
            <NativeSelect
              value={memberId ? (members.find((m) => m.id === memberId)?.name ?? "") : "Unassigned"}
              onChange={(value) => {
                const picked = members.find((m) => m.name === value);
                setMemberId(picked?.id ?? "");
              }}
              options={["Unassigned", ...members.map((m) => m.name)]}
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Filter by status
            <NativeSelect
              value={statusFilter}
              onChange={setStatusFilter}
              options={statusOptions}
            />
          </label>
          {sourceModule === "leads" ? (
            <label className="block space-y-1.5 text-sm">
              Filter by source
              <NativeSelect
                value={sourceFilter}
                onChange={setSourceFilter}
                options={["All", ...SOURCES]}
              />
            </label>
          ) : (
            <label className="block space-y-1.5 text-sm">
              Filter by source
              <Input value="All sources" disabled />
            </label>
          )}
          <label className="block space-y-1.5 text-sm">
            Total contacts (max 2000)
            <Input
              type="number"
              min={1}
              max={2000}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
            />
          </label>
          <label className="flex items-center gap-2 pt-6 text-sm">
            <input
              type="checkbox"
              checked={startNow}
              onChange={(e) => setStartNow(e.target.checked)}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            Start campaign immediately
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={disabled}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={disabled}>
            {disabled ? "Creating…" : startNow ? "Create & Start" : "Create Draft"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Call outcome modal                                                  */
/* ------------------------------------------------------------------ */

function CallOutcomeModal({
  contact,
  campaignName,
  remaining,
  pending,
  onClose,
  onSave,
}: {
  contact: DialerContactDto;
  campaignName: string;
  remaining: number;
  pending: boolean;
  onClose: () => void;
  onSave: (status: string, notes: string, durationMinutes: number) => void;
}) {
  const [notes, setNotes] = useState(contact.notes ?? "");
  const [duration, setDuration] = useState("");
  const submit = (status: string) => {
    const minutes = Math.max(0, Math.round(Number(duration) || 0));
    onSave(status, notes, minutes);
  };
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o && !pending) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Call Outcome · {contact.name}</DialogTitle>
          <DialogDescription>
            {campaignName} · {remaining} pending left in queue
          </DialogDescription>
        </DialogHeader>
        <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold">{contact.name}</p>
              <p className="text-xs text-muted-foreground">
                {contact.phone || "No phone"}
                {contact.destination ? ` · ${contact.destination}` : ""}
                {contact.assignedTo ? ` · Assigned to ${contact.assignedTo}` : ""}
              </p>
            </div>
            <WaCall phone={contact.phone} name={contact.name} />
          </div>
          <p className="mt-2 text-[11.5px] text-muted-foreground">
            Your device phone app was opened with this number. Save the outcome after the call.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <label className="block space-y-1.5 text-sm">
            Call notes
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What did the traveller say?"
              className={TEXTAREA_CLS}
            />
          </label>
          <label className="block space-y-1.5 text-sm">
            Duration (min)
            <Input
              type="number"
              min={0}
              max={1440}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="e.g. 4"
            />
          </label>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {OUTCOME_OPTIONS.map((option) => (
            <Button
              key={option.value}
              variant="outline"
              disabled={pending}
              onClick={() => submit(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Campaign drawer                                                     */
/* ------------------------------------------------------------------ */

type DrawerTab = "Overview" | "Queue" | "Live";

function CampaignDrawer({
  campaign,
  initialTab,
  members,
  onClose,
  onStatus,
  onCallNext,
  onDelete,
  onOpenLead,
  onSaved,
}: {
  campaign: CampaignRow;
  initialTab: DrawerTab;
  members: MemberLite[];
  onClose: () => void;
  onStatus: (status: CampaignStatus) => void;
  onCallNext: () => void;
  onDelete: () => void;
  onOpenLead: (recordId: string) => void;
  onSaved: () => void;
}) {
  const updateCampaign = useUpdateDialerCampaign();
  const detailQuery = useDialerCampaign(campaign.id);
  const live = useDialerLive(campaign.id);
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const [name, setName] = useState(campaign.name);
  const [memberId, setMemberId] = useState(campaign.staffIds[0] ?? "");
  const [saving, setSaving] = useState(false);

  const saveOverview = async () => {
    if (name.trim().length < 2) {
      toast.error("Enter a campaign name");
      return;
    }
    setSaving(true);
    try {
      await updateCampaign.mutateAsync({
        id: campaign.id,
        input: { name: name.trim(), assignedTo: memberId },
      });
      toast.success("Campaign updated");
      onSaved();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const overviewItems: { label: string; value: ReactNode }[] = [
    { label: "Campaign", value: campaign.name },
    {
      label: "Type",
      value: (
        <Pill tone={campaign.sourceModule === "cold-data" ? "blue" : "violet"}>
          {campaign.type}
        </Pill>
      ),
    },
    {
      label: "Status",
      value: <StatusPill v={campaign.status} />,
    },
    {
      label: "Progress",
      value: (
        <span className="inline-flex items-center gap-2">
          <span className="tabular-nums">
            {campaign.done}/{campaign.total} ({campaign.progressPercent}%)
          </span>
          <span className="inline-block h-1.5 w-24 overflow-hidden rounded-full bg-muted">
            <span
              className="block h-full rounded-full bg-primary"
              style={{ width: `${Math.min(100, Math.max(0, campaign.progressPercent))}%` }}
            />
          </span>
        </span>
      ),
    },
    { label: "Connected", value: campaign.connected },
    { label: "Pending", value: campaign.pending },
    { label: "Assigned Staff", value: campaign.staff },
    { label: "Created By", value: campaign.by || "—" },
    { label: "Queue Filter", value: filterText(campaign.filter) },
    { label: "Created", value: `${formatDateTime(campaign.createdAt)} (${timeAgo(campaign.createdAt)})` },
    { label: "Started", value: campaign.startedAt ? formatDateTime(campaign.startedAt) : "Not started" },
    {
      label: "Completed",
      value: campaign.completedAt ? formatDateTime(campaign.completedAt) : "Not completed",
    },
  ];

  const detail = detailQuery.data;
  const counts = detail?.counts ?? {};
  const contacts = detail?.contacts ?? [];
  const liveData = live.data;

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-[760px]">
        <SheetHeader>
          <div className="flex items-start gap-3 pr-6">
            <Avatar name={campaign.name} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{campaign.name}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {campaign.type} · {campaign.done}/{campaign.total} called · {campaign.staff}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              <StatusPill v={campaign.status} />
              <Pill tone={campaign.sourceModule === "cold-data" ? "blue" : "violet"}>
                {campaign.type}
              </Pill>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {campaign.status === "Running" ? (
            <Button size="sm" variant="outline" onClick={() => onStatus("Paused")}>
              <Pause className="h-3.5 w-3.5" />
              Pause
            </Button>
          ) : (
            <Button size="sm" onClick={() => onStatus("Running")}>
              <Play className="h-3.5 w-3.5" />
              {campaign.status === "Completed" ? "Restart" : "Start"}
            </Button>
          )}
          {campaign.status !== "Completed" && (
            <Button size="sm" variant="outline" onClick={() => onStatus("Completed")}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Mark Completed
            </Button>
          )}
          {campaign.status !== "Paused" && campaign.status !== "Completed" && (
            <Button size="sm" onClick={onCallNext}>
              <PhoneCall className="h-3.5 w-3.5" />
              Call Next
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto text-destructive hover:text-destructive"
            onClick={onDelete}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {campaign.pending} pending · {campaign.connected} connected · created by {campaign.by || "—"}
        </p>

        <div className="mt-4">
          <TabBar
            tabs={["Overview", "Queue", "Live"]}
            value={tab}
            onChange={(value) => {
              if (value === "Overview" || value === "Queue" || value === "Live") setTab(value);
            }}
          />
        </div>

        {tab === "Overview" && (
          <div className="space-y-4">
            <DescriptionList items={overviewItems} />
            <div className="rounded-[14px] border border-border/70 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Edit campaign
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block space-y-1.5 text-sm">
                  Campaign Name
                  <Input value={name} onChange={(e) => setName(e.target.value)} />
                </label>
                <label className="block space-y-1.5 text-sm">
                  Assigned Staff
                  <NativeSelect
                    value={members.find((m) => m.id === memberId)?.name ?? "Unassigned"}
                    onChange={(value) => {
                      const picked = members.find((m) => m.name === value);
                      setMemberId(picked?.id ?? "");
                    }}
                    options={["Unassigned", ...members.map((m) => m.name)]}
                  />
                </label>
              </div>
              <Button
                size="sm"
                className="mt-3"
                disabled={saving}
                onClick={() => void saveOverview()}
              >
                {saving ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          </div>
        )}

        {tab === "Queue" && (
          <div className="space-y-4">
            {detailQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Loading call queue…</p>
            )}
            {detailQuery.isError && (
              <p className="text-sm text-destructive">Could not load the call queue.</p>
            )}
            {detail && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {CONTACT_STATUSES.map((status) => (
                    <Pill key={status} tone={CONTACT_TONE[status] ?? "gray"}>
                      {CONTACT_LABEL[status] ?? status} · {counts[status] ?? 0}
                    </Pill>
                  ))}
                </div>
                {!contacts.length && <Empty text="No contacts in this campaign queue." />}
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="rounded-[14px] border border-border/70 bg-card p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold">{contact.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {contact.phone || "No phone"}
                            {contact.destination ? ` · ${contact.destination}` : ""}
                            {contact.assignedTo ? ` · ${contact.assignedTo}` : ""}
                          </p>
                        </div>
                        <Pill tone={CONTACT_TONE[contact.status] ?? "gray"}>
                          {CONTACT_LABEL[contact.status] ?? contact.status}
                        </Pill>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11.5px] text-muted-foreground">
                        <span>Attempts: {contact.attempts}</span>
                        {contact.outcome && <span>· Outcome: {contact.outcome}</span>}
                        {contact.lastCalledAt && (
                          <span>· Last called {formatDateTime(contact.lastCalledAt)}</span>
                        )}
                      </div>
                      {contact.notes && (
                        <p className="mt-1 text-[12px] text-muted-foreground">{contact.notes}</p>
                      )}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <WaCall phone={contact.phone} name={contact.name} />
                        {contact.recordId && campaign.sourceModule === "leads" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-[11.5px]"
                            onClick={() => {
                              if (contact.recordId) onOpenLead(contact.recordId);
                            }}
                          >
                            Open lead
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Queue shows the first pending and most recent contacts. Call Next takes the next
                  pending or callback number.
                </p>
              </>
            )}
          </div>
        )}

        {tab === "Live" && (
          <div className="space-y-4">
            {live.isLoading && <p className="text-xs text-muted-foreground">Loading live stats…</p>}
            {live.isError && (
              <p className="text-sm text-destructive">Could not load live campaign stats.</p>
            )}
            {liveData && (
              <>
                <div className="flex flex-wrap gap-1.5">
                  {CONTACT_STATUSES.map((status) => (
                    <Pill key={status} tone={CONTACT_TONE[status] ?? "gray"}>
                      {CONTACT_LABEL[status] ?? status} · {liveData.counts[status] ?? 0}
                    </Pill>
                  ))}
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Team progress
                  </p>
                  <div className="space-y-2">
                    {liveData.agents.map((agent) => {
                      const pct = agent.total
                        ? Math.round((agent.done / agent.total) * 100)
                        : 0;
                      return (
                        <div
                          key={agent.agent}
                          className="rounded-[12px] border border-border/70 bg-muted/25 p-3"
                        >
                          <div className="flex items-center justify-between text-sm">
                            <span className="font-medium">{agent.agent}</span>
                            <span className="text-muted-foreground">
                              {agent.done}/{agent.total} · {pct}% · {agent.connected} connected
                            </span>
                          </div>
                          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                    {!liveData.agents.length && (
                      <p className="text-sm text-muted-foreground">
                        No call outcomes recorded yet.
                      </p>
                    )}
                  </div>
                </div>
                <div>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Recent calls
                  </p>
                  <div className="space-y-2">
                    {liveData.recent.map((contact) => (
                      <div
                        key={contact.id}
                        className="flex flex-wrap items-center gap-2 rounded-[12px] border border-border/70 bg-card p-2.5 text-sm"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{contact.name}</p>
                          <p className="truncate text-[11.5px] text-muted-foreground">
                            {contact.phone}
                            {contact.lastCalledAt
                              ? ` · ${formatDateTime(contact.lastCalledAt)}`
                              : ""}
                            {contact.notes ? ` · ${contact.notes}` : ""}
                          </p>
                        </div>
                        <Pill tone={CONTACT_TONE[contact.status] ?? "gray"}>
                          {CONTACT_LABEL[contact.status] ?? contact.outcome ?? contact.status}
                        </Pill>
                        <WaCall phone={contact.phone} name={contact.name} />
                      </div>
                    ))}
                    {!liveData.recent.length && (
                      <p className="text-xs text-muted-foreground">No calls made yet.</p>
                    )}
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Live data refreshes automatically every 10 seconds.
                </p>
              </>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

const TEXTAREA_CLS =
  "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
