import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Plus,
  Trash2,
  Phone,
  Link,
  RefreshCw,
  ShieldAlert,
  Copy,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { errorMessage, useAuth } from "@/lib/api/auth";
import {
  Card,
  Empty,
  PageHeader,
  Stats,
  Stat,
  StatusPill,
  meta,
} from "@/components/crm/kit";

export const Route = createFileRoute("/suppliers")({
  head: () =>
    meta(
      "Supplier Management",
      "Connect travel suppliers — GDS, hotel consolidators, transport providers — and manage their API credentials.",
    ),
  component: Suppliers,
});

type SupplierConnection = {
  id: string;
  supplierKey: string;
  displayName: string;
  category: string;
  environment: string;
  status: string;
  isDefault: boolean;
  priority: number;
  lastCheckedAt: string | null;
  connectedAt: string | null;
  lastError: string | null;
  settings: Record<string, unknown>;
  credentials: Record<string, string>;
};

type SupplierDefinition = {
  key: string;
  name: string;
  category: string;
  credentialFields: Array<{
    key: string;
    label: string;
    secret: boolean;
    required: boolean;
  }>;
  hasAdapter: boolean;
  connections: SupplierConnection[];
};

type SuppliersResponse = {
  suppliers: SupplierDefinition[];
  vaultConfigured: boolean;
};

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Suppliers() {
  const queryClient = useQueryClient();
  const { roleKey } = useAuth();
  const [connecting, setConnecting] = useState<{
    key: string;
    env: string;
    supplier: SupplierDefinition | null;
  } | null>(null);
  const [testing, setTesting] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [credValues, setCredValues] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["suppliers"],
    queryFn: async () => {
      const res = await api.get<SuppliersResponse>("/suppliers");
      return res;
    },
  });

  const suppliers = data?.suppliers ?? [];
  const vaultConfigured = data?.vaultConfigured ?? false;

  const isAdmin = roleKey === "company_admin" || roleKey === "branch_manager";

  const saveConnection = async (
    key: string,
    env: string,
    credentials: Record<string, string>,
  ) => {
    try {
      await api.put(`/suppliers/${key}`, {
        environment: env,
        credentials,
        displayName: "",
        isDefault: false,
      });
      setConnecting(null);
      setCredValues({});
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success(`${key} connected`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const testConnection = async (key: string) => {
    try {
      setTesting(key);
      const result = await api.post<{ ok: boolean; message: string; latencyMs: number }>(
        `/suppliers/${key}/test`,
        { environment: "production", credentials: {} },
      );
      setTesting(null);
      if (result.ok) {
        toast.success(`Connection test passed (${result.latencyMs}ms)`);
        await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      } else {
        toast.error(result.message || "Test failed");
      }
    } catch (error) {
      setTesting(null);
      toast.error(errorMessage(error));
    }
  };

  const disconnectConnection = async (key: string) => {
    try {
      setDeleting(key);
      await api.delete(`/suppliers/${key}`);
      setDeleting(null);
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success(`${key} disconnected`);
    } catch (error) {
      setDeleting(null);
      toast.error(errorMessage(error));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex flex-col items-center gap-2">
          <RefreshCw className="h-6 w-6 animate-spin" />
          <p className="text-sm text-muted-foreground">Loading suppliers…</p>
        </div>
      </div>
    );
  }

  if (!vaultConfigured) {
    return (
      <div className="p-6">
        <PageHeader title="Supplier Management" subtitle="Travel supplier connections" />
        <Card className="p-6">
          <div className="flex flex-col items-center gap-3">
            <ShieldAlert className="h-10 w-10 text-muted-foreground" />
            <h3 className="font-medium">Credential vault not configured</h3>
            <p className="text-muted-foreground text-sm max-w-xs text-center">
              Supplier credentials cannot be saved until CREDENTIAL_MASTER_KEY is configured on the server.
            </p>
          </div>
        </Card>
      </div>
    );
  }

  const connectedCount = suppliers.filter((s) =>
    s.connections.some((c) => c.status === "connected"),
  ).length;
  const pendingCount = suppliers.filter((s) =>
    s.connections.some((c) => c.status === "pending"),
  ).length;
  const errorCount = suppliers.filter((s) =>
    s.connections.some((c) => c.status === "error"),
  ).length;

  return (
    <div className="p-6">
      <PageHeader
        title="Supplier Management"
        subtitle="Connect travel suppliers and manage their API credentials."
        actions={
          <Button
            onClick={() =>
              setConnecting({ key: "", env: "production", supplier: null })
            }
            disabled={!isAdmin}
          >
            <Plus className="mr-2 h-4 w-4" /> Connect Supplier
          </Button>
        }
      />

      {suppliers.length === 0 ? (
        <Empty
          text="No suppliers — connect your first travel supplier to sync inventory and pricing."
          action={
            <Button
              onClick={() =>
                setConnecting({ key: "", env: "production", supplier: null })
              }
              disabled={!isAdmin}
            >
              Connect Supplier
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          <Stats>
            <Stat label="Total suppliers" value={suppliers.length} />
            <Stat label="Connected" value={connectedCount} />
            <Stat label="Pending" value={pendingCount} />
            <Stat label="Errors" value={errorCount} />
          </Stats>

          <Card>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th className="pb-3 font-medium">Supplier</th>
                    <th className="pb-3 font-medium">Category</th>
                    <th className="pb-3 font-medium">Environment</th>
                    <th className="pb-3 font-medium">Status</th>
                    <th className="pb-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {suppliers.map((supplier) => (
                    <tr key={supplier.key} className="border-b last:border-0">
                      <td className="py-4">
                        <div className="font-medium">{supplier.name}</div>
                        <p className="text-xs text-muted-foreground">{supplier.key}</p>
                      </td>
                      <td className="py-4">{supplier.category}</td>
                      <td className="py-4">
                        {supplier.connections.map((c) => (
                          <span
                            key={c.id}
                            className="inline-block mr-2 px-2 py-1 rounded bg-muted text-xs font-medium"
                          >
                            {c.environment}
                          </span>
                        ))}
                        {!supplier.connections.length && (
                          <span className="text-xs text-muted-foreground italic">not connected</span>
                        )}
                      </td>
                      <td className="py-4">
                        {supplier.connections.map((c) => (
                          <StatusPill key={c.id} v={c.status} />
                        ))}
                        {!supplier.connections.length && <StatusPill v="not_connected" />}
                      </td>
                      <td className="py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {supplier.hasAdapter && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => testConnection(supplier.key)}
                              disabled={testing === supplier.key}
                              className="h-8 px-2"
                            >
                              {testing === supplier.key ? (
                                <RefreshCw className="h-3 w-3 animate-spin" />
                              ) : (
                                <Phone className="h-3 w-3" />
                              )}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const s = suppliers.find((x) => x.key === supplier.key);
                              setConnecting({
                                key: supplier.key,
                                env: "production",
                                supplier: s ?? null,
                              });
                            }}
                            disabled={!isAdmin || connecting?.key === supplier.key}
                            className="h-8 px-2"
                          >
                            {connecting?.key === supplier.key ? (
                              <RefreshCw className="h-3 w-3 animate-spin" />
                            ) : (
                              <Link className="h-3 w-3" />
                            )}
                          </Button>
                          {supplier.connections.length > 0 && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => disconnectConnection(supplier.key)}
                              disabled={deleting === supplier.key}
                              className="h-8 px-2"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {suppliers.some((s) => s.connections.length > 0) && (
              <div className="p-4 border-t bg-muted/50">
                <h4 className="font-medium mb-2">Connected suppliers</h4>
                <div className="space-y-2">
                  {suppliers.flatMap((supplier) =>
                    supplier.connections.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center gap-4 py-2 border-b last:border-0"
                      >
                        <div className="flex-1">
                          <div className="font-medium">{supplier.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {c.displayName || "—"} • {c.environment} • Priority {c.priority}
                          </div>
                        </div>
                        <StatusPill v={c.status} />
                        {c.lastError && (
                          <span className="text-xs text-destructive">{c.lastError}</span>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigator.clipboard.writeText(c.id);
                            toast.success("Connection ID copied");
                          }}
                          className="text-muted-foreground hover:text-foreground"
                          title="Copy connection ID"
                        >
                          <Copy className="h-4 w-4" />
                        </button>
                      </div>
                    )),
                  )}
                </div>
              </div>
            )}
          </Card>
        </div>
      )}

      {connecting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-foreground/40 backdrop-blur-sm"
            onClick={() => setConnecting(null)}
          />
          <div className="relative w-full max-w-md overflow-hidden rounded-[20px] border border-border/80 bg-card shadow-[0_30px_70px_-20px_rgba(0,0,0,0.4)]">
            <div className="p-5">
              <div className="mb-1 flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                <h2 className="text-base font-semibold">Connect Supplier</h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Select the supplier and environment, then enter credentials.
              </p>
            </div>
            <div className="p-5 space-y-4 border-t">
              <div className="space-y-2">
                <label className="text-sm font-medium">Supplier</label>
                <select
                  className="h-9 w-full rounded-md border border-input bg-input px-3 text-sm text-foreground outline-none"
                  defaultValue={connecting.supplier?.key ?? connecting.key}
                  onChange={(e) => {
                    const s = suppliers.find((x) => x.key === e.target.value);
                    setConnecting({
                      key: e.target.value,
                      env: connecting.env,
                      supplier: s ?? null,
                    });
                    setCredValues({});
                  }}
                >
                  {suppliers.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Environment</label>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setConnecting({
                        key: connecting.key,
                        env: "production",
                        supplier: connecting.supplier,
                      })
                    }
                    className={`flex-1 px-3 py-2 rounded-md text-sm border ${
                      connecting.env === "production"
                        ? "bg-primary text-primary-foreground"
                        : "bg-input text-foreground"
                    }`}
                  >
                    Production
                  </button>
                  <button
                    onClick={() =>
                      setConnecting({
                        key: connecting.key,
                        env: "sandbox",
                        supplier: connecting.supplier,
                      })
                    }
                    className={`flex-1 px-3 py-2 rounded-md text-sm border ${
                      connecting.env === "sandbox"
                        ? "bg-primary text-primary-foreground"
                        : "bg-input text-foreground"
                    }`}
                  >
                    Sandbox
                  </button>
                </div>
              </div>

              {connecting.supplier?.credentialFields?.length && (
                <div className="space-y-2">
                  <label className="text-sm font-medium">Credentials</label>
                  <div className="space-y-2">
                    {connecting.supplier.credentialFields.map((field) => (
                      <div key={field.key} className="space-y-1">
                        <label className="text-sm font-medium">
                          {field.label}
                          {field.required && <span className="text-destructive">*</span>}
                        </label>
                        <input
                          type={field.secret ? "password" : "text"}
                          value={credValues[field.key] ?? ""}
                          onChange={(e) =>
                            setCredValues({ ...credValues, [field.key]: e.target.value })
                          }
                          placeholder={field.secret ? "••••••••" : `Enter ${field.label}...`}
                          className={inputCls}
                        />
                        {field.secret && (
                          <p className="text-[10px] text-muted-foreground">
                            Stored encrypted in the credential vault.
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t pt-3">
                <Button variant="outline" size="sm" onClick={() => setConnecting(null)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={() =>
                    saveConnection(
                      connecting.key,
                      connecting.env,
                      credValues,
                    )
                  }
                  disabled={!isAdmin}
                >
                  Connect
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
