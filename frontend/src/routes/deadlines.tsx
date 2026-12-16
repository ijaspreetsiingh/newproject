import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Download,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useStaffOptions } from "@/lib/staff";
import {
  useCreateRecord,
  useDeleteRecord,
  useAllModuleRecords,
  useUpdateRecord,
} from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";
import { extraString, formatDateTime } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import type { RecordDto } from "@/lib/api/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Card,
  DataTablePro,
  DescriptionList,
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

export const Route = createFileRoute("/deadlines")({
  head: () => meta("Deadline Management", "Track lead deadlines, reasons and reminders."),
  component: Deadlines,
});

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */

type DeadlineStatus = "Pending" | "Completed" | "Overdue" | "Cancelled";

type Deadline = {
  id: number;
  /** Backend record id */
  recordId?: string;
  lead: string;
  title: string;
  due: string;
  reason: string;
  status: DeadlineStatus;
  assigned: string;
  notes: string;
  created: string;
};

/* ------------------------------------------------------------------ */
/* Backend ↔ screen adapter                                            */
/* ------------------------------------------------------------------ */

function recordToDeadline(record: RecordDto): Deadline {
  const rawStatus = record.status;
  const status: DeadlineStatus =
    rawStatus === "Completed" || rawStatus === "Cancelled"
      ? rawStatus
      : computeStatus(extraString(record, "due", record.date?.slice(0, 16) ?? ""), rawStatus);
  return {
    id: parseInt(record.id.replace(/\D/g, "").slice(-8) || "0", 10) || Date.now(),
    recordId: record.id,
    lead: record.name,
    title: record.detail || record.name,
    due: extraString(record, "due", record.date?.slice(0, 16) ?? "—"),
    reason: record.source || extraString(record, "reason", "—"),
    status,
    assigned: record.owner || "Unassigned",
    notes: record.notes,
    created: record.createdAt?.slice(0, 10) ?? "—",
  };
}

function computeStatus(due: string, current: string): DeadlineStatus {
  if (current === "Completed" || current === "Cancelled") return current as DeadlineStatus;
  if (!due || due === "—") return "Pending";
  const dueDate = new Date(due.replace(" ", "T"));
  if (!Number.isFinite(dueDate.getTime())) return "Pending";
  return dueDate.getTime() < Date.now() ? "Overdue" : "Pending";
}

/* ------------------------------------------------------------------ */
/* Local reasons list (not backend-managed — stored in component)      */
/* ------------------------------------------------------------------ */

const DEFAULT_REASONS = [
  "Client requested",
  "No response",
  "Documents pending",
  "Appointment scheduled",
  "Invoice overdue",
  "Price change",
  "Cancelled by client",
];

function emptyDraft() {
  return {
    lead: "",
    title: "",
    due: "",
    reason: DEFAULT_REASONS[0] ?? "Client requested",
    assigned: "Unassigned",
    notes: "",
  };
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

function Deadlines() {
  const staffOptions = useStaffOptions();
  // A deadline never disappears because it sorted past the 500th row.
  const deadlinesQuery = useAllModuleRecords("deadlines");
  const createDeadline = useCreateRecord("deadlines");
  const updateDeadline = useUpdateRecord("deadlines");
  const deleteDeadline = useDeleteRecord("deadlines");

  const rows = useMemo<Deadline[]>(
    () => (deadlinesQuery.data?.items ?? []).map(recordToDeadline),
    [deadlinesQuery.data],
  );

  const [tab, setTab] = useState<"Deadlines" | "Reasons" | "Add Deadline">("Deadlines");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [reasonFilter, setReasonFilter] = useState("All reasons");
  const [selected, setSelected] = useState<Deadline | null>(null);
  const [draft, setDraft] = useState(emptyDraft());

  /* local reasons list (not persisted to backend — user-specific config) */
  const [reasons, setReasons] = useState<string[]>(DEFAULT_REASONS);
  const [creatingReason, setCreatingReason] = useState(false);
  const [newReason, setNewReason] = useState("");

  /* Live status re-computation */
  const liveRows = useMemo(
    () =>
      rows.map((d) => ({
        ...d,
        status: d.status === "Completed" || d.status === "Cancelled" ? d.status : computeStatus(d.due, d.status),
      })),
    [rows],
  );

  const filtered = useMemo(
    () =>
      liveRows.filter((d) => {
        if (statusFilter !== "All statuses" && d.status !== statusFilter) return false;
        if (reasonFilter !== "All reasons" && d.reason !== reasonFilter) return false;
        if (
          search &&
          !`${d.title} ${d.lead} ${d.reason} ${d.assigned}`
            .toLowerCase()
            .includes(search.toLowerCase())
        )
          return false;
        return true;
      }),
    [liveRows, statusFilter, reasonFilter, search],
  );

  const stats = useMemo(
    () => ({
      total: liveRows.length,
      pending: liveRows.filter((d) => d.status === "Pending").length,
      overdue: liveRows.filter((d) => d.status === "Overdue").length,
      completed: liveRows.filter((d) => d.status === "Completed").length,
    }),
    [liveRows],
  );

  /* ---- CRUD ---- */

  const saveDeadline = async () => {
    if (!draft.title.trim() || !draft.lead.trim() || !draft.due.trim()) {
      toast.error("Lead name, title and due date are required");
      return;
    }
    try {
      await createDeadline.mutateAsync({
        name: draft.lead.trim(),
        detail: draft.title.trim(),
        source: draft.reason,
        owner: draft.assigned,
        date: new Date(draft.due).toISOString(),
        status: "Pending",
        notes: draft.notes.trim(),
        extra: { due: draft.due, reason: draft.reason },
      });
      toast.success(`Deadline "${draft.title}" created`);
      setDraft(emptyDraft());
      setTab("Deadlines");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const markComplete = async (d: Deadline) => {
    if (!d.recordId) {
      toast.error("This deadline is not linked to a backend record");
      return;
    }
    try {
      await updateDeadline.mutateAsync({ id: d.recordId, input: { status: "Completed" } });
      toast.success("Deadline marked complete");
      if (selected?.recordId === d.recordId) setSelected({ ...d, status: "Completed" });
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const remove = async (d: Deadline) => {
    if (!d.recordId) {
      toast.error("This deadline is not linked to a backend record");
      return;
    }
    try {
      await deleteDeadline.mutateAsync(d.recordId);
      toast.success(`Deadline "${d.title}" deleted`);
      if (selected?.recordId === d.recordId) setSelected(null);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  /* ---- Table columns ---- */

  const cols: ProCol<Deadline>[] = [
    {
      key: "title",
      label: "Deadline",
      render: (d) => (
        <div>
          <p className="font-medium">{d.title}</p>
          <p className="text-xs text-muted-foreground">{d.lead}</p>
        </div>
      ),
      sortValue: (d) => d.title,
    },
    {
      key: "due",
      label: "Due",
      render: (d) => <span className="text-xs text-muted-foreground">{d.due}</span>,
      sortValue: (d) => d.due,
    },
    {
      key: "reason",
      label: "Reason",
      render: (d) => <Pill tone="blue">{d.reason}</Pill>,
      sortValue: (d) => d.reason,
    },
    {
      key: "status",
      label: "Status",
      render: (d) => <StatusPill v={d.status} />,
      sortValue: (d) => d.status,
    },
    {
      key: "assigned",
      label: "Assigned",
      render: (d) => <span className="text-xs">{d.assigned}</span>,
      sortValue: (d) => d.assigned,
    },
    {
      key: "actions",
      label: "Actions",
      render: (d) => (
        <div className="flex items-center gap-1">
          <Button
            size="sm"
            variant="ghost"
            disabled={d.status === "Completed" || updateDeadline.isPending}
            onClick={(e) => {
              e.stopPropagation();
              void markComplete(d);
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={deleteDeadline.isPending}
            onClick={(e) => {
              e.stopPropagation();
              void remove(d);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  /* ---- Render ---- */

  return (
    <div className="space-y-5">
      <PageHeader
        title="Deadline Management"
        subtitle={`${stats.total} deadlines · ${stats.pending} pending · ${stats.overdue} overdue · ${stats.completed} completed`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadCsv(
                  "deadlines.csv",
                  [
                    { key: "title", label: "Deadline" },
                    { key: "lead", label: "Lead" },
                    { key: "due", label: "Due" },
                    { key: "reason", label: "Reason" },
                    { key: "status", label: "Status" },
                    { key: "assigned", label: "Assigned To" },
                    { key: "notes", label: "Notes" },
                  ],
                  filtered,
                )
              }
            >
              <Download className="h-4 w-4" />
              Export
            </Button>
            <Button size="sm" onClick={() => setTab("Add Deadline")}>
              <Plus className="h-4 w-4" />
              Add Deadline
            </Button>
          </>
        }
      />

      {deadlinesQuery.isLoading && (
        <p className="text-sm text-muted-foreground">Loading deadlines from the backend…</p>
      )}
      {deadlinesQuery.isError && (
        <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load deadlines:{" "}
          {deadlinesQuery.error instanceof Error
            ? deadlinesQuery.error.message
            : "Please try again."}
        </p>
      )}

      <Stats>
        <Stat
          label="Total Deadlines"
          value={stats.total}
          sub="All"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Pending"
          value={stats.pending}
          sub="To do"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Overdue"
          value={stats.overdue}
          sub="Past due"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="red"
        />
        <Stat
          label="Completed"
          value={stats.completed}
          sub="Done"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
      </Stats>

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-4 py-3">
          <TabBar
            tabs={["Deadlines", "Reasons", "Add Deadline"]}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
            className="mb-0"
          />
        </div>
        {tab === "Deadlines" && (
          <div className="flex flex-wrap items-center gap-2 p-2.5">
            <SearchBox
              placeholder="Search deadline, lead, reason…"
              value={search}
              onChange={setSearch}
            />
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <NativeSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={["All statuses", "Pending", "Completed", "Overdue", "Cancelled"]}
                placeholder="Status"
              />
              <NativeSelect
                value={reasonFilter}
                onChange={setReasonFilter}
                options={["All reasons", ...reasons]}
                placeholder="Reason"
              />
            </div>
          </div>
        )}
      </div>

      {tab === "Deadlines" && (
        <DataTablePro<Deadline>
          cols={cols}
          rows={filtered}
          getRowId={(d) => d.id}
          selectable={false}
          onRowClick={(d) => setSelected(d)}
          label="deadlines"
          total={filtered.length}
          empty="No deadlines found. Click 'Add Deadline' to create one."
        />
      )}

      {tab === "Reasons" && (
        <Card
          title="Deadline Reasons"
          actions={
            <Button size="sm" onClick={() => setCreatingReason(true)}>
              <Plus className="h-4 w-4" />
              Add Reason
            </Button>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border/60 bg-muted/40 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Reason</th>
                  <th className="px-4 py-3 font-semibold">In Use</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reasons.map((r) => (
                  <tr key={r} className="border-t hover:bg-muted/40">
                    <td className="px-4 py-3 font-medium">{r}</td>
                    <td className="px-4 py-3">
                      {liveRows.filter((d) => d.reason === r).length} deadline(s)
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={liveRows.some((d) => d.reason === r)}
                        onClick={() => {
                          setReasons((prev) => prev.filter((x) => x !== r));
                          toast.success("Reason removed");
                        }}
                      >
                        Remove
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === "Add Deadline" && (
        <Card title="Add New Deadline">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Lead / Client *">
              <input
                className={inputCls}
                value={draft.lead}
                onChange={(e) => setDraft({ ...draft, lead: e.target.value })}
                placeholder="Client name"
              />
            </Field>
            <Field label="Title *">
              <input
                className={inputCls}
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="e.g. Share Manali itinerary"
              />
            </Field>
            <Field label="Due Date & Time *">
              <input
                type="datetime-local"
                className={inputCls}
                value={draft.due}
                onChange={(e) => setDraft({ ...draft, due: e.target.value })}
              />
            </Field>
            <Field label="Reason">
              <NativeSelect
                value={draft.reason}
                onChange={(v) => setDraft({ ...draft, reason: v })}
                options={reasons}
              />
            </Field>
            <Field label="Assigned To">
              <NativeSelect
                value={draft.assigned}
                onChange={(v) => setDraft({ ...draft, assigned: v })}
                options={staffOptions}
              />
            </Field>
            <Field label="Notes">
              <textarea
                className={inputCls + " min-h-[70px]"}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
              />
            </Field>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              variant="outline"
              onClick={() => {
                setTab("Deadlines");
                setDraft(emptyDraft());
              }}
            >
              Cancel
            </Button>
            <Button disabled={createDeadline.isPending} onClick={() => void saveDeadline()}>
              {createDeadline.isPending ? "Saving…" : "Create Deadline"}
            </Button>
          </div>
        </Card>
      )}

      {/* Add Reason dialog */}
      <Dialog open={creatingReason} onOpenChange={setCreatingReason}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Add Reason</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Field label="Reason Name">
              <input
                className={inputCls}
                value={newReason}
                onChange={(e) => setNewReason(e.target.value)}
                placeholder="e.g. Documents pending"
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCreatingReason(false);
                  setNewReason("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const trimmed = newReason.trim();
                  if (!trimmed) {
                    toast.error("Reason name required");
                    return;
                  }
                  if (reasons.includes(trimmed)) {
                    toast.error("This reason already exists");
                    return;
                  }
                  setReasons((prev) => [...prev, trimmed]);
                  toast.success("Reason added");
                  setCreatingReason(false);
                  setNewReason("");
                }}
              >
                Add
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Detail sheet */}
      <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <SheetContent className="w-full sm:max-w-[480px] overflow-y-auto">
          {selected && (
            <>
              <SheetHeader>
                <SheetTitle>{selected.title}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-3">
                <DescriptionList
                  items={[
                    { label: "Lead", value: selected.lead },
                    { label: "Due", value: selected.due },
                    { label: "Reason", value: selected.reason },
                    { label: "Status", value: <StatusPill v={selected.status} /> },
                    { label: "Assigned", value: selected.assigned },
                    { label: "Notes", value: selected.notes || "—" },
                    { label: "Created", value: selected.created },
                  ]}
                  cols={1}
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    disabled={selected.status === "Completed" || updateDeadline.isPending}
                    onClick={() => void markComplete(selected)}
                  >
                    Mark Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={deleteDeadline.isPending}
                    onClick={() => void remove(selected)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                       */
/* ------------------------------------------------------------------ */

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
