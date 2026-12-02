import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarX, Columns3, Download, RotateCcw, UserCheck, UserX, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DataTable,
  IconBtn,
  PageHeader,
  Pill,
  SearchBox,
  SrNo,
  StatusPill,
  Stat,
  Stats,
  Toolbar,
  meta,
  type Col,
} from "@/components/crm/kit";
import { WaCall } from "@/routes/leads.index";
import { LEADS } from "@/lib/crm-data";
import { useModuleRecords, useUpdateRecord } from "@/lib/api/hooks";
import { extraString, formatDateTime, numericId } from "@/lib/api/adapters";
import { downloadCsv } from "@/lib/api/export";
import type { RecordDto } from "@/lib/api/types";

export const Route = createFileRoute("/lost-leads")({
  head: () =>
    meta(
      "Lost Leads",
      "Lost leads are kept separate from the active pipeline so they are not called repeatedly.",
    ),
  component: LostLeads,
});

type LostRow = {
  id: number;
  recordId?: string;
  name: string;
  phone: string;
  email: string;
  status: string;
  stage: string;
  source: string;
  assigned: string;
  created: string;
  reason: string;
};

function recordToLostLead(record: RecordDto): LostRow {
  // lostReason can be stored in extra.lostReason, or extra.reason, or notes prefix
  const extraLostReason = extraString(record, "lostReason", "");
  const extraReason = extraString(record, "reason", "");
  const notesReason = record.notes?.match(/^lost[:\-–]\s*(.+)/i)?.[1]?.trim() ?? "";
  const reason = extraLostReason || extraReason || notesReason || record.source || "Not specified";
  return {
    id: numericId(record.id), recordId: record.id, name: record.name, phone: record.phone, email: record.email,
    status: record.status, stage: record.stage || "—", source: record.source || "—", assigned: record.owner || "Unassigned",
    created: formatDateTime(record.createdAt), reason,
  };
}

const REASONS = [
  "Budget",
  "Not Interested",
  "No Response",
  "Date Mismatch",
  "Booked Elsewhere",
  "High Price",
];

const LOST: LostRow[] = LEADS.map((l, i) => ({
  id: l.id,
  name: l.name,
  phone: l.phone,
  email: l.email,
  status: l.status,
  stage: l.stage,
  source: l.source,
  assigned: l.assigned,
  created: l.created,
  reason: REASONS[i % REASONS.length]!,
}));

function LostLeads() {
  const leadsQuery = useModuleRecords("leads", { status: "Lost", pageSize: 500 });
  const updateLead = useUpdateRecord("leads");
  const leads = (leadsQuery.data?.items ?? []).map(recordToLostLead);
  const [q, setQ] = useState("");
  const [reason, setReason] = useState("All reasons");
  const [cols, setCols] = useState<Record<string, boolean>>({});
  const reasonOptions = Array.from(new Set(leads.map((lead) => lead.reason).filter((value) => value !== "—"))).sort();

  const all: Col<LostRow>[] = [
    { key: "sr", label: "Sr No", render: SrNo },
    { key: "name", label: "Name", render: (r) => (
      <Link to="/leads/$id" params={{ id: r.recordId ?? "" }} className="font-medium text-primary hover:underline">
        {r.name}
      </Link>
    ) },
    {
      key: "contact",
      label: "Contact",
      render: (r) => (
        <div>
          <p>{r.phone}</p>
          <p className="text-xs text-muted-foreground">{r.email}</p>
        </div>
      ),
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    { key: "source", label: "Source", render: (r) => <Pill tone="blue">{r.source}</Pill> },
    { key: "stage", label: "Lead Stage", render: (r) => <StatusPill v={r.stage} /> },
    {
      key: "reason",
      label: "Lost Reason",
      render: (r) => <Pill tone="red">{r.reason}</Pill>,
    },
    {
      key: "assigned",
      label: "Assigned To",
      render: (r) => <Pill tone="violet">{r.assigned}</Pill>,
    },
    {
      key: "created",
      label: "Timeline",
      render: (r) => <span className="text-xs text-muted-foreground">{r.created}</span>,
    },
    {
      key: "act",
      label: "Actions",
      render: (r) => (
        <div className="flex gap-1">
          <IconBtn
            title="Re-open as Lead"
            onClick={() => {
              if (!r.recordId) return;
              void updateLead.mutateAsync({ id: r.recordId, input: { status: "New" } })
                .then(() => toast.success(`${r.name} re-opened as a new lead`))
                .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Could not reopen lead"));
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </IconBtn>
          <WaCall phone={r.phone} />
        </div>
      ),
    },
  ];
  const shown = all.filter((c) => cols[c.key] !== false);

  const rows = leads.filter(
    (r) =>
      (reason === "All reasons" || r.reason === reason) &&
      (r.name + r.phone + r.reason).toLowerCase().includes(q.toLowerCase()),
  );

  return (
    <div>
      <PageHeader
        title="Lost Leads"
        subtitle="Lost leads stay separate from the active pipeline so they are not called repeatedly."
      />
      {leadsQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading lost leads from the backend…</p>}
      {leadsQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load lost leads: {leadsQuery.error instanceof Error ? leadsQuery.error.message : "Please try again."}</p>}
      <Stats>
        <Stat
          label="Total Lost Leads"
          value={leads.length.toLocaleString("en-IN")}
          icon={<UserX className="h-5 w-5" />}
          tone="red"
        />
        <Stat
          label="Lost This Month"
          value={leads.filter((lead) => lead.created.includes(new Date().toLocaleString("en-IN", { month: "short" }))).length}
          icon={<CalendarX className="h-5 w-5" />}
          tone="orange"
        />
        <Stat
          label="Top Reason"
          value={leads.map((lead) => lead.reason).filter((reason) => reason !== "—").sort((a, b) => leads.filter((x) => x.reason === b).length - leads.filter((x) => x.reason === a).length)[0] ?? "—"}
          icon={<Wallet className="h-5 w-5" />}
          tone="violet"
        />
        <Stat label="Recovered" value="—" sub="Tracked when reopened" icon={<UserCheck className="h-5 w-5" />} tone="green" />
      </Stats>
      <Toolbar>
        <SearchBox placeholder="Search lost leads..." value={q} onChange={setQ} />
        <select
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
        >
          {["All reasons", ...reasonOptions].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              <Columns3 className="h-4 w-4" />
              Columns
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {all.map((c) => (
              <DropdownMenuCheckboxItem
                key={c.key}
                checked={cols[c.key] !== false}
                onCheckedChange={(v) => setCols({ ...cols, [c.key]: !!v })}
              >
                {c.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            downloadCsv("lost-leads.csv", [
              { key: "name", label: "Name" }, { key: "phone", label: "Phone" },
              { key: "email", label: "Email" }, { key: "reason", label: "Lost reason" },
              { key: "source", label: "Source" }, { key: "stage", label: "Last stage" },
              { key: "assigned", label: "Assigned to" }, { key: "created", label: "Updated at" },
            ], rows);
            toast.success(`${rows.length} lost leads exported`);
          }}
        >
          <Download className="h-4 w-4" />
          Export
        </Button>
      </Toolbar>
      <DataTable checkbox cols={shown} rows={rows} total={rows.length} label="lost leads" />
    </div>
  );
}
