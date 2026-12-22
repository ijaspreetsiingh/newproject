import { createFileRoute } from "@tanstack/react-router";
import { useDeferredValue, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  CalendarPlus,
  Check,
  Columns3,
  Download,
  Filter,
  MoreHorizontal,
  Phone,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  UserPlus,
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
  DataTablePro,
  DescriptionList,
  FormDrawer,
  PageHeader,
  Pill,
  SearchBox,
  StatusPill,
  TabBar,
  Timeline,
  meta,
  toneFor,
  type ProCol,
  type TimelineItem,
} from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { WaCall } from "@/components/crm/wa-call";
import { ConfirmModal } from "@/components/crm/confirm-modal";
import { EditableCell } from "@/components/crm/editable-cell";
import { useAuth, errorMessage } from "@/lib/api/auth";
import {
  useAddTimelineEvent,
  useAllModuleRecords,
  useCreateTask,
  useDeleteRecord,
  useTimeline,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";
import { formatDateTime, timeAgo } from "@/lib/api/adapters";
import type { RecordDto, TaskInput } from "@/lib/api/types";
import { SOURCES } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import {
  activityLabel,
  activityTone,
  daysFromToday,
  defaultDueInput,
  todayKey,
} from "@/lib/lead-index";

export const Route = createFileRoute("/lost-leads")({
  head: () =>
    meta(
      "Lost Leads",
      "Lost leads are kept separate from the active pipeline so they are not called repeatedly.",
    ),
  component: LostLeads,
});

/* ------------------------------------------------------------------ */
/* Row model & constants                                               */
/* ------------------------------------------------------------------ */

const LOST_REASONS = [
  "Budget too high",
  "Found cheaper option",
  "Dates not available",
  "No response after follow-up",
  "Chose competitor",
  "Trip cancelled",
  "Not ready to travel",
  "Wrong number / invalid lead",
  "Other",
];

const TASK_TYPES = ["Sales follow-up", "Call", "WhatsApp", "Email", "Meeting"];
const QUICK_VIEWS = [
  "My lost leads",
  "Lost this month",
  "No lost reason",
  "Unassigned",
  "High value (₹50k+)",
];
const QUICK_NONE = "None";

type LostRow = {
  id: string;
  recordId: string;
  record: RecordDto;
  reference: string;
  name: string;
  phone: string;
  email: string;
  dest: string;
  status: string;
  stage: string;
  source: string;
  assigned: string;
  createdIso: string;
  createdDay: string;
  createdLabel: string;
  reason: string;
  notes: string;
  pax: number;
  budget: number;
};

function extractReason(record: RecordDto): string {
  const extra = record.extra ?? {};
  const direct =
    typeof extra["lostReason"] === "string"
      ? extra["lostReason"]
      : typeof extra["reason"] === "string"
        ? extra["reason"]
        : "";
  if (direct.trim()) return direct.trim();
  const notesReason = record.notes?.match(/^lost[:\-–]\s*(.+)/i)?.[1]?.trim() ?? "";
  return notesReason || "Not specified";
}

function recordToLost(record: RecordDto): LostRow {
  const createdIso = record.createdAt || record.updatedAt || new Date().toISOString();
  const day = createdIso.slice(0, 10);
  return {
    id: record.id,
    recordId: record.id,
    record,
    reference: record.reference || "",
    name: record.name || "Unnamed lead",
    phone: record.phone || "",
    email: record.email || "",
    dest: record.destination || "",
    status: record.status || "Lost",
    stage: record.stage || "Cold",
    source: record.source || "Manual",
    assigned: record.owner || "Unassigned",
    createdIso,
    createdDay: day,
    createdLabel: formatDateTime(createdIso),
    reason: extractReason(record),
    notes: record.notes || "",
    pax: record.pax && record.pax > 0 ? record.pax : 0,
    budget: record.amount > 0 ? record.amount : 0,
  };
}

function inr(value: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value);
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

function LostLeads() {
  const { user } = useAuth();
  const me = user?.name ?? "Unassigned";
  const { openLead } = useLeadDetails();
  const staffOptions = useStaffOptions([me]);
  const leadsQuery = useAllModuleRecords("leads", { status: "Lost" });
  const updateLead = useUpdateRecord("leads");
  const deleteLead = useDeleteRecord("leads");
  const createTask = useCreateTask();
  const addTimelineEvent = useAddTimelineEvent();

  const items = useMemo(
    () => (leadsQuery.data?.items ?? []).map(recordToLost),
    [leadsQuery.data],
  );

  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [quickFilter, setQuickFilter] = useState(QUICK_NONE);
  const [reasonFilter, setReasonFilter] = useState("All reasons");
  const [stageFilter, setStageFilter] = useState("All stages");
  const [sourceFilter, setSourceFilter] = useState("All sources");
  const [ownerFilter, setOwnerFilter] = useState("All assignees");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [hiddenCols, setHiddenCols] = useState<Set<string>>(new Set());
  const deferredQ = useDeferredValue(q);

  const [openState, setOpenState] = useState<{ id: string; tab: DrawerTab } | null>(null);
  const [followUpFor, setFollowUpFor] = useState<LostRow | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    title: string;
    description: string;
    run: () => Promise<void>;
  } | null>(null);

  const today = todayKey();
  const thisMonth = today.slice(0, 7);

  useEffect(() => {
    try {
      const rawSaved = localStorage.getItem("crm:lost-leads:saved-view");
      if (!rawSaved) return;
      const saved = JSON.parse(rawSaved) as Record<string, unknown>;
      if (typeof saved["tab"] === "string") setTab(saved["tab"]);
      if (typeof saved["q"] === "string") setQ(saved["q"]);
      if (typeof saved["quickFilter"] === "string") setQuickFilter(saved["quickFilter"]);
      if (typeof saved["reasonFilter"] === "string") setReasonFilter(saved["reasonFilter"]);
      if (typeof saved["stageFilter"] === "string") setStageFilter(saved["stageFilter"]);
      if (typeof saved["sourceFilter"] === "string") setSourceFilter(saved["sourceFilter"]);
      if (typeof saved["ownerFilter"] === "string") setOwnerFilter(saved["ownerFilter"]);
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

  const reasonOptions = useMemo(
    () =>
      Array.from(new Set(items.map((i) => i.reason).filter((r) => r && r !== "Not specified")))
        .sort((a, b) => a.localeCompare(b)),
    [items],
  );
  const stageOptions = useMemo(
    () => Array.from(new Set(items.map((i) => i.stage).filter(Boolean))).sort(),
    [items],
  );
  const sourceOptions = useMemo(
    () =>
      Array.from(
        new Set([...items.map((i) => i.source).filter(Boolean), ...SOURCES].filter(Boolean)),
      ).sort(),
    [items],
  );

  const tabDefs = useMemo(() => {
    const defs: { key: string; label: string; fn: (r: LostRow) => boolean }[] = [
      { key: "All", label: "All lost", fn: () => true },
      { key: "Month", label: "Lost this month", fn: (r) => r.createdDay.slice(0, 7) === thisMonth },
      {
        key: "Stale",
        label: "Older than 30 days",
        fn: (r) => daysFromToday(r.createdDay) <= -30,
      },
      { key: "Unassigned", label: "Unassigned", fn: (r) => r.assigned === "Unassigned" },
      { key: "NoReason", label: "No reason logged", fn: (r) => r.reason === "Not specified" },
    ];
    return defs.map((def) => ({ ...def, count: items.filter(def.fn).length }));
  }, [items, thisMonth]);

  const activeTab = tabDefs.find((t) => t.key === tab) ?? tabDefs[0]!;

  const rows = useMemo(() => {
    const query = deferredQ.trim().toLowerCase();
    return items
      .filter(activeTab.fn)
      .filter((r) => reasonFilter === "All reasons" || r.reason === reasonFilter)
      .filter((r) => stageFilter === "All stages" || r.stage === stageFilter)
      .filter((r) => sourceFilter === "All sources" || r.source === sourceFilter)
      .filter((r) => ownerFilter === "All assignees" || r.assigned === ownerFilter)
      .filter((r) => !from || r.createdDay >= from)
      .filter((r) => !to || r.createdDay <= to)
      .filter((r) => {
        if (quickFilter === "My lost leads") return r.assigned === me;
        if (quickFilter === "Lost this month") return r.createdDay.slice(0, 7) === thisMonth;
        if (quickFilter === "No lost reason") return r.reason === "Not specified";
        if (quickFilter === "Unassigned") return r.assigned === "Unassigned";
        if (quickFilter === "High value (₹50k+)") return r.budget >= 50000;
        return true;
      })
      .filter((r) => {
        if (!query) return true;
        return [
          r.name,
          r.phone,
          r.email,
          r.reason,
          r.stage,
          r.source,
          r.assigned,
          r.dest,
          r.notes,
          r.reference,
        ]
          .join(" ")
          .toLowerCase()
          .includes(query);
      })
      .sort((a, b) => b.createdIso.localeCompare(a.createdIso));
  }, [
    items,
    activeTab,
    reasonFilter,
    stageFilter,
    sourceFilter,
    ownerFilter,
    from,
    to,
    quickFilter,
    me,
    thisMonth,
    deferredQ,
  ]);

  /* ---- mutations ---- */
  const reopenLeads = async (ids: string[]) => {
    const targets = items.filter((r) => ids.includes(r.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((r) =>
          updateLead.mutateAsync({
            id: r.recordId,
            input: {
              status: "New",
              extra: {
                ...r.record.extra,
                lostReason: "",
                reopenedAt: new Date().toISOString(),
              },
            },
          }),
        ),
      );
      await Promise.all(
        targets.map(async (r) => {
          try {
            await addTimelineEvent.mutateAsync({
              recordId: r.recordId,
              type: "status",
              body: `Re-opened from Lost Leads${r.reason !== "Not specified" ? ` (was lost: ${r.reason})` : ""}`,
            });
          } catch {
            /* status is already saved; timeline is best effort */
          }
        }),
      );
      toast.success(
        targets.length === 1
          ? `${targets[0]?.name ?? "Lead"} re-opened as a new lead`
          : `${targets.length} leads re-opened as new leads`,
      );
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reassign = async (ids: string[], staff: string) => {
    const targets = items.filter((r) => ids.includes(r.recordId));
    if (!targets.length) return;
    try {
      await Promise.all(
        targets.map((r) =>
          updateLead.mutateAsync({ id: r.recordId, input: { owner: staff } }),
        ),
      );
      toast.success(
        staff === "Unassigned"
          ? `${targets.length} lead${targets.length > 1 ? "s" : ""} unassigned`
          : `${targets.length} lead${targets.length > 1 ? "s" : ""} reassigned to ${staff}`,
      );
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const removeLeads = async (ids: string[]) => {
    if (!ids.length) return;
    try {
      await Promise.all(ids.map((id) => deleteLead.mutateAsync(id)));
      toast.success(`${ids.length} lost lead${ids.length > 1 ? "s" : ""} deleted`);
      if (openState && ids.includes(openState.id)) setOpenState(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const askDelete = (ids: string[], label: string) => {
    if (!ids.length) return;
    setConfirmDelete({
      title: `Delete ${ids.length > 1 ? `${ids.length} lost leads` : "lost lead"}?`,
      description: `"${label}" will be removed permanently. This cannot be undone.`,
      run: () => removeLeads(ids),
    });
  };

  const exportRows = (list: LostRow[]) => {
    if (!list.length) {
      toast.error("No lost leads to export");
      return;
    }
    downloadCsv(
      "lost-leads.csv",
      [
        { key: "name", label: "Name" },
        { key: "phone", label: "Phone" },
        { key: "email", label: "Email" },
        { key: "dest", label: "Destination" },
        { key: "stage", label: "Last stage" },
        { key: "source", label: "Source" },
        { key: "reason", label: "Lost reason" },
        { key: "budget", label: "Budget" },
        { key: "assigned", label: "Assigned to" },
        { key: "createdLabel", label: "Lost on" },
        { key: "notes", label: "Notes" },
      ],
      list.map((r) => ({
        name: r.name,
        phone: r.phone,
        email: r.email,
        dest: r.dest,
        stage: r.stage,
        source: r.source,
        reason: r.reason,
        budget: r.budget,
        assigned: r.assigned,
        createdLabel: r.createdLabel,
        notes: r.notes,
      })),
    );
    toast.success(`${list.length} lost lead${list.length === 1 ? "" : "s"} exported`);
  };

  /* ---- columns ---- */
  const cols: ProCol<LostRow>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r, i) => (
        <span className="text-[12px] tabular-nums text-muted-foreground">{i + 1}</span>
      ),
    },
    {
      key: "name",
      label: "Name",
      hideable: false,
      sortValue: (r) => r.name,
      render: (r) => (
        <div className="flex min-w-[170px] items-center gap-2.5">
          <Avatar name={r.name} size={32} tone="violet" />
          <div className="min-w-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openLead(r.recordId);
              }}
              className="block max-w-[190px] truncate text-left text-[13px] font-semibold text-foreground hover:text-primary hover:underline"
            >
              {r.name}
            </button>
            <p className="truncate text-[11.5px] text-muted-foreground">
              {r.reference || r.dest || "No reference"}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "contact",
      label: "Contact",
      sortValue: (r) => r.phone,
      render: (r) => (
        <div className="min-w-[140px]">
          <p className="text-[13px] text-foreground">{r.phone || "—"}</p>
          <p className="truncate text-[11.5px] text-muted-foreground">{r.email || "No email"}</p>
        </div>
      ),
    },
    {
      key: "stage",
      label: "Last Stage",
      sortValue: (r) => r.stage,
      render: (r) => <StatusPill v={r.stage} />,
    },
    {
      key: "source",
      label: "Source",
      sortValue: (r) => r.source,
      render: (r) => <Pill tone="blue">{r.source}</Pill>,
    },
    {
      key: "reason",
      label: "Lost Reason",
      sortValue: (r) => r.reason,
      render: (r) =>
        r.reason === "Not specified" ? (
          <span className="text-[12px] text-muted-foreground">Not logged</span>
        ) : (
          <Pill tone={toneFor(r.reason) === "gray" ? "red" : toneFor(r.reason)}>{r.reason}</Pill>
        ),
    },
    {
      key: "budget",
      label: "Budget",
      sortValue: (r) => r.budget,
      render: (r) =>
        r.budget > 0 ? (
          <span className="text-[13px] tabular-nums">{inr(r.budget)}</span>
        ) : (
          <span className="text-[12px] text-muted-foreground">—</span>
        ),
    },
    {
      key: "assigned",
      label: "Assigned To",
      sortValue: (r) => r.assigned,
      render: (r) => (
        <EditableCell
          title="Reassign lead"
          options={["Unassigned", ...staffOptions]}
          onPick={(v) => void reassign([r.recordId], v)}
        >
          {r.assigned === "Unassigned" ? (
            <Pill tone="gray">Unassigned</Pill>
          ) : (
            <Pill tone="violet">{r.assigned}</Pill>
          )}
        </EditableCell>
      ),
    },
    {
      key: "created",
      label: "Lost On",
      sortValue: (r) => r.createdIso,
      render: (r) => (
        <div className="min-w-[115px]">
          <p className="text-[13px] text-foreground">{r.createdLabel.split(",")[0] ?? r.createdDay}</p>
          <p className="text-[11.5px] text-muted-foreground">{timeAgo(r.createdIso)}</p>
        </div>
      ),
    },
    {
      key: "act",
      label: "Actions",
      hideable: false,
      render: (r) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <WaCall phone={r.phone} name={r.name} />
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
              <DropdownMenuLabel>Lost lead</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setOpenState({ id: r.recordId, tab: "Overview" })}>
                Open details
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openLead(r.recordId)}>
                Open full lead record
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setOpenState({ id: r.recordId, tab: "Notes" })}
              >
                Lost reason &amp; notes
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setFollowUpFor(r)}>
                Add follow-up task
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => void reopenLeads([r.recordId])}>
                Re-open as lead
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive"
                onClick={() => askDelete([r.recordId], r.name)}
              >
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      ),
    },
  ];

  const visibleCols = cols.filter((c) => !hiddenCols.has(c.key));

  /* ---- bulk actions ---- */
  const bulkActions = (ids: (string | number)[], clear: () => void) => {
    const idList = ids.map(String);
    return (
      <>
        <Button
          size="sm"
          onClick={() => {
            void reopenLeads(idList);
            clear();
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Re-open as leads
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <UserPlus className="h-3.5 w-3.5" />
              Reassign
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="max-h-64 overflow-y-auto">
            <DropdownMenuLabel>Assign to</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {["Unassigned", ...staffOptions].map((staff) => (
              <DropdownMenuItem
                key={staff}
                onClick={() => {
                  void reassign(idList, staff);
                  clear();
                }}
              >
                {staff}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            const targets = items.filter((r) => idList.includes(r.recordId));
            clear();
            if (!targets.length) return;
            void (async () => {
              try {
                const tomorrow = new Date();
                tomorrow.setDate(tomorrow.getDate() + 1);
                tomorrow.setHours(10, 0, 0, 0);
                await Promise.all(
                  targets.map((r) => {
                    const input: TaskInput = {
                      title: `Follow up with ${r.name}`,
                      date: tomorrow.toISOString(),
                      type: "Sales follow-up",
                      priority: "Normal",
                      notes: `Follow-up for lost lead ${r.name}${r.reason !== "Not specified" ? ` · Lost reason: ${r.reason}` : ""}`,
                      contactPhone: r.phone,
                      relatedModule: "leads",
                      relatedRecordId: r.recordId,
                    };
                    if (r.assigned !== "Unassigned") input.owner = r.assigned;
                    return createTask.mutateAsync(input);
                  }),
                );
                toast.success(
                  `${targets.length} follow-up task${targets.length > 1 ? "s" : ""} created for tomorrow 10:00 AM`,
                );
              } catch (error) {
                toast.error(errorMessage(error));
              }
            })();
          }}
        >
          <CalendarPlus className="h-3.5 w-3.5" />
          Add follow-up
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            exportRows(items.filter((r) => idList.includes(r.recordId)));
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
            askDelete(idList, `${idList.length} selected lost leads`);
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
    setReasonFilter("All reasons");
    setStageFilter("All stages");
    setSourceFilter("All sources");
    setOwnerFilter("All assignees");
    setFrom("");
    setTo("");
    setTab("All");
    setQuickFilter(QUICK_NONE);
  };

  const saveView = () => {
    localStorage.setItem(
      "crm:lost-leads:saved-view",
      JSON.stringify({
        tab,
        q,
        quickFilter,
        reasonFilter,
        stageFilter,
        sourceFilter,
        ownerFilter,
        from,
        to,
        hiddenCols: Array.from(hiddenCols),
      }),
    );
    toast.success("Lost leads view saved on this device");
  };

  const toggleColumn = (key: string) =>
    setHiddenCols((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  const activeQuick = quickFilter !== QUICK_NONE ? quickFilter : activeTab.key !== "All" ? activeTab.label : "";

  const toolbar = (
    <div className="flex flex-wrap items-center gap-2 border-b border-border/60 p-3">
      <div className="min-w-[220px] flex-1 sm:max-w-md">
        <SearchBox
          placeholder="Search name, phone, reason, stage, source..."
          value={q}
          onChange={setQ}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:ml-auto">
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
            const nextReason = values["Lost Reason"] ?? "All";
            setReasonFilter(nextReason === "All" ? "All reasons" : nextReason);
            const nextStage = values["Last Stage"] ?? "All";
            setStageFilter(nextStage === "All" ? "All stages" : nextStage);
            const nextSource = values["Source"] ?? "All";
            setSourceFilter(nextSource === "All" ? "All sources" : nextSource);
            const nextOwner = values["Assigned To"] ?? "All";
            setOwnerFilter(nextOwner === "All" ? "All assignees" : nextOwner);
            setFrom(values["From"] ?? "");
            setTo(values["To"] ?? "");
          }}
          sections={[
            {
              title: "Lost Lead Filters",
              fields: [
                {
                  label: "State",
                  type: "select",
                  options: tabDefs.map((t) => t.key),
                  value: activeTab.key,
                },
                {
                  label: "Lost Reason",
                  type: "select",
                  options: ["All", ...reasonOptions],
                  value: reasonFilter === "All reasons" ? "All" : reasonFilter,
                },
                {
                  label: "Last Stage",
                  type: "select",
                  options: ["All", ...stageOptions],
                  value: stageFilter === "All stages" ? "All" : stageFilter,
                },
                {
                  label: "Source",
                  type: "select",
                  options: ["All", ...sourceOptions],
                  value: sourceFilter === "All sources" ? "All" : sourceFilter,
                },
                {
                  label: "Assigned To",
                  type: "select",
                  options: ["All", "Unassigned", ...staffOptions],
                  value: ownerFilter === "All assignees" ? "All" : ownerFilter,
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

  const drawerItem = openState ? (items.find((r) => r.recordId === openState.id) ?? null) : null;

  return (
    <div>
      <PageHeader
        title="Lost Leads"
        subtitle="Lost leads stay separate from the active pipeline so they are not called repeatedly."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void leadsQuery.refetch()}
              title="Refresh lost leads"
              aria-label="Refresh lost leads"
            >
              <RefreshCw
                className={leadsQuery.isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"}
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
            <Button variant="outline" size="sm" onClick={() => exportRows(rows)}>
              <Download className="h-4 w-4" />
              <span className="hidden sm:inline">Export</span>
            </Button>
          </>
        }
      />

      {leadsQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">Loading lost leads…</p>
      )}
      {leadsQuery.isError && (
        <p
          role="alert"
          className="mb-3 rounded-[12px] border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
        >
          Could not load lost leads from the workspace API.
        </p>
      )}

      <TabBar
        tabs={tabDefs.map((t) => `${t.label} (${t.count})`)}
        value={`${activeTab.label} (${activeTab.count})`}
        onChange={(value) => setTab(value.split(" (")[0] === activeTab.label ? activeTab.key : (tabDefs.find((t) => t.label === value.replace(/ \(\d+\)$/, ""))?.key ?? "All"))}
        className="mb-4"
      />

      <DataTablePro<LostRow>
        cols={visibleCols}
        rows={rows}
        getRowId={(r) => r.recordId}
        bulkActions={bulkActions}
        onRowClick={(r) => setOpenState({ id: r.recordId, tab: "Overview" })}
        label="lost leads"
        empty="No lost leads match your filters."
        toolbar={toolbar}
      />

      {followUpFor && (
        <FollowUpTaskDialog
          item={followUpFor}
          staffOptions={staffOptions}
          onClose={() => setFollowUpFor(null)}
          onCreate={async (input) => {
            await createTask.mutateAsync(input);
            toast.success(`Follow-up task created for ${followUpFor.name}`);
            setFollowUpFor(null);
          }}
        />
      )}

      {drawerItem && openState && (
        <LostLeadDrawer
          key={`${drawerItem.recordId}:${openState.tab}`}
          item={drawerItem}
          initialTab={openState.tab}
          onClose={() => setOpenState(null)}
          onOpenLead={(recordId) => openLead(recordId)}
          onReopen={() => void reopenLeads([drawerItem.recordId])}
          onAddFollowUp={() => setFollowUpFor(drawerItem)}
          onDelete={() => {
            setOpenState(null);
            askDelete([drawerItem.recordId], drawerItem.name);
          }}
          onSaved={() => void leadsQuery.refetch()}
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
/* Follow-up task dialog                                               */
/* ------------------------------------------------------------------ */

function FollowUpTaskDialog({
  item,
  staffOptions,
  onClose,
  onCreate,
}: {
  item: LostRow;
  staffOptions: string[];
  onClose: () => void;
  onCreate: (input: TaskInput) => Promise<void>;
}) {
  const [title, setTitle] = useState(`Follow up with ${item.name}`);
  const [when, setWhen] = useState(() => defaultDueInput(1, 10));
  const [type, setType] = useState("Sales follow-up");
  const [priority, setPriority] = useState<"Low" | "Normal" | "High" | "Urgent">("Normal");
  const [owner, setOwner] = useState(
    staffOptions.includes(item.assigned) ? item.assigned : (staffOptions[0] ?? "Unassigned"),
  );
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (title.trim().length < 2) {
      toast.error("Enter a follow-up title");
      return;
    }
    const parsed = new Date(when);
    if (Number.isNaN(parsed.getTime())) {
      toast.error("Choose a valid date and time");
      return;
    }
    setBusy(true);
    try {
      const input: TaskInput = {
        title: title.trim(),
        date: parsed.toISOString(),
        type,
        priority,
        notes:
          notes.trim() ||
          `Follow-up for lost lead ${item.name}${item.reason !== "Not specified" ? ` · Lost reason: ${item.reason}` : ""}`,
        contactPhone: item.phone,
        relatedModule: "leads",
        relatedRecordId: item.recordId,
      };
      if (owner && owner !== "Unassigned") input.owner = owner;
      await onCreate(input);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Add Follow-up Task</DialogTitle>
          <DialogDescription>
            Creates a task linked to {item.name}. The lead stays in Lost Leads until you re-open
            it.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-3">
          <label className="block space-y-1.5 text-sm">
            Title *
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block space-y-1.5 text-sm">
              Due date &amp; time *
              <Input
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
              />
            </label>
            <label className="block space-y-1.5 text-sm">
              Type
              <select
                className={SELECT_CLS}
                value={type}
                onChange={(e) => setType(e.target.value)}
              >
                {TASK_TYPES.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm">
              Priority
              <select
                className={SELECT_CLS}
                value={priority}
                onChange={(e) =>
                  setPriority(e.target.value as "Low" | "Normal" | "High" | "Urgent")
                }
              >
                {["Urgent", "High", "Normal", "Low"].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1.5 text-sm">
              Assigned To
              <select
                className={SELECT_CLS}
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
              >
                {(staffOptions.length > 0 ? staffOptions : ["Unassigned"]).map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1.5 text-sm">
            Notes
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="What should the follow-up cover?"
              className={TEXTAREA_CLS}
            />
          </label>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void submit()} disabled={busy}>
            {busy ? "Creating…" : "Create Follow-up"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ */
/* Lost lead drawer                                                    */
/* ------------------------------------------------------------------ */

type DrawerTab = "Overview" | "Notes" | "Activity" | "Lead";

function LostLeadDrawer({
  item,
  initialTab,
  onClose,
  onOpenLead,
  onReopen,
  onAddFollowUp,
  onDelete,
  onSaved,
}: {
  item: LostRow;
  initialTab: DrawerTab;
  onClose: () => void;
  onOpenLead: (recordId: string) => void;
  onReopen: () => void;
  onAddFollowUp: () => void;
  onDelete: () => void;
  onSaved: () => void;
}) {
  const updateLead = useUpdateRecord("leads");
  const addTimelineEvent = useAddTimelineEvent();
  const timelineQuery = useTimeline(item.recordId);
  const [tab, setTab] = useState<DrawerTab>(initialTab);
  const presets = useMemo(
    () =>
      item.reason !== "Not specified" && !LOST_REASONS.includes(item.reason)
        ? [...LOST_REASONS.slice(0, -1), item.reason, "Other"]
        : LOST_REASONS,
    [item.reason],
  );
  const [reason, setReason] = useState(
    item.reason === "Not specified" ? "Budget too high" : item.reason,
  );
  const [customReason, setCustomReason] = useState(
    LOST_REASONS.includes(item.reason) ? "" : item.reason,
  );
  const [notes, setNotes] = useState(item.notes);
  const [busy, setBusy] = useState(false);

  const saveDetails = async (nextStatus?: string) => {
    const finalReason = (reason === "Other" ? customReason.trim() : reason).trim();
    if (!finalReason) {
      toast.error("Enter or pick a lost reason");
      return;
    }
    setBusy(true);
    try {
      await updateLead.mutateAsync({
        id: item.recordId,
        input: {
          notes: notes.trim(),
          ...(nextStatus ? { status: nextStatus } : {}),
          extra: {
            ...item.record.extra,
            lostReason: finalReason,
          },
        },
      });
      try {
        await addTimelineEvent.mutateAsync({
          recordId: item.recordId,
          type: "note",
          body: `Lost reason: ${finalReason}${notes.trim() ? ` — ${notes.trim()}` : ""}`,
        });
      } catch {
        /* record is saved; timeline is best effort */
      }
      toast.success("Lost lead details saved");
      onSaved();
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const overviewItems: { label: string; value: ReactNode }[] = [
    { label: "Name", value: item.name },
    { label: "Reference", value: item.reference || "—" },
    { label: "Phone", value: item.phone || "—" },
    { label: "Email", value: item.email || "—" },
    { label: "Destination", value: item.dest || "—" },
    { label: "Travellers", value: item.pax > 0 ? `${item.pax} pax` : "—" },
    { label: "Budget", value: item.budget > 0 ? inr(item.budget) : "—" },
    { label: "Status", value: <StatusPill v={item.status} /> },
    { label: "Last Stage", value: <StatusPill v={item.stage} /> },
    { label: "Source", value: <Pill tone="blue">{item.source}</Pill> },
    {
      label: "Lost Reason",
      value:
        item.reason === "Not specified" ? (
          "Not logged"
        ) : (
          <Pill tone="red">{item.reason}</Pill>
        ),
    },
    { label: "Assigned To", value: item.assigned },
    { label: "Lost On", value: `${item.createdLabel} (${timeAgo(item.createdIso)})` },
  ];

  const leadItems: { label: string; value: ReactNode }[] = [
    { label: "Name", value: item.name },
    { label: "Reference", value: item.reference || "—" },
    { label: "Phone", value: item.phone || "—" },
    { label: "Email", value: item.email || "—" },
    { label: "Lead Status", value: <StatusPill v={item.status} /> },
    { label: "Stage", value: <Pill tone={toneFor(item.stage)}>{item.stage}</Pill> },
    { label: "Source", value: item.source },
    { label: "Destination", value: item.dest || "—" },
    { label: "Travellers", value: item.pax > 0 ? `${item.pax} pax` : "—" },
    { label: "Budget", value: item.budget > 0 ? inr(item.budget) : "—" },
    { label: "Owner", value: item.assigned },
  ];

  const activityItems: TimelineItem[] = useMemo(() => {
    const list: TimelineItem[] = [
      {
        title: "Lead marked as Lost",
        ...(item.reason !== "Not specified" ? { description: `Reason: ${item.reason}` } : {}),
        time: formatDateTime(item.createdIso),
        tone: "red",
      },
    ];
    if (item.notes) {
      list.push({ title: "Notes on record", description: item.notes, tone: "gray" });
    }
    for (const event of timelineQuery.data?.events ?? []) {
      list.push({
        title: activityLabel(event.type),
        ...(event.body ? { description: event.body } : {}),
        time: formatDateTime(event.createdAt),
        tone: activityTone(event.type),
      });
    }
    return list;
  }, [item, timelineQuery.data]);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-[720px]">
        <SheetHeader>
          <div className="flex items-start gap-3 pr-6">
            <Avatar name={item.name} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{item.name}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {item.phone || "No phone"}
                {item.dest ? ` · ${item.dest}` : ""}
                {item.source ? ` · ${item.source}` : ""}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
              <StatusPill v={item.status} />
              <Pill tone="red">{item.reason === "Not specified" ? "No reason" : item.reason}</Pill>
            </div>
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <WaCall phone={item.phone} name={item.name} />
          <Button
            size="sm"
            variant="outline"
            disabled={!item.phone.replace(/[^\d+]/g, "")}
            onClick={() => {
              const tel = item.phone.replace(/[^\d+]/g, "");
              if (tel) window.location.assign(`tel:${tel}`);
            }}
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </Button>
          <Button size="sm" onClick={onReopen}>
            <RotateCcw className="h-3.5 w-3.5" />
            Re-open as Lead
          </Button>
          <Button size="sm" variant="outline" onClick={onAddFollowUp}>
            <CalendarPlus className="h-3.5 w-3.5" />
            Add Follow-up
          </Button>
          <Button size="sm" variant="outline" onClick={() => onOpenLead(item.recordId)}>
            <Users className="h-3.5 w-3.5" />
            Lead details
          </Button>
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
          Lost on {item.createdLabel} · Assigned to {item.assigned} · Last stage {item.stage}
        </p>

        <div className="mt-4">
          <TabBar
            tabs={["Overview", "Notes", "Activity", "Lead"]}
            value={tab}
            onChange={(value) => {
              if (
                value === "Overview" ||
                value === "Notes" ||
                value === "Activity" ||
                value === "Lead"
              ) {
                setTab(value);
              }
            }}
          />
        </div>

        {tab === "Overview" && (
          <div className="space-y-4">
            <DescriptionList items={overviewItems} />
            <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Notes
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
                {item.notes || "No notes added for this lost lead."}
              </p>
            </div>
          </div>
        )}

        {tab === "Notes" && (
          <div className="space-y-4">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Lost reason
              </span>
              <select
                className={SELECT_CLS}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              >
                {presets.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            {reason === "Other" && (
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-muted-foreground">
                  Enter custom reason
                </span>
                <Input
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Why did the traveller drop off?"
                />
              </label>
            )}
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">Notes</span>
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="What happened, competitor offer, future travel plans…"
                className={TEXTAREA_CLS}
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => void saveDetails()}>
                {busy ? "Saving…" : "Save Details"}
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void saveDetails("New")}
              >
                Save &amp; Re-open as Lead
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Saving adds the lost reason to the lead record and its activity timeline.
            </p>
          </div>
        )}

        {tab === "Activity" && (
          <div className="space-y-3">
            {timelineQuery.isLoading && (
              <p className="text-xs text-muted-foreground">Loading activity…</p>
            )}
            <Timeline items={activityItems} />
          </div>
        )}

        {tab === "Lead" && (
          <div className="space-y-4">
            <DescriptionList items={leadItems} />
            <div className="flex flex-wrap items-center gap-2">
              <WaCall phone={item.phone} name={item.name} />
              <Button size="sm" onClick={() => onOpenLead(item.recordId)}>
                <Users className="h-3.5 w-3.5" />
                Open full lead details
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground">
              The full lead record keeps every quotation, follow-up, meeting and trip detail.
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

const TEXTAREA_CLS =
  "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const SELECT_CLS =
  "h-9 w-full rounded-[10px] border border-border/80 bg-card px-2.5 text-[13px] text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";
