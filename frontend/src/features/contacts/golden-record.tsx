import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  Calendar,
  CreditCard,
  FileText,
  Mail,
  MessageCircle,
  Phone,
  Plane,
  Receipt,
  Users,
  Wallet,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Avatar, Card, DescriptionList, Pill, Stat, Stats, StatusPill, TabBar, type Tone } from "@/components/crm/kit";
import { useLeadDetails } from "@/components/crm/lead-details-host";
import { askWhatsApp } from "@/components/crm/whatsapp-ask";
import { inr } from "@/lib/crm-data";
import { formatDate } from "@/lib/api/adapters";
import { useAllModuleRecords, useCompanySummary, useRecord, useTimeline } from "@/lib/api/hooks";
import type { RecordDto } from "@/lib/api/types";

type GoldenRecordType = "contact" | "company";

interface GoldenRecordDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: GoldenRecordType;
  recordId: string | null;
}

const phoneTail = (value: unknown): string => {
  const digits = String(value ?? "").replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
};

const str = (val: unknown): string => (typeof val === "string" ? val : val == null ? "" : String(val));

function matchRecord(
  candidate: RecordDto,
  type: GoldenRecordType,
  target: RecordDto,
  targetPhoneTail: string,
): boolean {
  const ext = (candidate.extra ?? {}) as Record<string, unknown>;
  if (type === "contact") {
    if (ext["customerRecordId"] === target.id) return true;
    const candPhone = phoneTail(candidate.phone || ext["customerPhone"] || ext["contactPhone"]);
    if (targetPhoneTail.length >= 10 && candPhone === targetPhoneTail) return true;
    const candEmail = (candidate.email || str(ext["customerEmail"])).trim().toLowerCase();
    const targetEmail = target.email.trim().toLowerCase();
    return Boolean(targetEmail && candEmail && candEmail === targetEmail);
  }
  const targetName = target.name.trim().toLowerCase();
  if (!targetName) return false;
  if (str(ext["companyId"]) === target.id) return true;
  const candCompany = str(ext["companyName"] || ext["company"]).trim().toLowerCase();
  return Boolean(candCompany && candCompany === targetName);
}

export function GoldenRecordDrawer({ open, onOpenChange, type, recordId }: GoldenRecordDrawerProps) {
  const navigate = useNavigate();
  const { openLead } = useLeadDetails();
  const [activeTab, setActiveTab] = useState<"Overview" | "Activity" | "Transactions" | "Tasks">("Overview");

  const customerQuery = useRecord("customers", open && type === "contact" ? recordId ?? undefined : undefined);
  const companyQuery = useRecord("companies", open && type === "company" ? recordId ?? undefined : undefined);
  const leadsQuery = useAllModuleRecords("leads", {}, { enabled: open && Boolean(recordId) });
  const bookingsQuery = useAllModuleRecords("bookings", {}, { enabled: open && Boolean(recordId) });
  const financeQuery = useAllModuleRecords("finance", {}, { enabled: open && Boolean(recordId) });
  const tasksQuery = useAllModuleRecords("tasks", {}, { enabled: open && Boolean(recordId) });
  const companySummary = useCompanySummary();
  const timelineQuery = useTimeline(open ? recordId ?? undefined : undefined);

  const record = type === "contact" ? customerQuery.data : companyQuery.data;
  const extra = (record?.extra ?? {}) as Record<string, unknown>;
  const targetPhone = phoneTail(record?.phone || extra["phone"]);

  const relatedLeads = useMemo(
    () => (record ? (leadsQuery.data?.items ?? []).filter((r) => matchRecord(r, type, record, targetPhone)) : []),
    [leadsQuery.data, record, type, targetPhone],
  );
  const relatedBookings = useMemo(
    () => (record ? (bookingsQuery.data?.items ?? []).filter((r) => matchRecord(r, type, record, targetPhone)) : []),
    [bookingsQuery.data, record, type, targetPhone],
  );
  const relatedInvoices = useMemo(
    () =>
      record
        ? (financeQuery.data?.items ?? []).filter(
            (r) => (r.tab === "Invoices" || !r.tab) && r.status !== "Cancelled" && matchRecord(r, type, record, targetPhone),
          )
        : [],
    [financeQuery.data, record, type, targetPhone],
  );
  const relatedTasks = useMemo(
    () => (record ? (tasksQuery.data?.items ?? []).filter((r) => matchRecord(r, type, record, targetPhone)) : []),
    [tasksQuery.data, record, type, targetPhone],
  );

  const summaryEntry = type === "company" && record ? companySummary.data?.companies[record.id] : undefined;
  const timelineEvents = timelineQuery.data?.events ?? [];

  const totalRevenue =
    summaryEntry?.revenue ??
    relatedInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
  const totalOutstanding =
    summaryEntry?.outstanding ??
    relatedInvoices
      .filter((inv) => inv.status !== "Paid" && inv.status !== "Cancelled")
      .reduce((sum, inv) => {
        const invExtra = (inv.extra ?? {}) as Record<string, unknown>;
        if (invExtra["balance"] !== undefined && invExtra["balance"] !== null) {
          return sum + Math.max(0, Number(invExtra["balance"]) || 0);
        }
        const paid = Number(invExtra["received"] ?? 0) || 0;
        return sum + Math.max(0, (Number(inv.amount) || 0) - paid);
      }, 0);
  const activeBookings = relatedBookings.filter((b) => !["Cancelled", "Completed"].includes(b.status)).length;
  const openTasksCount = relatedTasks.filter((t) => !["Done", "Completed", "Cancelled"].includes(t.status)).length;

  const isLoading = type === "contact" ? customerQuery.isLoading : companyQuery.isLoading;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
        <SheetHeader className="border-b border-border/60 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-4 pr-6">
            <div className="flex items-center gap-3.5">
              <Avatar
                name={record?.name || "?"}
                size={48}
                tone={type === "contact" ? "blue" : "violet"}
              />
              <div>
                <SheetTitle className="text-xl">{record?.name || (isLoading ? "Loading profile…" : "Profile")}</SheetTitle>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span>{type === "contact" ? "360° Traveller Profile" : "360° Corporate Account"}</span>
                  {record?.reference && <span>· {record.reference}</span>}
                  {record?.status && <StatusPill v={record.status} />}
                </div>
              </div>
            </div>
            {record && (
              <div className="flex flex-wrap items-center gap-1.5">
                {record.phone && (
                  <>
                    <Button asChild size="sm" variant="outline">
                      <a href={`tel:${record.phone.replace(/[^+\d*#]/g, "")}`}>
                        <Phone className="h-3.5 w-3.5" /> Call
                      </a>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={(e) => askWhatsApp({ name: record.name, phone: record.phone }, e.currentTarget)}
                    >
                      <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                    </Button>
                  </>
                )}
                {record.email && (
                  <Button asChild size="sm" variant="outline">
                    <a href={`mailto:${record.email}`}>
                      <Mail className="h-3.5 w-3.5" /> Email
                    </a>
                  </Button>
                )}
              </div>
            )}
          </div>
        </SheetHeader>

        {isLoading ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Loading unified customer record…</div>
        ) : !record ? (
          <div className="py-12 text-center text-sm text-muted-foreground">Record not found or unavailable.</div>
        ) : (
          <div className="mt-4 space-y-5">
            <Stats cols={4}>
              <Stat
                label="Total Billed"
                value={inr(totalRevenue)}
                sub={`${relatedInvoices.length} invoice${relatedInvoices.length === 1 ? "" : "s"}`}
                icon={<CreditCard className="h-4 w-4" />}
                tone="blue"
              />
              <Stat
                label="Outstanding"
                value={inr(totalOutstanding)}
                sub={totalOutstanding > 0 ? "Pending payment" : "All settled"}
                icon={<Wallet className="h-4 w-4" />}
                tone={totalOutstanding > 0 ? "red" : "green"}
              />
              <Stat
                label="Bookings"
                value={relatedBookings.length}
                sub={`${activeBookings} active`}
                icon={<Plane className="h-4 w-4" />}
                tone="violet"
              />
              <Stat
                label="Leads"
                value={relatedLeads.length}
                sub={`${openTasksCount} open tasks`}
                icon={<Users className="h-4 w-4" />}
                tone="orange"
              />
            </Stats>

            <TabBar
              tabs={["Overview", "Activity", "Transactions", "Tasks"]}
              value={activeTab}
              onChange={(v) => setActiveTab(v as typeof activeTab)}
              className="mb-0"
            />

            {activeTab === "Overview" && (
              <div className="space-y-4">
                <Card title={type === "contact" ? "Contact & Traveller Profile" : "Account & Billing Details"}>
                  <DescriptionList
                    cols={2}
                    items={[
                      { label: "Phone", value: record.phone || "—" },
                      { label: "Email", value: record.email || "—" },
                      ...(type === "contact"
                        ? [
                            { label: "Company", value: str(extra["companyName"]) || "—" },
                            { label: "Designation", value: str(extra["designation"]) || "—" },
                            { label: "City / Country", value: [str(extra["city"]), str(extra["country"])].filter(Boolean).join(", ") || "—" },
                            { label: "Source", value: record.source || "—" },
                            { label: "Passport", value: str(extra["passportNumber"]) || "—" },
                            { label: "Passport Expiry", value: str(extra["passportExpiry"]) ? formatDate(str(extra["passportExpiry"])) : "—" },
                            { label: "Nationality", value: str(extra["nationality"]) || "—" },
                            { label: "GSTIN", value: str(extra["gstin"]) || "—" },
                            { label: "Birthday", value: str(extra["birthday"]) ? formatDate(str(extra["birthday"])) : "—" },
                            { label: "Anniversary", value: str(extra["anniversary"]) ? formatDate(str(extra["anniversary"])) : "—" },
                          ]
                        : [
                            { label: "Industry", value: str(extra["industry"]) || "—" },
                            { label: "GSTIN", value: str(extra["gstin"]) || "—" },
                            { label: "PAN", value: str(extra["pan"]) || "—" },
                            { label: "Payment Terms", value: str(extra["paymentTerms"]) || "Net 30" },
                            { label: "Account Manager", value: record.owner || "Unassigned" },
                            { label: "Website", value: str(extra["website"]) || "—" },
                            { label: "Billing Address", value: [str(extra["billingAddress"]), str(extra["city"]), str(extra["state"]), str(extra["pincode"])].filter(Boolean).join(", ") || "—" },
                            { label: "Cost Centres", value: Array.isArray(extra["costCentres"]) && extra["costCentres"].length ? extra["costCentres"].join(", ") : "—" },
                            { label: "Travel Policy", value: str(extra["travelPolicy"]) || "—" },
                          ]),
                    ]}
                  />
                </Card>

                {type === "company" && summaryEntry && summaryEntry.contactList.length > 0 && (
                  <Card title={`Linked Contacts (${summaryEntry.contactList.length})`}>
                    <div className="space-y-2">
                      {summaryEntry.contactList.map((c) => (
                        <button
                          key={c.id}
                          onClick={() => {
                            onOpenChange(false);
                            void navigate({ to: "/contacts", search: { contact: c.id } as never });
                          }}
                          className="flex w-full items-center justify-between rounded-[12px] border border-border/70 p-2.5 text-left transition-colors hover:bg-muted/40"
                        >
                          <div className="flex items-center gap-2.5">
                            <Avatar name={c.name} size={30} tone="blue" />
                            <div>
                              <p className="text-sm font-medium">{c.name}</p>
                              <p className="text-xs text-muted-foreground">{[c.designation, c.phone].filter(Boolean).join(" · ")}</p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  </Card>
                )}

                {record.notes && (
                  <Card title="Notes">
                    <p className="text-sm text-muted-foreground">{record.notes}</p>
                  </Card>
                )}
              </div>
            )}

            {activeTab === "Activity" && (
              <div className="space-y-4">
                <Card title={`Communication Timeline (${timelineEvents.length})`}>
                  {timelineEvents.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No communication history recorded yet.</p>
                  ) : (
                    <ol className="space-y-3 border-l border-border pl-5">
                      {timelineEvents.map((event, index) => {
                        const meta = event.meta ?? {};
                        const actType = ["Call", "WhatsApp", "Email", "Meeting", "Note"].includes(str(meta["activityType"]))
                          ? str(meta["activityType"])
                          : "Note";
                        const tone: Tone =
                          actType === "Call" ? "blue" : actType === "WhatsApp" ? "green" : actType === "Email" ? "violet" : actType === "Meeting" ? "orange" : "gray";
                        const Icon =
                          actType === "Call" ? Phone : actType === "WhatsApp" ? MessageCircle : actType === "Email" ? Mail : actType === "Meeting" ? Calendar : FileText;
                        return (
                          <li key={event.id || index} className="relative">
                            <span className="absolute -left-[29px] grid h-6 w-6 place-items-center rounded-full border border-border bg-card text-muted-foreground">
                              <Icon className="h-3 w-3" />
                            </span>
                            <div className="rounded-[12px] border border-border/70 p-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <Pill tone={tone}>{actType}</Pill>
                                <span className="text-sm font-medium">{str(meta["title"]) || event.type}</span>
                                <span className="ml-auto text-xs text-muted-foreground">{formatDate(event.createdAt.slice(0, 10))}</span>
                              </div>
                              {(str(meta["description"]) || event.body) && (
                                <p className="mt-1 text-sm text-muted-foreground">{str(meta["description"]) || event.body}</p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </Card>

                <Card title={`Related Leads (${relatedLeads.length})`}>
                  {relatedLeads.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">No leads linked.</p>
                  ) : (
                    <div className="space-y-2">
                      {relatedLeads.map((lead) => (
                        <button
                          key={lead.id}
                          onClick={() => {
                            onOpenChange(false);
                            openLead(lead.id);
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-border/70 p-2.5 text-left transition-colors hover:bg-muted/40"
                        >
                          <div className="flex items-center gap-2.5">
                            <Avatar name={lead.name} size={30} tone="blue" />
                            <div>
                              <p className="text-sm font-medium">{lead.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {[lead.reference, lead.destination, lead.status].filter(Boolean).join(" · ")}
                              </p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 text-muted-foreground" />
                        </button>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {activeTab === "Transactions" && (
              <div className="space-y-4">
                <Card
                  title={`Invoices (${relatedInvoices.length})`}
                  actions={
                    <Button size="sm" variant="outline" onClick={() => { onOpenChange(false); void navigate({ to: "/invoices" }); }}>
                      <Receipt className="h-3.5 w-3.5" /> Open Invoices
                    </Button>
                  }
                >
                  {relatedInvoices.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No invoices raised yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {relatedInvoices.map((inv) => (
                        <button
                          key={inv.id}
                          onClick={() => { onOpenChange(false); void navigate({ to: "/invoices" }); }}
                          className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-border/70 p-3 text-left transition-colors hover:bg-muted/40"
                        >
                          <div>
                            <p className="text-sm font-medium">{inv.reference || `INV-${inv.id.slice(-6)}`}</p>
                            <p className="text-xs text-muted-foreground">{formatDate(inv.date)} · {inv.status}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-semibold">{inr(inv.amount || 0)}</p>
                            <StatusPill v={inv.status} />
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </Card>

                <Card
                  title={`Bookings (${relatedBookings.length})`}
                  actions={
                    <Button size="sm" variant="outline" onClick={() => { onOpenChange(false); void navigate({ to: "/bookings" }); }}>
                      <Plane className="h-3.5 w-3.5" /> Open Bookings
                    </Button>
                  }
                >
                  {relatedBookings.length === 0 ? (
                    <p className="py-6 text-center text-sm text-muted-foreground">No bookings linked yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {relatedBookings.map((booking) => (
                        <button
                          key={booking.id}
                          onClick={() => { onOpenChange(false); void navigate({ to: "/bookings", search: { open: booking.reference || booking.id } }); }}
                          className="flex w-full items-center justify-between gap-3 rounded-[12px] border border-border/70 p-3 text-left transition-colors hover:bg-muted/40"
                        >
                          <div className="flex items-center gap-2.5">
                            <Building2 className="h-4 w-4 text-primary" />
                            <div>
                              <p className="text-sm font-medium">{booking.reference || booking.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {[booking.destination, formatDate(booking.date), booking.status].filter(Boolean).join(" · ")}
                              </p>
                            </div>
                          </div>
                          <p className="text-sm font-semibold">{inr(booking.amount || 0)}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </Card>
              </div>
            )}

            {activeTab === "Tasks" && (
              <Card
                title={`Linked Tasks (${relatedTasks.length})`}
                actions={
                  <Button size="sm" variant="outline" onClick={() => { onOpenChange(false); void navigate({ to: "/tasks" }); }}>
                    Open Tasks
                  </Button>
                }
              >
                {relatedTasks.length === 0 ? (
                  <p className="py-6 text-center text-sm text-muted-foreground">No tasks linked yet.</p>
                ) : (
                  <div className="space-y-2">
                    {relatedTasks.map((task) => (
                      <div key={task.id} className="flex items-center justify-between gap-3 rounded-[12px] border border-border/70 p-3">
                        <div>
                          <p className="text-sm font-medium">{task.name}</p>
                          <p className="text-xs text-muted-foreground">Due {formatDate(task.date)}</p>
                        </div>
                        <StatusPill v={task.status} />
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
