import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  BellRing,
  CheckCircle2,
  ClipboardList,
  Mail,
  MessageCircle,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Card,
  DataTablePro,
  Empty,
  PageHeader,
  Pill,
  SearchBox,
  SkeletonTable,
  Stat,
  Stats,
  Toolbar,
  meta,
  type ProCol,
  type Tone,
} from "@/components/crm/kit";
import {
  useAddVisaItem,
  useDeleteVisaItem,
  useModuleRecords,
  useSendVisaEmail,
  useSendVisaWhatsApp,
  useUpdateRecord,
  useUpdateVisaItem,
  useVisaChecklist,
  useVisaPending,
  useVisaRemind,
} from "@/lib/api/hooks";
import { errorMessage } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import type { RecordDto, VisaChecklistItemDto } from "@/lib/api/types";

export const Route = createFileRoute("/visa")({
  head: () =>
    meta(
      "Visa Desk",
      "Track every visa application's documents and chase whatever is still missing over WhatsApp or email in seconds.",
    ),
  component: VisaDesk,
});

const inp =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";

const CHECKLIST_STATUSES = ["pending", "received", "verified", "rejected"] as const;

const TRAVELLER_TYPES = ["Adult", "Child", "Infant"] as const;
type TravellerType = (typeof TRAVELLER_TYPES)[number];

type TravellerIdentity = {
  passportNumber: string;
  passportExpiry: string;
  nationality: string;
  travellerType: TravellerType;
};

/**
 * Traveller identity lives in the application record's `extra` JSON, exactly
 * where the contacts screen keeps the same fields. The visa desk needs the
 * passport number and its expiry on the application itself: a passport that
 * runs out inside six months cannot be used to apply at all.
 */
function readIdentity(extra: Record<string, unknown> | undefined): TravellerIdentity {
  const source = extra ?? {};
  const type = String(source["travellerType"] ?? "Adult");
  return {
    passportNumber: String(source["passportNumber"] ?? ""),
    passportExpiry: String(source["passportExpiry"] ?? ""),
    nationality: String(source["nationality"] ?? ""),
    travellerType: (TRAVELLER_TYPES as readonly string[]).includes(type)
      ? (type as TravellerType)
      : "Adult",
  };
}

/** True when a passport expires inside six months — the usual visa floor. */
function passportExpiryWarning(value: string): boolean {
  if (!value) return false;
  const expiry = new Date(value);
  if (Number.isNaN(expiry.getTime())) return false;
  const sixMonths = new Date();
  sixMonths.setMonth(sixMonths.getMonth() + 6);
  return expiry < sixMonths;
}

const STATUS_TONE: Record<VisaChecklistItemDto["status"], Tone> = {
  pending: "orange",
  received: "blue",
  verified: "green",
  rejected: "red",
};

function VisaDesk() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<RecordDto | null>(null);

  const recordsQuery = useModuleRecords("visa", {
    page: 1,
    pageSize: 200,
    q,
    sort: "updatedAt",
    order: "desc",
  });
  const pendingQuery = useVisaPending();

  const pendingById = useMemo(
    () => new Map((pendingQuery.data ?? []).map((row) => [row.id, row])),
    [pendingQuery.data],
  );

  const rows = recordsQuery.data?.items ?? [];
  const total = recordsQuery.data?.meta?.total ?? rows.length;
  const awaiting = (pendingQuery.data ?? []).filter((row) => row.pending > 0).length;
  const missingDocs = (pendingQuery.data ?? []).reduce((sum, row) => sum + row.pending, 0);
  const ready = (pendingQuery.data ?? []).filter((row) => row.tracked > 0 && row.pending === 0).length;

  const cols: ProCol<RecordDto>[] = [
    {
      key: "reference",
      label: "Reference",
      render: (r) => <span className="font-mono text-xs">{r.reference || "—"}</span>,
    },
    { key: "name", label: "Traveller", render: (r) => r.name || "—" },
    { key: "destination", label: "Destination", render: (r) => r.destination || "—" },
    { key: "status", label: "Status", render: (r) => <Pill tone="gray">{r.status || "—"}</Pill> },
    {
      key: "documents",
      label: "Documents",
      render: (r) => {
        const p = pendingById.get(r.id);
        if (!p || p.tracked === 0) return <span className="text-xs text-muted-foreground">Not started</span>;
        if (p.pending === 0) return <Pill tone="green">All in</Pill>;
        return <Pill tone="orange">{p.pending} pending</Pill>;
      },
    },
    { key: "date", label: "Target", render: (r) => r.date || "—" },
    {
      key: "actions",
      label: "",
      render: (r) => (
        <Button size="sm" variant="outline" onClick={() => setSelected(r)}>
          Open checklist
        </Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Visa Desk"
        subtitle="Every application's document checklist in one place — and the missing ones a message away."
        help="Open an application to tick off documents, then send the outstanding list to the traveller on WhatsApp or by email."
        actions={
          <Button size="sm" onClick={() => window.location.assign("/m/visa")}>
            New Application
          </Button>
        }
      />

      <Stats cols={4}>
        <Stat label="Applications" value={total} icon={<ClipboardList className="h-4 w-4" />} tone="blue" />
        <Stat label="Awaiting documents" value={awaiting} icon={<Users className="h-4 w-4" />} tone="orange" />
        <Stat label="Documents pending" value={missingDocs} icon={<BellRing className="h-4 w-4" />} tone="red" />
        <Stat label="Ready to submit" value={ready} icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
      </Stats>

      <Toolbar>
        <SearchBox placeholder="Search applications by traveller or reference…" value={q} onChange={setQ} />
      </Toolbar>

      {recordsQuery.isLoading ? (
        <SkeletonTable rows={6} cols={6} />
      ) : rows.length === 0 ? (
        <Card>
          <Empty text="No visa applications yet. Visa applications live in the Visa module — create one there and its document checklist appears here." />
        </Card>
      ) : (
        <DataTablePro
          cols={cols}
          rows={rows}
          getRowId={(r) => r.id}
          onRowClick={(r) => setSelected(r)}
          selectable={false}
          label="applications"
          empty="No visa applications match your search"
        />
      )}

      <Sheet open={!!selected} onOpenChange={(open) => !open && setSelected(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-[560px]">
          {selected && <VisaDetail record={selected} onClose={() => setSelected(null)} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function VisaDetail({ record, onClose }: { record: RecordDto; onClose: () => void }) {
  const checklist = useVisaChecklist(record.id);
  const updateItem = useUpdateVisaItem();
  const addItem = useAddVisaItem();
  const deleteItem = useDeleteVisaItem();
  const sendWhatsApp = useSendVisaWhatsApp();
  const sendEmail = useSendVisaEmail();
  const remind = useVisaRemind();
  const updateRecord = useUpdateRecord("visa");
  const [newLabel, setNewLabel] = useState("");
  const [identity, setIdentity] = useState<TravellerIdentity>(() => readIdentity(record.extra));

  const data = checklist.data;

  // Re-seed the form whenever a different application is opened.
  useEffect(() => {
    setIdentity(readIdentity(record.extra));
  }, [record.id, record.extra]);

  const saveIdentity = () => {
    updateRecord.mutate(
      { id: record.id, input: { extra: { ...record.extra, ...identity } } },
      {
        onSuccess: () => toast.success("Traveller details saved"),
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  useEffect(() => {
    if (checklist.isError) toast.error(errorMessage(checklist.error));
  }, [checklist.isError, checklist.error]);

  const setStatus = (item: VisaChecklistItemDto, status: VisaChecklistItemDto["status"]) => {
    updateItem.mutate(
      { id: item.id, input: { status } },
      { onError: (error) => toast.error(errorMessage(error)) },
    );
  };

  const addNew = () => {
    const label = newLabel.trim();
    if (label.length < 2) {
      toast.error("Give the document a name first");
      return;
    }
    addItem.mutate(
      { recordId: record.id, label },
      {
        onSuccess: () => {
          setNewLabel("");
          toast.success(`Added “${label}”`);
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  const onWhatsApp = async () => {
    try {
      const result = await sendWhatsApp.mutateAsync({ recordId: record.id });
      if (result.status === "sent") toast.success(`Checklist sent on WhatsApp to ${result.to}`);
      else if (result.status === "queued")
        toast.warning("Queued — connect WhatsApp in Settings → Channels to deliver it for real");
      else toast.error("WhatsApp delivery failed. Check the channel settings.");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onEmail = async () => {
    try {
      const result = await sendEmail.mutateAsync({ recordId: record.id });
      if (result.status === "sent") toast.success(`Checklist emailed to ${result.to}`);
      else if (result.status === "queued")
        toast.warning("Queued — set up the email account in Settings → Channels to send it for real");
      else toast.error("Email delivery failed. Check the channel settings.");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onRemind = () => {
    remind.mutate(record.id, {
      onSuccess: (result) =>
        toast.success(
          result.missing.length > 0
            ? `Reminder task created — ${result.missing.length} document(s) still pending`
            : "Reminder task created — every required document is in",
        ),
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  const summary = data?.summary;

  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex flex-wrap items-center gap-2">
          {record.name || record.reference}
          <span className="font-mono text-xs text-muted-foreground">{record.reference}</span>
        </SheetTitle>
      </SheetHeader>

      <div className="mt-4 space-y-5">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Pill tone="gray">{record.status || "—"}</Pill>
          {record.destination && <Pill tone="blue">{record.destination}</Pill>}
          {record.phone && <span className="text-xs text-muted-foreground">{record.phone}</span>}
          {record.email && <span className="text-xs text-muted-foreground">{record.email}</span>}
        </div>

        {summary && (
          <div className="grid grid-cols-3 gap-2">
            <Metric label="Verified" value={summary.verified} tone="green" />
            <Metric label="Received" value={summary.received} tone="blue" />
            <Metric label="Pending" value={summary.pending} tone="orange" />
          </div>
        )}

        {summary?.ready && (
          <div className="flex items-center gap-2 rounded-[12px] border border-success/30 bg-success-soft px-3 py-2 text-sm text-success">
            <BadgeCheck className="h-4 w-4" />
            Every required document is verified — ready to submit.
          </div>
        )}

        <div>
          <h4 className="mb-2 text-sm font-semibold text-foreground">Traveller identity</h4>
          <div className="grid grid-cols-1 gap-3 rounded-[12px] border border-border/70 bg-muted/25 p-3 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-muted-foreground">Passport number</span>
              <input
                className={inp}
                value={identity.passportNumber}
                onChange={(event) => setIdentity({ ...identity, passportNumber: event.target.value })}
                placeholder="e.g. M1234567"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-muted-foreground">Passport expiry</span>
              <input
                type="date"
                className={inp}
                value={identity.passportExpiry}
                onChange={(event) => setIdentity({ ...identity, passportExpiry: event.target.value })}
              />
              {passportExpiryWarning(identity.passportExpiry) && (
                <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-destructive">
                  <AlertTriangle className="h-3 w-3" />
                  Expires within 6 months — most consulates will refuse this passport.
                </span>
              )}
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-muted-foreground">Nationality</span>
              <input
                className={inp}
                value={identity.nationality}
                onChange={(event) => setIdentity({ ...identity, nationality: event.target.value })}
                placeholder="Indian"
              />
            </label>
            <label className="block text-xs">
              <span className="mb-1 block font-medium text-muted-foreground">Traveller type</span>
              <select
                className={inp}
                value={identity.travellerType}
                onChange={(event) =>
                  setIdentity({ ...identity, travellerType: event.target.value as TravellerType })
                }
              >
                {TRAVELLER_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="mt-2 flex justify-end">
            <Button variant="outline" size="sm" onClick={saveIdentity} disabled={updateRecord.isPending}>
              Save details
            </Button>
          </div>
        </div>

        <div>
          <h4 className="mb-2 text-sm font-semibold text-foreground">Documents</h4>
          {checklist.isLoading ? (
            <SkeletonTable rows={5} cols={2} />
          ) : (
            <div className="space-y-2">
              {(data?.items ?? []).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-2 rounded-[12px] border border-border/70 bg-muted/25 p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-foreground" title={item.label}>
                      {item.label}
                      {!item.required && <span className="ml-2 text-[11px] text-muted-foreground">optional</span>}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {CHECKLIST_STATUSES.map((status) => (
                      <button
                        key={status}
                        onClick={() => setStatus(item, status)}
                        disabled={updateItem.isPending}
                        className={cn(
                          "rounded-full px-2.5 py-1 text-[11px] font-medium capitalize transition-colors disabled:opacity-50",
                          item.status === status
                            ? "bg-primary text-primary-foreground"
                            : "bg-card text-muted-foreground hover:bg-accent",
                        )}
                      >
                        {status}
                      </button>
                    ))}
                    <button
                      title="Remove document"
                      onClick={() =>
                        deleteItem.mutate(item.id, {
                          onError: (error) => toast.error(errorMessage(error)),
                        })
                      }
                      className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-destructive hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {(data?.items ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground">No checklist items yet — add the first document below.</p>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <input
            className={inp}
            placeholder="Add a document (e.g. Covering letter)"
            value={newLabel}
            onChange={(event) => setNewLabel(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") addNew();
            }}
          />
          <Button variant="outline" size="sm" onClick={addNew} disabled={addItem.isPending}>
            <Plus className="h-4 w-4" />
            Add
          </Button>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-border/70 pt-4">
          <Button onClick={() => void onWhatsApp()} disabled={sendWhatsApp.isPending}>
            <MessageCircle className="h-4 w-4" />
            Send on WhatsApp
          </Button>
          <Button variant="outline" onClick={() => void onEmail()} disabled={sendEmail.isPending}>
            <Mail className="h-4 w-4" />
            Send email
          </Button>
          <Button variant="outline" onClick={onRemind} disabled={remind.isPending}>
            <BellRing className="h-4 w-4" />
            Create reminder task
          </Button>
          <Button variant="ghost" className="ml-auto" onClick={onClose}>
            Close
          </Button>
        </div>
      </div>
    </>
  );
}

function Metric({ label, value, tone }: { label: string; value: number; tone: Tone }) {
  return (
    <div className="rounded-[12px] border border-border/70 bg-card p-3 text-center">
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{label}</p>
      <p className={cn("mt-0.5 text-lg font-semibold", tone === "green" && "text-success", tone === "orange" && "text-warning", tone === "blue" && "text-primary")}>
        {value}
      </p>
    </div>
  );
}
