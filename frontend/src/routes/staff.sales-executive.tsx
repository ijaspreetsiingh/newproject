import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { KeyRound, Pencil, Plus, Trash2, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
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
import { useAuth } from "@/lib/api/auth";
import { api } from "@/lib/api/client";
import {
  useBranches,
  useInviteMember,
  useMembers,
  useRemoveMember,
  useRoleMatrix,
  useStaffResetPassword,
  useUpdateMember,
} from "@/lib/api/hooks";
import type { RoleDto } from "@/lib/api/types";

export const Route = createFileRoute("/staff/sales-executive")({
  head: () =>
    meta(
      "Team Members",
      "Manage workspace members, roles, branches, permissions and sign-in access.",
    ),
  component: TeamMembersPage,
});

type MemberStatus = "Active" | "Inactive";

type TeamMember = {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string;
  roleKey: string;
  roleName: string;
  branchId: string | null;
  branchName: string;
  managerId: string | null;
  managerName: string;
  createdAt: string;
  status: MemberStatus;
  active: boolean;
};

type BranchOption = { id: string; name: string; active?: boolean };

const FALLBACK_ROLES = ["Company admin", "Branch manager", "Sales", "Operations", "Finance", "Support"];
const FALLBACK_ACTIONS = ["view", "create", "edit", "approve", "export", "delete"];

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function TeamMembersPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const membersQuery = useMembers();
  const matrixQuery = useRoleMatrix();
  const branchesQuery = useBranches();
  const inviteMember = useInviteMember();
  const updateMember = useUpdateMember();
  const removeMember = useRemoveMember();
  const resetPassword = useStaffResetPassword();

  const roles = useMemo<RoleDto[]>(
    () => matrixQuery.data?.roles ?? [],
    [matrixQuery.data],
  );
  const modules = useMemo(
    () => matrixQuery.data?.modules ?? [],
    [matrixQuery.data],
  );
  const allModuleIds = useMemo(() => modules.map((m) => m.id), [modules]);
  const allActions = useMemo(
    () => (matrixQuery.data?.actions?.length ? matrixQuery.data.actions : FALLBACK_ACTIONS),
    [matrixQuery.data],
  );
  const moduleGroups = useMemo(() => {
    const groups = new Map<string, typeof modules>();
    for (const mod of modules) {
      const list = groups.get(mod.group) ?? [];
      list.push(mod);
      groups.set(mod.group, list);
    }
    return Array.from(groups.entries());
  }, [modules]);

  const roleOptions = useMemo(
    () => (roles.length ? roles.map((role) => role.name) : FALLBACK_ROLES),
    [roles],
  );
  const defaultRoleName = roleOptions.includes("Sales") ? "Sales" : roleOptions[0] ?? "Sales";

  const branches = useMemo(
    () => (Array.isArray(branchesQuery.data) ? (branchesQuery.data as BranchOption[]) : []),
    [branchesQuery.data],
  );
  const branchNames = useMemo(() => branches.map((branch) => branch.name), [branches]);

  const rolesByKey = useMemo(() => new Map(roles.map((role) => [role.key, role])), [roles]);
  const rolesByName = useMemo(() => new Map(roles.map((role) => [role.name, role])), [roles]);

  const rows = useMemo<TeamMember[]>(
    () =>
      (membersQuery.data ?? []).map((member) => ({
        id: member.id,
        userId: member.userId ?? "",
        name: member.name,
        email: member.email,
        phone: member.phone ?? "",
        roleKey: member.roleKey,
        roleName:
          member.roleName ??
          rolesByKey.get(member.roleKey)?.name ??
          member.roleKey,
        branchId: member.branchId ?? null,
        branchName: member.branch ?? member.branchName ?? "",
        managerId: member.managerId ?? null,
        managerName: member.managerName ?? "",
        createdAt: member.createdAt ?? "",
        status: member.active ? "Active" : "Inactive",
        active: member.active,
      })),
    [membersQuery.data, rolesByKey],
  );

  const selfMembershipId = useMemo(
    () => rows.find((row) => row.userId && row.userId === user?.id)?.id ?? null,
    [rows, user?.id],
  );

  const [q, setQ] = useState("");
  const [status, setStatus] = useState("All");
  const [editTarget, setEditTarget] = useState<TeamMember | null>(null);
  const [editDraft, setEditDraft] = useState<TeamMember | null>(null);
  const [editModules, setEditModules] = useState<string[]>([]);
  const [editActions, setEditActions] = useState<string[]>([]);
  const [savingEdit, setSavingEdit] = useState(false);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    return rows.filter((row) => {
      if (status !== "All" && row.status !== status) return false;
      if (!query) return true;
      return [row.name, row.email, row.roleName, row.branchName, row.managerName]
        .join(" ")
        .toLowerCase()
        .includes(query);
    });
  }, [rows, q, status]);

  const activeCount = rows.filter((row) => row.status === "Active").length;
  const inactiveCount = rows.filter((row) => row.status === "Inactive").length;

  const modulesForRole = (role: RoleDto | undefined): string[] => {
    const allowed = role?.permissions.modules;
    if (allowed === "*") return [...allModuleIds];
    return allModuleIds.filter((id) => (allowed ?? []).includes(id));
  };

  const actionsForRole = (role: RoleDto | undefined): string[] => {
    const allowed = role?.permissions.actions;
    if (allowed === "*") return [...allActions];
    return allActions.filter((action) => (allowed ?? []).includes(action));
  };

  const openEdit = (row: TeamMember) => {
    if (!matrixQuery.data) {
      toast.error("Permissions catalogue is still loading. Try again in a moment.");
      return;
    }
    const role = rolesByKey.get(row.roleKey);
    setEditTarget(row);
    setEditDraft({ ...row });
    setEditModules(modulesForRole(role));
    setEditActions(actionsForRole(role));
  };

  const addSections: Section[] = [
    {
      title: "Team member details",
      fields: [
        { label: "Full Name", required: true },
        {
          label: "Role",
          type: "select",
          options: roleOptions,
          value: defaultRoleName,
        },
        { label: "Email Address", type: "email", required: true },
        { label: "Phone Number" },
        {
          label: "Password",
          type: "password",
          placeholder: "Optional — auto-generated if blank",
        },
        {
          label: "Branch",
          type: "select",
          options: ["Unassigned", ...branchNames],
          value: "Unassigned",
        },
        {
          label: "Reports To",
          type: "select",
          options: [
            "No manager",
            ...rows.filter((row) => row.status === "Active").map((row) => row.name),
          ],
          value: "No manager",
        },
        { label: "Status", type: "select", options: ["Active", "Inactive"], value: "Active" },
      ],
    },
  ];

  const addMember = async (values: Record<string, string>) => {
    const name = (values["Full Name"] ?? "").trim();
    const email = (values["Email Address"] ?? "").trim();
    if (!name || !email) {
      toast.error("Full name and email are required");
      return;
    }

    const role = rolesByName.get(values["Role"] ?? "") ?? roles.find((r) => r.key === "sales");
    if (!role) {
      toast.error("Select a valid role");
      return;
    }

    const branchName = values["Branch"] ?? "Unassigned";
    const branch = branchName !== "Unassigned"
      ? branches.find((item) => item.name === branchName)
      : undefined;
    const managerName = values["Reports To"] ?? "No manager";
    const manager = managerName !== "No manager"
      ? rows.find((row) => row.status === "Active" && row.name === managerName)
      : undefined;

    const invitation = await inviteMember.mutateAsync({
      name,
      email,
      roleKey: role.key,
      ...(values["Phone Number"] ? { phone: values["Phone Number"] } : {}),
      ...(values["Password"] ? { password: values["Password"] } : {}),
      ...(branch ? { branchId: branch.id } : {}),
      ...(manager ? { managerId: manager.id } : {}),
    });

    if (values["Status"] === "Inactive") {
      await updateMember.mutateAsync({ id: invitation.id, input: { active: false } });
    }

    toast.success(
      invitation.newUser && invitation.temporaryPassword
        ? `${name} added. One-time temporary password: ${invitation.temporaryPassword}`
        : `${name} added to the team with their existing account`,
    );
  };

  const toggleStatus = async (row: TeamMember) => {
    if (row.id === selfMembershipId) {
      toast.error("You cannot deactivate your own access");
      return;
    }
    const next: MemberStatus = row.status === "Active" ? "Inactive" : "Active";
    try {
      await updateMember.mutateAsync({ id: row.id, input: { active: next === "Active" } });
      toast.success(`${row.name} ${next === "Active" ? "activated" : "deactivated"}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update team access");
    }
  };

  const handleRemove = async (row: TeamMember) => {
    if (row.id === selfMembershipId) {
      toast.error("You cannot remove your own access");
      return;
    }
    try {
      const result = await removeMember.mutateAsync(row.id);
      const handover = result?.handover;
      const moved = handover ? handover.records + handover.tasks : 0;
      toast.success(
        `${row.name}'s access removed${moved > 0 ? ` · ${handover!.records} records and ${handover!.tasks} tasks handed over` : ""}`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove team member");
    }
  };

  const saveEdit = async () => {
    if (!editDraft || !editTarget) return;
    const name = editDraft.name.trim();
    if (!name) {
      toast.error("Full name is required");
      return;
    }

    const selectedRole =
      rolesByName.get(editDraft.roleName) ?? rolesByKey.get(editDraft.roleKey);
    if (!selectedRole) {
      toast.error("Select a valid role");
      return;
    }
    if (editDraft.id === selfMembershipId && selectedRole.key !== "company_admin") {
      toast.error("You cannot remove your own company admin role");
      return;
    }
    if (editDraft.id === selfMembershipId && editDraft.status !== "Active") {
      toast.error("You cannot deactivate your own access");
      return;
    }

    setSavingEdit(true);
    try {
      const permissions = {
        modules:
          editModules.length === allModuleIds.length
            ? ("*" as const)
            : [...editModules],
        actions:
          editActions.length === allActions.length
            ? ("*" as const)
            : [...editActions],
      };

      const baseMods = selectedRole.permissions.modules;
      const baseActs = selectedRole.permissions.actions;
      const baseModArr =
        baseMods === "*"
          ? [...allModuleIds]
          : allModuleIds.filter((id) => (baseMods ?? []).includes(id));
      const baseActArr =
        baseActs === "*"
          ? [...allActions]
          : allActions.filter((action) => (baseActs ?? []).includes(action));

      const isCustom =
        JSON.stringify([...editModules].sort()) !== JSON.stringify([...baseModArr].sort()) ||
        JSON.stringify([...editActions].sort()) !== JSON.stringify([...baseActArr].sort());

      if (editDraft.id === selfMembershipId && isCustom) {
        toast.error("You cannot customise your own permissions. Ask another company admin.");
        return;
      }

      let roleKey = selectedRole.key;
      if (isCustom) {
        const customName = `Custom - ${name}`;
        const existing = rolesByName.get(customName);
        if (existing) {
          await api.patch(`/roles/${existing.id}`, { permissions });
          roleKey = existing.key;
        } else {
          const created = await api.post<{ key: string }>("/roles", {
            name: customName,
            description: `Custom permissions for ${name}`,
            permissions,
          });
          roleKey = created.key;
        }
      }

      const input: {
        name: string;
        phone: string;
        roleKey: string;
        active: boolean;
        branchId?: string | null;
        managerId?: string | null;
      } = {
        name,
        phone: editDraft.phone,
        roleKey,
        active: editDraft.status === "Active",
      };
      if ((editDraft.branchId ?? null) !== (editTarget.branchId ?? null)) {
        input.branchId = editDraft.branchId ?? null;
      }
      if ((editDraft.managerId ?? null) !== (editTarget.managerId ?? null)) {
        input.managerId = editDraft.managerId ?? null;
      }

      await updateMember.mutateAsync({ id: editDraft.id, input });
      await queryClient.invalidateQueries({ queryKey: ["roles"] });
      toast.success(
        isCustom
          ? `${name} updated with custom permissions`
          : `${name} updated`,
      );
      setEditTarget(null);
      setEditDraft(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update team member");
    } finally {
      setSavingEdit(false);
    }
  };

  const editRoleOptions = useMemo(() => {
    if (!editDraft) return roleOptions;
    const names = roles.length ? roles.map((role) => role.name) : FALLBACK_ROLES;
    return names.includes(editDraft.roleName) ? names : [editDraft.roleName, ...names];
  }, [editDraft, roleOptions, roles]);

  const editBranchOptions = useMemo(() => {
    if (!editDraft) return ["Unassigned", ...branchNames];
    const current = editDraft.branchName;
    const names = branchNames.includes(current) || !current ? branchNames : [current, ...branchNames];
    return ["Unassigned", ...names];
  }, [branchNames, editDraft]);

  const editManagerOptions = useMemo(() => {
    if (!editDraft) return ["No manager"];
    const names = rows
      .filter(
        (row) =>
          row.id !== editDraft.id &&
          (row.status === "Active" || row.name === editDraft.managerName),
      )
      .map((row) => row.name);
    return ["No manager", ...names];
  }, [editDraft, rows]);

  const cols: Col<TeamMember>[] = [
    {
      key: "name",
      label: "Team member",
      className: "min-w-[220px]",
      render: (row) => (
        <div className="min-w-0">
          <div className="flex items-center gap-2 font-medium text-foreground">
            {row.name}
            {row.id === selfMembershipId && (
              <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                You
              </span>
            )}
          </div>
          <div className="text-xs text-primary">{row.email}</div>
        </div>
      ),
    },
    { key: "roleName", label: "Role" },
    {
      key: "phone",
      label: "Phone",
      render: (row) => row.phone || <span className="text-muted-foreground">—</span>,
    },
    {
      key: "branchName",
      label: "Branch",
      render: (row) => row.branchName || <span className="text-muted-foreground">—</span>,
    },
    {
      key: "managerName",
      label: "Reports to",
      render: (row) => row.managerName || <span className="text-muted-foreground">—</span>,
    },
    {
      key: "createdAt",
      label: "Joined",
      render: (row) => (
        <span className="text-xs text-muted-foreground">{formatDate(row.createdAt)}</span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => <StatusPill v={row.status} />,
    },
    {
      key: "actions",
      label: "Actions",
      className:
        "sticky right-0 z-10 bg-card shadow-[-10px_0_14px_-14px_rgba(0,0,0,0.35)]",
      render: (row) => (
        <div className="flex items-center gap-1">
          <IconBtn title={`Edit ${row.name}`} onClick={() => openEdit(row)}>
            <Pencil className="h-3.5 w-3.5" />
          </IconBtn>
          {row.id !== selfMembershipId && (
            <>
              <IconBtn
                title={row.status === "Active" ? `Deactivate ${row.name}` : `Activate ${row.name}`}
                onClick={() => void toggleStatus(row)}
              >
                {row.status === "Active" ? (
                  <UserX className="h-3.5 w-3.5 text-destructive" />
                ) : (
                  <UserCheck className="h-3.5 w-3.5 text-success" />
                )}
              </IconBtn>
              <IconBtn
                title={`Reset password for ${row.name}`}
                onClick={() =>
                  resetPassword.mutate(row.id, {
                    onSuccess: (result) =>
                      toast.success(
                        `Password reset for ${row.email}. Temporary password: ${result.temporaryPassword}`,
                      ),
                    onError: () =>
                      toast.error(`Could not reset the password for ${row.email}`),
                  })
                }
              >
                <KeyRound className="h-3.5 w-3.5" />
              </IconBtn>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <button
                    type="button"
                    title={`Remove ${row.name}`}
                    aria-label={`Remove ${row.name}`}
                    className="grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-danger-soft hover:text-destructive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove {row.name}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Their access will be revoked immediately, active sessions will be signed out,
                      and their open records and tasks will move to the unclaimed queue.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={() => void handleRemove(row)}
                    >
                      Remove access
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Team Members"
        subtitle="Manage workspace members, roles, branches, permissions and sign-in access."
      />
      {membersQuery.isLoading && (
        <p className="mb-3 text-sm text-muted-foreground">Loading team members from the workspace…</p>
      )}
      {membersQuery.isError && (
        <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load team members from the workspace API.
        </p>
      )}
      {matrixQuery.isError && (
        <p className="mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
          Could not load roles and module permissions. Editing permissions is temporarily unavailable.
        </p>
      )}

      <Stats cols={3}>
        <Stat label="Total" value={rows.length} sub="team members" tone="blue" />
        <Stat label="Active" value={activeCount} sub="currently enabled" tone="green" />
        <Stat label="Inactive" value={inactiveCount} sub="disabled accounts" tone="red" />
      </Stats>

      <Toolbar>
        <SearchBox
          placeholder="Search by name, email, role or branch..."
          value={q}
          onChange={setQ}
        />
        <NativeSelect
          className="w-[140px]"
          value={status}
          onChange={setStatus}
          options={["All", "Active", "Inactive"]}
        />
        <FormDrawer
          title="Add Team Member"
          submit="Create Member"
          sections={addSections}
          onSubmit={addMember}
          trigger={
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Add Team Member
            </Button>
          }
        />
      </Toolbar>

      <DataTable
        cols={cols}
        rows={filtered}
        total={filtered.length}
        label="team members"
      />

      <Sheet
        open={!!editTarget}
        onOpenChange={(open) => {
          if (!open && !savingEdit) {
            setEditTarget(null);
            setEditDraft(null);
          }
        }}
      >
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
          <SheetHeader>
            <SheetTitle>Edit Team Member</SheetTitle>
          </SheetHeader>
          {editDraft && (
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
                        setEditDraft((current) =>
                          current ? { ...current, name: value } : current,
                        ),
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Email Address",
                      type: "email",
                      value: editDraft.email,
                      readOnly: true,
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Phone Number",
                      value: editDraft.phone,
                      onChange: (value) =>
                        setEditDraft((current) =>
                          current ? { ...current, phone: value } : current,
                        ),
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Company Role",
                      type: "select",
                      options: editRoleOptions,
                      value: editDraft.roleName,
                      disabled: editDraft.id === selfMembershipId,
                      onChange: (value) => {
                        const nextRole = rolesByName.get(value);
                        setEditDraft((current) =>
                          current
                            ? {
                                ...current,
                                roleName: value,
                                roleKey: nextRole?.key ?? current.roleKey,
                              }
                            : current,
                        );
                        setEditModules(modulesForRole(nextRole));
                        setEditActions(actionsForRole(nextRole));
                      },
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Branch",
                      type: "select",
                      options: editBranchOptions,
                      value: editDraft.branchName || "Unassigned",
                      onChange: (value) =>
                        setEditDraft((current) =>
                          current
                            ? {
                                ...current,
                                branchName: value === "Unassigned" ? "" : value,
                                branchId:
                                  value === "Unassigned"
                                    ? null
                                    : branches.find((branch) => branch.name === value)?.id ??
                                      current.branchId,
                              }
                            : current,
                        ),
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Reports To",
                      type: "select",
                      options: editManagerOptions,
                      value: editDraft.managerName || "No manager",
                      onChange: (value) =>
                        setEditDraft((current) =>
                          current
                            ? {
                                ...current,
                                managerName: value === "No manager" ? "" : value,
                                managerId:
                                  value === "No manager"
                                    ? null
                                    : rows.find(
                                        (row) =>
                                          row.id !== current.id && row.name === value,
                                      )?.id ?? current.managerId,
                              }
                            : current,
                        ),
                    }}
                  />
                  <FieldInput
                    f={{
                      label: "Status",
                      type: "select",
                      options: ["Active", "Inactive"],
                      value: editDraft.status,
                      disabled: editDraft.id === selfMembershipId,
                      onChange: (value) =>
                        setEditDraft((current) =>
                          current
                            ? {
                                ...current,
                                status: value === "Inactive" ? "Inactive" : "Active",
                                active: value !== "Inactive",
                              }
                            : current,
                        ),
                    }}
                  />
                  <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground sm:col-span-2">
                    Reset a password from the Actions column. The reset revokes existing sessions
                    and returns a one-time password. Email addresses cannot be changed here — invite
                    the correct account instead.
                    {editDraft.id === selfMembershipId &&
                      " You cannot deactivate your own account or remove your own admin role from this screen."}
                  </div>
                </div>
              </div>

              <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-foreground">System Permissions</h4>
                  <span className="text-xs text-muted-foreground">
                    {editModules.length}/{allModuleIds.length} modules · {editActions.length}/
                    {allActions.length} actions
                  </span>
                </div>
                <p className="mb-3 text-xs text-muted-foreground">
                  {editDraft.id === selfMembershipId
                    ? "You cannot change your own role or permissions. Ask another company admin if an update is needed."
                    : "Tick modules and actions this member may use. Saving creates a custom role for them (the base role for others stays unchanged)."}
                </p>
                {modules.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Loading module catalogue…</p>
                ) : (
                  <>
                    <div className="mb-3 rounded-[12px] border border-border/70 bg-card p-3">
                      <p className="mb-2 text-xs font-semibold text-foreground">
                        Actions (applied to all allowed modules)
                      </p>
                      <div className="flex flex-wrap gap-3">
                        {allActions.map((action) => (
                          <label
                            key={action}
                            className="flex items-center gap-1.5 text-xs capitalize"
                          >
                            <Switch
                              disabled={editDraft.id === selfMembershipId}
                              checked={editActions.includes(action)}
                              onCheckedChange={(checked) =>
                                setEditActions((previous) =>
                                  checked
                                    ? [...new Set([...previous, action])]
                                    : previous.filter((item) => item !== action),
                                )
                              }
                            />
                            {action}
                          </label>
                        ))}
                        <label className="flex items-center gap-1.5 text-xs font-semibold">
                          <Switch
                            disabled={editDraft.id === selfMembershipId}
                            checked={
                              allActions.length > 0 &&
                              editActions.length === allActions.length
                            }
                            onCheckedChange={(checked) =>
                              setEditActions(checked ? [...allActions] : [])
                            }
                          />
                          All
                        </label>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {moduleGroups.map(([group, groupModules]) => (
                        <div key={group}>
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {group}
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {groupModules.map((mod) => (
                              <label
                                key={mod.id}
                                className="flex items-center justify-between gap-3 rounded-[12px] border border-border/70 bg-card px-3 py-2 text-[13px]"
                              >
                                <span>{mod.name}</span>
                                <Switch
                                  disabled={editDraft.id === selfMembershipId}
                                  checked={editModules.includes(mod.id)}
                                  onCheckedChange={(checked) =>
                                    setEditModules((previous) =>
                                      checked
                                        ? [...new Set([...previous, mod.id])]
                                        : previous.filter((item) => item !== mod.id),
                                    )
                                  }
                                />
                              </label>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
          <div className="sticky bottom-0 z-10 mt-5 flex justify-end gap-2 border-t border-border/70 bg-card pb-1 pt-3">
            <Button
              variant="outline"
              disabled={savingEdit}
              onClick={() => {
                setEditTarget(null);
                setEditDraft(null);
              }}
            >
              Cancel
            </Button>
            <Button
              disabled={savingEdit || !editDraft || !matrixQuery.data}
              onClick={() => void saveEdit()}
            >
              {savingEdit ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
