import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { errorMessage, useAuth } from "@/lib/api/auth";
import {
  useCreateSupplier,
  useDeleteSupplier,
  useSupplierDirectory,
  useUpdateSupplier,
} from "@/lib/api/hooks";
import type { SupplierDirectoryItemDto } from "@/lib/api/types";
import { SupplierPanel } from "@/features/suppliers/supplier-panel";
import { TravelSuppliersPanel } from "@/features/suppliers/api-credentials";
import {
  Card,
  PageHeader,
  StatusPill,
  TabBar,
  meta,
} from "@/components/crm/kit";

export const Route = createFileRoute("/suppliers")({
  head: () =>
    meta(
      "Suppliers",
      "Supplier directory, purchase orders, contracts, settlements and ledger.",
    ),
  component: Suppliers,
});

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

const SUPPLIER_CATEGORY_LABELS: Record<string, string> = {
  hotel: "Hotel",
  flight: "Flight",
  transfer: "Transfer",
  activity: "Activity",
  dmc: "DMC",
  visa: "Visa",
  insurance: "Insurance",
  other: "Other",
};

type DirectoryDraft = {
  id: string;
  name: string;
  code: string;
  category: string;
  contactName: string;
  email: string;
  phone: string;
  gstin: string;
  city: string;
  country: string;
  currency: string;
  paymentTerms: string;
  status: string;
  notes: string;
};

const emptyDirectoryDraft = (): DirectoryDraft => ({
  id: "",
  name: "",
  code: "",
  category: "hotel",
  contactName: "",
  email: "",
  phone: "",
  gstin: "",
  city: "",
  country: "",
  currency: "INR",
  paymentTerms: "",
  status: "Active",
  notes: "",
});

/** Canonical supplier directory (replaces free-text supplier names everywhere). */
function SupplierDirectorySection({ isAdmin }: { isAdmin: boolean }) {
  const { data, isLoading } = useSupplierDirectory();
  const createSupplier = useCreateSupplier();
  const updateSupplier = useUpdateSupplier();
  const deleteSupplier = useDeleteSupplier();
  const [query, setQuery] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState<DirectoryDraft>(emptyDirectoryDraft());
  const [saving, setSaving] = useState(false);

  const items = data?.items ?? [];
  const categories = data?.categories ?? Object.keys(SUPPLIER_CATEGORY_LABELS);
  const statuses = data?.statuses ?? ["Active", "Pending", "Suspended", "Inactive"];
  const filtered = query.trim()
    ? items.filter((item) =>
        [item.name, item.code, item.city, item.country, item.email]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : items;

  function openCreate() {
    setDraft(emptyDirectoryDraft());
    setFormOpen(true);
  }
  function openEdit(item: SupplierDirectoryItemDto) {
    setDraft({
      id: item.id,
      name: item.name,
      code: item.code,
      category: item.category,
      contactName: item.contactName,
      email: item.email,
      phone: item.phone,
      gstin: item.gstin,
      city: item.city,
      country: item.country,
      currency: item.currency,
      paymentTerms: item.paymentTerms,
      status: item.status,
      notes: item.notes,
    });
    setFormOpen(true);
  }
  async function save() {
    if (!draft.name.trim()) {
      toast.error("Supplier name is required");
      return;
    }
    setSaving(true);
    const payload = {
      name: draft.name.trim(),
      code: draft.code.trim(),
      category: draft.category,
      contactName: draft.contactName.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      gstin: draft.gstin.trim(),
      city: draft.city.trim(),
      country: draft.country.trim(),
      currency: draft.currency.trim() || "INR",
      paymentTerms: draft.paymentTerms.trim(),
      status: draft.status,
      notes: draft.notes.trim(),
    };
    try {
      if (draft.id) {
        await updateSupplier.mutateAsync({ id: draft.id, input: payload });
        toast.success(`Supplier "${payload.name}" updated`);
      } else {
        await createSupplier.mutateAsync(payload);
        toast.success(`Supplier "${payload.name}" added`);
      }
      setFormOpen(false);
      setDraft(emptyDirectoryDraft());
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }
  async function remove(item: SupplierDirectoryItemDto) {
    if (!window.confirm(`Remove "${item.name}" from the supplier directory?`)) return;
    try {
      await deleteSupplier.mutateAsync(item.id);
      toast.success(`Supplier "${item.name}" removed`);
    } catch (error) {
      toast.error(errorMessage(error));
    }
  }

  return (
    <Card className="mb-6 p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Supplier Directory</h2>
          <p className="text-sm text-muted-foreground">
            One canonical list for hotels, DMCs, airlines and cab operators. Rate cards, allotments and payables link here.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, city, email…"
            className={inputCls + " w-56"}
          />
          <Button size="sm" onClick={openCreate} disabled={!isAdmin}>
            <Plus className="mr-1 h-4 w-4" /> Add Supplier
          </Button>
        </div>
      </div>

      {isLoading ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Loading directory…</p>
      ) : filtered.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted-foreground">
          No suppliers in the directory yet. Add one here, or run the inventory migration to import names from existing rate cards.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Supplier</th>
                <th className="px-3 py-2.5 font-semibold">Category</th>
                <th className="px-3 py-2.5 font-semibold">Contact</th>
                <th className="px-3 py-2.5 font-semibold">City</th>
                <th className="px-3 py-2.5 font-semibold">Linked</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="w-28 px-3 py-2.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => {
                const linked = item.linked;
                const linkedTotal = linked
                  ? linked.connections + linked.hotelRates + linked.activityRates + linked.transportRates + linked.hotelAllotments + linked.payables
                  : 0;
                return (
                  <tr key={item.id} className="border-t">
                    <td className="px-3 py-2.5">
                      <p className="font-medium">{item.name}</p>
                      {item.code && <p className="text-xs text-muted-foreground">{item.code}</p>}
                    </td>
                    <td className="px-3 py-2.5">{SUPPLIER_CATEGORY_LABELS[item.category] ?? item.category}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {item.contactName && <p>{item.contactName}</p>}
                      {item.email && <p>{item.email}</p>}
                      {item.phone && <p>{item.phone}</p>}
                    </td>
                    <td className="px-3 py-2.5">{item.city || "—"}</td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {linkedTotal > 0 ? (
                        <span title={`Connections ${linked?.connections ?? 0}, hotel rates ${linked?.hotelRates ?? 0}, activity rates ${linked?.activityRates ?? 0}, transport rates ${linked?.transportRates ?? 0}, allotments ${linked?.hotelAllotments ?? 0}, payables ${linked?.payables ?? 0}`}>
                          {linkedTotal} link{linkedTotal === 1 ? "" : "s"}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-3 py-2.5"><StatusPill v={item.status} /></td>
                    <td className="px-3 py-2.5 text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="outline" size="sm" onClick={() => openEdit(item)} disabled={!isAdmin}>
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => void remove(item)} disabled={!isAdmin}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {formOpen && (
        <div className="mt-5 rounded-xl border p-4">
          <h3 className="mb-3 text-sm font-semibold">{draft.id ? "Edit Supplier" : "Add Supplier"}</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-muted-foreground">Name *</label>
              <input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Lakeview Resorts" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Code</label>
              <input className={inputCls} value={draft.code} onChange={(e) => setDraft({ ...draft, code: e.target.value })} placeholder="LKV" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Category</label>
              <select className={inputCls} value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                {categories.map((c) => <option key={c} value={c}>{SUPPLIER_CATEGORY_LABELS[c] ?? c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Status</label>
              <select className={inputCls} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>
                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Contact Name</label>
              <input className={inputCls} value={draft.contactName} onChange={(e) => setDraft({ ...draft, contactName: e.target.value })} placeholder="Reservations desk" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Email</label>
              <input className={inputCls} value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} placeholder="reservations@hotel.com" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Phone</label>
              <input className={inputCls} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+91…" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">GSTIN</label>
              <input className={inputCls} value={draft.gstin} onChange={(e) => setDraft({ ...draft, gstin: e.target.value })} placeholder="27ABCDE1234F1Z5" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">City</label>
              <input className={inputCls} value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Udaipur" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Country</label>
              <input className={inputCls} value={draft.country} onChange={(e) => setDraft({ ...draft, country: e.target.value })} placeholder="India" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Currency</label>
              <input className={inputCls} value={draft.currency} onChange={(e) => setDraft({ ...draft, currency: e.target.value.toUpperCase() })} placeholder="INR" />
            </div>
            <div>
              <label className="text-xs font-medium text-muted-foreground">Payment Terms</label>
              <input className={inputCls} value={draft.paymentTerms} onChange={(e) => setDraft({ ...draft, paymentTerms: e.target.value })} placeholder="Net 15" />
            </div>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setFormOpen(false)} disabled={saving}>Cancel</Button>
            <Button size="sm" onClick={() => void save()} disabled={saving || !isAdmin}>
              {saving ? "Saving…" : draft.id ? "Save Changes" : "Add Supplier"}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}

function Suppliers() {
  const { roleKey } = useAuth();
  const isAdmin = roleKey === "company_admin" || roleKey === "branch_manager";
  const [tab, setTab] = useState<"Directory" | "Purchase Orders & Ledger" | "API Credentials">("Directory");

  return (
    <div className="p-6">
      <PageHeader
        title="Suppliers"
        subtitle="One canonical supplier workspace: directory, purchase orders, contracts, settlements, ledger and encrypted API credentials."
      />
      <TabBar
        tabs={["Directory", "Purchase Orders & Ledger", "API Credentials"]}
        value={tab}
        onChange={(next) => setTab(next as typeof tab)}
        className="mb-4"
      />
      {tab === "Directory" && (
        <>
          <SupplierDirectorySection isAdmin={isAdmin} />
          <Card className="mt-4 p-5 text-sm text-muted-foreground">
            Travel supplier API credentials (Amadeus, Hotelbeds, TBO and others) are encrypted and managed in the{" "}
            <button
              type="button"
              className="font-medium text-primary underline"
              onClick={() => setTab("API Credentials")}
            >
              API Credentials
            </button>{" "}
            tab. They are also available from{" "}
            <Link to="/integrations" className="font-medium text-primary underline">
              Integrations Travel Suppliers
            </Link>
            .
          </Card>
        </>
      )}
      {tab === "Purchase Orders & Ledger" && <SupplierPanel />}
      {tab === "API Credentials" && <TravelSuppliersPanel q="" />}
    </div>
  );
}
