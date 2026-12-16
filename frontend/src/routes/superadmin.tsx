import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  useDeferredValue,
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Activity,
  ArrowUpRight,
  Ban,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  Database,
  FileText,
  Filter,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
  AlertTriangle,
  Clock,
  Globe,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Card,
  ConfirmDialog,
  DataTablePro,
  Empty,
  ErrorState,
  PageHeader,
  Pill,
  Progress,
  SearchBox,
  SkeletonCard,
  Stat,
  Stats,
  Toolbar,
  meta,
  type ProCol,
} from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { errorMessage, useAuth } from "@/lib/api/auth";
import { AppearanceToggle } from "@/components/appearance-toggle";
import {
  useInvalidatePlatform,
  usePlatformCompanies,
  usePlatformCompany,
  usePlatformCompanyAudit,
  usePlatformCompanyStorage,
  usePlatformInvoices,
  usePlatformOverview,
  usePlatformPlans,
} from "@/lib/api/hooks";
import type {
  PlatformAuditLogDto,
  PlatformCompanyRowDto,
  PlatformInvoiceDto,
  PlatformPlanDto,
  SubscriptionDto,
} from "@/lib/api/types";

export const Route = createFileRoute("/superadmin")({
  head: () =>
    meta(
      "Platform Console",
      "Super admin console for managing Travel CRM customer workspaces, subscriptions and billing.",
    ),
  component: AdminPage,
});

/* ── Formatting helpers ─────────────────────────────────────────────────── */

const STATUS_LABEL: Record<string, string> = {
  active: "Active",
  trialing: "Trial",
  past_due: "Past due",
  canceled: "Cancelled",
  cancelled: "Cancelled",
  suspended: "Suspended",
};

function statusLabel(s: string) {
  return STATUS_LABEL[s.toLowerCase()] ?? s;
}
function statusTone(s: string): "green" | "blue" | "orange" | "red" | "gray" {
  const v = s.toLowerCase();
  if (v === "active") return "green";
  if (v === "trialing") return "blue";
  if (v === "past_due") return "orange";
  if (v === "suspended" || v === "canceled" || v === "cancelled") return "red";
  return "gray";
}

function money(value: number | string | null | undefined, currency = "INR") {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return "—";
  try {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: (currency || "INR").toUpperCase(),
      maximumFractionDigits: 0,
    }).format(n);
  } catch {
    return `${currency} ${n.toLocaleString("en-IN")}`;
  }
}

function dateLabel(value: string | null | undefined, withTime = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  });
}

function timeAgo(value: string | null | undefined): string {
  if (!value) return "—";
  const diff = Date.now() - new Date(value).getTime();
  if (diff < 60_000) return "Just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)}d ago`;
  return dateLabel(value);
}

function daysUntil(value: string | null | undefined): number | null {
  if (!value) return null;
  const d = new Date(value).getTime();
  if (Number.isNaN(d)) return null;
  return Math.ceil((d - Date.now()) / 86_400_000);
}

function initials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function fmtBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/* ── Page shell ─────────────────────────────────────────────────────────── */

type Tab = "overview" | "companies" | "invoices" | "plans";

const NAV: Array<{ id: Tab; label: string; icon: React.ElementType }> = [
  { id: "overview",  label: "Overview",  icon: LayoutDashboard },
  { id: "companies", label: "Companies", icon: Building2 },
  { id: "invoices",  label: "Invoices",  icon: FileText },
  { id: "plans",     label: "Plans",     icon: Package },
];

function AdminPage() {
  const navigate = useNavigate();
  const { status, user, logout } = useAuth();
  const [tab, setTab] = useState<Tab>("overview");
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const plansQuery = usePlatformPlans(Boolean(user?.isPlatformAdmin));
  const plans = plansQuery.data ?? [];
  const invalidate = useInvalidatePlatform();

  async function signOut() {
    await logout();
    void navigate({ to: "/superadmin/login" });
  }

  useEffect(() => {
    if (status === "anonymous") void navigate({ to: "/superadmin/login" });
  }, [status, navigate]);

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }
  if (status === "anonymous") return null;
  if (!user || !user.isPlatformAdmin) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6">
        <ShieldCheck className="h-11 w-11 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Platform admin access required</h2>
        <p className="max-w-md text-center text-sm text-muted-foreground">
          Sign in with a super admin account to manage customer workspaces, plans and billing.
        </p>
        <div className="mt-1 flex gap-2">
          <Button variant="outline" onClick={() => void signOut()}>
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </Button>
          <Button onClick={() => void navigate({ to: "/superadmin/login" })}>
            Super admin sign in
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        {/* ── Sidebar ── */}
        <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r border-border/70 bg-sidebar px-3 py-5 lg:flex">
          <div className="flex items-center gap-2.5 px-2 pb-1">
            <div className="grid h-9 w-9 place-items-center rounded-[11px] bg-primary text-primary-foreground">
              <ShieldCheck className="h-[18px] w-[18px]" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold tracking-tight">travl.js</p>
              <p className="text-[11px] text-muted-foreground">Platform console</p>
            </div>
          </div>

          <nav className="mt-5 flex flex-col gap-0.5">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="mt-5 rounded-[14px] border border-amber-200 bg-amber-50 p-3">
            <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-amber-800">
              <AlertTriangle className="h-3.5 w-3.5" /> Billing control
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-amber-700">
              Plan, seat and billing changes here are what customers see on their Billing page.
            </p>
          </div>

          <div className="mt-auto border-t border-border/70 pt-3">
            <div className="flex items-center gap-2.5 rounded-[10px] px-2 py-1.5">
              <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                {initials(user.name || user.email)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium">{user.name || "Super admin"}</p>
                <p className="truncate text-[11px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="mt-1 flex flex-col gap-0.5">
              <Link
                to="/dashboard"
                className="flex items-center gap-2 rounded-[9px] px-3 py-1.5 text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <ArrowUpRight className="h-3.5 w-3.5" /> Back to CRM
              </Link>
              <button
                type="button"
                onClick={() => void signOut()}
                className="flex items-center gap-2 rounded-[9px] px-3 py-1.5 text-left text-[12px] text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign out
              </button>
            </div>
          </div>
        </aside>

        {/* ── Main column ── */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top bar */}
          <header className="sticky top-0 z-30 border-b border-border/70 bg-background/70 backdrop-blur">
            <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2 lg:hidden">
                <div className="grid h-8 w-8 place-items-center rounded-[10px] bg-primary text-primary-foreground">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <span className="text-[14px] font-semibold">Platform console</span>
              </div>
              <div className="hidden items-center gap-1 text-[12.5px] text-muted-foreground lg:flex">
                <span className="font-medium text-foreground">Super admin</span>
                <ChevronRight className="h-3.5 w-3.5" />
                <span className="capitalize">{tab}</span>
              </div>
              <div className="flex items-center gap-2">
                <AppearanceToggle />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { invalidate(); toast.success("Refreshing data…"); }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Refresh</span>
                </Button>
                <Button size="sm" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">New company</span>
                </Button>
              </div>
            </div>
            {/* Mobile tab strip */}
            <div className="flex gap-1 overflow-x-auto px-3 pb-2 lg:hidden">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors ${
                      tab === item.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {item.label}
                  </button>
                );
              })}
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {tab === "overview" && (
              <OverviewTab plans={plans} onOpenCompany={setCompanyId} onGoTo={setTab} onCreate={() => setCreateOpen(true)} />
            )}
            {tab === "companies" && (
              <CompaniesTab plans={plans} onOpenCompany={setCompanyId} onCreate={() => setCreateOpen(true)} />
            )}
            {tab === "invoices" && (
              <InvoicesTab plans={plans} onOpenCompany={setCompanyId} />
            )}
            {tab === "plans" && (
              <PlansTab plans={plans} loading={plansQuery.isLoading} />
            )}
          </main>
        </div>
      </div>

      <CreateCompanyDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        plans={plans}
        onCreated={() => { invalidate(); setTab("companies"); }}
      />

      <CompanySheet
        organizationId={companyId}
        plans={plans}
        onClose={() => setCompanyId(null)}
      />
    </div>
  );
}

/* ── Overview ───────────────────────────────────────────────────────────── */

function OverviewTab({
  plans,
  onOpenCompany,
  onGoTo,
  onCreate,
}: {
  plans: PlatformPlanDto[];
  onOpenCompany: (id: string) => void;
  onGoTo: (tab: Tab) => void;
  onCreate: () => void;
}) {
  const query = usePlatformOverview(true);
  const data = query.data;

  if (query.isLoading) return (
    <div className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map(i => <SkeletonCard key={i} />)}</div>
      <SkeletonCard /><SkeletonCard />
    </div>
  );
  if (query.isError) return <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;
  if (!data) return null;

  const { totals } = data;
  const planMix = data.planDistribution.length
    ? data.planDistribution
    : plans.map((p) => ({ key: p.key, name: p.name, currency: p.currency, subscribers: p.subscribers, active: p.activeSubscribers, mrr: p.mrr }));

  return (
    <>
      <PageHeader
        title="Platform overview"
        subtitle="Every customer workspace, subscription and rupee of recurring revenue in one place."
        actions={<Button size="sm" onClick={onCreate}><Plus className="h-3.5 w-3.5" /> New company</Button>}
      />

      <Stats cols={4}>
        <Stat label="Customer companies" value={totals.organizations.toLocaleString("en-IN")}
          sub={`${totals.newCompanies30d} new last 30 days`} icon={<Building2 className="h-4 w-4" />} />
        <Stat label="Active subscriptions" value={totals.activeSubscriptions.toLocaleString("en-IN")}
          sub={`${totals.trials} trials · ${totals.trialsEnding7d} ending soon`}
          icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
        <Stat label="Monthly recurring revenue" value={money(totals.mrr)}
          sub="Normalised MRR across all plans" icon={<Wallet className="h-4 w-4" />} tone="violet" />
        <Stat label="Annual run rate" value={money(totals.arr)}
          sub={`${totals.members} members · ${totals.bookings} bookings`}
          icon={<TrendingUp className="h-4 w-4" />} tone="orange" />
      </Stats>

      <div className="grid gap-5 xl:grid-cols-3">
        {/* Needs attention */}
        <Card title="Needs attention" className="xl:col-span-2"
          actions={<Button variant="ghost" size="sm" onClick={() => onGoTo("companies")}>All companies <ChevronRight className="h-3.5 w-3.5" /></Button>}>
          {data.attention.length === 0
            ? <Empty text="Nothing needs attention. Every workspace has a healthy subscription." />
            : (
              <div className="divide-y">
                {data.attention.map((item) => (
                  <button key={item.organizationId + item.reason} type="button"
                    onClick={() => onOpenCompany(item.organizationId)}
                    className="flex w-full items-center gap-3 py-3 text-left first:pt-0 last:pb-0 hover:opacity-75 transition-opacity">
                    <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11px] ${
                      item.severity === "danger" ? "bg-red-50 text-destructive"
                      : item.severity === "warning" ? "bg-amber-50 text-amber-600"
                      : "bg-blue-50 text-primary"}`}>
                      {item.severity === "danger" ? <Ban className="h-4 w-4" />
                        : item.severity === "warning" ? <Clock className="h-4 w-4" />
                        : <Activity className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{item.name}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">
                        {item.reason} · {item.planKey}
                        {item.daysLeft !== null && item.daysLeft >= 0 && ` · ${item.daysLeft}d left`}
                      </p>
                    </div>
                    <Pill tone={statusTone(item.status)}>{statusLabel(item.status)}</Pill>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
        </Card>

        {/* Plan mix */}
        <Card title="Plan mix">
          {planMix.length === 0 ? <Empty text="No plans yet." /> : (
            <div className="space-y-4">
              {planMix.map((p) => (
                <div key={p.key}>
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-[12px]">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-muted-foreground">{p.active} active / {p.subscribers} total</span>
                  </div>
                  <Progress value={p.active} max={Math.max(1, p.subscribers)} tone={p.active > 0 ? "blue" : "gray"} />
                  <p className="mt-1 text-[11px] text-muted-foreground">{money(p.mrr, p.currency)} MRR</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        {/* Recent companies */}
        <Card title="Recently added" className="xl:col-span-2"
          actions={<Button variant="ghost" size="sm" onClick={() => onGoTo("companies")}>View all <ChevronRight className="h-3.5 w-3.5" /></Button>}>
          {data.recentCompanies.length === 0
            ? <Empty text="No customer companies yet." action={<Button size="sm" onClick={onCreate}><Plus className="h-3.5 w-3.5" /> Create first company</Button>} />
            : (
              <div className="divide-y">
                {data.recentCompanies.map((c) => (
                  <button key={c.id} type="button" onClick={() => onOpenCompany(c.id)}
                    className="flex w-full items-center gap-3 py-3 text-left first:pt-0 last:pb-0 hover:opacity-75 transition-opacity">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                      {initials(c.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold">{c.name}</p>
                      <p className="truncate text-[11.5px] text-muted-foreground">
                        {c.slug} · {c.members} members · joined {dateLabel(c.createdAt)}
                      </p>
                    </div>
                    <Pill tone={statusTone(c.status)}>{statusLabel(c.status)}</Pill>
                    <span className="hidden shrink-0 text-[12px] font-medium sm:block">{money(c.mrr)}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                  </button>
                ))}
              </div>
            )}
        </Card>

        {/* Subscription health */}
        <Card title="Subscription health">
          <div className="space-y-3">
            {Object.entries(data.byStatus)
              .sort((a, b) => b[1] - a[1])
              .map(([s, count]) => (
                <div key={s} className="flex items-center justify-between gap-2">
                  <Pill tone={statusTone(s)}>{statusLabel(s)}</Pill>
                  <span className="text-[14px] font-semibold tabular-nums">{count}</span>
                </div>
              ))}
            {Object.keys(data.byStatus).length === 0 && <p className="text-sm text-muted-foreground">No subscriptions yet.</p>}
          </div>
          <div className="mt-4 rounded-[12px] bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
            MRR counts only active subscriptions. Trials are excluded until conversion, so the number is never inflated by pipeline.
          </div>
        </Card>
      </div>
    </>
  );
}

/* ── Companies ──────────────────────────────────────────────────────────── */

const STATUS_OPTIONS = ["active", "trialing", "past_due", "suspended", "canceled"];

function CompaniesTab({
  plans,
  onOpenCompany,
  onCreate,
}: {
  plans: PlatformPlanDto[];
  onOpenCompany: (id: string) => void;
  onCreate: () => void;
}) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [plan, setPlan] = useState("");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(20);
  const deferredSearch = useDeferredValue(search);

  useEffect(() => { setPage(0); }, [deferredSearch, status, plan]);

  const query = usePlatformCompanies({ q: deferredSearch.trim(), status, plan, page: page + 1, pageSize: perPage });
  const rows = query.data?.rows ?? [];
  const total = query.data?.total ?? 0;

  const cols: ProCol<PlatformCompanyRowDto>[] = [
    {
      key: "name", label: "Company",
      render: (c) => (
        <div className="flex min-w-[180px] items-center gap-2.5">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
            {initials(c.name)}
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold">{c.name}</p>
            <p className="truncate text-[11px] text-muted-foreground">{c.slug}</p>
          </div>
        </div>
      ),
      sortValue: (c) => c.name,
    },
    {
      key: "plan", label: "Plan / cycle",
      render: (c) => (
        <div>
          <p className="text-[12.5px] font-medium">{c.planName ?? c.planKey ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{c.billingCycle ?? "—"}</p>
        </div>
      ),
    },
    {
      key: "status", label: "Status",
      render: (c) => (
        <div className="flex items-center gap-1.5">
          <Pill tone={statusTone(c.status)}>{statusLabel(c.status)}</Pill>
          {c.cancelAtPeriodEnd && <Pill tone="orange">Ends</Pill>}
        </div>
      ),
    },
    {
      key: "seats", label: "Seats", align: "right",
      render: (c) => (
        <span className="text-[12.5px] tabular-nums">
          {c.members}
          <span className="text-muted-foreground"> / {c.seats || "∞"}</span>
        </span>
      ),
      sortValue: (c) => c.members,
    },
    {
      key: "usage", label: "Branches / bookings", align: "right",
      render: (c) => (
        <span className="text-[12.5px] tabular-nums text-muted-foreground">
          {c.branches} br · {c.bookings.toLocaleString("en-IN")} bk
        </span>
      ),
    },
    {
      key: "mrr", label: "MRR", align: "right",
      render: (c) => <span className="text-[12.5px] font-semibold tabular-nums">{money(c.mrr)}</span>,
      sortValue: (c) => c.mrr,
    },
    {
      key: "billed", label: "Lifetime", align: "right",
      render: (c) => <span className="text-[12px] text-muted-foreground tabular-nums">{money(c.lifetimeBilled)}</span>,
      sortValue: (c) => c.lifetimeBilled,
    },
    {
      key: "renews", label: "Renews / active",
      render: (c) => {
        const days = daysUntil(c.currentPeriodEnd);
        return (
          <div>
            <p className="text-[12px]">{dateLabel(c.currentPeriodEnd)}</p>
            {days !== null && (
              <p className={`text-[11px] tabular-nums ${
                days < 0 ? "text-destructive" : days <= 7 ? "text-amber-600" : "text-muted-foreground"
              }`}>
                {days < 0 ? `${Math.abs(days)}d overdue` : `${days}d left`}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: "lastActivity", label: "Last activity",
      render: (c) => (
        <span className="text-[11.5px] text-muted-foreground">{timeAgo(c.lastActivityAt)}</span>
      ),
      sortValue: (c) => c.lastActivityAt,
    },
  ];

  return (
    <>
      <PageHeader
        title={`Companies${total > 0 ? ` (${total})` : ""}`}
        subtitle="Search, inspect and manage every customer workspace on the platform."
        actions={<Button size="sm" onClick={onCreate}><Plus className="h-3.5 w-3.5" /> New company</Button>}
      />

      <Toolbar>
        <SearchBox placeholder="Search by company, slug or email…" value={search} onChange={setSearch} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-full border border-border bg-card px-3 text-[12.5px] outline-none">
          <option value="">All statuses</option>
          {STATUS_OPTIONS.map((o) => <option key={o} value={o}>{statusLabel(o)}</option>)}
        </select>
        <select value={plan} onChange={(e) => setPlan(e.target.value)}
          className="h-9 rounded-full border border-border bg-card px-3 text-[12.5px] outline-none">
          <option value="">All plans</option>
          {plans.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
        </select>
        {(search || status || plan) && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setStatus(""); setPlan(""); }}>
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </Toolbar>

      {query.isError
        ? <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        : (
          <DataTablePro
            cols={cols} rows={rows} getRowId={(c) => c.id} selectable={false} label="companies"
            empty={query.isLoading ? "Loading companies…" : "No companies match these filters."}
            onRowClick={(c) => onOpenCompany(c.id)}
            server={{ page, perPage, total, loading: query.isFetching,
              onPageChange: setPage,
              onPerPageChange: (n) => { setPerPage(n); setPage(0); } }}
          />
        )}
    </>
  );
}

/* ── Invoices ───────────────────────────────────────────────────────────── */

function InvoicesTab({ plans, onOpenCompany }: { plans: PlatformPlanDto[]; onOpenCompany: (id: string) => void }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [perPage, setPerPage] = useState(20);
  const deferredSearch = useDeferredValue(search);
  const invalidate = useInvalidatePlatform();
  const [busy, setBusy] = useState("");

  useEffect(() => { setPage(0); }, [deferredSearch, status]);

  const query = usePlatformInvoices({ q: deferredSearch.trim(), status, page: page + 1, pageSize: perPage });
  const rows = query.data?.rows ?? [];
  const summary = query.data?.summary;

  async function setInvoiceStatus(inv: PlatformInvoiceDto, next: "paid" | "void") {
    setBusy(inv.id);
    try {
      await api.patch(`/platform/invoices/${inv.id}`, { status: next });
      toast.success(next === "paid" ? `Invoice ${inv.number} marked paid` : `Invoice ${inv.number} voided`);
      invalidate();
    } catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(""); }
  }

  const cols: ProCol<PlatformInvoiceDto>[] = [
    {
      key: "number", label: "Invoice",
      render: (inv) => (
        <div>
          <p className="font-mono text-[12px] font-semibold">{inv.number}</p>
          <p className="text-[11px] text-muted-foreground">{dateLabel(inv.date)}</p>
        </div>
      ),
    },
    {
      key: "company", label: "Company",
      render: (inv) => (
        <button type="button" onClick={(e) => { e.stopPropagation(); onOpenCompany(inv.organizationId); }}
          className="text-left hover:underline">
          <p className="text-[12.5px] font-medium">{inv.organizationName || "—"}</p>
          <p className="text-[11px] text-muted-foreground">{inv.organizationSlug}</p>
        </button>
      ),
    },
    {
      key: "plan", label: "Plan",
      render: (inv) => (
        <div className="text-[12px]">
          <p>{inv.planName ?? "—"}</p>
          <p className="text-[11px] text-muted-foreground">{inv.billingCycle ?? ""}</p>
        </div>
      ),
    },
    {
      key: "period", label: "Period",
      render: (inv) =>
        inv.periodStart || inv.periodEnd
          ? <span className="text-[11.5px] text-muted-foreground">{dateLabel(inv.periodStart)} → {dateLabel(inv.periodEnd)}</span>
          : <span className="text-muted-foreground">—</span>,
    },
    {
      key: "amount", label: "Amount", align: "right",
      render: (inv) => <span className="text-[13px] font-semibold tabular-nums">{money(inv.amount, inv.currency)}</span>,
      sortValue: (inv) => inv.amount,
    },
    {
      key: "status", label: "Status",
      render: (inv) => (
        <Pill tone={inv.status === "paid" ? "green" : inv.status === "pending" ? "orange" : "gray"}>
          {inv.status}
        </Pill>
      ),
    },
    {
      key: "actions", label: "", align: "right",
      render: (inv) => (
        <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
          {inv.status === "pending" && (
            <Button size="sm" variant="outline" disabled={busy === inv.id}
              onClick={() => void setInvoiceStatus(inv, "paid")}>
              <Check className="h-3.5 w-3.5" /> Mark paid
            </Button>
          )}
          {inv.status !== "void" && (
            <ConfirmDialog
              title="Void this invoice?"
              description={`Invoice ${inv.number} will be marked void and stop counting as outstanding.`}
              confirmLabel="Void invoice"
              onConfirm={() => setInvoiceStatus(inv, "void")}
              trigger={<Button size="sm" variant="ghost" disabled={busy === inv.id}>Void</Button>}
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Invoices"
        subtitle="Every platform invoice issued to customer companies, with collected and outstanding totals." />

      <Stats cols={3}>
        <Stat label="Collected" value={money(summary?.collected ?? 0, summary?.currency ?? "INR")}
          sub="Paid platform invoices" icon={<Wallet className="h-4 w-4" />} tone="green" />
        <Stat label="Outstanding" value={money(summary?.outstanding ?? 0, summary?.currency ?? "INR")}
          sub="Waiting for payment" icon={<CreditCard className="h-4 w-4" />} tone="orange" />
        <Stat label="Total issued" value={(query.data?.total ?? 0).toLocaleString("en-IN")}
          sub="Across all companies" icon={<FileText className="h-4 w-4" />} />
      </Stats>

      <Toolbar>
        <SearchBox placeholder="Search invoice, company or note…" value={search} onChange={setSearch} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-full border border-border bg-card px-3 text-[12.5px] outline-none">
          <option value="">All statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="void">Void</option>
        </select>
        {(search || status) && (
          <Button variant="ghost" size="sm" onClick={() => { setSearch(""); setStatus(""); }}>
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </Toolbar>

      {query.isError
        ? <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
        : (
          <DataTablePro
            cols={cols} rows={rows} getRowId={(inv) => inv.id} selectable={false} label="invoices"
            empty={query.isLoading ? "Loading invoices…" : "No invoices match these filters."}
            onRowClick={(inv) => onOpenCompany(inv.organizationId)}
            server={{ page, perPage, total: query.data?.total ?? 0, loading: query.isFetching,
              onPageChange: setPage,
              onPerPageChange: (n) => { setPerPage(n); setPage(0); } }}
          />
        )}

      {plans.length > 0 && (
        <p className="mt-3 text-[11.5px] text-muted-foreground">
          Issue invoices from a company's detail panel. Plans: {plans.map((p) => p.name).join(", ")}.
        </p>
      )}
    </>
  );
}

/* ── Plans ──────────────────────────────────────────────────────────────── */

function PlansTab({ plans, loading }: { plans: PlatformPlanDto[]; loading: boolean }) {
  const invalidate = useInvalidatePlatform();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<PlatformPlanDto | null>(null);
  const [busy, setBusy] = useState("");

  async function removePlan(plan: PlatformPlanDto) {
    setBusy(plan.key);
    try {
      await api.delete(`/platform/plans/${plan.key}`);
      toast.success(`${plan.name} deleted`);
      invalidate();
    } catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(""); }
  }

  const totalMrr = plans.reduce((s, p) => s + p.mrr, 0);
  const totalActive = plans.reduce((s, p) => s + p.activeSubscribers, 0);

  return (
    <>
      <PageHeader
        title="Plans & pricing"
        subtitle="Packages customers subscribe to. Changes here appear immediately on the tenant Billing page."
        actions={
          <Button size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}>
            <Plus className="h-3.5 w-3.5" /> New plan
          </Button>
        }
      />

      {/* Summary bar */}
      {plans.length > 0 && (
        <div className="mb-5 flex flex-wrap items-center gap-4 rounded-[16px] border border-border/70 bg-card px-5 py-3.5 text-[12.5px]">
          <span className="text-muted-foreground">
            <span className="font-semibold text-foreground">{plans.length}</span> plans
          </span>
          <span className="text-muted-foreground">
            <span className="font-semibold text-foreground">{totalActive}</span> active subscribers
          </span>
          <span className="text-muted-foreground">
            Total MRR <span className="font-semibold text-foreground">{money(totalMrr)}</span>
          </span>
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[1,2,3].map(i => <SkeletonCard key={i} />)}</div>
      ) : plans.length === 0 ? (
        <Empty text="No plans configured yet. Create the first plan to start selling subscriptions."
          action={<Button size="sm" onClick={() => { setEditing(null); setDialogOpen(true); }}><Plus className="h-3.5 w-3.5" /> Create plan</Button>} />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.key} plan={plan} onEdit={() => { setEditing(plan); setDialogOpen(true); }}
              onDelete={() => removePlan(plan)} busy={busy === plan.key} />
          ))}
        </div>
      )}

      <PlanDialog
        open={dialogOpen}
        onOpenChange={(open) => { setDialogOpen(open); if (!open) setEditing(null); }}
        plan={editing}
        nextPosition={plans.length + 1}
        onSaved={invalidate}
      />
    </>
  );
}

function PlanCard({ plan, onEdit, onDelete, busy }: {
  plan: PlatformPlanDto;
  onEdit: () => void;
  onDelete: () => void;
  busy: boolean;
}) {
  const activePct = plan.subscribers > 0 ? (plan.activeSubscribers / plan.subscribers) * 100 : 0;

  return (
    <div className="flex flex-col overflow-hidden rounded-[18px] border border-border/70 bg-card shadow-[0_1px_3px_rgba(0,0,0,0.04)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-border/60 px-5 py-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-[16px] font-semibold tracking-tight">{plan.name}</h3>
            {plan.popular && <Pill tone="violet">Popular</Pill>}
          </div>
          <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">{plan.key}</p>
        </div>
        <div className="flex shrink-0 gap-1">
          <Button variant="ghost" size="icon" onClick={onEdit} aria-label={`Edit ${plan.name}`}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <ConfirmDialog
            title={`Delete ${plan.name}?`}
            description="Only works when no company is subscribed. Move companies to another plan first."
            confirmLabel="Delete plan"
            onConfirm={onDelete}
            trigger={
              <Button variant="ghost" size="icon" disabled={busy} aria-label="Delete plan">
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            }
          />
        </div>
      </div>

      {/* Pricing */}
      <div className="px-5 pt-4 pb-3">
        <div className="flex items-baseline gap-2">
          <span className="text-[26px] font-bold tracking-tight">{money(plan.priceMonthly, plan.currency)}</span>
          <span className="text-[12px] text-muted-foreground">/ month</span>
        </div>
        {plan.priceYearly > 0 && (
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">
            {money(plan.priceYearly, plan.currency)} / year
            {plan.priceMonthly > 0 && (
              <span className="ml-1 text-green-600">
                (save {Math.round((1 - plan.priceYearly / (plan.priceMonthly * 12)) * 100)}%)
              </span>
            )}
          </p>
        )}
      </div>

      {/* Features */}
      <div className="flex-1 px-5 pb-4">
        {plan.features.length > 0 ? (
          <ul className="space-y-1.5">
            {plan.features.slice(0, 7).map((f) => (
              <li key={f} className="flex items-start gap-2 text-[12.5px]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-500" />
                {f}
              </li>
            ))}
            {plan.features.length > 7 && (
              <li className="text-[11.5px] text-muted-foreground">+{plan.features.length - 7} more features</li>
            )}
          </ul>
        ) : (
          <p className="text-[12px] text-muted-foreground">No features listed.</p>
        )}
        {Object.keys(plan.limits).length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {Object.entries(plan.limits).map(([k, v]) => (
              <Pill key={k} tone="gray">{v === 0 ? "∞" : v} {k}</Pill>
            ))}
          </div>
        )}
      </div>

      {/* Subscriber stats */}
      <div className="border-t border-border/60 px-5 py-3">
        <div className="mb-2 flex justify-between text-[11px] text-muted-foreground">
          <span>{plan.activeSubscribers} active / {plan.subscribers} total</span>
          <span>{money(plan.mrr, plan.currency)} MRR</span>
        </div>
        <Progress value={plan.activeSubscribers} max={Math.max(1, plan.subscribers)}
          tone={activePct > 60 ? "blue" : activePct > 20 ? "orange" : "gray"} />
      </div>
    </div>
  );
}

/* ── Company sheet ──────────────────────────────────────────────────────── */

type CompanyTab = "overview" | "audit" | "storage";

type SubscriptionForm = {
  planKey: string;
  status: string;
  billingCycle: string;
  seats: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
};

function formFromSub(sub: SubscriptionDto | null): SubscriptionForm {
  return {
    planKey: sub?.planKey ?? "",
    status: sub?.status ?? "active",
    billingCycle: sub?.billingCycle ?? "Monthly",
    seats: String(sub?.seats ?? 1),
    currentPeriodEnd: sub?.currentPeriodEnd ? sub.currentPeriodEnd.slice(0, 10) : "",
    cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
  };
}

function CompanySheet({
  organizationId, plans, onClose,
}: {
  organizationId: string | null;
  plans: PlatformPlanDto[];
  onClose: () => void;
}) {
  const query = usePlatformCompany(organizationId);
  const detail = query.data;
  const invalidate = useInvalidatePlatform();
  const [subTab, setSubTab] = useState<CompanyTab>("overview");
  const [form, setForm] = useState<SubscriptionForm>(formFromSub(null));
  const [busy, setBusy] = useState("");
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [supportToken, setSupportToken] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (detail?.subscription) setForm(formFromSub(detail.subscription));
  }, [detail?.subscription]);

  // Reset sub-tab when sheet opens a new company
  useEffect(() => {
    if (organizationId) setSubTab("overview");
  }, [organizationId]);

  const activePlan: PlatformPlanDto | null =
    detail?.plan
      ? {
          ...detail.plan,
          popular: false,
          position: 0,
          subscribers: 0,
          activeSubscribers: 0,
          mrr: 0,
        }
      : (plans.find((p) => p.key === form.planKey) ?? null);

  async function saveSubscription() {
    if (!organizationId) return;
    setBusy("subscription");
    try {
      await api.patch(`/platform/organizations/${organizationId}/subscription`, {
        ...(form.planKey ? { planKey: form.planKey } : {}),
        status: form.status,
        billingCycle: form.billingCycle === "Yearly" ? "Yearly" : "Monthly",
        seats: Number(form.seats) || 1,
        ...(form.currentPeriodEnd ? { currentPeriodEnd: new Date(`${form.currentPeriodEnd}T23:59:59`).toISOString() } : {}),
        cancelAtPeriodEnd: form.cancelAtPeriodEnd,
      });
      toast.success("Subscription updated");
      invalidate();
      await query.refetch();
    } catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(""); }
  }

  async function extendTrial(days: number) {
    if (!organizationId || !detail) return;
    setBusy("trial");
    try {
      const base = detail.subscription?.currentPeriodEnd ? new Date(detail.subscription.currentPeriodEnd) : new Date();
      const from = base.getTime() > Date.now() ? base : new Date();
      const next = new Date(from.getTime() + days * 86_400_000);
      await api.patch(`/platform/organizations/${organizationId}/subscription`, {
        status: "trialing",
        currentPeriodEnd: next.toISOString(),
      });
      toast.success(`Trial extended by ${days} days`);
      invalidate(); await query.refetch();
    } catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(""); }
  }

  async function setOrgStatus(s: string) {
    if (!organizationId) return;
    setBusy("status");
    try {
      await api.patch(`/platform/organizations/${organizationId}/status`, { status: s });
      toast.success(`Workspace ${statusLabel(s).toLowerCase()}`);
      invalidate(); await query.refetch();
    } catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(""); }
  }

  async function impersonate() {
    if (!organizationId) return;
    setBusy("impersonate");
    try {
      const r = await api.post<{ accessToken: string; email: string }>(
        `/platform/organizations/${organizationId}/impersonate`, {},
      );
      setSupportToken(r.accessToken);
      setCopied(false);
    } catch (e) { toast.error(errorMessage(e)); }
    finally { setBusy(""); }
  }

  async function copyToken() {
    if (!supportToken) return;
    try {
      await navigator.clipboard.writeText(supportToken);
      setCopied(true);
      toast.success("Support token copied");
    } catch { toast.error("Could not copy — select the token manually"); }
  }

  const suspended = form.status === "suspended" || form.status === "canceled";
  const open = Boolean(organizationId);

  const SUB_TABS: Array<{ id: CompanyTab; label: string; icon: React.ElementType }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "audit",    label: "Audit log", icon: Activity },
    { id: "storage",  label: "Storage",  icon: HardDrive },
  ];

  return (
    <Sheet open={open} onOpenChange={(next) => { if (!next) { onClose(); setSupportToken(null); } }}>
      <SheetContent className="w-[96%] p-0 sm:max-w-2xl">
        {/* Sheet header */}
        <div className="sticky top-0 z-10 border-b border-border/70 bg-card/95 px-5 py-4 backdrop-blur">
          <SheetHeader>
            <div className="flex items-start gap-3 pr-7">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-[12px] bg-primary/10 text-[13px] font-semibold text-primary">
                {detail ? initials(detail.organization.name) : "…"}
              </div>
              <div className="min-w-0 flex-1">
                <SheetTitle className="truncate text-[18px]">
                  {detail?.organization.name ?? "Company"}
                </SheetTitle>
                <p className="mt-0.5 truncate text-[11.5px] text-muted-foreground">
                  {detail?.organization.slug ?? organizationId}
                  {detail?.organization.supportEmail ? ` · ${detail.organization.supportEmail}` : ""}
                </p>
              </div>
            </div>
          </SheetHeader>

          {/* Status + actions */}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Pill tone={statusTone(form.status)}>{statusLabel(form.status)}</Pill>
            {activePlan && <Pill tone="gray">{activePlan.name}</Pill>}
            {detail?.organization.timezone && (
              <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Globe className="h-3 w-3" />{detail.organization.timezone}
              </span>
            )}
            <div className="ml-auto flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={busy === "impersonate"} onClick={() => void impersonate()}>
                <ShieldCheck className="h-3.5 w-3.5" /> Support access
              </Button>
              {suspended
                ? <Button size="sm" disabled={busy === "status"} onClick={() => void setOrgStatus("active")}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Reactivate
                  </Button>
                : <ConfirmDialog
                    title="Suspend this workspace?"
                    description="Every signed-in member is signed out immediately and cannot use the API until reactivated."
                    confirmLabel="Suspend workspace"
                    onConfirm={() => setOrgStatus("suspended")}
                    trigger={
                      <Button variant="destructive" size="sm" disabled={busy === "status"}>
                        <Ban className="h-3.5 w-3.5" /> Suspend
                      </Button>
                    }
                  />}
            </div>
          </div>

          {/* Sub-tab strip */}
          <div className="mt-3 flex gap-1 border-t border-border/50 pt-3">
            {SUB_TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button key={t.id} type="button" onClick={() => setSubTab(t.id)}
                  className={`flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12px] font-medium transition-colors ${
                    subTab === t.id ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}>
                  <Icon className="h-3.5 w-3.5" />{t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-5">
          {query.isLoading && <><SkeletonCard /><SkeletonCard /></>}
          {query.isError && <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />}

          {detail && (
            <>
              {subTab === "overview" && (
                <OverviewSubTab
                  detail={detail} form={form} setForm={setForm}
                  activePlan={activePlan} plans={plans} busy={busy}
                  onSaveSubscription={() => void saveSubscription()}
                  onExtendTrial={(d) => void extendTrial(d)}
                  onIssueInvoice={() => setInvoiceOpen(true)}
                />
              )}
              {subTab === "audit" && (
                <AuditSubTab organizationId={organizationId!} />
              )}
              {subTab === "storage" && (
                <StorageSubTab organizationId={organizationId!} />
              )}
            </>
          )}
        </div>
      </SheetContent>

      {detail && (
        <InvoiceDialog
          open={invoiceOpen}
          onOpenChange={setInvoiceOpen}
          organizationId={detail.organization.id}
          organizationName={detail.organization.name}
          currency={detail.organization.currency}
          subscription={detail.subscription}
          plans={plans}
          onSaved={async () => { invalidate(); await query.refetch(); }}
        />
      )}

      <Dialog open={Boolean(supportToken)} onOpenChange={(next) => !next && setSupportToken(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Support access token</DialogTitle>
            <DialogDescription>
              A 15-minute token for a company administrator. Every action is written to the company audit log.
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-[12px] border border-border/70 bg-muted/40 p-3">
            <code className="block max-h-32 overflow-auto break-all font-mono text-[11px] leading-relaxed">
              {supportToken}
            </code>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => void copyToken()}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? "Copied" : "Copy token"}
            </Button>
            <Button onClick={() => setSupportToken(null)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}

/* ── Company sheet → Overview sub-tab ──────────────────────────────────── */

function OverviewSubTab({
  detail, form, setForm, activePlan, plans, busy,
  onSaveSubscription, onExtendTrial, onIssueInvoice,
}: {
  detail: NonNullable<ReturnType<typeof usePlatformCompany>["data"]>;
  form: SubscriptionForm;
  setForm: React.Dispatch<React.SetStateAction<SubscriptionForm>>;
  activePlan: PlatformPlanDto | null;
  plans: PlatformPlanDto[];
  busy: string;
  onSaveSubscription: () => void;
  onExtendTrial: (days: number) => void;
  onIssueInvoice: () => void;
}) {
  return (
    <>
      {/* Quick stats */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-border/70 bg-border/60 sm:grid-cols-4">
        {[
          { label: "Active members", value: detail.counts.activeSeats, icon: <Users className="h-3.5 w-3.5" /> },
          { label: "Branches",       value: detail.counts.branches,    icon: <Building2 className="h-3.5 w-3.5" /> },
          { label: "Total records",  value: detail.counts.records.toLocaleString("en-IN"), icon: <Database className="h-3.5 w-3.5" /> },
          { label: "Lifetime billed", value: money(detail.counts.lifetimeBilled), icon: <Wallet className="h-3.5 w-3.5" /> },
        ].map((item) => (
          <div key={item.label} className="bg-card px-4 py-3">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
              {item.icon}{item.label}
            </div>
            <p className="mt-1 text-[16px] font-semibold tabular-nums">{item.value}</p>
          </div>
        ))}
      </div>

      {/* Subscription */}
      <Card
        title="Subscription & billing"
        actions={
          activePlan ? (
            <span className="text-[11.5px] text-muted-foreground">
              {money(
                form.billingCycle === "Yearly" ? activePlan.priceYearly : activePlan.priceMonthly,
                activePlan.currency,
              )} / {form.billingCycle === "Yearly" ? "year" : "month"}
            </span>
          ) : undefined
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Plan">
            <select value={form.planKey} onChange={(e) => setForm((f) => ({ ...f, planKey: e.target.value }))}
              className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
              {plans.map((p) => (
                <option key={p.key} value={p.key}>{p.name} — {money(p.priceMonthly, p.currency)}/mo</option>
              ))}
            </select>
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
              className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
              {STATUS_OPTIONS.map((o) => <option key={o} value={o}>{statusLabel(o)}</option>)}
            </select>
          </Field>
          <Field label="Billing cycle">
            <select value={form.billingCycle} onChange={(e) => setForm((f) => ({ ...f, billingCycle: e.target.value }))}
              className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
              <option value="Monthly">Monthly</option>
              <option value="Yearly">Yearly</option>
            </select>
          </Field>
          <Field label="Seats">
            <Input type="number" min={1} value={form.seats}
              onChange={(e) => setForm((f) => ({ ...f, seats: e.target.value }))} />
          </Field>
          <Field label="Current period ends">
            <Input type="date" value={form.currentPeriodEnd}
              onChange={(e) => setForm((f) => ({ ...f, currentPeriodEnd: e.target.value }))} />
          </Field>
          <div className="flex items-end">
            <label className="flex items-center gap-2.5 rounded-[10px] border border-border/70 px-3 py-2.5">
              <Switch checked={form.cancelAtPeriodEnd}
                onCheckedChange={(v) => setForm((f) => ({ ...f, cancelAtPeriodEnd: v }))} />
              <span className="text-[12.5px]">
                Cancel at period end
                <span className="block text-[11px] text-muted-foreground">Keeps access, stops renewal.</span>
              </span>
            </label>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
          <Button size="sm" disabled={busy === "subscription"} onClick={onSaveSubscription}>
            {busy === "subscription" ? "Saving…" : "Save subscription"}
          </Button>
          <Button size="sm" variant="outline" disabled={busy === "trial"} onClick={() => onExtendTrial(7)}>
            <CalendarClock className="h-3.5 w-3.5" /> +7 days trial
          </Button>
          <Button size="sm" variant="outline" disabled={busy === "trial"} onClick={() => onExtendTrial(14)}>
            +14 days
          </Button>
          <Button size="sm" variant="outline" disabled={busy === "trial"} onClick={() => onExtendTrial(30)}>
            +30 days
          </Button>
          <span className="ml-auto text-[11px] text-muted-foreground">
            Renews {dateLabel(form.currentPeriodEnd)}
          </span>
        </div>
      </Card>

      {/* Usage bars */}
      <Card title="Usage this period">
        <div className="space-y-4">
          {detail.usage.map((m) => (
            <div key={m.metric}>
              <div className="mb-1.5 flex items-center justify-between text-[12px]">
                <span className="font-medium capitalize">{m.metric}</span>
                <span className="tabular-nums text-muted-foreground">
                  {m.used.toLocaleString("en-IN")}
                  {m.limit !== null ? ` / ${m.limit.toLocaleString("en-IN")}` : " · unlimited"}
                </span>
              </div>
              <Progress
                value={m.used}
                max={m.limit ?? Math.max(1, m.used)}
                tone={
                  m.limit !== null && m.used >= m.limit ? "red"
                  : m.limit !== null && m.used / m.limit >= 0.8 ? "orange"
                  : "blue"
                }
              />
            </div>
          ))}
        </div>
        {detail.modules.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5 border-t border-border/60 pt-3">
            {detail.modules.map((m) => (
              <Pill key={m.moduleId} tone="gray">{m.moduleId}: {m.count.toLocaleString("en-IN")}</Pill>
            ))}
          </div>
        )}
      </Card>

      {/* Invoices mini-table */}
      <Card
        title="Invoices"
        actions={
          <Button size="sm" variant="outline" onClick={onIssueInvoice}>
            <Plus className="h-3.5 w-3.5" /> Issue invoice
          </Button>
        }
      >
        {detail.invoices.length === 0 ? (
          <p className="text-[12.5px] text-muted-foreground">
            No platform invoices yet. The customer sees these on their Billing page.
          </p>
        ) : (
          <div className="-mx-1 overflow-x-auto">
            <table className="w-full min-w-[420px] text-[12px]">
              <thead>
                <tr className="border-b text-left text-[10.5px] uppercase tracking-wide text-muted-foreground">
                  <th className="px-1 py-2">Invoice</th>
                  <th className="px-1 py-2">Plan</th>
                  <th className="px-1 py-2 text-right">Amount</th>
                  <th className="px-1 py-2">Status</th>
                  <th className="px-1 py-2">Paid on</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {detail.invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="px-1 py-2">
                      <p className="font-mono text-[11.5px] font-semibold">{inv.number}</p>
                      <p className="text-[10.5px] text-muted-foreground">{dateLabel(inv.date)}</p>
                    </td>
                    <td className="px-1 py-2">
                      <p>{inv.planName ?? "—"}</p>
                      <p className="text-[10.5px] text-muted-foreground">{inv.billingCycle ?? ""}</p>
                    </td>
                    <td className="px-1 py-2 text-right font-semibold tabular-nums">
                      {money(inv.amount, inv.currency)}
                    </td>
                    <td className="px-1 py-2">
                      <Pill tone={inv.status === "paid" ? "green" : inv.status === "pending" ? "orange" : "gray"}>
                        {inv.status}
                      </Pill>
                    </td>
                    <td className="px-1 py-2 text-[11px] text-muted-foreground">
                      {dateLabel(inv.paidOn)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Team & branches */}
      <Card title="Team & branches">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Members</p>
            <div className="space-y-2">
              {detail.members.map((m) => (
                <div key={m.id} className="flex items-center gap-2.5">
                  <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-semibold">
                    {initials(m.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[12px] font-medium">{m.name}</p>
                    <p className="truncate text-[10.5px] text-muted-foreground">
                      {m.email} · {m.roleKey}
                      {m.lastLoginAt && ` · last login ${timeAgo(m.lastLoginAt)}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    {m.twoFactor && <Pill tone="green">2FA</Pill>}
                    {!m.active && <Pill tone="red">Inactive</Pill>}
                  </div>
                </div>
              ))}
              {detail.members.length === 0 && <p className="text-[12px] text-muted-foreground">No members.</p>}
            </div>
          </div>
          <div>
            <p className="mb-2 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Branches</p>
            <div className="flex flex-wrap gap-1.5">
              {detail.branches.map((b) => (
                <Pill key={b.id} tone={b.active ? "blue" : "gray"}>
                  {b.name}{b.code ? ` · ${b.code}` : ""}
                </Pill>
              ))}
              {detail.branches.length === 0 && <p className="text-[12px] text-muted-foreground">No branches.</p>}
            </div>

            <p className="mb-2 mt-5 text-[10.5px] font-semibold uppercase tracking-wide text-muted-foreground">Company details</p>
            <dl className="space-y-1.5 text-[12px]">
              {[
                ["Legal name", detail.organization.legalName || "—"],
                ["GSTIN", detail.organization.gstin || "—"],
                ["Currency", detail.organization.currency],
                ["Joined", dateLabel(detail.organization.createdAt)],
                ["Phone", detail.organization.phone || "—"],
              ].map(([label, value]) => (
                <div key={label} className="flex gap-2">
                  <dt className="w-24 shrink-0 text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Card>
    </>
  );
}

/* ── Company sheet → Audit log sub-tab ─────────────────────────────────── */

function AuditSubTab({ organizationId }: { organizationId: string }) {
  const [q, setQ] = useState("");
  const [module, setModule] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 25;
  const deferredQ = useDeferredValue(q);

  useEffect(() => { setPage(0); }, [deferredQ, module]);

  const query = usePlatformCompanyAudit(organizationId, {
    q: deferredQ.trim(),
    ...(module ? { module } : {}),
    page: page + 1,
    pageSize,
  });

  const rows = query.data?.rows ?? [];
  const total = query.data?.total ?? 0;
  const modules = query.data?.modules ?? [];
  const totalPages = Math.ceil(total / pageSize);

  function actionTone(action: string): "green" | "blue" | "orange" | "red" | "gray" {
    const a = action.toLowerCase();
    if (a === "created" || a === "login") return "green";
    if (a === "updated" || a === "patched") return "blue";
    if (a === "deleted" || a === "logout") return "red";
    return "gray";
  }

  return (
    <div className="space-y-3">
      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search action, actor or label…"
            className="h-9 w-full rounded-full border border-border bg-card pl-9 pr-3 text-[12.5px] outline-none focus:border-primary"
          />
          {q && (
            <button type="button" onClick={() => setQ("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <select value={module} onChange={(e) => setModule(e.target.value)}
          className="h-9 rounded-full border border-border bg-card px-3 text-[12.5px] outline-none">
          <option value="">All modules</option>
          {modules.map((m) => (
            <option key={m.moduleId} value={m.moduleId}>{m.moduleId} ({m.count})</option>
          ))}
        </select>
        {(q || module) && (
          <Button variant="ghost" size="sm" onClick={() => { setQ(""); setModule(""); }}>
            <X className="h-3.5 w-3.5" /> Clear
          </Button>
        )}
      </div>

      {/* Total */}
      {!query.isLoading && (
        <p className="text-[11.5px] text-muted-foreground">
          {total.toLocaleString("en-IN")} audit events
          {total > pageSize && ` · page ${page + 1} of ${totalPages}`}
        </p>
      )}

      {/* Log entries */}
      {query.isLoading ? (
        <div className="space-y-2">{[1,2,3,4,5].map(i => (
          <div key={i} className="h-14 animate-pulse rounded-[12px] bg-muted" />
        ))}</div>
      ) : query.isError ? (
        <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />
      ) : rows.length === 0 ? (
        <Empty text="No audit events match these filters." />
      ) : (
        <div className="divide-y overflow-hidden rounded-[14px] border border-border/70">
          {rows.map((row: PlatformAuditLogDto) => (
            <div key={row.id} className="flex items-start gap-3 px-4 py-3 hover:bg-muted/30 transition-colors">
              <div className="mt-0.5 shrink-0">
                <Pill tone={actionTone(row.action)}>{row.action}</Pill>
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12.5px] font-medium leading-tight">{row.label || "—"}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-muted-foreground">
                  <span>{row.actorName}</span>
                  {row.moduleId && <><span>·</span><span>{row.moduleId}</span></>}
                  {row.recordId && <><span>·</span><span className="font-mono">{row.recordId.slice(-8)}</span></>}
                  {row.ip && <><span>·</span><span className="font-mono">{row.ip}</span></>}
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-[11px] text-muted-foreground">{timeAgo(row.createdAt)}</p>
                <p className="text-[10px] text-muted-foreground/70">{dateLabel(row.createdAt, true)}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-1">
          <Button variant="outline" size="sm" disabled={page === 0 || query.isFetching}
            onClick={() => setPage((p) => Math.max(0, p - 1))}>
            <ChevronLeft className="h-3.5 w-3.5" /> Previous
          </Button>
          <span className="text-[12px] text-muted-foreground">
            {page + 1} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages - 1 || query.isFetching}
            onClick={() => setPage((p) => p + 1)}>
            Next <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      )}
    </div>
  );
}

/* ── Company sheet → Storage sub-tab ───────────────────────────────────── */

function StorageSubTab({ organizationId }: { organizationId: string }) {
  const query = usePlatformCompanyStorage(organizationId);
  const data = query.data;

  if (query.isLoading) return (
    <div className="space-y-3">
      {[1,2,3].map(i => <div key={i} className="h-16 animate-pulse rounded-[12px] bg-muted" />)}
    </div>
  );
  if (query.isError) return <ErrorState message={errorMessage(query.error)} onRetry={() => void query.refetch()} />;
  if (!data) return null;

  const maxBytes = data.byModule.reduce((m, r) => Math.max(m, r.bytes), 1);

  return (
    <div className="space-y-5">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[14px] border border-border/70 bg-border/60">
        <div className="bg-card px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Total storage used</p>
          <p className="mt-1 text-[22px] font-bold tabular-nums">{fmtBytes(data.totalBytes)}</p>
          <p className="text-[11px] text-muted-foreground">{data.totalMb} MB</p>
        </div>
        <div className="bg-card px-4 py-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">Total files uploaded</p>
          <p className="mt-1 text-[22px] font-bold tabular-nums">{data.totalFiles.toLocaleString("en-IN")}</p>
          <p className="text-[11px] text-muted-foreground">
            {data.totalFiles > 0 && data.totalBytes > 0
              ? `avg ${fmtBytes(Math.round(data.totalBytes / data.totalFiles))} / file`
              : "no files yet"}
          </p>
        </div>
      </div>

      {/* Per-module breakdown */}
      {data.byModule.length === 0 ? (
        <Empty text="No files uploaded yet." />
      ) : (
        <Card title="Storage by module">
          <div className="space-y-3">
            {data.byModule.map((m) => (
              <div key={m.moduleId}>
                <div className="mb-1.5 flex items-center justify-between text-[12px]">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium capitalize">{m.moduleId}</span>
                  </div>
                  <div className="flex items-center gap-3 text-muted-foreground">
                    <span>{m.files.toLocaleString("en-IN")} files</span>
                    <span className="font-semibold text-foreground tabular-nums">{fmtBytes(m.bytes)}</span>
                  </div>
                </div>
                <Progress value={m.bytes} max={maxBytes} tone="blue" />
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-[12px] bg-muted/40 p-3 text-[11px] text-muted-foreground">
            Storage is measured from uploaded attachments (PDF, images, documents). Actual disk usage
            may differ slightly due to filesystem overhead.
          </div>
        </Card>
      )}
    </div>
  );
}

/* ── Create company dialog ──────────────────────────────────────────────── */

function CreateCompanyDialog({
  open, onOpenChange, plans, onCreated,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plans: PlatformPlanDto[];
  onCreated: () => void;
}) {
  const [form, setForm] = useState({ name: "", adminName: "", adminEmail: "", adminPassword: "", planKey: "" });
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/platform/organizations", {
        name: form.name.trim(),
        adminName: form.adminName.trim() || form.name.trim(),
        adminEmail: form.adminEmail.trim().toLowerCase(),
        adminPassword: form.adminPassword,
        ...(form.planKey ? { planKey: form.planKey } : {}),
      });
      toast.success("Company created with a 14-day trial");
      setForm({ name: "", adminName: "", adminEmail: "", adminPassword: "", planKey: "" });
      onOpenChange(false);
      onCreated();
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Create a customer company</DialogTitle>
          <DialogDescription>
            Creates the workspace, first branch, company admin login and a 14-day trial subscription.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Company name">
              <Input required minLength={2} value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Horizon Travel" />
            </Field>
            <Field label="Starting plan">
              <select value={form.planKey} onChange={(e) => setForm((f) => ({ ...f, planKey: e.target.value }))}
                className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
                <option value="">Default (Starter)</option>
                {plans.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Admin name">
              <Input value={form.adminName}
                onChange={(e) => setForm((f) => ({ ...f, adminName: e.target.value }))}
                placeholder="Owner name" />
            </Field>
            <Field label="Admin email">
              <Input required type="email" value={form.adminEmail}
                onChange={(e) => setForm((f) => ({ ...f, adminEmail: e.target.value }))}
                placeholder="owner@company.com" />
            </Field>
          </div>
          <Field label="Admin password">
            <Input required type="password" minLength={8} value={form.adminPassword}
              onChange={(e) => setForm((f) => ({ ...f, adminPassword: e.target.value }))}
              placeholder="Min 8 chars · upper + lower + digit" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Creating…" : "Create company"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ── Invoice dialog ─────────────────────────────────────────────────────── */

function InvoiceDialog({
  open, onOpenChange, organizationId, organizationName, currency, subscription, plans, onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  organizationId: string;
  organizationName: string;
  currency: string;
  subscription: SubscriptionDto | null;
  plans: PlatformPlanDto[];
  onSaved: () => void | Promise<void>;
}) {
  const [form, setForm] = useState({
    amount: "", status: "paid" as "paid" | "pending",
    method: "Bank transfer", planKey: "", billingCycle: "Monthly",
    periodStart: "", periodEnd: "", notes: "",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const plan = plans.find((p) => p.key === subscription?.planKey) ?? plans[0];
    const cycle = subscription?.billingCycle === "Yearly" ? "Yearly" : "Monthly";
    setForm((f) => ({
      ...f,
      planKey: plan?.key ?? "",
      billingCycle: cycle,
      amount: String(cycle === "Yearly" ? (plan?.priceYearly ?? 0) : (plan?.priceMonthly ?? 0)),
      periodStart: subscription?.currentPeriodStart?.slice(0, 10) ?? "",
      periodEnd: subscription?.currentPeriodEnd?.slice(0, 10) ?? "",
      notes: "", status: "paid",
    }));
  }, [open, plans, subscription]);

  const selectedPlan = plans.find((p) => p.key === form.planKey);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post(`/platform/organizations/${organizationId}/invoices`, {
        amount: Number(form.amount),
        currency,
        status: form.status,
        method: form.method,
        ...(form.planKey ? { planKey: form.planKey } : {}),
        billingCycle: form.billingCycle,
        ...(form.periodStart ? { periodStart: new Date(`${form.periodStart}T00:00:00`).toISOString() } : {}),
        ...(form.periodEnd ? { periodEnd: new Date(`${form.periodEnd}T23:59:59`).toISOString() } : {}),
        ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
      });
      toast.success(form.status === "paid" ? "Invoice issued and marked paid" : "Invoice issued");
      onOpenChange(false);
      await onSaved();
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Issue an invoice</DialogTitle>
          <DialogDescription>Billing {organizationName}. Appears on the customer's Billing page immediately.</DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Amount">
              <Input required type="number" min={0.01} step="0.01" value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} />
            </Field>
            <Field label="Status">
              <select value={form.status} onChange={(e) => setForm((f) => ({ ...f, status: e.target.value as "paid" | "pending" }))}
                className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
                <option value="paid">Paid</option>
                <option value="pending">Pending</option>
              </select>
            </Field>
            <Field label="Plan">
              <select value={form.planKey}
                onChange={(e) => {
                  const plan = plans.find((p) => p.key === e.target.value);
                  setForm((f) => ({
                    ...f, planKey: e.target.value,
                    amount: plan ? String(f.billingCycle === "Yearly" ? plan.priceYearly : plan.priceMonthly) : f.amount,
                  }));
                }}
                className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
                {plans.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
              </select>
            </Field>
            <Field label="Billing cycle">
              <select value={form.billingCycle}
                onChange={(e) => {
                  const cycle = e.target.value;
                  setForm((f) => ({
                    ...f, billingCycle: cycle,
                    amount: selectedPlan ? String(cycle === "Yearly" ? selectedPlan.priceYearly : selectedPlan.priceMonthly) : f.amount,
                  }));
                }}
                className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
                <option value="Monthly">Monthly</option>
                <option value="Yearly">Yearly</option>
              </select>
            </Field>
            <Field label="Period start">
              <Input type="date" value={form.periodStart} onChange={(e) => setForm((f) => ({ ...f, periodStart: e.target.value }))} />
            </Field>
            <Field label="Period end">
              <Input type="date" value={form.periodEnd} onChange={(e) => setForm((f) => ({ ...f, periodEnd: e.target.value }))} />
            </Field>
          </div>
          <Field label="Payment method">
            <select value={form.method} onChange={(e) => setForm((f) => ({ ...f, method: e.target.value }))}
              className="h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15">
              {["Bank transfer","UPI","Card","Cash","Cheque","Manual"].map((m) => <option key={m}>{m}</option>)}
            </select>
          </Field>
          <Field label="Notes (optional)">
            <Input value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              placeholder="Shown on the invoice" />
          </Field>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Issuing…" : "Issue invoice"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ── Plan dialog ────────────────────────────────────────────────────────── */

function PlanDialog({
  open, onOpenChange, plan, nextPosition, onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  plan: PlatformPlanDto | null;
  nextPosition: number;
  onSaved: () => void;
}) {
  const editing = Boolean(plan);
  const [form, setForm] = useState({
    key: "", name: "", priceMonthly: "0", priceYearly: "0",
    currency: "INR", features: "", seats: "5", branches: "1",
    bookings: "250", popular: false, position: "0",
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (plan) {
      setForm({
        key: plan.key,
        name: plan.name,
        priceMonthly: String(plan.priceMonthly),
        priceYearly: String(plan.priceYearly),
        currency: plan.currency,
        features: plan.features.join("\n"),
        seats: String(plan.limits["seats"] ?? 0),
        branches: String(plan.limits["branches"] ?? 0),
        bookings: String(plan.limits["bookings"] ?? 0),
        popular: plan.popular,
        position: String(plan.position),
      });
    } else {
      setForm({
        key: "", name: "", priceMonthly: "0", priceYearly: "0",
        currency: "INR", features: "", seats: "5", branches: "1",
        bookings: "250", popular: false, position: String(nextPosition),
      });
    }
  }, [open, plan, nextPosition]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const body = {
      ...(editing ? {} : { key: form.key.trim().toLowerCase() }),
      name: form.name.trim(),
      priceMonthly: Number(form.priceMonthly) || 0,
      priceYearly: Number(form.priceYearly) || 0,
      currency: form.currency.trim().toUpperCase() || "INR",
      features: form.features.split("\n").map((l) => l.trim()).filter(Boolean),
      limits: {
        seats: Number(form.seats) || 0,
        branches: Number(form.branches) || 0,
        bookings: Number(form.bookings) || 0,
      },
      popular: form.popular,
      position: Number(form.position) || nextPosition,
    };
    try {
      if (plan) await api.patch(`/platform/plans/${plan.key}`, body);
      else await api.post("/platform/plans", body);
      toast.success(plan ? `${form.name} updated` : `${form.name} created`);
      onOpenChange(false);
      onSaved();
    } catch (err) { toast.error(errorMessage(err)); }
    finally { setBusy(false); }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{plan ? `Edit ${plan.name}` : "Create a plan"}</DialogTitle>
          <DialogDescription>
            Price, limits and features are read by the customer Billing page. A limit of 0 means unlimited.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Key (slug)">
              <Input required disabled={editing} value={form.key}
                onChange={(e) => setForm((f) => ({ ...f, key: e.target.value }))}
                placeholder="growth" />
            </Field>
            <Field label="Display name">
              <Input required value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="Growth" />
            </Field>
            <Field label="Currency">
              <Input value={form.currency}
                onChange={(e) => setForm((f) => ({ ...f, currency: e.target.value }))}
                placeholder="INR" />
            </Field>
            <Field label="Monthly price">
              <Input type="number" min={0} step="0.01" value={form.priceMonthly}
                onChange={(e) => setForm((f) => ({ ...f, priceMonthly: e.target.value }))} />
            </Field>
            <Field label="Yearly price">
              <Input type="number" min={0} step="0.01" value={form.priceYearly}
                onChange={(e) => setForm((f) => ({ ...f, priceYearly: e.target.value }))} />
            </Field>
            <Field label="Sort position">
              <Input type="number" min={0} value={form.position}
                onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))} />
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Seats limit (0 = unlimited)">
              <Input type="number" min={0} value={form.seats}
                onChange={(e) => setForm((f) => ({ ...f, seats: e.target.value }))} />
            </Field>
            <Field label="Branches limit">
              <Input type="number" min={0} value={form.branches}
                onChange={(e) => setForm((f) => ({ ...f, branches: e.target.value }))} />
            </Field>
            <Field label="Bookings limit">
              <Input type="number" min={0} value={form.bookings}
                onChange={(e) => setForm((f) => ({ ...f, bookings: e.target.value }))} />
            </Field>
          </div>

          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2.5 rounded-[10px] border border-border/70 px-3 py-2">
              <Switch checked={form.popular}
                onCheckedChange={(v) => setForm((f) => ({ ...f, popular: v }))} />
              <span className="text-[12.5px]">Mark as popular</span>
            </label>
            <span className="text-[11.5px] text-muted-foreground">Shows a "Popular" badge on the pricing page.</span>
          </div>

          <Field label="Features (one per line)">
            <textarea
              value={form.features}
              onChange={(e) => setForm((f) => ({ ...f, features: e.target.value }))}
              rows={5}
              className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
              placeholder={"Unlimited leads\nAll modules\nPriority support\nAPI access"}
            />
          </Field>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={busy}>{busy ? "Saving…" : plan ? "Save plan" : "Create plan"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/* ── Field wrapper ──────────────────────────────────────────────────────── */

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-[12px] text-muted-foreground">{label}</Label>
      {children}
    </div>
  );
}

// React import needed for JSX elements typed as React.ElementType
import React from "react";
