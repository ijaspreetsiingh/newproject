import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BedDouble, Loader2, Plane, Plug } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Pill } from "@/components/crm/kit";

/* ── Travel suppliers (encrypted BYO credentials) ─────────────────────────── */

type SupplierCredentialField = {
  key: string;
  label: string;
  secret?: boolean;
  required?: boolean;
  placeholder?: string;
  help?: string;
  type?: "text" | "password" | "url" | "select";
  options?: string[];
};

type SupplierConnectionView = {
  id: string;
  supplierKey: string;
  displayName: string;
  environment: string;
  status: string;
  isDefault: boolean;
  lastCheckedAt: string | null;
  connectedAt: string | null;
  lastError: string;
  credentials: Record<string, string>;
};

type SupplierView = {
  key: string;
  name: string;
  category: string;
  description: string;
  products: string[];
  environments: string[];
  hasAdapter: boolean;
  credentialFields: SupplierCredentialField[];
  connections: SupplierConnectionView[];
};

export function TravelSuppliersPanel({ q }: { q: string }) {
  const queryClient = useQueryClient();
  const suppliersQuery = useQuery({
    queryKey: ["suppliers"],
    queryFn: () =>
      api.get<{ suppliers: SupplierView[]; vaultConfigured: boolean }>("/suppliers"),
  });
  const [active, setActive] = useState<SupplierView | null>(null);
  const [busyKey, setBusyKey] = useState("");

  const suppliers = (suppliersQuery.data?.suppliers ?? []).filter((supplier) =>
    `${supplier.name} ${supplier.description}`.toLowerCase().includes(q.toLowerCase()),
  );

  const disconnect = async (supplier: SupplierView, environment: string) => {
    setBusyKey(supplier.key);
    try {
      await api.delete(
        `/suppliers/${supplier.key}?environment=${encodeURIComponent(environment)}`,
      );
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success(`${supplier.name} disconnected`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyKey("");
    }
  };

  if (suppliersQuery.isLoading) {
    return (
      <p className="mb-3 text-sm text-muted-foreground">
        Loading travel supplier connections…
      </p>
    );
  }

  if (suppliersQuery.isError) {
    return (
      <p role="alert" className="mb-3 text-sm text-destructive">
        Could not load travel suppliers: {errorMessage(suppliersQuery.error)}
      </p>
    );
  }

  return (
    <div>
      {suppliersQuery.data && !suppliersQuery.data.vaultConfigured ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-900"
        >
          The credential vault is not configured on the server. Set CREDENTIAL_MASTER_KEY before
          saving supplier credentials — nothing is stored in plain text.
        </p>
      ) : null}
      <p className="mb-4 text-sm text-muted-foreground">
        Each workspace connects its own supplier accounts. Credentials are encrypted with
        AES-256-GCM before they reach the database; saved secrets are only ever shown masked.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {suppliers.map((supplier) => {
          const production = supplier.connections.find((c) => c.environment === "production");
          const sandbox = supplier.connections.find((c) => c.environment === "sandbox");
          const saved = production ?? sandbox;
          const connected = supplier.connections.some((c) => c.status === "connected");
          const Icon = supplier.category === "hotel" ? BedDouble : Plane;
          return (
            <div
              key={supplier.key}
              className="flex flex-col rounded-[20px] border border-border/70 bg-card p-4 shadow-card"
            >
              <div className="flex items-start gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-slate-900 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{supplier.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{supplier.description}</p>
                </div>
                <Pill tone={connected ? "green" : "gray"}>
                  {connected ? "Connected" : saved ? "Saved" : "Not configured"}
                </Pill>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="rounded-md bg-muted px-2 py-0.5 uppercase tracking-wide">
                  {supplier.category}
                </span>
                {supplier.connections.map((connection) => (
                  <span
                    key={connection.id}
                    className="rounded-md border border-border/70 px-2 py-0.5"
                  >
                    {connection.environment}
                  </span>
                ))}
                <span className="rounded-md border border-border/70 px-2 py-0.5">
                  {supplier.hasAdapter ? "Live test" : "Test pending"}
                </span>
              </div>
              {saved?.lastError ? (
                <p className="mt-2 line-clamp-2 text-xs text-destructive">{saved.lastError}</p>
              ) : null}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
                <Button
                  size="sm"
                  variant={saved ? "outline" : "default"}
                  disabled={busyKey !== ""}
                  onClick={() => setActive(supplier)}
                >
                  <Plug className="h-3.5 w-3.5" />
                  {saved ? "Manage" : "Configure"}
                </Button>
                {saved ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyKey !== ""}
                    onClick={() => void disconnect(supplier, saved.environment)}
                  >
                    Disconnect
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
        {suppliers.length === 0 ? (
          <p className="col-span-full rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
            No travel suppliers match your search.
          </p>
        ) : null}
      </div>

      {active ? (
        <SupplierDrawer
          supplier={active}
          open
          onOpenChange={(open) => {
            if (!open) setActive(null);
          }}
        />
      ) : null}
    </div>
  );
}

function SupplierDrawer({
  supplier,
  open,
  onOpenChange,
}: {
  supplier: SupplierView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [environment, setEnvironment] = useState("production");
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    const connection = supplier.connections.find((c) => c.environment === environment);
    setValues(connection ? { ...connection.credentials } : {});
    setTestResult(null);
    // Reset the form whenever the drawer opens or the environment changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supplier.key, environment, open]);

  const saved = supplier.connections.find((c) => c.environment === environment);

  const test = async () => {
    setBusy(true);
    try {
      const result = await api.post<{ ok: boolean; message: string; code?: string }>(
        `/suppliers/${supplier.key}/test`,
        { environment, credentials: values },
      );
      setTestResult(result);
      (result.ok ? toast.success : toast.error)(result.message);
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      await api.put(`/suppliers/${supplier.key}`, { environment, credentials: values });
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success(`${supplier.name} credentials saved (${environment})`);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{supplier.name} credentials</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Environment</span>
            <select
              value={environment}
              onChange={(event) => setEnvironment(event.target.value)}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            >
              {supplier.environments.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          {supplier.credentialFields.map((field) => (
            <label key={field.key} className="block text-sm">
              <span className="mb-1 flex items-center gap-1 font-medium">
                {field.label}
                {field.required ? <span className="text-destructive">*</span> : null}
              </span>
              {field.type === "select" ? (
                <select
                  value={values[field.key] ?? ""}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [field.key]: event.target.value }))
                  }
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                >
                  <option value="">Use environment default</option>
                  {field.options?.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.secret ? "password" : "text"}
                  value={values[field.key] ?? ""}
                  placeholder={field.placeholder}
                  autoComplete={field.secret ? "new-password" : "off"}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [field.key]: event.target.value }))
                  }
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                />
              )}
              {field.help ? (
                <span className="mt-1 block text-xs text-muted-foreground">{field.help}</span>
              ) : null}
            </label>
          ))}

          {saved ? (
            <p className="text-xs text-muted-foreground">
              Saved for {saved.environment}
              {saved.lastCheckedAt
                ? ` · last checked ${new Date(saved.lastCheckedAt).toLocaleString()}`
                : ""}
              . Leave a secret blank to keep the stored value.
            </p>
          ) : null}

          {testResult ? (
            <p
              className={
                testResult.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"
              }
            >
              {testResult.message}
            </p>
          ) : null}
        </div>

        <div className="sticky bottom-0 mt-5 flex flex-wrap justify-between gap-2 border-t bg-card pt-3">
          <Button variant="outline" disabled={busy} onClick={() => void test()}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Test Connection
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button disabled={busy} onClick={() => void save()}>
              Save
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
