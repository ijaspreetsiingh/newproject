import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { Bell, CheckCircle2, Filter, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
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
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from "@/lib/api/hooks";
import { formatDateTime, numericId } from "@/lib/api/adapters";
import type { AlertDto } from "@/lib/api/types";

export const Route = createFileRoute("/notifications")({
  head: () => meta("Notifications", "View and manage all your notifications."),
  component: Notifications,
});

type NotifType = "Lead" | "Follow-up" | "Invoice" | "Booking" | "WhatsApp" | "System";
type NotifStatus = "Unread" | "Read";

type Notification = {
  id: number;
  backendId?: string;
  title: string;
  body: string;
  type: NotifType;
  status: NotifStatus;
  date: string;
  link: string;
};

function alertToNotification(alert: AlertDto): Notification {
  const module = alert.moduleId ?? "";
  const link =
    module === "leads"
      ? "/leads"
      : module === "bookings"
        ? "/bookings"
        : module === "invoices"
          ? "/invoices"
          : module === "meetings"
            ? "/meetings"
            : module === "quotations"
              ? "/quotations"
              : "/notifications";
  const type: NotifType =
    module === "leads"
      ? "Lead"
      : module === "bookings"
        ? "Booking"
        : module === "invoices"
          ? "Invoice"
          : module === "inbox"
            ? "WhatsApp"
            : module === "meetings"
              ? "Follow-up"
              : "System";
  return {
    id: numericId(alert.id),
    backendId: alert.id,
    title: alert.title,
    body: alert.body ?? "",
    type,
    status: alert.read ? "Read" : "Unread",
    date: formatDateTime(alert.createdAt),
    link,
  };
}

const NOTIFICATIONS: Notification[] = [
  {
    id: 1,
    title: "New lead assigned",
    body: "Tushar Mohan has been assigned to Rahul Sharma.",
    type: "Lead",
    status: "Unread",
    date: "2026-11-23 09:10",
    link: "/leads",
  },
  {
    id: 2,
    title: "4 follow-ups overdue",
    body: "You have 4 overdue follow-ups requiring immediate action.",
    type: "Follow-up",
    status: "Unread",
    date: "2026-11-23 08:45",
    link: "/follow-ups",
  },
  {
    id: 3,
    title: "Invoice INV-0012 created",
    body: "₹1,48,500 — Manali Honeymoon Package. Due 17 Nov.",
    type: "Invoice",
    status: "Read",
    date: "2026-11-22 17:30",
    link: "/invoices",
  },
  {
    id: 4,
    title: "Booking TRV-2026-1041 confirmed",
    body: "Tushar Mohan · Manali · 12 Dec 2026 · 3 pax.",
    type: "Booking",
    status: "Read",
    date: "2026-11-22 14:20",
    link: "/bookings",
  },
  {
    id: 5,
    title: "WhatsApp delivery failed",
    body: "12 messages failed in Kashmir Winter Special campaign.",
    type: "WhatsApp",
    status: "Unread",
    date: "2026-11-22 11:05",
    link: "/whatsapp/marketing",
  },
  {
    id: 6,
    title: "Quotation QT-0028 viewed",
    body: "Client Gaurav Sood opened the Ladakh Road Trip quote.",
    type: "Lead",
    status: "Read",
    date: "2026-11-21 16:00",
    link: "/quotations",
  },
  {
    id: 7,
    title: "Invoice INV-0010 overdue",
    body: "₹1,85,000 — Kashmir Winter Escape. Was due 13 Nov.",
    type: "Invoice",
    status: "Unread",
    date: "2026-11-21 09:00",
    link: "/invoices",
  },
  {
    id: 8,
    title: "Payment received",
    body: "₹92,000 for INV-0011 — Aman Khanna. Marked paid.",
    type: "Invoice",
    status: "Read",
    date: "2026-11-20 15:30",
    link: "/invoices",
  },
  {
    id: 9,
    title: "System update",
    body: "travl.js CRM v2.1 released with new packages module.",
    type: "System",
    status: "Read",
    date: "2026-11-18 10:00",
    link: "/",
  },
  {
    id: 10,
    title: "Meeting reminder",
    body: "Manali package discussion at 10:30 AM tomorrow.",
    type: "Follow-up",
    status: "Unread",
    date: "2026-11-23 07:00",
    link: "/meetings",
  },
];

const TYPES: NotifType[] = ["Lead", "Follow-up", "Invoice", "Booking", "WhatsApp", "System"];

function Notifications() {
  const navigate = useNavigate();
  const notificationsQuery = useNotifications();
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const [tab, setTab] = useState<"All" | "Unread" | "Read">("All");
  const [typeFilter, setTypeFilter] = useState("All types");
  const [hiddenIds, setHiddenIds] = useState<number[]>([]);
  const [search, setSearch] = useState("");
  const rows = [
    ...(notificationsQuery.data?.items ?? []),
    ...(notificationsQuery.data?.derived ?? []),
  ]
    .map(alertToNotification)
    .filter(
      (row, index, all) =>
        all.findIndex((candidate) => {
          const key = (n: Notification) => n.backendId ? `b:${n.backendId}` : `d:${n.title}:${n.date}`;
          return key(candidate) === key(row);
        }) === index &&
        !hiddenIds.includes(row.id),
    );

  const filtered = rows.filter((n) => {
    if (tab === "Unread" && n.status !== "Unread") return false;
    if (tab === "Read" && n.status !== "Read") return false;
    if (typeFilter !== "All types" && n.type !== typeFilter) return false;
    if (search && !`${n.title} ${n.body} ${n.type}`.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  const stats = {
    total: rows.length,
    unread: rows.filter((n) => n.status === "Unread").length,
    read: rows.filter((n) => n.status === "Read").length,
  };

  const markRead = async (n: Notification) => {
    if (n.backendId) {
      try {
        await markReadMutation.mutateAsync(n.backendId);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Could not mark notification read");
        return;
      }
    }
    toast.success("Marked as read");
  };

  const markAllRead = async () => {
    try {
      await markAllReadMutation.mutateAsync();
      toast.success("All notifications marked as read");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update notifications");
    }
  };

  const remove = (n: Notification) => {
    setHiddenIds((prev) => [...prev, n.id]);
    toast.success("Notification hidden for this session");
  };

  const cols: ProCol<Notification>[] = [
    {
      key: "title",
      label: "Notification",
      render: (n) => (
        <div>
          <p className="font-medium">{n.title}</p>
          <p className="text-xs text-muted-foreground">{n.body}</p>
        </div>
      ),
      sortValue: (n) => n.title,
    },
    {
      key: "type",
      label: "Type",
      render: (n) => <Pill tone="blue">{n.type}</Pill>,
      sortValue: (n) => n.type,
    },
    {
      key: "status",
      label: "Status",
      render: (n) => <StatusPill v={n.status} />,
      sortValue: (n) => n.status,
    },
    {
      key: "date",
      label: "Date",
      render: (n) => <span className="text-xs text-muted-foreground">{n.date}</span>,
      sortValue: (n) => n.date,
    },
    {
      key: "actions",
      label: "Actions",
      render: (n) => (
        <div className="flex items-center gap-1">
          {n.status === "Unread" && (
            <Button size="sm" variant="ghost" onClick={() => markRead(n)}>
              <CheckCircle2 className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button size="sm" variant="ghost" title="Dismiss" onClick={() => remove(n)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle={`${rows.length} notifications · ${stats.unread} unread · ${stats.read} read`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={markAllRead}>
              <CheckCircle2 className="h-4 w-4" />
              Mark All Read
            </Button>
          </>
        }
      />
      {notificationsQuery.isLoading && (
        <p className="text-sm text-muted-foreground">Loading notifications from the backend…</p>
      )}
      {notificationsQuery.isError && (
        <p role="alert" className="text-sm text-destructive">
          Could not load notifications:{" "}
          {notificationsQuery.error instanceof Error
            ? notificationsQuery.error.message
            : "Please try again."}
        </p>
      )}

      <Stats>
        <Stat
          label="Total"
          value={stats.total}
          sub="All notifications"
          icon={<Bell className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Unread"
          value={stats.unread}
          sub="Needs attention"
          icon={<Bell className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Read"
          value={stats.read}
          sub="Seen"
          icon={<CheckCircle2 className="h-5 w-5" />}
          tone="green"
        />
      </Stats>

      <div className="mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <div className="border-b border-border/60 px-3 py-2.5">
          <TabBar
            className="mb-0"
            tabs={["All", "Unread", "Read"]}
            value={tab}
            onChange={(v) => setTab(v as typeof tab)}
          />
        </div>
        <FilterBar
          flush
          right={
            <NativeSelect
              value={typeFilter}
              onChange={setTypeFilter}
              options={["All types", ...TYPES]}
              placeholder="Type"
            />
          }
        >
          <SearchBox placeholder="Search notifications…" value={search} onChange={setSearch} />
        </FilterBar>
      </div>

      <DataTablePro<Notification>
        cols={cols}
        rows={filtered}
        getRowId={(n) => n.id}
        onRowClick={(n) => navigate({ to: n.link })}
        label="notifications"
        total={filtered.length}
        empty="No notifications found."
      />
    </div>
  );
}
