import { useState } from "react";
import { Plus, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";

import { Card, PageHeader, Pill, SearchBox, Toolbar, DataTablePro, FormDrawer, ConfirmDialog, Empty, SkeletonTable } from "@/components/crm/kit";
import { useCreateRecord, useDeleteRecord, useModuleRecords, useUpdateRecord, useModules } from "@/lib/api/hooks";
import type { RecordDto, RecordInput } from "@/lib/api/types";

function buildSections(r?: RecordDto | null, statuses?: string[]) {
  return [
    {
      title: "Details",
      fields: [
        { label: "Name", value: r?.name ?? "", type: "text" as const },
        { label: "Status", value: r?.status ?? (statuses?.[0] ?? ""), type: "text" as const },
        { label: "Owner", value: r?.owner ?? "", type: "text" as const },
        { label: "Destination", value: r?.destination ?? "", type: "text" as const },
        { label: "Date", value: r?.date ?? "", type: "text" as const },
        { label: "Amount", value: r ? String(r.amount ?? "") : "", type: "text" as const },
        { label: "Email", value: r?.email ?? "", type: "email" as const },
        { label: "Phone", value: r?.phone ?? "", type: "text" as const },
        { label: "Notes", value: r?.notes ?? "", type: "textarea" as const },
      ],
    },
  ];
}

/**
 * Generic record table for any CRM module.
 *
 * Used as a fallback on `/m/:moduleId` and embedded as a secondary tab inside
 * dedicated workspaces (Flights, Hotels) so their existing records stay
 * reachable without exposing a duplicate sidebar entry.
 */
export function ModuleRecordsWorkspace({
  moduleId,
  embedded = false,
}: {
  moduleId: string;
  embedded?: boolean;
}) {
  const modulesQuery = useModules();
  const moduleDef = (modulesQuery.data?.modules ?? []).find((m: { id: string }) => m.id === moduleId);
  const title = moduleDef?.name ?? moduleId;
  const statuses: string[] = moduleDef?.statuses ?? [];

  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(25);
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");

  const recordsQuery = useModuleRecords(moduleId, {
    page: page + 1,
    pageSize,
    q: q,
    status: status,
    sort: "updatedAt",
    order: "desc",
  });

  const createMutation = useCreateRecord(moduleId);
  const updateMutation = useUpdateRecord(moduleId);
  const deleteMutation = useDeleteRecord(moduleId);

  const data = recordsQuery.data;
  const rows = data?.items ?? [];
  const total = data?.meta?.total ?? rows.length;

  const cols = [
    { key: "reference", label: "Reference", render: (r: RecordDto) => <span className="font-mono text-xs">{r.reference || "—"}</span> },
    { key: "name", label: "Name", render: (r: RecordDto) => r.name || "—" },
    { key: "status", label: "Status", render: (r: RecordDto) => <Pill tone="gray">{r.status || "—"}</Pill> },
    { key: "owner", label: "Owner", render: (r: RecordDto) => r.owner || "—" },
    { key: "destination", label: "Destination", render: (r: RecordDto) => r.destination || "—" },
    { key: "date", label: "Date", render: (r: RecordDto) => r.date || "—" },
    { key: "amount", label: "Amount", render: (r: RecordDto) => (r.amount ? r.amount.toLocaleString("en-IN") : "—"), align: "right" as const },
    {
      key: "actions",
      label: "",
      render: (r: RecordDto) => (
        <div className="flex items-center gap-1">
          <FormDrawer
            trigger={<button className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-muted" title="Edit"><Pencil className="h-3.5 w-3.5" /></button>}
            title={`Edit ${r.reference || r.name}`}
            sections={buildSections(r, statuses)}
            submit="Save"
            onSubmit={(values) => {
              const input: Partial<RecordInput> = {
                name: values["Name"] ?? "",
                status: values["Status"] ?? "",
                owner: values["Owner"] ?? "",
                destination: values["Destination"] ?? "",
                date: values["Date"] ?? "",
                amount: Number(values["Amount"]) || 0,
                notes: values["Notes"] ?? "",
                email: values["Email"] ?? "",
                phone: values["Phone"] ?? "",
              };
              updateMutation.mutate({ id: r.id, input }, {
                onSuccess: () => toast.success("Updated"),
                onError: (e: unknown) => toast.error((e as Error).message),
              });
            }}
          />
          <ConfirmDialog
            trigger={
              <button
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-destructive hover:bg-destructive/10"
                title="Delete"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            }
            title="Delete record?"
            description={`"${r.reference || r.name}" will be permanently removed. This cannot be undone.`}
            confirmLabel="Delete"
            onConfirm={() => {
              deleteMutation.mutate(r.id, {
                onSuccess: () => toast.success("Deleted"),
                onError: (e: unknown) => toast.error((e as Error).message),
              });
            }}
          />
        </div>
      ),
    },
  ];

  const submitCreate = (values: Record<string, string>) => {
    const input: RecordInput = {
      name: values["Name"] || "Untitled",
      status: values["Status"] || (statuses[0] ?? "New"),
      owner: values["Owner"] || "",
      destination: values["Destination"] || "",
      date: values["Date"] || "",
      amount: Number(values["Amount"]) || 0,
      notes: values["Notes"] || "",
      email: values["Email"] || "",
      phone: values["Phone"] || "",
    };
    createMutation.mutate(input, {
      onSuccess: () => toast.success("Created"),
      onError: (e: unknown) => toast.error((e as Error).message),
    });
  };

  return (
    <div className={embedded ? "space-y-4" : "space-y-5"}>
      {!embedded && (
        <PageHeader title={title} subtitle={moduleDef?.description ?? `Manage ${moduleId} records.`} />
      )}
      <Toolbar>
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(0); }} placeholder={`Search ${title.toLowerCase()}…`} />
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(0); }}
          className="h-9 rounded-md border border-input bg-background px-3 text-sm"
        >
          <option value="">All statuses</option>
          {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <FormDrawer
          trigger={<button className="ml-auto inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"><Plus className="h-4 w-4" /> New</button>}
          title={`New ${moduleDef?.noun ?? "record"}`}
          sections={buildSections(null, statuses)}
          submit="Create"
          onSubmit={submitCreate}
        />
      </Toolbar>

      {recordsQuery.isLoading ? (
        <SkeletonTable rows={6} cols={5} />
      ) : rows.length === 0 ? (
        <Card title={title}><Empty text={`No ${title.toLowerCase()} records yet.`} /></Card>
      ) : (
        <DataTablePro
          cols={cols}
          rows={rows}
          getRowId={(r) => r.id}
          selectable={false}
          server={{
            page,
            perPage: pageSize,
            total,
            loading: recordsQuery.isLoading,
            onPageChange: setPage,
            onPerPageChange: (n) => { setPageSize(n); setPage(0); },
          }}
          toolbar={null}
        />
      )}
    </div>
  );
}
