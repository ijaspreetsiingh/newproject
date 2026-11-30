import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, PageHeader, Pill, SkeletonCard, meta } from "@/components/crm/kit";
import { api, authApi } from "@/lib/api/client";
import { errorMessage, useAuth } from "@/lib/api/auth";

export const Route = createFileRoute("/superadmin")({
  head: () =>
    meta("Platform Admin", "Super admin console for managing Travel CRM customer workspaces."),
  component: AdminPage,
});

type Org = {
  id: string;
  name: string;
  slug: string;
  supportEmail: string;
  createdAt: string;
  members: number;
  planKey: string | null;
  status: string;
};

type Plan = {
  key: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  currency: string;
  features: string[];
  limits: Record<string, number>;
  popular: boolean;
  position: number;
};

function AdminPage() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"overview" | "companies" | "plans">("overview");
  const [busy, setBusy] = useState("");

  // Guard: only platform admins.
  useEffect(() => {
    if (user && !user.isPlatformAdmin) {
      toast.error("Platform admin access required");
      void navigate({ to: "/superadmin/login" });
    }
  }, [user, navigate]);

  const orgsQuery = useQuery({
    queryKey: ["platform", "organizations"],
    queryFn: () => api.get<Org[]>("/platform/organizations"),
    enabled: Boolean(user?.isPlatformAdmin),
  });
  const plansQuery = useQuery({
    queryKey: ["platform", "plans"],
    queryFn: () => api.get<Plan[]>("/platform/plans"),
    enabled: Boolean(user?.isPlatformAdmin),
  });

  const orgs = orgsQuery.data ?? [];
  const plans = plansQuery.data ?? [];

  const totalMembers = orgs.reduce((s, o) => s + (o.members ?? 0), 0);

  const changePlan = async (orgId: string, planKey: string) => {
    setBusy(orgId);
    try {
      await api.patch(`/platform/organizations/${orgId}/plan`, { planKey, status: "active" });
      toast.success("Plan updated");
      await qc.invalidateQueries({ queryKey: ["platform", "organizations"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const createOrg = async () => {
    if (!newOrg.name.trim() || !newOrg.adminEmail.trim() || !newOrg.adminPassword.trim()) {
      toast.error("Name, admin email and password are required");
      return;
    }
    setBusy("create-org");
    try {
      await api.post("/platform/organizations", {
        name: newOrg.name.trim(),
        adminName: newOrg.adminName.trim() || newOrg.name.trim(),
        adminEmail: newOrg.adminEmail.trim(),
        adminPassword: newOrg.adminPassword,
        planKey: newOrg.planKey || undefined,
      });
      toast.success("Company created");
      setNewOrg({ name: "", adminName: "", adminEmail: "", adminPassword: "", planKey: "" });
      await qc.invalidateQueries({ queryKey: ["platform", "organizations"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const suspendOrg = async (orgId: string, status: string) => {
    setBusy(orgId);
    try {
      await api.patch(`/platform/organizations/${orgId}/status`, { status });
      toast.success(`Company ${status}`);
      await qc.invalidateQueries({ queryKey: ["platform", "organizations"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const impersonateOrg = async (orgId: string) => {
    setBusy(orgId);
    try {
      const res = await api.post<{ accessToken: string }>("/platform/organizations/" + orgId + "/impersonate", {});
      toast.success("Impersonation token issued (paste into Authorization header)");
      console.info("Impersonation access token:", res.accessToken);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const deletePlan = async (key: string) => {
    if (!confirm(`Delete plan "${key}"? This cannot be undone.`)) return;
    setBusy(key);
    try {
      await api.delete(`/platform/plans/${key}`);
      toast.success("Plan deleted");
      await qc.invalidateQueries({ queryKey: ["platform", "plans"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  const [newPlan, setNewPlan] = useState({ key: "", name: "", priceMonthly: "", features: "" });
  const [newOrg, setNewOrg] = useState({ name: "", adminName: "", adminEmail: "", adminPassword: "", planKey: "" });
  const createPlan = async () => {
    if (!newPlan.key.trim() || !newPlan.name.trim()) {
      toast.error("Key and name are required");
      return;
    }
    setBusy("create-plan");
    try {
      await api.post("/platform/plans", {
        key: newPlan.key.trim(),
        name: newPlan.name.trim(),
        priceMonthly: Number(newPlan.priceMonthly) || 0,
        priceYearly: 0,
        currency: "INR",
        features: newPlan.features.split(",").map((s) => s.trim()).filter(Boolean),
        limits: {},
        popular: false,
        position: plans.length,
      });
      toast.success("Plan created");
      setNewPlan({ key: "", name: "", priceMonthly: "", features: "" });
      await qc.invalidateQueries({ queryKey: ["platform", "plans"] });
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy("");
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-muted border-t-primary" />
      </div>
    );
  }

  if (!user.isPlatformAdmin) {
    return (
      <div className="flex min-h-screen items-center justify-center flex-col gap-3 px-6">
        <ShieldCheck className="h-10 w-10 text-muted-foreground" />
        <h2 className="text-lg font-semibold">Platform admin access required</h2>
        <p className="text-sm text-muted-foreground">
          Sign in with a super admin account to manage customer workspaces.
        </p>
        <Button
          onClick={async () => {
            await logout();
            void navigate({ to: "/superadmin/login" });
          }}
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <span className="text-lg font-semibold tracking-tight">travl.js Platform</span>
            <Pill tone="blue">Super admin</Pill>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-sm text-muted-foreground">{user.name ?? user.email}</span>
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await logout();
                void navigate({ to: "/superadmin/login" });
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl gap-1 px-6 pb-3">
          {(["overview", "companies", "plans"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize transition-colors ${tab === t ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`}
            >
              {t}
            </button>
          ))}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-6 py-6">
        {orgsQuery.isLoading && (
          <div className="grid gap-4 sm:grid-cols-3">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}
        {orgsQuery.isError && <p className="text-sm text-destructive">Could not load companies: {errorMessage(orgsQuery.error)}</p>}

        {tab === "overview" && (
          <div className="grid gap-4 sm:grid-cols-3">
            <Card title="Companies">
              <div className="flex items-center gap-3">
                <Building2 className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{orgs.length}</p>
                  <p className="text-xs text-muted-foreground">Registered workspaces</p>
                </div>
              </div>
            </Card>
            <Card title="Team members">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{totalMembers}</p>
                  <p className="text-xs text-muted-foreground">Across all companies</p>
                </div>
              </div>
            </Card>
            <Card title="Plans">
              <div className="flex items-center gap-3">
                <Wallet className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{plans.length}</p>
                  <p className="text-xs text-muted-foreground">Available plans</p>
                </div>
              </div>
            </Card>
          </div>
        )}

        {tab === "companies" && (
          <>
          <Card title="Create company">
            <div className="grid gap-3 sm:grid-cols-5">
              <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Company name" value={newOrg.name} onChange={(e) => setNewOrg((p) => ({ ...p, name: e.target.value }))} />
              <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Admin name" value={newOrg.adminName} onChange={(e) => setNewOrg((p) => ({ ...p, adminName: e.target.value }))} />
              <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Admin email" value={newOrg.adminEmail} onChange={(e) => setNewOrg((p) => ({ ...p, adminEmail: e.target.value }))} />
              <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Admin password" type="password" value={newOrg.adminPassword} onChange={(e) => setNewOrg((p) => ({ ...p, adminPassword: e.target.value }))} />
              <select className="h-9 rounded-md border bg-white px-3 text-sm" value={newOrg.planKey} onChange={(e) => setNewOrg((p) => ({ ...p, planKey: e.target.value }))}>
                <option value="">Default plan</option>
                {plans.map((p) => <option key={p.key} value={p.key}>{p.name}</option>)}
              </select>
            </div>
            <div className="mt-3">
              <Button size="sm" disabled={busy === "create-org"} onClick={() => void createOrg()}>
                <Plus className="h-3.5 w-3.5" /> Create company
              </Button>
            </div>
          </Card>
          <Card title="Customer companies">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4">Company</th>
                    <th className="py-2 pr-4">Slug</th>
                    <th className="py-2 pr-4">Members</th>
                    <th className="py-2 pr-4">Plan</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 pr-4">Created</th>
                    <th className="py-2 pr-4">Change plan</th>
                    <th className="py-2 pr-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orgs.map((o) => (
                    <tr key={o.id} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-medium">{o.name}</td>
                      <td className="py-2 pr-4 text-muted-foreground">{o.slug}</td>
                      <td className="py-2 pr-4">{o.members}</td>
                      <td className="py-2 pr-4">{o.planKey ?? "—"}</td>
                      <td className="py-2 pr-4">
                        <Pill tone={o.status === "active" || o.status === "Active" ? "green" : "gray"}>{o.status}</Pill>
                      </td>
                      <td className="py-2 pr-4 text-muted-foreground">{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td className="py-2 pr-4">
                        <select
                          className="h-8 rounded-md border bg-background px-2 text-xs"
                          value={o.planKey ?? ""}
                          disabled={busy === o.id}
                          onChange={(e) => void changePlan(o.id, e.target.value)}
                        >
                          <option value="">—</option>
                          {plans.map((p) => (
                            <option key={p.key} value={p.key}>{p.name}</option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2 pr-4">
                        <div className="flex gap-1">
                          <Button size="sm" variant="outline" disabled={busy === o.id} onClick={() => void suspendOrg(o.id, o.status === "suspended" ? "active" : "suspended")}>
                            {o.status === "suspended" ? "Reactivate" : "Suspend"}
                          </Button>
                          <Button size="sm" variant="outline" disabled={busy === o.id} onClick={() => void impersonateOrg(o.id)}>
                            Impersonate
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {orgs.length === 0 && (
                    <tr><td colSpan={8} className="py-6 text-center text-sm text-muted-foreground">No customer companies yet.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
          </>
        )}

        {tab === "plans" && (
          <div className="space-y-4">
            <Card title="Create plan">
              <div className="grid gap-3 sm:grid-cols-4">
                <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Key (e.g. pro)" value={newPlan.key} onChange={(e) => setNewPlan((p) => ({ ...p, key: e.target.value }))} />
                <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Name" value={newPlan.name} onChange={(e) => setNewPlan((p) => ({ ...p, name: e.target.value }))} />
                <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Price monthly" value={newPlan.priceMonthly} onChange={(e) => setNewPlan((p) => ({ ...p, priceMonthly: e.target.value }))} />
                <input className="h-9 rounded-md border bg-white px-3 text-sm" placeholder="Features (comma separated)" value={newPlan.features} onChange={(e) => setNewPlan((p) => ({ ...p, features: e.target.value }))} />
              </div>
              <div className="mt-3">
                <Button size="sm" disabled={busy === "create-plan"} onClick={() => void createPlan()}>
                  <Plus className="h-3.5 w-3.5" /> Create plan
                </Button>
              </div>
            </Card>

            <Card title="Plans">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-4">Key</th>
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Price/mo</th>
                      <th className="py-2 pr-4">Features</th>
                      <th className="py-2 pr-4">Popular</th>
                      <th className="py-2 pr-4"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => (
                      <tr key={p.key} className="border-b last:border-0">
                        <td className="py-2 pr-4 font-mono text-xs">{p.key}</td>
                        <td className="py-2 pr-4 font-medium">{p.name}</td>
                        <td className="py-2 pr-4">{p.currency} {p.priceMonthly}</td>
                        <td className="py-2 pr-4 text-muted-foreground text-xs">{(p.features ?? []).join(", ") || "—"}</td>
                        <td className="py-2 pr-4">{p.popular ? <CheckCircle2 className="h-4 w-4 text-green-600" /> : <XCircle className="h-4 w-4 text-muted-foreground" />}</td>
                        <td className="py-2 pr-4">
                          <Button size="sm" variant="outline" disabled={busy === p.key} onClick={() => void deletePlan(p.key)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {plans.length === 0 && (
                      <tr><td colSpan={6} className="py-6 text-center text-sm text-muted-foreground">No plans yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
