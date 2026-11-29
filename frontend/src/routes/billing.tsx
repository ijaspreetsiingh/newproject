import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import {
  BadgeCheck,
  CalendarClock,
  Check,
  CreditCard,
  Info,
  Receipt,
  Sparkles,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  useBillingInvoices,
  useBillingPlans,
  useSubscription,
  useUpdateSubscription,
} from "@/lib/api/hooks";
import { formatDate } from "@/lib/api/adapters";
import { errorMessage } from "@/lib/api/auth";
import { api } from "@/lib/api/client";
import { Button } from "@/components/ui/button";
import {
  Card,
  DataTablePro,
  Empty,
  meta,
  PageHeader,
  Pill,
  Progress,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  type ProCol,
} from "@/components/crm/kit";

export const Route = createFileRoute("/billing")({
  head: () =>
    meta(
      "Billing & Subscription",
      "Your Traveldesk plan, seats, usage meters and billing history.",
    ),
  component: Billing,
});

type Tab = "Subscription" | "Plans" | "Invoices";
type InvoiceRow = {
  id: string;
  number: string;
  date: string;
  amount: number | string;
  currency: string;
  status: string;
};

const TABS: Tab[] = ["Subscription", "Plans", "Invoices"];

/** Formats a plan/invoice amount using its own currency code. */
function money(value: number | string, currency: string): string {
  const n = Number(value);
  if (!Number.isFinite(n)) return String(value);
  const symbol =
    currency === "INR" ? "₹" : currency === "USD" ? "$" : currency === "EUR" ? "€" : "";
  return `${symbol}${n.toLocaleString("en-IN")}`;
}

function metricLabel(metric: string): string {
  return metric.charAt(0).toUpperCase() + metric.slice(1);
}

function Billing() {
  const [tab, setTab] = useState<Tab>("Subscription");
  const subQuery = useSubscription();
  const plansQuery = useBillingPlans();
  const invoicesQuery = useBillingInvoices();
  const updateSub = useUpdateSubscription();

  const data = subQuery.data;

  if (subQuery.isLoading) {
    return (
      <div className="space-y-5">
        <PageHeader title="Billing & Subscription" />
        <Card>
          <p className="text-sm text-muted-foreground">Loading subscription…</p>
        </Card>
      </div>
    );
  }

  if (subQuery.isError || !data) {
    return (
      <div className="space-y-5">
        <PageHeader title="Billing & Subscription" />
        <Empty text={errorMessage(subQuery.error) || "Could not load your subscription."} />
      </div>
    );
  }

  const { subscription, plan, usage } = data;
  const cancelPending = subscription.cancelAtPeriodEnd;
  const cycleAmount = subscription.billingCycle === "Yearly" ? plan.priceYearly : plan.priceMonthly;

  const toggleCancel = () => {
    updateSub.mutate(
      { cancelAtPeriodEnd: !cancelPending },
      {
        onSuccess: () =>
          toast.success(
            cancelPending ? "Subscription resumed" : "Subscription will end at the period end",
          ),
        onError: (e) => toast.error(errorMessage(e) || "Could not update the subscription"),
      },
    );
  };

  const invoiceCols: ProCol<InvoiceRow>[] = [
    {
      key: "number",
      label: "Invoice",
      render: (r) => <span className="font-medium">{r.number}</span>,
    },
    { key: "date", label: "Date", render: (r) => formatDate(r.date), sortValue: (r) => r.date },
    {
      key: "amount",
      label: "Amount",
      align: "right",
      render: (r) => money(r.amount, r.currency),
      sortValue: (r) => Number(r.amount) || 0,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Billing & Subscription"
        subtitle={`${plan.name} · ${subscription.billingCycle} · renews ${formatDate(subscription.currentPeriodEnd)}`}
      />

      <Stats>
        <Stat
          label="Current Plan"
          value={plan.name}
          sub={subscription.status}
          icon={<BadgeCheck className="h-5 w-5" />}
          tone={subscription.status.toLowerCase() === "active" ? "green" : "orange"}
        />
        <Stat
          label="Billing Cycle"
          value={subscription.billingCycle}
          sub={`${money(cycleAmount, plan.currency)} / ${subscription.billingCycle === "Yearly" ? "year" : "month"}`}
          icon={<CreditCard className="h-5 w-5" />}
          tone="blue"
        />
        <Stat
          label="Seats"
          value={subscription.seats}
          sub="Licensed members"
          icon={<Users className="h-5 w-5" />}
          tone="violet"
        />
        <Stat
          label="Renews On"
          value={formatDate(subscription.currentPeriodEnd)}
          sub={cancelPending ? "Cancels at period end" : "Auto-renews"}
          icon={<CalendarClock className="h-5 w-5" />}
          tone={cancelPending ? "red" : "green"}
        />
      </Stats>

      <TabBar tabs={TABS} value={tab} onChange={(v) => setTab(v as Tab)} />

      {tab === "Subscription" && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card title="Current Plan" className="lg:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <p className="text-[17px] font-semibold tracking-[-0.02em]">{plan.name}</p>
                  <StatusPill v={subscription.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                  {money(cycleAmount, plan.currency)} billed{" "}
                  {subscription.billingCycle === "Yearly" ? "yearly" : "monthly"} ·{" "}
                  {subscription.seats} {subscription.seats === 1 ? "seat" : "seats"}
                </p>
              </div>
              <Button
                variant={cancelPending ? "default" : "outline"}
                size="sm"
                onClick={toggleCancel}
                disabled={updateSub.isPending}
              >
                {cancelPending ? "Resume subscription" : "Cancel at period end"}
              </Button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-[12px] border border-border/60 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Period start
                </p>
                <p className="mt-1 text-sm">{formatDate(subscription.currentPeriodStart)}</p>
              </div>
              <div className="rounded-[12px] border border-border/60 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Period end
                </p>
                <p className="mt-1 text-sm">{formatDate(subscription.currentPeriodEnd)}</p>
              </div>
            </div>

            {plan.features.length > 0 && (
              <div className="mt-4">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Included in this plan
                </p>
                <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 shrink-0 text-success" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="mt-4 flex items-start gap-2 rounded-[12px] bg-muted/50 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Plan, seat and billing-cycle changes are handled by your Traveldesk account manager.
              You can cancel or resume the current plan from here.
            </p>
          </Card>

          <Card title="Usage this period">
            <div className="space-y-4">
              {usage.map((m) => {
                const limit = m.limit ?? null;
                const capped = limit !== null;
                const tone = !capped
                  ? "blue"
                  : m.used >= limit
                    ? "red"
                    : m.used / limit > 0.8
                      ? "orange"
                      : "green";
                return (
                  <div key={m.metric} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground">{metricLabel(m.metric)}</span>
                      <span className="text-muted-foreground">
                        {m.used} {capped ? `/ ${limit}` : "/ unlimited"}
                      </span>
                    </div>
                    <Progress
                      value={m.used}
                      max={capped ? limit : Math.max(m.used, 1)}
                      tone={tone}
                      showLabel={capped}
                    />
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      )}

      {tab === "Plans" && (
        <>
          {plansQuery.isLoading && (
            <Card>
              <p className="text-sm text-muted-foreground">Loading plans…</p>
            </Card>
          )}
          {plansQuery.isError && (
            <Empty text={errorMessage(plansQuery.error) || "Could not load plans."} />
          )}
          {plansQuery.data && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {plansQuery.data.map((p) => {
                const current = p.key === plan.key;
                return (
                  <Card key={p.key} className={current ? "ring-2 ring-primary/40" : ""}>
                    <div className="flex items-center justify-between">
                      <p className="text-[15px] font-semibold tracking-[-0.02em]">{p.name}</p>
                      <div className="flex items-center gap-1.5">
                        {p.popular && (
                          <Pill tone="violet">
                            <Sparkles className="h-3 w-3" /> Popular
                          </Pill>
                        )}
                        {current && <Pill tone="green">Current</Pill>}
                      </div>
                    </div>
                    <p className="mt-3 text-[26px] font-semibold tracking-[-0.035em]">
                      {money(p.priceMonthly, p.currency)}
                      <span className="text-sm font-normal text-muted-foreground"> / mo</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {money(p.priceYearly, p.currency)} billed yearly
                    </p>

                    {p.features.length > 0 && (
                      <ul className="mt-4 space-y-1.5">
                        {p.features.map((f) => (
                          <li key={f} className="flex items-center gap-2 text-sm">
                            <Check className="h-4 w-4 shrink-0 text-success" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {Object.entries(p.limits).map(([k, v]) => (
                        <Pill key={k} tone="gray">
                          {metricLabel(k)}: {v}
                        </Pill>
                      ))}
                    </div>

                    {!current && (
                      <button
                        onClick={async () => {
                          try {
                            const res = await api.post<{ url: string; sessionId: string }>("/billing/checkout", {
                              planKey: p.key,
                              billingCycle: subscription.billingCycle,
                            });
                            if (res.url) window.location.href = res.url;
                          } catch (e) {
                            toast.error(errorMessage(e) || "Could not start checkout");
                          }
                        }}
                        className="mt-3 inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                      >
                        Upgrade to {p.name}
                      </button>
                    )}
                    <p className="mt-4 text-xs text-muted-foreground">
                      {current
                        ? "You are on this plan."
                        : "Or contact your account manager to switch."}
                    </p>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      {tab === "Invoices" && (
        <>
          {invoicesQuery.isLoading && (
            <Card>
              <p className="text-sm text-muted-foreground">Loading billing history…</p>
            </Card>
          )}
          {invoicesQuery.isError && (
            <Empty text={errorMessage(invoicesQuery.error) || "Could not load billing history."} />
          )}
          {invoicesQuery.data && (
            <>
              <Card
                title="Billing history"
                actions={<Pill tone="gray">{invoicesQuery.data.totals.currency}</Pill>}
              >
                {invoicesQuery.data.invoices.length === 0 ? (
                  <div className="flex items-start gap-2 rounded-[12px] bg-muted/50 p-3 text-sm text-muted-foreground">
                    <Receipt className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{invoicesQuery.data.note}</span>
                  </div>
                ) : (
                  <DataTablePro<InvoiceRow>
                    cols={invoiceCols}
                    rows={invoicesQuery.data.invoices}
                    getRowId={(r) => r.id}
                    label="invoices"
                    selectable={false}
                    total={invoicesQuery.data.invoices.length}
                    empty="No invoices yet."
                  />
                )}
              </Card>
            </>
          )}
        </>
      )}
    </div>
  );
}
