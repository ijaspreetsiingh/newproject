import { useState } from "react";
import { ArrowRight, Building2, Calendar, CreditCard, FileText, Mail, MessageCircle, Phone, Plane, Receipt, Users, Wallet, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Avatar, Card, DescriptionList, PageHeader, Pill, Stat, Stats, type Tone } from "@/components/crm/kit";
import { inr } from "@/lib/crm-data";
import { formatDate } from "@/lib/api/adapters";
import { useModuleRecords, useRecord, useCompanySummary, useTimeline } from "@/lib/api/hooks";
import { numericId } from "@/lib/api/adapters";
import type { RecordDto } from "@/lib/api/types";

type GoldenRecordType = "contact" | "company";

interface GoldenRecordDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: GoldenRecordType;
  recordId: string | null;
}

export function GoldenRecordDrawer({ open, onOpenChange, type, recordId }: GoldenRecordDrawerProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "communications" | "transactions" | "documents">("overview");
  
  const customerQuery = useRecord("customers", type === "contact" ? recordId ?? undefined : undefined);
  const companyQuery = useRecord("companies", type === "company" ? recordId ?? undefined : undefined);
  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const bookingsQuery = useModuleRecords("bookings", { pageSize: 500 });
  const financeQuery = useModuleRecords("finance", { pageSize: 500 });
  const tasksQuery = useModuleRecords("tasks", { pageSize: 500 });
  const companySummary = useCompanySummary();
  const timelineQuery = useTimeline(recordId ?? undefined);

  const record = type === "contact" ? customerQuery.data : companyQuery.data;
  const isLoading = (type === "contact" ? customerQuery.isLoading : companyQuery.isLoading) || leadsQuery.isLoading || bookingsQuery.isLoading;
  const isError = (type === "contact" ? customerQuery.isError : companyQuery.isError) || leadsQuery.isError || bookingsQuery.isError;

  if (!record && open) return null;

  const extra = (record?.extra ?? {}) as Record<string, unknown>;

  const getString = (val: unknown): string => (typeof val === "string" ? val : String(val ?? ""));

  const relatedLeads = leadsQuery.data?.items?.filter((lead) => {
    const leadExtra = (lead.extra ?? {}) as Record<string, unknown>;
    if (type === "contact") {
      return lead.phone && extra["phone"] && lead.phone.replace(/\D/g, "") === getString(extra["phone"]).replace(/\D/g, "");
    }
    return getString(leadExtra["companyName"]) === record?.name;
  }) ?? [];

  const relatedBookings = bookingsQuery.data?.items?.filter((booking) => {
    const bookingExtra = (booking.extra ?? {}) as Record<string, unknown>;
    if (type === "contact") {
      return getString(bookingExtra["customerPhone"]) && extra["phone"] && getString(bookingExtra["customerPhone"]).replace(/\D/g, "") === getString(extra["phone"]).replace(/\D/g, "");
    }
    return getString(bookingExtra["companyName"]) === record?.name;
  }) ?? [];

  const relatedInvoices = financeQuery.data?.items?.filter((inv) => {
    const invExtra = (inv.extra ?? {}) as Record<string, unknown>;
    if (type === "contact") {
      return getString(invExtra["customerPhone"]) && extra["phone"] && getString(invExtra["customerPhone"]).replace(/\D/g, "") === getString(extra["phone"]).replace(/\D/g, "");
    }
    return getString(invExtra["companyName"]) === record?.name;
  }) ?? [];

  const relatedTasks = tasksQuery.data?.items?.filter((task) => {
    const taskExtra = (task.extra ?? {}) as Record<string, unknown>;
    if (type === "contact") {
      return getString(taskExtra["contactPhone"]) && extra["phone"] && getString(taskExtra["contactPhone"]).replace(/\D/g, "") === getString(extra["phone"]).replace(/\D/g, "");
    }
    return getString(taskExtra["companyName"]) === record?.name;
  }) ?? [];

  const timelineEvents = timelineQuery.data?.events ?? [];

  const totalRevenue = relatedInvoices.reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const totalOutstanding = relatedInvoices
    .filter((inv) => inv.status !== "Paid" && inv.status !== "Cancelled")
    .reduce((sum, inv) => sum + (inv.amount || 0), 0);
  const activeBookings = relatedBookings.filter((b) => !["Cancelled", "Completed"].includes(b.status)).length;

  if (!open) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full max-w-4xl overflow-y-auto">
        <SheetHeader>
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4">
              <Avatar 
                name={record?.name || "?"} 
                size={56} 
                tone={type === "contact" ? "blue" : "violet"} 
              />
              <div>
                <SheetTitle className="text-2xl">{record?.name || "Loading…"}</SheetTitle>
                <p className="text-sm text-muted-foreground">
                  {type === "contact" ? "Contact" : "Company"} · {record?.reference || "No reference"}
                </p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </SheetHeader>

        <div className="space-y-5 mt-4">
          <div className="border-b">
            <nav className="flex gap-1" role="tablist">
              {[
                { id: "overview", label: "Overview", icon: Users },
                { id: "communications", label: "Communications", icon: MessageCircle },
                { id: "transactions", label: "Transactions", icon: CreditCard },
                { id: "documents", label: "Documents", icon: FileText },
              ].map((tab) => (
                <Button
                  key={tab.id}
                  variant={activeTab === tab.id ? "default" : "ghost"}
                  size="sm"
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  role="tab"
                  aria-selected={activeTab === tab.id}
                >
                  <tab.icon className="h-4 w-4" />
                  {tab.label}
                </Button>
              ))}
            </nav>
          </div>

          {activeTab === "overview" && (
            <div className="space-y-5">
              <Stats cols={4}>
                <Stat
                  label="Total Revenue"
                  value={inr(totalRevenue)}
                  icon={<CreditCard className="h-4 w-4" />}
                  tone="blue"
                />
                <Stat
                  label="Outstanding"
                  value={inr(totalOutstanding)}
                  icon={<Wallet className="h-4 w-4" />}
                  tone={totalOutstanding > 0 ? "red" : "green"}
                />
                <Stat
                  label="Active Bookings"
                  value={activeBookings}
                  icon={<Plane className="h-4 w-4" />}
                  tone="violet"
                />
                <Stat
                  label="Open Tasks"
                  value={relatedTasks.filter((t) => t.status !== "Done" && t.status !== "Cancelled").length}
                  icon={<FileText className="h-4 w-4" />}
                  tone="orange"
                />
              </Stats>

              <Card title={type === "contact" ? "Contact Details" : "Company Details"}>
                <DescriptionList items={[
                  { label: "Phone", value: getString(extra["phone"]) },
                  { label: "Email", value: getString(extra["email"]) },
                  ...(type === "contact" ? [
                    { label: "Company", value: getString(extra["companyName"]) },
                    { label: "Designation", value: getString(extra["designation"]) },
                    { label: "City", value: getString(extra["city"]) },
                    { label: "Country", value: getString(extra["country"]) },
                    { label: "GSTIN", value: getString(extra["gstin"]) },
                    { label: "PAN", value: getString(extra["pan"]) },
                    { label: "Passport", value: getString(extra["passportNumber"]) },
                    { label: "Nationality", value: getString(extra["nationality"]) },
                    { label: "Birthday", value: getString(extra["birthday"]) },
                    { label: "Anniversary", value: getString(extra["anniversary"]) },
                    { label: "Status", value: <Pill tone="blue">{record?.status || "—"}</Pill> },
                  ] : [
                    { label: "Website", value: getString(extra["website"]) },
                    { label: "Industry", value: getString(extra["industry"]) },
                    { label: "GSTIN", value: getString(extra["gstin"]) },
                    { label: "PAN", value: getString(extra["pan"]) },
                    { label: "Billing Address", value: getString(extra["billingAddress"]) },
                    { label: "City", value: getString(extra["city"]) },
                    { label: "State", value: getString(extra["state"]) },
                    { label: "Country", value: getString(extra["country"]) },
                    { label: "Pincode", value: getString(extra["pincode"]) },
                    { label: "Size", value: getString(extra["size"]) },
                    { label: "Status", value: <Pill tone="violet">{record?.status || "—"}</Pill> },
                    { label: "Account Manager", value: getString(extra["accountManager"]) },
                    { label: "Payment Terms", value: getString(extra["paymentTerms"]) },
                    { label: "Travel Policy", value: getString(extra["travelPolicy"]) },
                  ])
                ]} cols={2} />
              </Card>
            </div>
          )}

          {activeTab === "communications" && (
            <div className="space-y-5">
              <Card title="Timeline">
                {timelineEvents.length === 0 ? (
                  <div className="grid place-items-center py-8 text-sm text-muted-foreground">
                    No communication history recorded.
                  </div>
                ) : (
                  <ol className="space-y-3 border-l pl-5">
                    {timelineEvents.map((event, index) => {
                      const meta = event.meta ?? {};
                      const type = ["Call", "WhatsApp", "Email", "Meeting", "Note"].includes(
                        String(meta["activityType"] ?? ""),
                      ) ? (String(meta["activityType"]) as "Call" | "WhatsApp" | "Email" | "Meeting" | "Note") : "Note";
                      const tone: Tone = type === "Call" ? "blue" : type === "WhatsApp" ? "green" : type === "Email" ? "violet" : type === "Meeting" ? "orange" : "gray";
                      const Icon = type === "Call" ? Phone : type === "WhatsApp" ? MessageCircle : type === "Email" ? Mail : type === "Meeting" ? Calendar : FileText;
                      return (
                        <li key={event.id || index} className="relative">
                          <span className={`absolute -left-[22px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-card ${tone === "blue" ? "bg-primary/20 text-primary" : tone === "green" ? "bg-success/20 text-success" : tone === "violet" ? "bg-violet/20 text-violet" : tone === "orange" ? "bg-warning/20 text-warning" : "bg-muted/50 text-muted-foreground"}`}>
                            <Icon className="h-3 w-3" />
                          </span>
                          <div className="rounded-lg border p-3">
                            <div className="flex items-center gap-2">
                              <Pill tone={tone}>{type}</Pill>
                              <span className="text-sm font-medium">{String(meta["title"] ?? event.type)}</span>
                            </div>
                            <p className="mt-1 text-sm text-muted-foreground">{String(meta["description"] ?? event.body ?? "")}</p>
                            <p className="mt-1 text-xs text-muted-foreground">{formatDate(event.createdAt.slice(0, 10))}</p>
                          </div>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </Card>

              <Card title={`Related Leads (${relatedLeads.length})`}>
                {relatedLeads.length === 0 ? (
                  <div className="grid place-items-center py-8 text-sm text-muted-foreground">No leads linked.</div>
                ) : (
                  <div className="space-y-2">
                    {relatedLeads.map((lead) => {
                      const leadExtra = (lead.extra ?? {}) as Record<string, unknown>;
                      return (
                        <Button
                          key={lead.id}
                          variant="outline"
                          className="w-full justify-start gap-3"
                          onClick={() => toast.info(`Navigate to lead ${lead.reference}`)}
                        >
                          <Avatar name={lead.name} size={32} tone="blue" />
                          <div className="text-left">
                            <p className="font-medium">{lead.name}</p>
                            <p className="text-xs text-muted-foreground">{lead.reference} · {getString(leadExtra["status"]) || lead.status || "—"}</p>
                          </div>
                          <ArrowRight className="h-4 w-4 ml-auto" />
                        </Button>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}

          {activeTab === "transactions" && (
            <div className="space-y-5">
              <Card title={`Invoices (${relatedInvoices.length}) · ${inr(totalRevenue)} total`}>
                {relatedInvoices.length === 0 ? (
                  <div className="grid place-items-center py-8 text-sm text-muted-foreground">No invoices.</div>
                ) : (
                  <div className="space-y-2">
                    {relatedInvoices.map((inv) => {
                      const invExtra = (inv.extra ?? {}) as Record<string, unknown>;
                      return (
                        <Button
                          key={inv.id}
                          variant="outline"
                          className="w-full justify-start gap-3"
                        >
                          <div className="flex-1 text-left">
                            <p className="font-medium">{inv.reference || `INV-${inv.id.slice(-6)}`}</p>
                            <p className="text-xs text-muted-foreground">{inv.date} · {inv.status}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{inr(inv.amount || 0)}</p>
                            <p className="text-xs text-muted-foreground">{inv.currency || "INR"}</p>
                          </div>
                        </Button>
                      );
                    })}
                  </div>
                )}
              </Card>

              <Card title={`Bookings (${relatedBookings.length}) · ${activeBookings} active`}>
                {relatedBookings.length === 0 ? (
                  <div className="grid place-items-center py-8 text-sm text-muted-foreground">No bookings.</div>
                ) : (
                  <div className="space-y-2">
                    {relatedBookings.map((booking) => {
                      const bookingExtra = (booking.extra ?? {}) as Record<string, unknown>;
                      return (
                        <Button
                          key={booking.id}
                          variant="outline"
                          className="w-full justify-start gap-3"
                        >
                          <Plane className="h-5 w-5" />
                          <div className="flex-1 text-left">
                            <p className="font-medium">{booking.name || booking.destination}</p>
                            <p className="text-xs text-muted-foreground">{booking.date} · {booking.status}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold">{inr(booking.amount || 0)}</p>
                          </div>
                        </Button>
                      );
                    })}
                  </div>
                )}
              </Card>
            </div>
          )}

          {activeTab === "documents" && (
            <div className="space-y-5">
              <Card title={`Tasks (${relatedTasks.length})`}>
                {relatedTasks.length === 0 ? (
                  <div className="grid place-items-center py-8 text-sm text-muted-foreground">No tasks.</div>
                ) : (
                  <div className="space-y-2">
                    {relatedTasks.map((task) => (
                      <Button
                        key={task.id}
                        variant="outline"
                        className="w-full justify-start gap-3"
                      >
                        <FileText className="h-5 w-5" />
                        <div className="flex-1 text-left">
                          <p className="font-medium">{task.name}</p>
                          <p className="text-xs text-muted-foreground">{task.status} · Due: {task.date}</p>
                        </div>
                      </Button>
                    ))}
                  </div>
                )}
              </Card>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}