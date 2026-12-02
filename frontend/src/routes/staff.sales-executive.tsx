import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { KeyRound, Pencil, Plus, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  DataTable,
  FieldInput,
  FormDrawer,
  IconBtn,
  PageHeader,
  Stat,
  Stats,
  StatusPill,
  Toolbar,
  SearchBox,
  NativeSelect,
  meta,
  type Col,
  type Section,
} from "@/components/crm/kit";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useInviteMember, useMembers, useRoles, useStaffResetPassword, useUpdateMember } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";

export const Route = createFileRoute("/staff/sales-executive")({
  head: () =>
    meta(
      "Sales Executive",
      "Manage sales executives, credentials and granular system permissions.",
    ),
  component: SalesExecutive,
});

const MODULES = [
  "Dashboard",
  "Leads",
  "Follow Ups",
  "Meetings",
  "Cold Data",
  "AutoDialer",
  "Lost Leads",
  "Calendar",
  "Reports",
  "WhatsApp",
  "Email Marketing",
  "Attendance",
  "Track Location",
  "Assets Library",
  "Invoices",
  "Itineraries",
  "Travel Bookings",
  "Live Operations",
  "Master Listings",
  "Travel Quotations",
  "Vouchers",
  "Staff",
  "Integrations",
  "Tools",
  "About Company",
  "Settings",
];

const ROLES = ["Admin", "Sales Executive", "Senior Sales Executive", "Team Leader"];

type ExecStatus = "Active" | "Inactive";
type SalesExec = {
  id: string;
  name: string;
  role: string;
  email: string;
  phone: string;
  createdBy: string;
  createdDate: string;
  status: ExecStatus;
  roleKey?: string;
};
type PermMap = Record<string, Record<string, boolean>>;

const SEED: SalesExec[] = [
  {
    id: "EMP-1001",
    name: "Rahul Sharma",
    role: "Senior Sales Executive",
    email: "rahul.sharma@trevion.in",
    phone: "+91 98123 40001",
    createdBy: "BD Admin 3",
    createdDate: "12 Jan 2026",
    status: "Active",
  },
  {
    id: "EMP-1002",
    name: "Priya Verma",
    role: "Sales Executive",
    email: "priya.verma@trevion.in",
    phone: "+91 98123 40002",
    createdBy: "BD Admin 3",
    createdDate: "15 Jan 2026",
    status: "Active",
  },
  {
    id: "EMP-1003",
    name: "Amit Kumar",
    role: "Sales Executive",
    email: "amit.kumar@trevion.in",
    phone: "+91 98123 40003",
    createdBy: "BD Admin 3",
    createdDate: "20 Feb 2026",
    status: "Active",
  },
  {
    id: "EMP-1004",
    name: "Neha Singh",
    role: "Sales Executive",
    email: "neha.singh@trevion.in",
    phone: "+91 98123 40004",
    createdBy: "Rahul Sharma",
    createdDate: "04 Mar 2026",
    status: "Active",
  },
  {
    id: "EMP-1005",
    name: "Vikas Gupta",
    role: "Team Leader",
    email: "vikas.gupta@trevion.in",
    phone: "+91 98123 40005",
    createdBy: "BD Admin 3",
    createdDate: "18 Mar 2026",
    status: "Active",
  },
  {
    id: "EMP-1006",
    name: "Pooja Mehta",
    role: "Sales Executive",
    email: "pooja.mehta@trevion.in",
    phone: "+91 98123 40006",
    createdBy: "Rahul Sharma",
    createdDate: "02 Apr 2026",
    status: "Active",
  },
  {
    id: "EMP-1007",
    name: "Rohit Yadav",
    role: "Sales Executive",
    email: "rohit.yadav@trevion.in",
    phone: "+91 98123 40007",
    createdBy: "BD Admin 3",
    createdDate: "21 May 2026",
    status: "Active",
  },
  {
    id: "EMP-1008",
    name: "Sneha Kapoor",
    role: "Senior Sales Executive",
    email: "sneha.kapoor@trevion.in",
    phone: "+91 98123 40008",
    createdBy: "BD Admin 3",
    createdDate: "09 Jun 2026",
    status: "Active",
  },
  {
    id: "EMP-1009",
    name: "Arjun Malhotra",
    role: "Sales Executive",
    email: "arjun.malhotra@trevion.in",
    phone: "+91 98123 40009",
    createdBy: "Rahul Sharma",
    createdDate: "14 Jul 2026",
    status: "Active",
  },
  {
    id: "EMP-1010",
    name: "Kavita Joshi",
    role: "Sales Executive",
    email: "kavita.joshi@trevion.in",
    phone: "+91 98123 40010",
    createdBy: "BD Admin 3",
    createdDate: "27 Aug 2026",
    status: "Inactive",
  },
];

const DEFAULT_PERMISSIONS = ["Dashboard", "Leads", "Follow Ups", "Meetings"];

function defaultPerms(): PermMap {
  const out: PermMap = {};
  SEED.forEach((e) => {
    const map: Record<string, boolean> = {};
    MODULES.forEach((m) => {
      map[m] = DEFAULT_PERMISSIONS.includes(m);
    });
    out[e.id] = map;
  });
  return out;
}

const DEFAULT_PERMISSION_MAP = defaultPerms();

function SalesExecutive() {
  const membersQuery = useMembers();
  const rolesQuery = useRoles();
  const inviteMember = useInviteMember();
  const updateMember = useUpdateMember();
  const rows: SalesExec[] = (membersQuery.data ?? []).map((member) => ({
    id: member.id,
    name: member.name,
    roleKey: member.roleKey,
    role: member.roleName === "Branch manager" ? "Team Leader" : member.roleName === "Sales" ? "Sales Executive" : member.roleName || member.roleKey,
    email: member.email,
    phone: member.phone ?? "",
    createdBy: "—",
    createdDate: "—",
    status: member.active ? "Active" : "Inactive",
  }));
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("Active");
  const [editTarget, setEditTarget] = useState<SalesExec | null>(null);
  const [editDraft, setEditDraft] = useState<SalesExec | null>(null);
  const [editModules, setEditModules] = useState<string[]>([]);
  const [editActions, setEditActions] = useState<string[]>([]);
  const resetPassword = useStaffResetPassword();

  const openEdit = (row: SalesExec) => {
    setEditTarget(row);
    setEditDraft({ ...row });
    // Resolve effective permissions from the member's role.
    const role = rolesQuery.data?.find((r) => r.key === row.roleKey);
    const mods = role?.permissions.modules;
    const acts = role?.permissions.actions;
    const allModuleIds = MODULES.map((m) => backendModuleIds[m] ?? m.toLowerCase());
    // Store as UI labels for the checkbox list.
    setEditModules(mods === "*" ? [...MODULES] : MODULES.filter((m) => (mods ?? []).includes(backendModuleIds[m] ?? m.toLowerCase())));
    setEditActions(acts === "*" ? ["view", "create", "edit", "approve", "export", "delete"] : (acts ?? []).map((a) => a));
  };

  const addExecutive = async (values: Record<string, string>) => {
    const name = (values["Staff Name"] ?? "").trim();
    const email = (values["Email Address"] ?? "").trim();
    if (!name || !email) {
      toast.error("Name and email are required");
      return;
    }
    // ROLES[0] is Admin: an untouched role select must never create an admin.
    const role = values["Company Role"] || "Sales Executive";
    const roleKey = role === "Team Leader" ? "branch_manager" : role === "Admin" ? "company_admin" : "sales";
    // Errors are left to the drawer: it keeps the form open and names the field
    // the API rejected, so a typo in the password is not lost with the drawer.
    const invitation = await inviteMember.mutateAsync({
      name,
      email,
      roleKey,
      ...(values["Phone Number"] ? { phone: values["Phone Number"] } : {}),
      ...(values["Password"] ? { password: values["Password"] } : {}),
    });
    if (values["Status"] === "Inactive") {
      await updateMember.mutateAsync({ id: invitation.id, input: { active: false } });
    }
    toast.success(
      invitation.newUser && invitation.temporaryPassword
        ? `${name} invited. One-time temporary password: ${invitation.temporaryPassword}`
        : `${name} added to the team with their existing account`,
    );
  };

  const filtered = rows.filter(
    (r) =>
      (r.name + r.email + r.id).toLowerCase().includes(q.toLowerCase()) &&
      (status === "All" || r.status === status),
  );

  const activeCount = rows.filter((r) => r.status === "Active").length;
  const inactiveCount = rows.filter((r) => r.status === "Inactive").length;

  const toggleStatus = async (row: SalesExec) => {
    const next: ExecStatus = row.status === "Active" ? "Inactive" : "Active";
    try {
      await updateMember.mutateAsync({ id: row.id, input: { active: next === "Active" } });
      toast.success(`${row.name} ${next === "Active" ? "activated" : "deactivated"}`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update team access"); }
  };

  const backendModuleIds: Record<string, string> = {
    Dashboard: "dashboard", Leads: "leads", "Follow Ups": "tasks", Meetings: "meetings", "Cold Data": "cold_data",
    AutoDialer: "autodialer", "Lost Leads": "leads", Calendar: "calendar", Reports: "reports", WhatsApp: "inbox",
    "Email Marketing": "campaigns", Attendance: "attendance", "Track Location": "operations", "Assets Library": "assets",
    Invoices: "finance", Itineraries: "itineraries", "Travel Bookings": "bookings", "Live Operations": "operations",
    "Master Listings": "suppliers", "Travel Quotations": "quotations", Vouchers: "vouchers", Staff: "settings",
    Integrations: "integrations", Tools: "tools", "About Company": "settings", Settings: "settings",
  };
  const roleHasModule = (roleKey: string | undefined, label: string) => {
    const role = rolesQuery.data?.find((item) => item.key === roleKey);
    if (!role) return false;
    const canView = role.permissions.actions === "*" || role.permissions.actions.includes("view");
    return canView && (role.permissions.modules === "*" || role.permissions.modules.includes(backendModuleIds[label] ?? label.toLowerCase()));
  };

  const cols: Col<SalesExec>[] = [
    {
      key: "id",
      label: "Unique ID",
      render: (r) => <span className="font-mono text-xs text-muted-foreground">{r.id}</span>,
    },
    {
      key: "name",
      label: "Staff Name",
      render: (r) => <span className="font-medium">{r.name}</span>,
    },
    { key: "role", label: "Company Role" },
    {
      key: "email",
      label: "Email Address",
      render: (r) => <span className="text-primary">{r.email}</span>,
    },
    { key: "phone", label: "Phone Number" },
    { key: "createdBy", label: "Created By" },
    {
      key: "createdDate",
      label: "Created Date",
      render: (r) => <span className="text-xs text-muted-foreground">{r.createdDate}</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
    {
      key: "actions",
      label: "Actions",
      render: (r) => (
        <div className="flex gap-1">
          <IconBtn title="Edit sales executive" onClick={() => openEdit(r)}>
            <Pencil className="h-3.5 w-3.5" />
          </IconBtn>
          <IconBtn
            title={r.status === "Active" ? "Deactivate" : "Activate"}
            onClick={() => toggleStatus(r)}
          >
            {r.status === "Active" ? (
              <UserX className="h-3.5 w-3.5 text-destructive" />
            ) : (
              <UserCheck className="h-3.5 w-3.5 text-success" />
            )}
          </IconBtn>
          <IconBtn
            title="Reset password"
            onClick={() =>
              resetPassword.mutate(r.id, {
                onSuccess: (result) =>
                  toast.success(
                    `Password reset for ${r.email}. Temporary password: ${result.temporaryPassword}`,
                  ),
                onError: () => toast.error(`Could not reset the password for ${r.email}`),
              })
            }
          >
            <KeyRound className="h-3.5 w-3.5" />
          </IconBtn>
        </div>
      ),
    },
  ];

  const addSections: Section[] = [
    {
      title: "Sales Executive Details",
      fields: [
        { label: "Staff Name" },
        { label: "Company Role", type: "select", options: ROLES, value: "Sales Executive" },
        { label: "Email Address", type: "email" },
        { label: "Phone Number" },
        { label: "Password" },
        { label: "Status", type: "select", options: ["Active", "Inactive"], value: "Active" },
      ],
    },
  ];

  return (
    <div>
      <PageHeader
        title="Sales Executive"
        subtitle="Manage real workspace memberships, invitations and role-based access."
      />
      {membersQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading team members from the workspace…</p>}
      {membersQuery.isError && <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">Could not load team members from the workspace API.</p>}

      <Stats cols={3}>
        <Stat label="Total" value={rows.length} sub="sales executives" tone="blue" />
        <Stat label="Active" value={activeCount} sub="currently enabled" tone="green" />
        <Stat label="Inactive" value={inactiveCount} sub="disabled accounts" tone="red" />
      </Stats>

      <Toolbar>
        <SearchBox placeholder="Search by name, email or ID..." value={q} onChange={setQ} />
        <NativeSelect
          className="w-[140px]"
          value={status}
          onChange={setStatus}
          options={["All", "Active", "Inactive"]}
        />
        <FormDrawer
          title="Add Sales Executive"
          submit="Create Executive"
          sections={addSections}
          onSubmit={addExecutive}
          trigger={
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Sales Executive
            </Button>
          }
        />
      </Toolbar>

      <DataTable
        checkbox
        cols={cols}
        rows={filtered}
        total={filtered.length}
        label="sales executives"
      />

      <Sheet
        open={!!editTarget}
        onOpenChange={(o) => {
          if (!o) {
            setEditTarget(null);
            setEditDraft(null);
          }
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Edit Sales Executive</SheetTitle>
          </SheetHeader>
          {editTarget && editDraft && (
            <div className="mt-4 space-y-5">
              <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
                <h4 className="mb-3 text-sm font-semibold text-foreground">
                  Profile &amp; Credentials
                </h4>
                <div className="grid gap-3 sm:grid-cols-2">
                  <FieldInput
                    f={{
                      label: "Full Name",
                      value: editDraft.name,
                      onChange: (value) =>
                        setEditDraft((current) => (current ? { ...current, name: value } : current)),
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Email Address",
                      type: "email",
                      value: editDraft.email,
                      onChange: (value) =>
                        setEditDraft((current) => (current ? { ...current, email: value } : current)),
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Phone Number",
                      value: editDraft.phone,
                      onChange: (value) =>
                        setEditDraft((current) => (current ? { ...current, phone: value } : current)),
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Company Role",
                      type: "select",
                      options: ROLES,
                      value: editDraft.role,
                      onChange: (value) => {
                        setEditDraft((current) => (current ? { ...current, role: value } : current));
                        const rk = value === "Team Leader" ? "branch_manager" : value === "Admin" ? "company_admin" : "sales";
                        const r = rolesQuery.data?.find((x) => x.key === rk);
                        const mods = r?.permissions.modules;
                        const acts = r?.permissions.actions;
                        if (mods === "*") setEditModules([...MODULES]);
                        else if (Array.isArray(mods)) setEditModules(MODULES.filter((m) => (mods as string[]).includes(backendModuleIds[m] ?? m.toLowerCase())));
                        if (acts === "*") setEditActions(["view", "create", "edit", "approve", "export", "delete"]);
                        else if (Array.isArray(acts)) setEditActions(acts as string[]);
                      },
                    }}
                  />
                  <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground">Reset a password from the Actions column. The reset revokes existing sessions and returns a one-time password.</div>
                  <FieldInput
                    f={{
                      label: "Status",
                      type: "select",
                      options: ["Active", "Inactive"],
                      value: editDraft.status,
                      onChange: (value) =>
                        setEditDraft((current) =>
                          current
                            ? { ...current, status: value === "Inactive" ? "Inactive" : "Active" }
                            : current,
                        ),
                    }}
                  />
                </div>
              </div>

              <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-foreground">System Permissions</h4>
                  <span className="text-xs text-muted-foreground">
                    {editModules.length}/{MODULES.length} modules · {editActions.length}/6 actions
                  </span>
                </div>
                <p className="mb-3 text-xs text-muted-foreground">Tick modules and actions this staff member may use. Saving creates a custom role for them (base role for others unchanged).</p>
                {/* Global actions */}
                <div className="mb-3 rounded-[12px] border border-border/70 bg-card p-3">
                  <p className="mb-2 text-xs font-semibold text-foreground">Actions (applied to all allowed modules)</p>
                  <div className="flex flex-wrap gap-3">
                    {["view", "create", "edit", "approve", "export", "delete"].map((a) => (
                      <label key={a} className="flex items-center gap-1.5 text-xs capitalize">
                        <Switch checked={editActions.includes(a)} onCheckedChange={(c) => setEditActions((prev) => c ? [...new Set([...prev, a])] : prev.filter((x) => x !== a))} />
                        {a}
                      </label>
                    ))}
                    <label className="flex items-center gap-1.5 text-xs font-semibold">
                      <Switch checked={editActions.length === 6} onCheckedChange={(c) => setEditActions(c ? ["view", "create", "edit", "approve", "export", "delete"] : [])} />
                      All
                    </label>
                  </div>
                </div>

                {/* Per-module view access */}
                <div className="grid gap-2 sm:grid-cols-2">
                  {MODULES.map((m) => (
                    <label
                      key={m}
                      className="flex items-center justify-between gap-3 rounded-[12px] border border-border/70 bg-card px-3 py-2 text-[13px]"
                    >
                      <span>{m}</span>
                      <Switch checked={editModules.includes(m)} onCheckedChange={(c) => setEditModules((prev) => c ? [...new Set([...prev, m])] : prev.filter((x) => x !== m))} />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}
          <div className="sticky bottom-0 z-10 mt-5 flex justify-end gap-2 border-t border-border/70 bg-card pb-1 pt-3">
            <Button variant="outline" onClick={() => setEditTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!editDraft || !editTarget) return;
                if (editDraft.email !== editTarget.email) { toast.error("Email addresses cannot be changed from this screen. Invite the correct account instead."); return; }
                try {
                  const baseRoleKey = editDraft.role === "Team Leader" ? "branch_manager" : editDraft.role === "Admin" ? "company_admin" : "sales";
                  const moduleIds = editModules.map((m) => backendModuleIds[m] ?? m.toLowerCase());
                  const permissions = { modules: moduleIds.length === MODULES.length ? "*" : moduleIds, actions: editActions.length === 6 ? "*" : editActions };

                  const baseRole = rolesQuery.data?.find((r) => r.key === baseRoleKey);
                  const baseMods = baseRole?.permissions.modules;
                  const baseActs = baseRole?.permissions.actions;
                  const baseModArr = baseMods === "*" ? MODULES.map((m) => backendModuleIds[m] ?? m.toLowerCase()) : (baseMods ?? []);
                  const baseActArr = baseActs === "*" ? ["view", "create", "edit", "approve", "export", "delete"] : (baseActs ?? []);
                  const isCustom = JSON.stringify([...moduleIds].sort()) !== JSON.stringify([...baseModArr].sort()) ||
                    JSON.stringify([...editActions].sort()) !== JSON.stringify([...baseActArr].sort());

                  let roleKey = baseRoleKey;
                  if (isCustom) {
                    const customName = `Custom - ${editDraft.name}`;
                    const existing = rolesQuery.data?.find((r) => r.name === customName);
                    if (existing) {
                      await api.patch(`/roles/${existing.id}`, { permissions });
                      roleKey = existing.key;
                    } else {
                      const created = await api.post<{ key: string }>("/roles", { name: customName, description: `Custom permissions for ${editDraft.name}`, permissions });
                      roleKey = created.key;
                    }
                  }

                  await updateMember.mutateAsync({ id: editDraft.id, input: {
                    name: editDraft.name, phone: editDraft.phone, roleKey,
                    active: editDraft.status === "Active",
                  } });
                  toast.success(isCustom ? "Team member updated with custom permissions" : "Team member updated");
                  setEditTarget(null);
                  setEditDraft(null);
                  await rolesQuery.refetch();
                } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update team member"); }
              }}
            >
              Save Changes
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
