import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Columns3,
  Download,
  Filter,
  KanbanSquare,
  ListChecks,
  MessageCircle,
  Phone,
  Save,
  Sun,
  UserPlus,
  Settings2,
} from "lucide-react";
import { toast } from "sonner";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Avatar,
  Card,
  DataTablePro,
  DescriptionList,
  Empty,
  FilterBar,
  KanbanBoard,
  ModuleStatusSettings,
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
  Timeline,
  meta,
  toneFor,
  type KanbanCol,
  type ProCol,
  type TimelineItem,
  type Tone,
} from "@/components/crm/kit";
import { WaCall } from "@/routes/leads.index";
import { useStaffOptions } from "@/lib/staff";
import { useAllTasks, useCreateTask, useModuleRecords, useModuleStatuses, useUpdateTask } from "@/lib/api/hooks";
import { taskToFollowUp } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import { downloadCsv } from "@/lib/api/export";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export const Route = createFileRoute("/follow-ups")({
  head: () =>
    meta(
      "Follow Ups",
      "Work every overdue, due-today and upcoming follow up across your travel sales team.",
    ),
  component: FollowUps,
});

type FuType = "Call" | "WhatsApp" | "Meeting" | "Email";
const TYPES: FuType[] = ["Call", "WhatsApp", "Meeting", "Email"];
type FuPriority = "High" | "Medium" | "Low";
type FuState = "Overdue" | "Due Today" | "Upcoming" | "Completed";
type LogEntry = { time: string; text: string; tone: Tone };

type FollowUp = {
  id: number;
  taskId?: string;
  leadRecordId?: string | null;
  title: string;
  lead: string;
  phone: string;
  dest: string;
  due: string;
  dueIso: string;
  dueDay: number;
  time: string;
  assigned: string;
  type: FuType;
  priority: FuPriority;
  state: FuState;
  budget: number;
  pax: number;
  notes: string;
  outcome: string;
  log: LogEntry[];
};

export const CALL_OUTCOMES = [
  "Connected",
  "No Answer",
  "Busy",
  "Switch Off",
  "Wrong Number",
] as const;

const VIEW_OPTS = [
  { value: "table" as const, label: "Table", icon: <ListChecks className="h-3.5 w-3.5" /> },
  { value: "today" as const, label: "Today", icon: <Sun className="h-3.5 w-3.5" /> },
  { value: "kanban" as const, label: "Kanban", icon: <KanbanSquare className="h-3.5 w-3.5" /> },
];

function FollowUps() {
  const staffOptions = useStaffOptions();
  const tasksQuery = useAllTasks();
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const statusQuery = useModuleStatuses();
  const allModuleStatuses = statusQuery.data?.modules;
  const tasksModule = allModuleStatuses?.find((m) => m.id === "tasks");
  const taskStatuses = tasksModule?.statuses.length ? tasksModule.statuses : [];

  /* Kanban columns come from the configured task statuses (High / Medium / Low),
     so they show up in Status Settings too. */
  const kanbanColumns = useMemo<KanbanCol[]>(
    () =>
      taskStatuses.map((status) => ({
        key: status,
        title: `${status} Priority`,
        tone: toneFor(status),
      })),
    [taskStatuses],
  );

  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const leads = (leadsQuery.data?.items ?? []).map((l) => ({
    id: l.id,
    name: l.name,
    phone: l.phone,
  }));
  const [newClientId, setNewClientId] = useState<string | undefined>(undefined);
  const firstLead = leads.length > 0 ? leads[0] : null;
  const [newClientName, setNewClientName] = useState(firstLead ? firstLead.name : "");

  const items = useMemo<FollowUp[]>(
    () =>
      (tasksQuery.data?.items ?? []).map((task) => ({ ...taskToFollowUp(task), taskId: task.id })),
    [tasksQuery.data],
  );
  const [view, setView] = useState<"table" | "today" | "kanban">("table");
  const [tab, setTab] = useState("Overdue");
  const [q, setQ] = useState("");
  const [assignee, setAssignee] = useState("All assignees");
  const [priority, setPriority] = useState("All priorities");
  const [type, setType] = useState("All types");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 16));
  const [newType, setNewType] = useState<FuType>("Call");
  const [newPriority, setNewPriority] = useState<FuPriority>("Medium");
  const [newOwner, setNewOwner] = useState("");
  const [newPhone, setNewPhone] = useState(firstLead ? firstLead.phone : "");
  const [newNotes, setNewNotes] = useState("");

  const counts = useMemo(() => {
    const overdue = items.filter((r) => r.state === "Overdue").length;
    const today = items.filter((r) => r.state === "Due Today").length;
    const upcoming = items.filter((r) => r.state === "Upcoming").length;
    const done = items.filter((r) => r.state === "Completed").length;
    return { overdue, today, upcoming, done, all: items.length };
  }, [items]);

  const completionRate = items.length ? Math.round((counts.done / items.length) * 100) : 0;

  const tabCounts: { key: string; count: number }[] = [
    { key: "Overdue", count: counts.overdue },
    { key: "Due Today", count: counts.today },
    { key: "Upcoming", count: counts.upcoming },
    { key: "Completed", count: counts.done },
    { key: "All", count: counts.all },
  ];

  const rows = useMemo(() => {
    return items
      .filter((r) => (tab === "All" ? true : r.state === tab))
      .filter((r) => assignee === "All assignees" || r.assigned === assignee)
      .filter((r) => priority === "All priorities" || r.priority === priority)
      .filter((r) => type === "All types" || r.type === type)
      .filter((r) => (from ? r.dueIso.slice(0, 10) >= from : true))
      .filter((r) => (to ? r.dueIso.slice(0, 10) <= to : true))
      .filter((r) =>
        (r.title + r.lead + r.phone + r.assigned + r.dest).toLowerCase().includes(q.toLowerCase()),
      );
  }, [items, tab, assignee, priority, type, from, to, q]);

  const updateTasks = async (
    ids: (string | number)[],
    inputFor: (row: FollowUp) => {
      done?: boolean;
      outcome?: string;
      notes?: string;
      owner?: string;
      priority?: "Low" | "Normal" | "High" | "Urgent";
      date?: string;
    },
  ) => {
    const selected = items.filter((row) => ids.map(Number).includes(row.id) && row.taskId);
    if (!selected.length) throw new Error("Selected follow-ups are not saved in the workspace");
    await Promise.all(
      selected.map((row) => updateTask.mutateAsync({ id: row.taskId!, input: inputFor(row) })),
    );
  };

  const complete = async (ids: (string | number)[]) => {
    try {
      await updateTasks(ids, () => ({ done: true }));
      toast.success(`${ids.length} follow up${ids.length > 1 ? "s" : ""} marked complete`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const reassign = async (ids: (string | number)[], staff: string) => {
    try {
      await updateTasks(ids, () => ({ owner: staff }));
      toast.success(`Reassigned ${ids.length} follow up${ids.length > 1 ? "s" : ""} to ${staff}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const logOutcome = async (id: number, outcome: string, note: string) => {
    try {
      await updateTasks([id], (row) => ({ outcome, notes: note || row.notes }));
      toast.success(`Call outcome "${outcome}" logged`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const movePriority = async (id: string | number, toCol: string) => {
    const priority = toCol === "Medium" ? "Normal" : (toCol as "Low" | "High");
    try {
      await updateTasks([id], () => ({ priority }));
      toast.success(`Priority set to ${toCol}`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const exportRows = (ids: (string | number)[]) => {
    const selected = items.filter((row) => ids.map(Number).includes(row.id));
    downloadCsv(
      "follow-ups.csv",
      [
        { key: "title", label: "Follow-up" },
        { key: "lead", label: "Related record" },
        { key: "phone", label: "Phone" },
        { key: "dueIso", label: "Due at" },
        { key: "type", label: "Type" },
        { key: "priority", label: "Priority" },
        { key: "state", label: "State" },
        { key: "assigned", label: "Assigned to" },
        { key: "outcome", label: "Outcome" },
        { key: "notes", label: "Notes" },
      ],
      selected,
    );
    toast.success(`${selected.length} follow-up${selected.length === 1 ? "" : "s"} exported`);
  };

  const clearAll = () => {
    setQ("");
    setAssignee("All assignees");
    setPriority("All priorities");
    setType("All types");
    setFrom("");
    setTo("");
    toast("Filters cleared");
  };

  const bulkBar = (ids: (string | number)[], clear: () => void) => (
    <>
      <Button
        size="sm"
        onClick={() => {
          void complete(ids);
          clear();
        }}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        Complete
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant="outline">
            <UserPlus className="h-3.5 w-3.5" />
            Reassign
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="max-h-64 overflow-y-auto">
          <DropdownMenuLabel>Reassign to</DropdownMenuLabel>
          {staffOptions.map((s) => (
            <DropdownMenuItem
              key={s}
              onClick={() => {
                void reassign(ids, s);
                clear();
              }}
            >
              {s}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          void updateTasks(ids, (row) => {
            const due = new Date(row.dueIso);
            due.setDate(due.getDate() + 2);
            return { date: due.toISOString() };
          })
            .then(() =>
              toast.success(
                `Rescheduled ${ids.length} follow up${ids.length > 1 ? "s" : ""} by 2 days`,
              ),
            )
            .catch((error: unknown) => toast.error(errorMessage(error)));
          clear();
        }}
      >
        <CalendarClock className="h-3.5 w-3.5" />
        Reschedule
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={(event) => {
          const selected = items.filter((row) => ids.map(Number).includes(row.id));
          if (selected.length !== 1 || !selected[0]?.phone) {
            toast.error(
              "Open WhatsApp for one follow-up at a time so the recipient can be checked.",
            );
            return;
          }
          askWhatsApp({ phone: selected[0].phone }, event.currentTarget);
          clear();
        }}
      >
        <MessageCircle className="h-3.5 w-3.5" />
        Send WhatsApp
      </Button>
      <Button
        size="sm"
        variant="outline"
        onClick={() => {
          exportRows(ids);
          clear();
        }}
      >
        <Download className="h-3.5 w-3.5" />
        Export
      </Button>
    </>
  );

  const cols: ProCol<FollowUp>[] = [
    {
      key: "title",
      label: "Follow Up",
      render: (r) => (
        <div className="max-w-[220px]">
          <p className="truncate font-medium">{r.title}</p>
          <p className="truncate text-xs text-muted-foreground">
            {r.type} · {r.dest}
          </p>
        </div>
      ),
      sortValue: (r) => r.title,
    },
    {
      key: "lead",
      label: "Lead",
      render: (r) => (
        <div className="flex items-center gap-2">
          <Avatar name={r.lead} size={28} tone="violet" />
          <div className="min-w-0">
            <p className="truncate font-medium">{r.lead}</p>
            <p className="text-xs text-muted-foreground">{r.phone}</p>
          </div>
        </div>
      ),
      sortValue: (r) => r.lead,
    },
    {
      key: "due",
      label: "Due",
      render: (r) => (
        <div>
          <p className="text-sm">{r.due.split(", ")[0]}</p>
          <p className="text-xs text-muted-foreground">{r.time}</p>
        </div>
      ),
      sortValue: (r) => r.dueDay,
    },
    {
      key: "priority",
      label: "Priority",
      render: (r) => (
        <Pill tone={r.priority === "High" ? "red" : r.priority === "Medium" ? "orange" : "blue"}>
          {r.priority}
        </Pill>
      ),
      sortValue: (r) => r.priority,
    },
    {
      key: "type",
      label: "Type",
      render: (r) => <span className="text-xs text-muted-foreground">{r.type}</span>,
      sortValue: (r) => r.type,
    },
    {
      key: "assigned",
      label: "Assigned",
      render: (r) => <Pill tone="violet">{r.assigned}</Pill>,
      sortValue: (r) => r.assigned,
    },
    {
      key: "state",
      label: "Status",
      render: (r) => <StatusPill v={r.state} />,
      sortValue: (r) => r.state,
    },
    { key: "act", label: "Actions", hideable: false, render: (r) => <WaCall phone={r.phone} /> },
  ];

  const todayItems = useMemo(
    () => items.filter((r) => r.state === "Due Today").sort((a, b) => a.time.localeCompare(b.time)),
    [items],
  );

  const drawerItem = openId !== null ? (items.find((r) => r.id === openId) ?? null) : null;

  return (
    <div>
      <PageHeader
        title="Follow Ups Workbench"
        subtitle={`${items.length} follow ups · ${counts.overdue} overdue · ${counts.today} due today`}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setStatusOpen(true)}
            >
              <Settings2 className="h-4 w-4" />
              Status Settings
            </Button>
            <Button size="sm" variant="outline" onClick={clearAll}>
              <Filter className="h-4 w-4" />
              Filters
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <CalendarClock className="h-4 w-4" />
              New Follow Up
            </Button>
          </>
        }
      />
      {tasksQuery.isLoading && (
        <p className="mb-3 text-xs text-muted-foreground">
          Loading follow-ups saved in your workspace…
        </p>
      )}
      {tasksQuery.isError && (
        <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load follow-ups from the workspace API.
        </p>
      )}

      <Stats cols={4}>
        <Stat
          label="Overdue"
          value={counts.overdue}
          sub="Needs immediate action"
          icon={<AlertTriangle className="h-5 w-5" />}
          tone="red"
        />
        <Stat
          label="Due Today"
          value={counts.today}
          sub="23 Nov 2026"
          icon={<Clock className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Upcoming"
          value={counts.upcoming}
          sub="Next 7 days"
          icon={<CalendarClock className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Completed"
          value={counts.done}
          sub={`${completionRate}% completion rate`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
      </Stats>

      <div className="mb-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px] xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5">
            <TabBar
              tabs={tabCounts.map((t) => `${t.key} (${t.count})`)}
              value={`${tab} (${tabCounts.find((t) => t.key === tab)?.count ?? 0})`}
              onChange={(v) => setTab(v.split(" (")[0] ?? "All")}
              className="mb-0"
            />
            <SegmentedControl options={VIEW_OPTS} value={view} onChange={setView} />
          </div>
          <div className="flex flex-wrap items-center gap-2 p-2.5">
            <SearchBox placeholder="Search follow ups, leads, phone..." value={q} onChange={setQ} />
            <NativeSelect
              value={assignee}
              onChange={setAssignee}
              options={["All assignees", ...staffOptions]}
            />
            <NativeSelect
              value={priority}
              onChange={setPriority}
              options={["All priorities", "High", "Medium", "Low"]}
            />
            <NativeSelect value={type} onChange={setType} options={["All types", ...TYPES]} />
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
              <Button size="sm" variant="outline" onClick={clearAll}>
                Clear all
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  localStorage.setItem(
                    "crm:follow-ups:saved-view",
                    JSON.stringify({ q, assignee, priority, type, from, to, tab, view }),
                  );
                  toast.success("Follow-up view saved on this device");
                }}
              >
                <Save className="h-4 w-4" />
                Save view
              </Button>
            </div>
          </div>
        </div>

        <div className="rounded-[20px] border border-border/70 bg-card p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[13px] font-semibold tracking-[-0.01em]">Completion</p>
              <p className="text-[11.5px] text-muted-foreground">
                {counts.done} of {items.length} completed this cycle
              </p>
            </div>
            <Pill tone="green">{completionRate}%</Pill>
          </div>
          <Progress className="mt-3" value={counts.done} max={items.length} tone="green" />
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              { label: "Overdue", value: counts.overdue, tone: "text-destructive" },
              { label: "Due today", value: counts.today, tone: "text-warning" },
              { label: "Upcoming", value: counts.upcoming, tone: "text-primary" },
            ].map((cell) => (
              <div
                key={cell.label}
                className="rounded-[12px] border border-border/70 bg-muted/25 px-2 py-2.5"
              >
                <p
                  className={`text-[20px] font-semibold leading-none tracking-[-0.03em] ${cell.tone}`}
                >
                  {cell.value}
                </p>
                <p className="mt-1 text-[10.5px] text-muted-foreground">{cell.label}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {view === "table" && (
        <DataTablePro
          cols={cols}
          rows={rows}
          getRowId={(r) => r.id}
          bulkActions={bulkBar}
          onRowClick={(r) => setOpenId(r.id)}
          label="follow ups"
          empty="No follow ups match your filters"
          toolbar={
            <div className="flex items-center gap-2 border-b px-3 py-2 text-xs text-muted-foreground">
              <Columns3 className="h-3.5 w-3.5" />
              Column chooser, sorting and page size available in the table header
            </div>
          }
        />
      )}

      {view === "today" && (
        <Card title={`Today's Agenda — ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })} (${todayItems.length})`}>
          <div className="space-y-2">
            {todayItems.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3"
              >
                <span className="w-16 text-xs font-semibold text-muted-foreground">{r.time}</span>
                <Avatar name={r.lead} size={30} tone="violet" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{r.title}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {r.lead} · {r.phone} · {r.dest}
                  </p>
                </div>
                <Pill tone={r.priority === "High" ? "red" : "orange"}>{r.priority}</Pill>
                <WaCall phone={r.phone} />
                <Button size="sm" variant="outline" onClick={() => setOpenId(r.id)}>
                  Open
                </Button>
                <Button size="sm" onClick={() => complete([r.id])}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Done
                </Button>
              </div>
            ))}
            {todayItems.length === 0 && <Empty text="Nothing scheduled for today. Great job!" />}
          </div>
        </Card>
      )}

      {view === "kanban" && (
        <KanbanBoard
          columns={kanbanColumns}
          items={rows.filter((r) => r.state !== "Completed")}
          getColumn={(r) => {
            // Map stored priority back to display name for column matching
            const p = r.priority as string;
            if (p === "Normal") return "Medium";
            return p;
          }}
          getKey={(r) => r.id}
          onMove={movePriority}
          onCardClick={(r) => setOpenId(r.id)}
          renderCard={(r) => (
            <div>
              <div className="mb-1 flex items-start justify-between gap-2">
                <p className="text-sm font-medium leading-snug">{r.title}</p>
                <StatusPill v={r.state} />
              </div>
              <p className="text-xs text-muted-foreground">
                {r.lead} · {r.dest}
              </p>
              <div className="mt-2 flex items-center gap-2">
                <Pill tone="blue">{r.type}</Pill>
                <span className="text-[11px] text-muted-foreground">{r.due}</span>
              </div>
            </div>
          )}
        />
      )}

      {drawerItem && (
        <FollowUpDrawer
          key={drawerItem.id}
          item={drawerItem}
          onClose={() => setOpenId(null)}
          onComplete={() => {
            complete([drawerItem.id]);
            setOpenId(null);
          }}
          onLog={logOutcome}
        />
      )}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Follow Up</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Title
              <Input
                autoFocus
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
                placeholder="Call the traveller about the quotation"
              />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Client / Lead
              <NativeSelect
                value={newClientName}
                onChange={(v) => {
                  const picked = leads.find((l) => l.name === v);
                  if (picked) {
                    setNewClientId(picked.id);
                    setNewClientName(picked.name);
                    setNewPhone(picked.phone || "");
                  }
                }}
                options={leads.map((l) => l.name)}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Due date &amp; time
              <Input
                type="datetime-local"
                value={newDate}
                onChange={(event) => setNewDate(event.target.value)}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Type
              <NativeSelect
                value={newType}
                onChange={(value) => setNewType(value as FuType)}
                options={["Call", "WhatsApp", "Meeting", "Email"]}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Priority
              <NativeSelect
                value={newPriority}
                onChange={(value) => setNewPriority(value as FuPriority)}
                options={["Low", "Medium", "High"]}
              />
            </label>
            <label className="space-y-1.5 text-sm">
              Assigned to
              <NativeSelect value={newOwner} onChange={setNewOwner} options={["", ...staffOptions]} />
            </label>
            <label className="space-y-1.5 text-sm">
              Contact phone
              <Input value={newPhone} onChange={(event) => setNewPhone(event.target.value)} />
            </label>
            <label className="space-y-1.5 text-sm sm:col-span-2">
              Notes
              <Input value={newNotes} onChange={(event) => setNewNotes(event.target.value)} />
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={!newTitle.trim() || createTask.isPending}
              onClick={async () => {
                try {
                  const payload: {
                    title: string;
                    date: string;
                    type: string;
                    priority: "Low" | "Normal" | "High" | "Urgent";
                    owner?: string;
                    contactPhone?: string;
                    notes?: string;
                    relatedModule?: string;
                    relatedRecordId?: string;
                  } = {
                    title: newTitle.trim(),
                    date: new Date(newDate).toISOString(),
                    type: newType,
                    priority: newPriority === "Medium" ? "Normal" : newPriority as "Low" | "High",
                    ...(newOwner ? { owner: newOwner } : {}),
                    ...(newPhone ? { contactPhone: newPhone } : {}),
                    ...(newNotes ? { notes: newNotes } : {}),
                  };
                  if (newClientId) {
                    payload.relatedModule = "leads";
                    payload.relatedRecordId = newClientId;
                    payload.notes = (payload.notes ? payload.notes + " " : "") + `Client: ${newClientName}`;
                  }
                  await createTask.mutateAsync(payload);
                  setCreateOpen(false);
                  setNewTitle("");
                  setNewNotes("");
                  setNewClientId(undefined);
                  setNewClientName(firstLead ? firstLead.name : "");
                  setNewPhone(firstLead ? firstLead.phone : "");
                  toast.success("Follow-up saved");
                } catch (error) {
                  toast.error(errorMessage(error));
                }
              }}
            >
              Save Follow Up
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ModuleStatusSettings
        moduleId="tasks"
        title="Task statuses"
        open={statusOpen}
        onOpenChange={setStatusOpen}
      />
    </div>
  );
}

function FollowUpDrawer({
  item,
  onClose,
  onComplete,
  onLog,
}: {
  item: FollowUp;
  onClose: () => void;
  onComplete: () => void;
  onLog: (id: number, outcome: string, note: string) => void;
}) {
  const [tab, setTab] = useState("Overview");
  const [outcome, setOutcome] = useState<string>("Connected");
  const [note, setNote] = useState("");
  const timeline: TimelineItem[] = item.log.map((l) => ({
    title: l.text,
    time: l.time,
    tone: l.tone,
  }));

  return (
    <Sheet
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <SheetContent className="w-full overflow-y-auto sm:max-w-[700px]">
        <SheetHeader>
          <div className="flex items-center gap-3 pr-6">
            <Avatar name={item.lead} size={44} tone="violet" />
            <div className="min-w-0 flex-1">
              <SheetTitle className="truncate text-base">{item.title}</SheetTitle>
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                {item.lead} · {item.phone} · {item.dest}
              </p>
            </div>
            <StatusPill v={item.state} />
          </div>
        </SheetHeader>

        <div className="mt-3 flex flex-wrap gap-2">
          <WaCall phone={item.phone} />
          <Button
            size="sm"
            variant="outline"
            disabled={!item.phone.replace(/[^\d+]/g, "")}
            onClick={() => {
              const phone = item.phone.replace(/[^\d+]/g, "");
              if (phone) window.location.assign(`tel:${phone}`);
            }}
          >
            <Phone className="h-3.5 w-3.5" />
            Call
          </Button>
          <Button size="sm" onClick={onComplete}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            Mark Complete
          </Button>
        </div>

        <div className="mt-4">
          <TabBar
            tabs={["Overview", "Activity", "Call Outcome", "Lead"]}
            value={tab}
            onChange={setTab}
          />
        </div>

        {tab === "Overview" && (
          <div className="space-y-4">
            <DescriptionList
              items={[
                { label: "Follow Up ID", value: `#${item.id}` },
                { label: "Type", value: item.type },
                {
                  label: "Priority",
                  value: (
                    <Pill tone={item.priority === "High" ? "red" : "orange"}>{item.priority}</Pill>
                  ),
                },
                { label: "Due", value: item.due },
                { label: "Assigned To", value: item.assigned },
                { label: "Destination", value: item.dest },
                { label: "Travellers", value: `${item.pax} pax` },
                { label: "Budget", value: `₹${item.budget.toLocaleString("en-IN")}` },
                { label: "Last Outcome", value: item.outcome },
              ]}
            />
            <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Notes
              </p>
              <p className="mt-1 text-sm">{item.notes}</p>
            </div>
          </div>
        )}

        {tab === "Activity" && <Timeline items={timeline} />}

        {tab === "Call Outcome" && (
          <div className="space-y-4">
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Call Disposition
              </p>
              <div className="flex flex-wrap gap-2">
                {CALL_OUTCOMES.map((o) => (
                  <button
                    key={o}
                    onClick={() => setOutcome(o)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium ${outcome === o ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"}`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Call Notes
              </span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="What did the client say?"
                className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                Next Action Date &amp; Time
              </span>
              <input
                type="datetime-local"
                className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
              />
            </label>
            <Button
              className="w-full"
              onClick={() => {
                onLog(item.id, outcome, note);
                setNote("");
              }}
            >
              Log Outcome
            </Button>
          </div>
        )}

        {tab === "Lead" && (
          <div className="space-y-4">
            <DescriptionList
              items={[
                { label: "Lead Name", value: item.lead },
                { label: "Phone", value: item.phone },
                { label: "Destination", value: item.dest },
                { label: "Budget", value: `₹${item.budget.toLocaleString("en-IN")}` },
                { label: "Assigned To", value: item.assigned },
              ]}
            />
            {item.leadRecordId ? (
              <Button asChild size="sm" variant="outline">
                <Link to="/leads/$id" params={{ id: item.leadRecordId }}>
                  Open lead record
                </Link>
              </Button>
            ) : (
              <p className="text-xs text-muted-foreground">
                This follow up is not linked to a lead record.
              </p>
            )}
          </div>
        )}
      </SheetContent>

    </Sheet>
  );
}
