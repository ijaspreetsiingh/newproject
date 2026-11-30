import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Download, Maximize2, Minimize2, Network, Target, UserCog, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Card,
  DataTable,
  PageHeader,
  Pill,
  Stat,
  Stats,
  meta,
  type Col,
} from "@/components/crm/kit";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useMemberHierarchy, useModuleRecords } from "@/lib/api/hooks";
import { downloadCsv } from "@/lib/api/export";

export const Route = createFileRoute("/staff/flow-chart")({
  head: () =>
    meta("Flow Chart", "Organisation hierarchy of admins, team leaders and sales executives."),
  component: FlowChart,
});

type Team = { id: string; leader: string; members: string[] };
type NodeInfo = { name: string; role: string; team: string; members: string[]; leads: number };

const ADMIN = "BD Admin 3";
const TEAMS: Team[] = [
  {
    id: "t1",
    leader: "Rahul Sharma",
    members: ["Priya Verma", "Amit Kumar", "Neha Singh", "Vikas Gupta"],
  },
  { id: "t2", leader: "Pooja Mehta", members: ["Rohit Yadav", "Sneha Kapoor", "Arjun Malhotra"] },
  { id: "t3", leader: "Kavita Joshi", members: ["Manish Tiwari", "Anjali Rao", "Deepak Chauhan"] },
];

const NODE_STYLE: Record<"blue" | "violet" | "green", string> = {
  blue: "border-primary/40 bg-info-soft",
  violet: "border-violet/40 bg-violet-soft",
  green: "border-success/40 bg-success-soft",
};


function NodeCard({
  info,
  tone,
  reports,
  onClick,
}: {
  info: NodeInfo;
  tone: "blue" | "violet" | "green";
  reports: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-44 rounded-xl border-2 p-3 text-left shadow-card transition-transform hover:-translate-y-0.5",
        NODE_STYLE[tone],
      )}
    >
      <p className="truncate text-sm font-semibold text-foreground">{info.name}</p>
      <p className="text-[11px] text-muted-foreground">{info.role}</p>
      <div className="mt-2 flex items-center justify-between text-[10px] font-medium text-muted-foreground">
        <span>{reports} reports</span>
        <span>{info.leads} leads</span>
      </div>
    </button>
  );
}

type ReportRow = { employee: string; reportsTo: string; role: string; team: string };

const REPORT_ROWS: ReportRow[] = [
  { employee: ADMIN, reportsTo: "—", role: "Company Admin", team: "All Teams" },
  ...TEAMS.map((t, i) => ({
    employee: t.leader,
    reportsTo: ADMIN,
    role: "Team Leader",
    team: `Team ${i + 1}`,
  })),
  ...TEAMS.flatMap((t, i) =>
    t.members.map((m) => ({
      employee: m,
      reportsTo: t.leader,
      role: "Sales Executive",
      team: `Team ${i + 1}`,
    })),
  ),
];

const REPORT_COLS: Col<ReportRow>[] = [
  {
    key: "employee",
    label: "Employee",
    render: (r) => <span className="font-medium">{r.employee}</span>,
  },
  { key: "reportsTo", label: "Reports To" },
  {
    key: "role",
    label: "Role",
    render: (r) => (
      <Pill
        tone={r.role === "Company Admin" ? "blue" : r.role === "Team Leader" ? "violet" : "green"}
      >
        {r.role}
      </Pill>
    ),
  },
  { key: "team", label: "Team" },
];

function FlowChart() {
  const hierarchyQuery = useMemberHierarchy();
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const roots = hierarchyQuery.data?.roots ?? [];
  const adminNode = roots.find((member) => member.roleKey === "company_admin") ?? roots[0];
  const adminName = adminNode?.name ?? "No company administrator";
  const teams: Team[] = (adminNode?.children ?? []).map((leader) => ({
    id: leader.id,
    leader: leader.name,
    members: leader.children.map((member) => member.name),
  }));
  const leadCount = (name: string) => (leadsQuery.data?.items ?? []).filter((lead) => lead.owner === name && lead.status !== "Lost").length;
  const [expanded, setExpanded] = useState<Record<string, boolean>>({ root: true });
  const [node, setNode] = useState<NodeInfo | null>(null);

  const expandAll = () => setExpanded(Object.fromEntries([["root", true], ...teams.map((team) => [team.id, true])]));
  const collapseAll = () => setExpanded(Object.fromEntries([["root", false], ...teams.map((team) => [team.id, false])]));

  const admins = adminNode ? 1 : 0;
  const leaders = teams.length;
  const executives = teams.reduce((n, t) => n + t.members.length, 0);
  const totalLeads = teams.reduce(
    (n, t) => n + leadCount(t.leader) + t.members.reduce((m, x) => m + leadCount(x), 0),
    0,
  );

  const reportRows: ReportRow[] = [
    ...(adminNode ? [{ employee: adminName, reportsTo: "—", role: adminNode.roleName, team: adminNode.branch || "All Teams" }] : []),
    ...teams.map((t, i) => ({
      employee: t.leader,
      reportsTo: adminName,
      role: (adminNode?.children ?? []).find((member) => member.id === t.id)?.roleName ?? "Team Leader",
      team: (adminNode?.children ?? []).find((member) => member.id === t.id)?.branch ?? `Team ${i + 1}`,
    })),
    ...teams.flatMap((t, i) =>
      t.members.map((m) => ({
        employee: m,
        reportsTo: t.leader,
        role: (adminNode?.children ?? []).find((leader) => leader.id === t.id)?.children.find((member) => member.name === m)?.roleName ?? "Team Member",
        team: (adminNode?.children ?? []).find((leader) => leader.id === t.id)?.branch ?? `Team ${i + 1}`,
      })),
    ),
  ];

  const adminInfo: NodeInfo = {
    name: adminName,
    role: adminNode?.roleName ?? "Company Admin",
    team: "All Teams",
    members: teams.map((t) => t.leader),
    leads: totalLeads,
  };

  return (
    <div>
      <PageHeader
        title="Flow Chart"
        subtitle="Organisation hierarchy, direct reports and active leads."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={expandAll}>
              <Maximize2 className="h-4 w-4" />
              Expand All
            </Button>
            <Button variant="outline" size="sm" onClick={collapseAll}>
              <Minimize2 className="h-4 w-4" />
              Collapse All
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadCsv("team-reporting-structure.csv", [
                { key: "employee", label: "Employee" }, { key: "reportsTo", label: "Reports to" },
                { key: "role", label: "Role" }, { key: "team", label: "Branch / Team" },
              ], reportRows)}
            >
              <Download className="h-4 w-4" />
              Export Chart
            </Button>
          </>
        }
      />
      {hierarchyQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading team reporting lines…</p>}
      {hierarchyQuery.isError && <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">Could not load the real reporting hierarchy.</p>}
      {(hierarchyQuery.data?.orphans.length ?? 0) > 0 && <p className="mb-3 rounded-md border border-warning/30 bg-warning-soft p-3 text-sm text-warning">{hierarchyQuery.data?.orphans.length} staff member(s) have a missing or circular manager link. Open <a className="font-semibold underline" href="/staff/sales-executive">Staff → Sales Executive</a> to assign their reporting manager.</p>}

      <Stats>
        <Stat
          label="Total Members"
          value={hierarchyQuery.data?.total ?? 0}
          sub="in hierarchy"
          icon={<Users className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Team Leaders"
          value={leaders}
          sub="report to admin"
          icon={<UserCog className="h-5 w-5" />}
          tone="violet"
        />
        <Stat
          label="Sales Executives"
          value={executives}
          sub="leaf members"
          icon={<Network className="h-5 w-5" />}
          tone="green"
        />
        <Stat
          label="Active Leads"
          value={totalLeads}
          sub="across the team"
          icon={<Target className="h-5 w-5" />}
          tone="orange"
        />
      </Stats>

      <Card
        title="Organisation Hierarchy"
        actions={
          <div className="flex flex-wrap items-center gap-3">
            {(
              [
                ["Company Admin", "bg-info-soft border-primary/40"],
                ["Team Leader", "bg-violet-soft border-violet/40"],
                ["Sales Executive", "bg-success-soft border-success/40"],
              ] as [string, string][]
            ).map(([label, cls]) => (
              <span key={label} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className={cn("h-3 w-3 rounded border-2", cls)} />
                {label}
              </span>
            ))}
          </div>
        }
      >
        <div className="overflow-x-auto">
          <div className="flex min-w-[760px] flex-col items-center py-2">
            <NodeCard
              info={adminInfo}
              tone="blue"
              reports={leaders}
              onClick={() => setNode(adminInfo)}
            />

            {expanded["root"] && (
              <>
                <div className="h-6 w-px bg-border" />
                <div className="relative flex w-full justify-center">
                  <div className="absolute left-[16.6%] right-[16.6%] top-0 h-px bg-border" />
                  {teams.map((t, i) => {
                    const leaderInfo: NodeInfo = {
                      name: t.leader,
                      role: "Team Leader",
                      team: `Team ${i + 1}`,
                      members: t.members,
                          leads: leadCount(t.leader),
                    };
                    return (
                      <div key={t.id} className="relative flex w-1/3 flex-col items-center px-2">
                        <div className="h-6 w-px bg-border" />
                        <NodeCard
                          info={leaderInfo}
                          tone="violet"
                          reports={t.members.length}
                          onClick={() => setNode(leaderInfo)}
                        />
                        {expanded[t.id] && t.members.length > 0 && (
                          <>
                            <div className="h-4 w-px bg-border" />
                            <div className="flex flex-col items-center gap-2">
                              {t.members.map((m) => {
                                const memberInfo: NodeInfo = {
                                  name: m,
                                  role: "Sales Executive",
                                  team: `Team ${i + 1}`,
                                  members: [],
                                  leads: leadCount(m),
                                };
                                return (
                                  <div key={m} className="flex flex-col items-center">
                                    <div className="h-3 w-px bg-border" />
                                    <NodeCard
                                      info={memberInfo}
                                      tone="green"
                                      reports={0}
                                      onClick={() => setNode(memberInfo)}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </Card>

      <div className="mt-5">
        <h3 className="mb-3 text-sm font-semibold text-foreground">Reporting Structure</h3>
        <DataTable
          cols={REPORT_COLS}
          rows={reportRows}
          total={reportRows.length}
          label="members"
          perPage={20}
        />
      </div>

      <Sheet
        open={!!node}
        onOpenChange={(o) => {
          if (!o) setNode(null);
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-md">
          <SheetHeader>
            <SheetTitle>{node?.name}</SheetTitle>
          </SheetHeader>
          {node && (
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <div>
                  <p className="text-sm font-medium">{node.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {node.role} · {node.team}
                  </p>
                </div>
                <Pill
                  tone={
                    node.role === "Company Admin"
                      ? "blue"
                      : node.role === "Team Leader"
                        ? "violet"
                        : "green"
                  }
                >
                  {node.role}
                </Pill>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-xs text-muted-foreground">Direct Reports</p>
                  <p className="text-lg font-bold">{node.members.length}</p>
                </div>
                <div className="rounded-lg bg-muted p-3">
                  <p className="text-xs text-muted-foreground">Active Leads</p>
                  <p className="text-lg font-bold">{node.leads}</p>
                </div>
              </div>
              <div>
                <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {node.role === "Company Admin"
                    ? "Team Leaders"
                    : node.role === "Team Leader"
                      ? "Team Members"
                      : "Member"}
                </p>
                {node.members.length === 0 ? (
                  <p className="text-sm text-muted-foreground">No direct reports.</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {node.members.map((m) => (
                      <Pill key={m} tone="gray">
                        {m}
                      </Pill>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
