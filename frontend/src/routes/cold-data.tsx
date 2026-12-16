import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Columns3,
  Filter,
  Pencil,
  PhoneCall,
  RotateCcw,
  Trash2,
  Upload,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Card,
  DataTablePro,
  FormDrawer,
  PageHeader,
  Pill,
  SrNo,
  StatusPill,
  Toolbar,
  meta,
  type ProCol,
} from "@/components/crm/kit";
import { SOURCES } from "@/lib/crm-data";
import { useStaffOptions } from "@/lib/staff";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateDialerCampaign, useCreateRecord, useCreateTask, useDeleteRecord, useModuleRecords, useModuleStats, useUpdateDialerCampaign, useUpdateRecord } from "@/lib/api/hooks";
import { extraString, numericId } from "@/lib/api/adapters";
import type { RecordDto } from "@/lib/api/types";
import { api } from "@/lib/api/client";

export const Route = createFileRoute("/cold-data")({
  head: () =>
    meta(
      "Cold Data",
      "Bulk upload cold contacts, convert them to CRM leads in 1 click, or dial them from the dialpad.",
    ),
  component: ColdData,
});

type ColdRow = {
  id: number;
  recordId?: string;
  name: string;
  phone: string;
  source: string;
  assigned: string;
  status: string;
  notes: string;
};

function recordToCold(record: RecordDto): ColdRow {
  const status = record.status === "Contacted" ? "Called" : record.status === "Converted" ? "Interested" : record.status;
  return {
    id: numericId(record.id), recordId: record.id, name: record.name, phone: record.phone,
    source: record.source || "Manual Upload", assigned: record.owner || "Unassigned",
    status, notes: record.notes || extraString(record, "notes", "—"),
  };
}

function Confirm({
  trigger,
  title,
  description,
  action,
  destructive,
  onConfirm,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  action: string;
  destructive?: boolean;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={onConfirm}
            className={
              destructive
                ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
                : ""
            }
          >
            {action}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function Dialpad({ onCall }: { onCall: (n: string) => void }) {
  const [open, setOpen] = useState(false);
  const [num, setNum] = useState("");
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];
  const dial = () => {
    if (!num.trim()) {
      toast.error("Enter a number to dial");
      return;
    }
    onCall(num.trim());
    setNum("");
    setOpen(false);
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <PhoneCall className="h-4 w-4" />
          Dialpad
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Dialpad</DialogTitle>
        </DialogHeader>
        <input
          value={num}
          onChange={(e) => setNum(e.target.value)}
          placeholder="+91 98765 43210"
          className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-center text-lg tracking-wider outline-none focus:ring-2 focus:ring-ring/30"
        />
        <div className="grid grid-cols-3 gap-2">
          {keys.map((k) => (
            <Button key={k} variant="outline" onClick={() => setNum((v) => v + k)}>
              {k}
            </Button>
          ))}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setNum((v) => v.slice(0, -1))}>
            Backspace
          </Button>
          <Button onClick={dial}>Call</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ColdData() {
  const staffOptions = useStaffOptions();
  /* One API page at a time, so a cold-data list of any size stays reachable
   * instead of silently stopping at the first 500 rows. The header counts and
   * the dialer campaign size come from the stats endpoint, which counts the
   * whole filtered set rather than the page in hand. */
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(25);
  const coldQuery = useModuleRecords("cold-data", {
    page: page + 1,
    pageSize: perPage,
    sort: "createdAt",
    order: "desc",
  });
  const coldStatsQuery = useModuleStats("cold-data");
  const updateCold = useUpdateRecord("cold-data");
  const deleteCold = useDeleteRecord("cold-data");
  const createLead = useCreateRecord("leads");
  const createCustomer = useCreateRecord("customers");
  const createTask = useCreateTask();
  const queryClient = useQueryClient();
  const createDialer = useCreateDialerCampaign();
  const updateDialer = useUpdateDialerCampaign();
  const [cols, setCols] = useState<Record<string, boolean>>({});
  const [dialLog, setDialLog] = useState<string[]>([]);
  const rows = (coldQuery.data?.items ?? []).map(recordToCold);
  const totalCold = coldStatsQuery.data?.total ?? coldQuery.data?.meta.total ?? rows.length;

  const convert = async (row: ColdRow) => {
    if (!row.recordId) return;
    try {
      const lead = await createLead.mutateAsync({ name: row.name, phone: row.phone, source: row.source, owner: row.assigned, notes: row.notes, status: "New" });
      await updateCold.mutateAsync({ id: row.recordId, input: { status: "Converted" } });
      // Auto-create contact in Customers module
      await createCustomer.mutateAsync({
        name: row.name,
        phone: row.phone,
        source: row.source,
        status: "Prospect",
        notes: `Auto-converted from Cold Data ${row.recordId}`,
        extra: { leadReference: lead.reference ?? String(lead.id), coldRecordId: row.recordId },
      });
      // Auto-create follow-up task for tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      await createTask.mutateAsync({
        title: `Follow up with ${row.name}`,
        date: tomorrow.toISOString(),
        type: "followup",
        priority: "Normal",
        owner: row.assigned ?? "Unassigned",
        contactPhone: row.phone,
        notes: `Auto-created from Cold Data conversion ${row.recordId}`,
        relatedModule: "leads",
        relatedRecordId: lead.id,
      });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
      void queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
      void queryClient.invalidateQueries({ queryKey: ["tasks"] });
      toast.success(`${row.name} converted to CRM Lead · Contact created · Follow-up scheduled`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not convert cold contact"); }
  };

  const all: ProCol<ColdRow>[] = [
    { key: "sr", label: "Sr No", render: SrNo },
    { key: "name", label: "Name", render: (c) => <span className="font-medium">{c.name}</span> },
    { key: "contact", label: "Contact", render: (c) => c.phone },
    { key: "source", label: "Source", render: (c) => <Pill tone="blue">{c.source}</Pill> },
    {
      key: "assigned",
      label: "Assigned To",
      render: (c) => <Pill tone="violet">{c.assigned}</Pill>,
    },
    { key: "status", label: "Status", render: (c) => <StatusPill v={c.status} /> },
    {
      key: "notes",
      label: "Notes",
      render: (c) => <span className="text-xs text-muted-foreground">{c.notes}</span>,
    },
    {
      key: "act",
      label: "Actions",
      render: (c) => (
        <div className="flex gap-1">
          <Confirm
            title="Convert to CRM Lead"
            description={`Move ${c.name} (${c.phone}) into your CRM leads pipeline?`}
            action="Convert"
            onConfirm={() => { void convert(c); }}
            trigger={
              <button
                title="Convert to CRM Lead"
                className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                <UserPlus className="h-3.5 w-3.5" />
              </button>
            }
          />
          <FormDrawer
            title={`Edit Cold Lead — ${c.name}`}
            submit="Save Cold Lead"
            trigger={
              <button
                title="Edit"
                className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            }
            sections={[
              {
                title: "Cold Lead",
                fields: [
                  { label: "Name", value: c.name },
                  { label: "Phone", value: c.phone },
                  { label: "Source", type: "select", options: SOURCES, value: c.source },
                  { label: "Assigned To", type: "select", options: staffOptions, value: c.assigned },
                  {
                    label: "Status",
                    type: "select",
                    options: ["Not Called", "Called", "No Answer", "Interested"],
                    value: c.status,
                  },
                  { label: "Notes", type: "textarea", value: c.notes },
                ],
              },
            ]}
            onSubmit={(values) => {
              if (!c.recordId) return;
              updateCold.mutate({ id: c.recordId, input: { name: values["Name"] ?? c.name, phone: values["Phone"] ?? c.phone, source: values["Source"] ?? c.source, owner: values["Assigned To"] ?? c.assigned, status: values["Status"] ?? c.status, notes: values["Notes"] ?? c.notes } }, {
                onSuccess: () => toast.success("Cold contact updated"),
                onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update cold contact"),
              });
            }}
          />
          <Confirm
            title="Delete Cold Lead"
            description={`This will permanently remove ${c.name} from cold data. Continue?`}
            action="Delete"
            destructive
            onConfirm={() => c.recordId && deleteCold.mutate(c.recordId, {
              onSuccess: () => toast.success(`${c.name} removed from cold data`),
              onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete cold contact"),
            })}
            trigger={
              <button
                title="Delete"
                className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            }
          />
        </div>
      ),
    },
  ];
  const shown = all.filter((c) => cols[c.key] !== false);

  return (
    <div>
      <PageHeader title="Cold Data" subtitle="Dial, convert or edit your cold contact list." />
      {coldQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading cold contacts from the backend…</p>}
      {coldQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load cold contacts: {coldQuery.error instanceof Error ? coldQuery.error.message : "Please try again."}</p>}
      <Toolbar>
        <Dialpad onCall={(n) => {
          if (typeof window !== "undefined") window.location.href = `tel:${n.replace(/[^+\d*#]/g, "")}`;
          setDialLog((l) => [`${n} — dial request opened on this device.`, ...l]);
        }} />
        <Button size="sm" disabled={createDialer.isPending || updateDialer.isPending || totalCold === 0} onClick={() => createDialer.mutate({ name: `Cold Data — ${new Date().toLocaleDateString()}`, sourceModule: "cold-data", limit: Math.min(totalCold, 2000) }, {
          onSuccess: (campaign) => updateDialer.mutate({ id: campaign.id, input: { status: "Running" } }, {
            onSuccess: () => toast.success(`Dialer campaign started with ${campaign.total} cold contacts. Calls are placed from AutoDialer using your device phone app.`),
            onError: (error) => toast.error(error instanceof Error ? error.message : "Queue created but could not start campaign"),
          }),
          onError: (error) => toast.error(error instanceof Error ? error.message : "Could not start cold data dialing"),
        })}>
          <PhoneCall className="h-4 w-4" />
          Start Dialing ({totalCold.toLocaleString("en-IN")})
        </Button>
        <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] hover:bg-accent">
          <Upload className="h-4 w-4" />
          Bulk Upload
          <input className="sr-only" type="file" accept=".csv,.xlsx,.xls" onChange={(event) => {
            const file = event.target.files?.[0]; if (!file) return;
            void (async () => {
              try {
                const isCsv = file.name.toLowerCase().endsWith(".csv");
                const bytes = new Uint8Array(await file.arrayBuffer());
                let binary = ""; for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
                const base64 = isCsv ? undefined : btoa(binary);
                const csv = isCsv ? new TextDecoder().decode(bytes) : undefined;
                const result = await api.post<{ created: number; skipped: number; issues: Array<{ row: number; message: string }> }>("/workspace/cold-data/import", { filename: file.name, ...(csv !== undefined ? { csv } : { base64 }) });
                await coldQuery.refetch(); toast.success(`${result.created} contacts imported${result.skipped ? `, ${result.skipped} skipped` : ""}`);
                if (result.issues.length) toast.warning(`${result.issues.length} rows need review`);
              } catch (error) { toast.error(error instanceof Error ? error.message : "Could not import contacts"); }
              finally { event.target.value = ""; }
            })();
          }} />
        </label>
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
        <FormDrawer
          title="Filters"
          submit="Apply Filters"
          trigger={
            <Button variant="outline" size="sm">
              <Filter className="h-4 w-4" />
              Filters
            </Button>
          }
          sections={[
            {
              title: "Filter Cold Data",
              fields: [
                {
                  label: "Status",
                  type: "select",
                  options: ["All", "Not Called", "Called", "No Answer", "Interested"],
                },
                { label: "Source", type: "select", options: ["All", ...SOURCES] },
                { label: "Assigned To", type: "select", options: ["All", ...staffOptions] },
                { label: "From Date", type: "date" },
                { label: "To Date", type: "date" },
              ],
            },
          ]}
        />
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setCols({});
            setDialLog([]);
            setPage(0);
            toast.success("Cold data view reset");
          }}
        >
          <RotateCcw className="h-4 w-4" />
          Reset
        </Button>
      </Toolbar>
      <p className="mb-3 text-sm text-muted-foreground">
        Bulk upload cold contacts, convert them to CRM leads in 1 click, or dial them directly from
        the built-in dialpad.
      </p>
      {dialLog.length > 0 && (
        <Card title="Cold Notes (from Dialpad)" className="mb-3">
          <div className="space-y-1">
            {dialLog.slice(0, 5).map((n, i) => (
              <p key={i} className="text-sm text-muted-foreground">
                {n}
              </p>
            ))}
          </div>
        </Card>
      )}
      <DataTablePro<ColdRow>
        cols={shown}
        rows={rows}
        getRowId={(row) => row.id}
        selectable={false}
        label="cold contacts"
        defaultPerPage={perPage}
        empty="No cold contacts yet. Upload a CSV or Excel file to start."
        server={{
          page,
          perPage,
          total: totalCold,
          loading: coldQuery.isFetching,
          onPageChange: setPage,
          onPerPageChange: (next) => {
            setPerPage(next);
            setPage(0);
          },
        }}
      />
    </div>
  );
}
