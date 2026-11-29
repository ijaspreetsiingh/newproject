import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Bookmark,
  CheckCircle2,
  ClipboardList,
  Download,
  ExternalLink,
  Plus,
  Search,
  StickyNote,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  useCreateTask,
  useDeleteTask,
  useModuleRecords,
  useTasks,
  useToggleTask,
  useUpdateTask,
} from "@/lib/api/hooks";
import { numericId } from "@/lib/api/adapters";
import type { TaskDto, TaskInput } from "@/lib/api/types";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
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

export const Route = createFileRoute("/tasks")({
  head: () => meta("Tasks & Notes", "To-do list, sticky notes and bookmarks for your team."),
  component: Tasks,
});

/* ------------------------------------------------------------------ */
/* Types & mock data                                                   */
/* ------------------------------------------------------------------ */

type TaskStatus = "Pending" | "In Progress" | "Completed" | "Overdue";
type TaskPriority = "High" | "Medium" | "Low";

type Task = {
  id: number;
  backendId?: string;
  title: string;
  description: string;
  due: string;
  priority: TaskPriority;
  status: TaskStatus;
  assignee: string;
  category: string;
  relatedModule?: string | undefined;
  relatedRecordId?: string | undefined;
  contactPhone?: string | undefined;
};

type NoteColor = "yellow" | "pink" | "blue" | "green" | "orange";

type StickyNote = {
  id: number;
  backendId?: string;
  title: string;
  content: string;
  color: NoteColor;
  author: string;
  pinned: boolean;
  created: string;
};

type Bookmark = {
  id: number;
  backendId?: string;
  title: string;
  url: string;
  category: string;
  notes: string;
  created: string;
};

const TASKS: Task[] = [
  {
    id: 1,
    title: "Call Tushar for Manali confirmation",
    description: "Final price negotiation",
    due: "2026-11-24",
    priority: "High",
    status: "Pending",
    assignee: "BD Admin 3",
    category: "Follow-up",
  },
  {
    id: 2,
    title: "Send Goa quotation to Rahul",
    description: "4N/5D honeymoon package",
    due: "2026-11-23",
    priority: "High",
    status: "In Progress",
    assignee: "Rahul Sharma",
    category: "Quotation",
  },
  {
    id: 3,
    title: "Collect passport copies - Dubai group",
    description: "5 passports pending",
    due: "2026-11-25",
    priority: "Medium",
    status: "Pending",
    assignee: "Priya Verma",
    category: "Documents",
  },
  {
    id: 4,
    title: "Update Acme travel policy",
    description: "Economy class rule change",
    due: "2026-11-20",
    priority: "Medium",
    status: "Overdue",
    assignee: "BD Admin 3",
    category: "Admin",
  },
  {
    id: 5,
    title: "Review Kashmir group itinerary",
    description: "15 pax final check",
    due: "2026-11-26",
    priority: "Low",
    status: "Pending",
    assignee: "Amit Kumar",
    category: "Operations",
  },
  {
    id: 6,
    title: "Send birthday wishes - November clients",
    description: "12 clients",
    due: "2026-11-30",
    priority: "Low",
    status: "Completed",
    assignee: "BD Admin 3",
    category: "Marketing",
  },
];

const NOTES: StickyNote[] = [
  {
    id: 1,
    title: "Manali peak season",
    content: "Hotel rates increase 20% after 10 Dec. Book early.",
    color: "yellow",
    author: "BD Admin 3",
    pinned: true,
    created: "2026-11-20",
  },
  {
    id: 2,
    title: "Acme Corp contact",
    content: "Rahul prefers email over WhatsApp. GST invoice monthly.",
    color: "blue",
    author: "Rahul Sharma",
    pinned: false,
    created: "2026-11-18",
  },
  {
    id: 3,
    title: "Dubai visa",
    content: "Processing 4-6 working days. Need passport + bank statement.",
    color: "pink",
    author: "Priya Verma",
    pinned: true,
    created: "2026-11-15",
  },
  {
    id: 4,
    title: "Kashmir group",
    content: "Minimum 15 pax. Tempo traveller needed.",
    color: "green",
    author: "Amit Kumar",
    pinned: false,
    created: "2026-11-12",
  },
  {
    id: 5,
    title: "Reminder",
    content: "Review outstanding invoices every Friday.",
    color: "orange",
    author: "BD Admin 3",
    pinned: false,
    created: "2026-11-10",
  },
];

const BOOKMARKS: Bookmark[] = [
  {
    id: 1,
    title: "travl.js CRM Docs",
    url: "https://docs.trevion.com",
    category: "Documentation",
    notes: "Internal CRM documentation",
    created: "2026-11-01",
  },
  {
    id: 2,
    title: "GST Portal",
    url: "https://gst.gov.in",
    category: "Finance",
    notes: "GST filing and verification",
    created: "2026-10-28",
  },
  {
    id: 3,
    title: "WhatsApp Business API",
    url: "https://business.whatsapp.com",
    category: "Integration",
    notes: "WhatsApp API docs",
    created: "2026-10-25",
  },
  {
    id: 4,
    title: "Amadeus Flight API",
    url: "https://developers.amadeus.com",
    category: "Integration",
    notes: "Flight search API",
    created: "2026-10-20",
  },
  {
    id: 5,
    title: "Hotelbeds",
    url: "https://developer.hotelbeds.com",
    category: "Integration",
    notes: "Hotel inventory API",
    created: "2026-10-18",
  },
];

const NOTE_COLORS: Record<NoteColor, string> = {
  yellow: "bg-yellow-100 border-yellow-300",
  pink: "bg-pink-100 border-pink-300",
  blue: "bg-blue-100 border-blue-300",
  green: "bg-green-100 border-green-300",
  orange: "bg-orange-100 border-orange-300",
};

function emptyTask(): Task {
  return {
    id: 0,
    title: "",
    description: "",
    due: "",
    priority: "Medium",
    status: "Pending",
    assignee: "BD Admin 3",
    category: "Follow-up",
  };
}

function apiTaskToTask(task: TaskDto): Task {
  const status: TaskStatus = task.done
    ? "Completed"
    : task.state === "Overdue"
      ? "Overdue"
      : task.state === "Due Today"
        ? "In Progress"
        : "Pending";
  const priority: TaskPriority =
    task.priority === "High" || task.priority === "Urgent"
      ? "High"
      : task.priority === "Low"
        ? "Low"
        : "Medium";
  return {
    id: numericId(task.id),
    backendId: task.id,
    title: task.title,
    description: task.notes,
    due: task.date.slice(0, 10),
    priority,
    status,
    assignee: task.owner || "Unassigned",
    category: task.type || "Task",
    ...(task.relatedModule ? { relatedModule: task.relatedModule } : {}),
    ...(task.relatedRecordId ? { relatedRecordId: task.relatedRecordId } : {}),
    ...(task.contactPhone ? { contactPhone: task.contactPhone } : {}),
  };
}

function taskToApiInput(task: Task): TaskInput {
  const input: TaskInput = {
    title: task.title,
    date: task.due || new Date().toISOString().slice(0, 10),
    type: task.category,
    notes: task.description,
    priority: task.priority === "Medium" ? "Normal" : task.priority,
  };
  if (task.assignee && task.assignee !== "Unassigned") input.owner = task.assignee;
  if (task.status === "Completed") input.done = true;
  if (task.relatedModule) input.relatedModule = task.relatedModule;
  if (task.relatedRecordId) input.relatedRecordId = task.relatedRecordId;
  if (task.contactPhone) input.contactPhone = task.contactPhone;
  return input;
}

/* ------------------------------------------------------------------ */
/* Component                                                           */
/* ------------------------------------------------------------------ */

function Tasks() {
  const tasksQuery = useTasks({ pageSize: 500 });
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const leadById = new Map(
    (leadsQuery.data?.items ?? []).map((lead) => [lead.id, lead] as const),
  );
  const linkedLeadFor = (task: Task) =>
    task.relatedModule === "leads" && task.relatedRecordId
      ? leadById.get(task.relatedRecordId)
      : undefined;
  const createTaskMutation = useCreateTask();
  const updateTaskMutation = useUpdateTask();
  const toggleTaskMutation = useToggleTask();
  const deleteTaskMutation = useDeleteTask();
  const [tab, setTab] = useState<"To-Do" | "Sticky Notes" | "Bookmarks">("To-Do");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [priorityFilter, setPriorityFilter] = useState("All priorities");
  const [localTasks, setTasks] = useState<Task[]>([]);
  const allApiTasks = (tasksQuery.data?.items ?? []).map(apiTaskToTask);
  const tasks = tasksQuery.isSuccess
    ? allApiTasks.filter((task) => !["Sticky Note", "Bookmark"].includes(task.category))
    : localTasks;
  const parseMeta = (value: string) => {
    try {
      return JSON.parse(value) as Record<string, string | boolean>;
    } catch {
      return {};
    }
  };
  const notes: StickyNote[] = (tasksQuery.data?.items ?? [])
    .filter((task) => task.type === "Sticky Note")
    .map((task) => {
      const meta = parseMeta(task.notes);
      return {
        id: numericId(task.id),
        backendId: task.id,
        title: task.title,
        content: String(meta["content"] ?? ""),
        color: (meta["color"] ?? "yellow") as NoteColor,
        author: task.owner || "—",
        pinned: meta["pinned"] === true,
        created: task.createdAt.slice(0, 10),
      };
    });
  const bookmarks: Bookmark[] = (tasksQuery.data?.items ?? [])
    .filter((task) => task.type === "Bookmark")
    .map((task) => {
      const meta = parseMeta(task.notes);
      return {
        id: numericId(task.id),
        backendId: task.id,
        title: task.title,
        url: String(meta["url"] ?? ""),
        category: String(meta["category"] ?? "General"),
        notes: String(meta["notes"] ?? ""),
        created: task.createdAt.slice(0, 10),
      };
    });
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [creatingTask, setCreatingTask] = useState(false);
  const [draftTask, setDraftTask] = useState<Task>(emptyTask());
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [creatingNote, setCreatingNote] = useState(false);
  const [draftNote, setDraftNote] = useState<StickyNote>({
    id: 0,
    title: "",
    content: "",
    color: "yellow",
    author: "BD Admin 3",
    pinned: false,
    created: new Date().toISOString().slice(0, 10),
  });
  const [creatingBookmark, setCreatingBookmark] = useState(false);
  const [draftBookmark, setDraftBookmark] = useState<Bookmark>({
    id: 0,
    title: "",
    url: "",
    category: "General",
    notes: "",
    created: new Date().toISOString().slice(0, 10),
  });

  const filteredTasks = tasks.filter((t) => {
    if (statusFilter !== "All statuses" && t.status !== statusFilter) return false;
    if (priorityFilter !== "All priorities" && t.priority !== priorityFilter) return false;
    if (
      search &&
      !`${t.title} ${t.description} ${t.assignee} ${t.category}`
        .toLowerCase()
        .includes(search.toLowerCase())
    )
      return false;
    return true;
  });

  const stats = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "Pending").length,
    overdue: tasks.filter((t) => t.status === "Overdue").length,
    completed: tasks.filter((t) => t.status === "Completed").length,
  };

  const saveTask = async () => {
    if (!draftTask.title.trim()) {
      toast.error("Title is required");
      return;
    }
    try {
      if (editingTask?.backendId)
        await updateTaskMutation.mutateAsync({
          id: editingTask.backendId,
          input: taskToApiInput(draftTask),
        });
      else await createTaskMutation.mutateAsync(taskToApiInput(draftTask));
      toast.success(`Task "${draftTask.title}" ${editingTask ? "updated" : "created"}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save task");
      return;
    }
    setCreatingTask(false);
    setEditingTask(null);
    setDraftTask(emptyTask());
  };

  const toggleComplete = async (t: Task) => {
    if (t.backendId) {
      try {
        await toggleTaskMutation.mutateAsync(t.backendId);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not update task");
        return;
      }
    }
    toast.success(t.status === "Completed" ? "Reopened" : "Marked complete");
  };

  const removeTask = async (t: Task) => {
    if (t.backendId) {
      try {
        await deleteTaskMutation.mutateAsync(t.backendId);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not delete task");
        return;
      }
    }
    setTasks((prev) => prev.filter((r) => r.id !== t.id));
    if (selectedTask?.id === t.id) setSelectedTask(null);
    toast.success(`Task "${t.title}" deleted`);
  };

  const cols: ProCol<Task>[] = [
    {
      key: "title",
      label: "Task",
      render: (t) => (
        <div>
          <p className="font-medium">{t.title}</p>
          <p className="text-xs text-muted-foreground">{t.description}</p>
        </div>
      ),
      sortValue: (t) => t.title,
    },
    {
      key: "priority",
      label: "Priority",
      render: (t) => <StatusPill v={t.priority} />,
      sortValue: (t) => t.priority,
    },
    {
      key: "status",
      label: "Status",
      render: (t) => <StatusPill v={t.status} />,
      sortValue: (t) => t.status,
    },
    {
      key: "due",
      label: "Due",
      render: (t) => <span className="text-xs text-muted-foreground">{t.due}</span>,
      sortValue: (t) => t.due,
    },
    {
      key: "assignee",
      label: "Assignee",
      render: (t) => <span className="text-xs">{t.assignee}</span>,
      sortValue: (t) => t.assignee,
    },
    {
      key: "linked",
      label: "Linked lead",
      render: (t) => {
        const lead = linkedLeadFor(t);
        if (lead) {
          return (
            <div>
              <a href={`/leads/${lead.id}`} className="font-medium text-primary hover:underline">
                {lead.name}
              </a>
              <p className="text-xs text-muted-foreground">{lead.phone || t.contactPhone || "—"}</p>
            </div>
          );
        }
        return <span className="text-xs text-muted-foreground">{t.contactPhone || "Not linked"}</span>;
      },
      sortValue: (t) => linkedLeadFor(t)?.name ?? "",
    },
    {
      key: "category",
      label: "Type",
      render: (t) => <Pill tone="blue">{t.category}</Pill>,
      sortValue: (t) => t.category,
    },
    {
      key: "actions",
      label: "Actions",
      render: (t) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" onClick={() => toggleComplete(t)}>
            <CheckCircle2 className="h-3.5 w-3.5" />
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setEditingTask(t);
              setDraftTask({ ...t });
              setCreatingTask(true);
            }}
          >
            <ClipboardList className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant="ghost" onClick={() => removeTask(t)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks & Notes"
        subtitle={`${tasks.length} tasks · ${stats.pending} pending · ${stats.overdue} overdue · ${notes.length} notes · ${bookmarks.length} bookmarks`}
        actions={
          <>
            {tab === "To-Do" && (
              <Button
                size="sm"
                onClick={() => {
                  setEditingTask(null);
                  setDraftTask(emptyTask());
                  setCreatingTask(true);
                }}
              >
                <Plus className="h-4 w-4" />
                New Task
              </Button>
            )}
            {tab === "Sticky Notes" && (
              <Button size="sm" onClick={() => setCreatingNote(true)}>
                <Plus className="h-4 w-4" />
                New Note
              </Button>
            )}
            {tab === "Bookmarks" && (
              <Button size="sm" onClick={() => setCreatingBookmark(true)}>
                <Plus className="h-4 w-4" />
                New Bookmark
              </Button>
            )}
          </>
        }
      />

      <Stats>
        <Stat
          label="Total Tasks"
          value={stats.total}
          sub="All tasks"
          icon={<ClipboardList className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Pending"
          value={stats.pending}
          sub="To do"
          icon={<ClipboardList className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Overdue"
          value={stats.overdue}
          sub="Past due"
          icon={<ClipboardList className="h-5 w-5" />}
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
      {tasksQuery.isLoading && (
        <p className="text-sm text-muted-foreground">Loading tasks from the backend…</p>
      )}
      {tasksQuery.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not load tasks:{" "}
          {tasksQuery.error instanceof Error ? tasksQuery.error.message : "Please try again."}
        </p>
      )}

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-4 py-3">
          <TabBar
            tabs={["To-Do", "Sticky Notes", "Bookmarks"]}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
            className="mb-0"
          />
        </div>
        {tab === "To-Do" && (
          <div className="flex flex-wrap items-center gap-2 p-2.5">
            <SearchBox placeholder="Search tasks…" value={search} onChange={setSearch} />
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <NativeSelect
                value={statusFilter}
                onChange={setStatusFilter}
                options={["All statuses", "Pending", "In Progress", "Completed", "Overdue"]}
                placeholder="Status"
              />
              <NativeSelect
                value={priorityFilter}
                onChange={setPriorityFilter}
                options={["All priorities", "High", "Medium", "Low"]}
                placeholder="Priority"
              />
            </div>
          </div>
        )}
      </div>

      {tab === "To-Do" && (
        <DataTablePro<Task>
          cols={cols}
          rows={filteredTasks}
          getRowId={(t) => t.id}
          onRowClick={(t) => setSelectedTask(t)}
          label="tasks"
          total={filteredTasks.length}
          empty="No tasks found."
        />
      )}

      {tab === "Sticky Notes" && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((n) => (
            <div
              key={n.id}
              className={`rounded-[16px] border border-border/70 bg-muted/25 p-4 shadow-card ${NOTE_COLORS[n.color]}`}
            >
              <div className="mb-2 flex items-start justify-between gap-2">
                <p className="font-semibold text-foreground">{n.title}</p>
                {n.pinned && <Pill tone="orange">Pinned</Pill>}
              </div>
              <p className="text-sm text-foreground/80">{n.content}</p>
              <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                <span>{n.author}</span>
                <span>{n.created}</span>
              </div>
              <div className="mt-2 flex gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (n.backendId)
                      updateTaskMutation.mutate(
                        {
                          id: n.backendId,
                          input: {
                            notes: JSON.stringify({
                              content: n.content,
                              color: n.color,
                              pinned: !n.pinned,
                            }),
                          },
                        },
                        {
                          onSuccess: () => toast.success(n.pinned ? "Unpinned" : "Pinned"),
                          onError: (e) =>
                            toast.error(e instanceof Error ? e.message : "Could not update note"),
                        },
                      );
                  }}
                >
                  Pin
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    if (n.backendId)
                      deleteTaskMutation.mutate(n.backendId, {
                        onSuccess: () => toast.success("Note deleted"),
                        onError: (e) =>
                          toast.error(e instanceof Error ? e.message : "Could not delete note"),
                      });
                  }}
                >
                  Delete
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "Bookmarks" && (
        <Card title="Bookmarks & External Links">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-border/60 bg-muted/40 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Title</th>
                  <th className="px-4 py-3 font-semibold">URL</th>
                  <th className="px-4 py-3 font-semibold">Category</th>
                  <th className="px-4 py-3 font-semibold">Notes</th>
                  <th className="px-4 py-3 font-semibold">Created</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookmarks.map((b) => (
                  <tr key={b.id} className="border-t hover:bg-muted/40">
                    <td className="px-4 py-3 font-medium">{b.title}</td>
                    <td className="px-4 py-3">
                      <a
                        href={b.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary hover:underline"
                      >
                        {b.url}
                      </a>
                    </td>
                    <td className="px-4 py-3">
                      <Pill tone="blue">{b.category}</Pill>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{b.notes}</td>
                    <td className="px-4 py-3 text-muted-foreground">{b.created}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => window.open(b.url, "_blank")}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (b.backendId)
                              deleteTaskMutation.mutate(b.backendId, {
                                onSuccess: () => toast.success("Bookmark deleted"),
                                onError: (e) =>
                                  toast.error(
                                    e instanceof Error ? e.message : "Could not delete bookmark",
                                  ),
                              });
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Task create/edit sheet */}
      <Sheet open={creatingTask} onOpenChange={setCreatingTask}>
        <SheetContent className="w-full sm:max-w-[520px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{editingTask ? `Edit Task — ${editingTask.title}` : "New Task"}</SheetTitle>
          </SheetHeader>
          <div className="mt-4 space-y-4">
            <Field label="Title *">
              <input
                className={inputCls}
                value={draftTask.title}
                onChange={(e) => setDraftTask({ ...draftTask, title: e.target.value })}
                placeholder="Task title"
              />
            </Field>
            <Field label="Description">
              <textarea
                className={inputCls + " min-h-[70px]"}
                value={draftTask.description}
                onChange={(e) => setDraftTask({ ...draftTask, description: e.target.value })}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Due Date">
                <input
                  type="date"
                  className={inputCls}
                  value={draftTask.due}
                  onChange={(e) => setDraftTask({ ...draftTask, due: e.target.value })}
                />
              </Field>
              <Field label="Priority">
                <NativeSelect
                  value={draftTask.priority}
                  onChange={(v) => setDraftTask({ ...draftTask, priority: v as TaskPriority })}
                  options={["High", "Medium", "Low"]}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status">
                <NativeSelect
                  value={draftTask.status}
                  onChange={(v) => setDraftTask({ ...draftTask, status: v as TaskStatus })}
                  options={["Pending", "In Progress", "Completed", "Overdue"]}
                />
              </Field>
              <Field label="Assignee">
                <NativeSelect
                  value={draftTask.assignee}
                  onChange={(v) => setDraftTask({ ...draftTask, assignee: v })}
                  options={["BD Admin 3", "Rahul Sharma", "Priya Verma", "Amit Kumar"]}
                />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Task type">
                <NativeSelect
                  value={draftTask.category}
                  onChange={(v) => setDraftTask({ ...draftTask, category: v })}
                  options={["Follow-up", "Call", "Quotation", "Invoice", "Documents", "Meeting", "Other"]}
                />
              </Field>
              <Field label="Linked lead">
                <select
                  className={inputCls}
                  value={draftTask.relatedRecordId ?? ""}
                  onChange={(event) => {
                    const lead = (leadsQuery.data?.items ?? []).find(
                      (item) => item.id === event.target.value,
                    );
                    setDraftTask({
                      ...draftTask,
                      relatedModule: lead ? "leads" : undefined,
                      relatedRecordId: lead?.id,
                      contactPhone: lead?.phone,
                    });
                  }}
                >
                  <option value="">Not linked to a lead</option>
                  {(leadsQuery.data?.items ?? []).map((lead) => (
                    <option key={lead.id} value={lead.id}>
                      {lead.name} — {lead.phone}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setCreatingTask(false);
                  setEditingTask(null);
                }}
              >
                Cancel
              </Button>
              <Button onClick={saveTask}>{editingTask ? "Save Changes" : "Create Task"}</Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Note create dialog */}
      <Dialog open={creatingNote} onOpenChange={setCreatingNote}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>New Sticky Note</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Field label="Title">
              <input
                className={inputCls}
                value={draftNote.title}
                onChange={(e) => setDraftNote({ ...draftNote, title: e.target.value })}
              />
            </Field>
            <Field label="Content">
              <textarea
                className={inputCls + " min-h-[100px]"}
                value={draftNote.content}
                onChange={(e) => setDraftNote({ ...draftNote, content: e.target.value })}
              />
            </Field>
            <Field label="Color">
              <NativeSelect
                value={draftNote.color}
                onChange={(v) => setDraftNote({ ...draftNote, color: v as NoteColor })}
                options={["yellow", "pink", "blue", "green", "orange"]}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreatingNote(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!draftNote.title.trim()) {
                    toast.error("Title required");
                    return;
                  }
                  createTaskMutation.mutate(
                    {
                      title: draftNote.title.trim(),
                      type: "Sticky Note",
                      date: new Date().toISOString().slice(0, 10),
                      priority: "Low",
                      notes: JSON.stringify({
                        content: draftNote.content,
                        color: draftNote.color,
                        pinned: draftNote.pinned,
                      }),
                    },
                    {
                      onSuccess: () => {
                        toast.success("Note created");
                        setCreatingNote(false);
                        setDraftNote({
                          id: 0,
                          title: "",
                          content: "",
                          color: "yellow",
                          author: "",
                          pinned: false,
                          created: new Date().toISOString().slice(0, 10),
                        });
                      },
                      onError: (e) =>
                        toast.error(e instanceof Error ? e.message : "Could not create note"),
                    },
                  );
                }}
              >
                Create
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Bookmark create dialog */}
      <Dialog open={creatingBookmark} onOpenChange={setCreatingBookmark}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>New Bookmark</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Field label="Title">
              <input
                className={inputCls}
                value={draftBookmark.title}
                onChange={(e) => setDraftBookmark({ ...draftBookmark, title: e.target.value })}
              />
            </Field>
            <Field label="URL">
              <input
                className={inputCls}
                value={draftBookmark.url}
                onChange={(e) => setDraftBookmark({ ...draftBookmark, url: e.target.value })}
                placeholder="https://…"
              />
            </Field>
            <Field label="Category">
              <input
                className={inputCls}
                value={draftBookmark.category}
                onChange={(e) => setDraftBookmark({ ...draftBookmark, category: e.target.value })}
              />
            </Field>
            <Field label="Notes">
              <textarea
                className={inputCls + " min-h-[70px]"}
                value={draftBookmark.notes}
                onChange={(e) => setDraftBookmark({ ...draftBookmark, notes: e.target.value })}
              />
            </Field>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCreatingBookmark(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!draftBookmark.title.trim() || !draftBookmark.url.trim()) {
                    toast.error("Title and URL required");
                    return;
                  }
                  createTaskMutation.mutate(
                    {
                      title: draftBookmark.title.trim(),
                      type: "Bookmark",
                      date: new Date().toISOString().slice(0, 10),
                      priority: "Low",
                      notes: JSON.stringify({
                        url: draftBookmark.url,
                        category: draftBookmark.category,
                        notes: draftBookmark.notes,
                      }),
                    },
                    {
                      onSuccess: () => {
                        toast.success("Bookmark added");
                        setCreatingBookmark(false);
                        setDraftBookmark({
                          id: 0,
                          title: "",
                          url: "",
                          category: "General",
                          notes: "",
                          created: new Date().toISOString().slice(0, 10),
                        });
                      },
                      onError: (e) =>
                        toast.error(e instanceof Error ? e.message : "Could not create bookmark"),
                    },
                  );
                }}
              >
                Add
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Task detail sheet */}
      <Sheet open={!!selectedTask} onOpenChange={(o) => !o && setSelectedTask(null)}>
        <SheetContent className="w-full sm:max-w-[480px] overflow-y-auto">
          {selectedTask && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedTask.title}</SheetTitle>
              </SheetHeader>
              <div className="mt-4 space-y-3">
                <div className="rounded-[12px] border border-border/70 bg-muted/25 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    What this task is for
                  </p>
                  <p className="mt-1 text-sm font-medium">{selectedTask.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {selectedTask.category} · {selectedTask.description || "No notes added"}
                  </p>
                  {(() => {
                    const lead = linkedLeadFor(selectedTask);
                    if (!lead) return null;
                    return (
                      <a
                        href={`/leads/${lead.id}`}
                        className="mt-2 inline-flex text-sm font-medium text-primary hover:underline"
                      >
                        Open {lead.name}'s lead details
                      </a>
                    );
                  })()}
                </div>
                <DescriptionList
                  items={[
                    { label: "Linked lead", value: linkedLeadFor(selectedTask)?.name ?? "Not linked" },
                    { label: "Contact number", value: linkedLeadFor(selectedTask)?.phone || selectedTask.contactPhone || "—" },
                    { label: "Type", value: selectedTask.category },
                    { label: "Due", value: selectedTask.due },
                    { label: "Priority", value: selectedTask.priority },
                    { label: "Status", value: selectedTask.status },
                    { label: "Assignee", value: selectedTask.assignee },
                  ]}
                  cols={1}
                />
                <div className="flex gap-2">
                  <Button size="sm" onClick={() => toggleComplete(selectedTask)}>
                    {selectedTask.status === "Completed" ? "Reopen" : "Mark Complete"}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setEditingTask(selectedTask);
                      setDraftTask({ ...selectedTask });
                      setCreatingTask(true);
                      setSelectedTask(null);
                    }}
                  >
                    Edit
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
