import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Eye, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DataTable,
  IconBtn,
  PageHeader,
  Pill,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  Toolbar,
  meta,
  type Col,
} from "@/components/crm/kit";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useCreateLeave, useLeaveDecision, useLeaves, useMembers } from "@/lib/api/hooks";
import { formatDate, formatDateTime, numericId } from "@/lib/api/adapters";
import type { LeaveRequestDto, MemberDto } from "@/lib/api/types";

export const Route = createFileRoute("/attendance/leaves")({
  head: () =>
    meta("Leave Management", "Review, approve, reject and track employee leave requests."),
  component: LeaveManagement,
});

const LEAVE_TYPES = ["Casual", "Sick", "Earned", "Unpaid"] as const;
type LeaveType = (typeof LEAVE_TYPES)[number];
type LeaveStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";
type Leave = {
  id: number;
  backendId?: string;
  employee: string;
  type: LeaveType;
  from: string;
  to: string;
  days: number;
  reason: string;
  applied: string;
  status: LeaveStatus;
};

function leaveToRow(leave: LeaveRequestDto): Leave {
  const type = LEAVE_TYPES.includes(leave.type as LeaveType) ? leave.type as LeaveType : "Casual";
  const status = ["Pending", "Approved", "Rejected", "Cancelled"].includes(leave.status ?? "") ? leave.status as LeaveStatus : "Pending";
  return {
    id: numericId(leave.id), backendId: leave.id,
    employee: leave.employee || "Team member", type,
    from: formatDate(leave.from), to: formatDate(leave.to),
    days: Number(leave.days ?? 0), reason: leave.reason || "—",
    applied: formatDateTime(leave.applied), status,
  };
}

const TABS = ["ALL", "PENDING", "APPROVED", "REJECTED", "CANCELLED"] as const;
const TAB_STATUS: Record<(typeof TABS)[number], LeaveStatus | null> = {
  ALL: null,
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

const SEED: Leave[] = [
  {
    id: 1,
    employee: "Rahul Sharma",
    type: "Casual",
    from: "10 Nov 2026",
    to: "11 Nov 2026",
    days: 2,
    reason: "Family function",
    applied: "03 Nov 2026",
    status: "Pending",
  },
  {
    id: 2,
    employee: "Priya Verma",
    type: "Sick",
    from: "06 Nov 2026",
    to: "07 Nov 2026",
    days: 2,
    reason: "Viral fever",
    applied: "05 Nov 2026",
    status: "Approved",
  },
  {
    id: 3,
    employee: "Amit Kumar",
    type: "Earned",
    from: "14 Nov 2026",
    to: "18 Nov 2026",
    days: 5,
    reason: "Annual vacation",
    applied: "01 Nov 2026",
    status: "Approved",
  },
  {
    id: 4,
    employee: "Neha Singh",
    type: "Casual",
    from: "09 Nov 2026",
    to: "09 Nov 2026",
    days: 1,
    reason: "Personal work",
    applied: "02 Nov 2026",
    status: "Pending",
  },
  {
    id: 5,
    employee: "Vikas Gupta",
    type: "Unpaid",
    from: "12 Oct 2026",
    to: "16 Oct 2026",
    days: 5,
    reason: "Extended holiday",
    applied: "28 Sep 2026",
    status: "Rejected",
  },
  {
    id: 6,
    employee: "Pooja Mehta",
    type: "Sick",
    from: "22 Oct 2026",
    to: "23 Oct 2026",
    days: 2,
    reason: "Medical check-up",
    applied: "21 Oct 2026",
    status: "Approved",
  },
  {
    id: 7,
    employee: "Rohit Yadav",
    type: "Casual",
    from: "20 Nov 2026",
    to: "20 Nov 2026",
    days: 1,
    reason: "Bank work",
    applied: "18 Nov 2026",
    status: "Pending",
  },
  {
    id: 8,
    employee: "Sneha Kapoor",
    type: "Earned",
    from: "25 Nov 2026",
    to: "27 Nov 2026",
    days: 3,
    reason: "Travel with family",
    applied: "15 Nov 2026",
    status: "Pending",
  },
  {
    id: 9,
    employee: "Arjun Malhotra",
    type: "Casual",
    from: "01 Oct 2026",
    to: "01 Oct 2026",
    days: 1,
    reason: "Apartment shifting",
    applied: "30 Sep 2026",
    status: "Cancelled",
  },
  {
    id: 10,
    employee: "Kavita Joshi",
    type: "Sick",
    from: "08 Nov 2026",
    to: "08 Nov 2026",
    days: 1,
    reason: "Migraine",
    applied: "08 Nov 2026",
    status: "Rejected",
  },
];

const TYPE_TONE: Record<LeaveType, "blue" | "red" | "green" | "gray"> = {
  Casual: "blue",
  Sick: "red",
  Earned: "green",
  Unpaid: "gray",
};

function LeaveManagement() {
  const leavesQuery = useLeaves({ scope: "team", pageSize: 500 });
  const membersQuery = useMembers({ pageSize: 500 });
  const createLeave = useCreateLeave();
  const decideLeave = useLeaveDecision();
  const rows = (leavesQuery.data?.items ?? []).map(leaveToRow);
  const [tab, setTab] = useState<string>("ALL");
  const [approveTarget, setApproveTarget] = useState<Leave | null>(null);
  const [rejectTarget, setRejectTarget] = useState<Leave | null>(null);
  const [viewTarget, setViewTarget] = useState<Leave | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const filterStatus = TAB_STATUS[tab as (typeof TABS)[number]] ?? null;
  const filtered = filterStatus ? rows.filter((r) => r.status === filterStatus) : rows;

  const pending = rows.filter((r) => r.status === "Pending").length;
  const approved = rows.filter((r) => r.status === "Approved").length;
  const rejected = rows.filter((r) => r.status === "Rejected").length;

  const confirmApprove = async () => {
    if (!approveTarget) return;
    if (!approveTarget.backendId) return;
    try { await decideLeave.mutateAsync({ id: approveTarget.backendId, status: "Approved" }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not approve leave"); return; }
    toast.success(`Leave approved for ${approveTarget.employee}`);
    setApproveTarget(null);
  };

  const confirmReject = async () => {
    if (!rejectTarget) return;
    if (!rejectTarget.backendId) return;
    try { await decideLeave.mutateAsync({ id: rejectTarget.backendId, status: "Rejected", note: rejectReason }); }
    catch (error) { toast.error(error instanceof Error ? error.message : "Could not reject leave"); return; }
    toast.success(`Leave rejected for ${rejectTarget.employee}`);
    setRejectTarget(null);
    setRejectReason("");
  };

  const cols: Col<Leave>[] = [
    {
      key: "sr",
      label: "Sr No",
      render: (_r, i) => <span className="text-muted-foreground">{i + 1}</span>,
    },
    {
      key: "employee",
      label: "Employee",
      render: (r) => <span className="font-medium">{r.employee}</span>,
    },
    {
      key: "type",
      label: "Leave Type",
      render: (r) => <Pill tone={TYPE_TONE[r.type]}>{r.type}</Pill>,
    },
    { key: "from", label: "From Date" },
    { key: "to", label: "To Date" },
    { key: "days", label: "Days", render: (r) => <span className="font-semibold">{r.days}</span> },
    {
      key: "reason",
      label: "Reason",
      render: (r) => <span className="text-muted-foreground">{r.reason}</span>,
    },
    {
      key: "applied",
      label: "Applied On",
      render: (r) => <span className="text-xs text-muted-foreground">{r.applied}</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex gap-1">
          {r.status === "Pending" && (
            <>
              <IconBtn title="Approve leave" onClick={() => setApproveTarget(r)}>
                <Check className="h-3.5 w-3.5 text-success" />
              </IconBtn>
              <IconBtn
                title="Reject leave"
                onClick={() => {
                  setRejectReason("");
                  setRejectTarget(r);
                }}
              >
                <X className="h-3.5 w-3.5 text-destructive" />
              </IconBtn>
            </>
          )}
          <IconBtn title="View leave" onClick={() => setViewTarget(r)}>
            <Eye className="h-3.5 w-3.5" />
          </IconBtn>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Leave Management"
        subtitle="Approve, reject and track every employee leave request."
      />
      {leavesQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading leave requests from the backend…</p>}
      {leavesQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load leave requests: {leavesQuery.error instanceof Error ? leavesQuery.error.message : "Please try again."}</p>}

      <Stats>
        <Stat label="Pending" value={pending} sub="awaiting action" tone="orange" />
        <Stat label="Approved This Month" value={approved} sub={new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })} tone="green" />
        <Stat label="Rejected" value={rejected} sub="this month" tone="red" />
        <Stat label="Total Requests" value={rows.length} sub="all time" tone="blue" />
      </Stats>

      <Toolbar>
        <ApplyLeaveDrawer members={membersQuery.data ?? []} onApply={async (leave) => {
          const member = (membersQuery.data ?? []).find((item) => item.name === leave.employee);
          try {
            await createLeave.mutateAsync({ type: leave.type, fromDate: leave.from, toDate: leave.to, reason: leave.reason, ...(member ? { membershipId: member.id } : {}) });
            toast.success(`Leave request submitted for ${leave.employee}`);
          } catch (error) { toast.error(error instanceof Error ? error.message : "Could not submit leave request"); throw error; }
        }} />
      </Toolbar>
      <TabBar tabs={[...TABS]} value={tab} onChange={setTab} />

      <DataTable
        checkbox
        cols={cols}
        rows={filtered}
        total={filtered.length}
        label="leave requests"
      />

      <Dialog
        open={!!approveTarget}
        onOpenChange={(o) => {
          if (!o) setApproveTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Approve Leave</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Approve the <b>{approveTarget?.type}</b> leave request from{" "}
            <b>{approveTarget?.employee}</b> ({approveTarget?.from} – {approveTarget?.to},{" "}
            {approveTarget?.days} day(s))?
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setApproveTarget(null)}>
              Cancel
            </Button>
            <Button onClick={confirmApprove}>Approve</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!rejectTarget}
        onOpenChange={(o) => {
          if (!o) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Leave — {rejectTarget?.employee}</DialogTitle>
          </DialogHeader>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">
              Reason for rejection
            </span>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Add a note explaining the rejection..."
              className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={confirmReject}>
              Reject
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Sheet
        open={!!viewTarget}
        onOpenChange={(o) => {
          if (!o) setViewTarget(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Leave Request — {viewTarget?.employee}</SheetTitle>
          </SheetHeader>
          {viewTarget && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <div>
                  <p className="text-sm font-medium">{viewTarget.employee}</p>
                  <p className="text-xs text-muted-foreground">Applied on {viewTarget.applied}</p>
                </div>
                <StatusPill v={viewTarget.status} />
              </div>
              {(
                [
                  ["Leave Type", viewTarget.type],
                  ["From Date", viewTarget.from],
                  ["To Date", viewTarget.to],
                  ["Total Days", String(viewTarget.days)],
                  ["Reason", viewTarget.reason],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between gap-4 border-b py-2 text-sm last:border-0"
                >
                  <span className="text-muted-foreground">{k}</span>
                  <span className="text-right font-medium">{v}</span>
                </div>
              ))}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function ApplyLeaveDrawer({ onApply, members }: { onApply: (l: Leave) => Promise<void>; members: MemberDto[] }) {
  const [open, setOpen] = useState(false);
  const [employee, setEmployee] = useState("");
  const [type, setType] = useState<LeaveType>("Casual");
  const [from, setFrom] = useState(new Date().toISOString().slice(0, 10));
  const [to, setTo] = useState(new Date(Date.now() + 86_400_000).toISOString().slice(0, 10));
  const [days, setDays] = useState("2");
  const [reason, setReason] = useState("");

  const submit = async () => {
    const employeeName = employee || members[0]?.name || "";
    if (!employeeName) { toast.error("Team members are still loading or unavailable"); return; }
    if (!from || !to || to < from) { toast.error("Choose a valid leave date range"); return; }
    try { await onApply({
      id: Date.now(),
      employee: employeeName,
      type,
      from,
      to,
      days: Math.max(1, Math.floor((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86_400_000) + 1),
      reason: reason.trim() || "—",
      applied: new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }),
      status: "Pending",
    }); } catch { return; }
    setOpen(false);
    setReason("");
  };

  const inputCls =
    "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4" />
          Apply Leave
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Apply Leave</SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Employee</span>
            <select
              value={employee || members[0]?.name || ""}
              onChange={(e) => setEmployee(e.target.value)}
              className={inputCls}
            >
              {members.filter((member) => member.active).map((member) => (
                <option key={member.id} value={member.name}>{member.name}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Leave Type</span>
            <select
              value={type}
              onChange={(e) => setType(e.target.value as LeaveType)}
              className={inputCls}
            >
              {LEAVE_TYPES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">
                From Date
              </span>
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={inputCls} />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted-foreground">To Date</span>
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className={inputCls} />
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Total Days</span>
            <input
              type="number"
              min="1"
              value={Math.max(1, Math.floor((new Date(`${to}T00:00:00`).getTime() - new Date(`${from}T00:00:00`).getTime()) / 86_400_000) + 1)}
              readOnly
              className={inputCls + " bg-muted/40 cursor-not-allowed"}
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Reason</span>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Reason for leave..."
              className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            />
          </label>
        </div>
        <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button onClick={submit}>Submit Request</Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
