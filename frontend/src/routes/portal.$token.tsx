import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  Loader2, Download, Building2, MapPin, Calendar, Receipt,
  FileText, CreditCard, BedDouble, Bus, Star, CheckCircle2, XCircle,
  Pencil, Save, X, Settings,
} from "lucide-react";
import { toast } from "sonner";

import { api } from "@/lib/api/client";
import { Card, Pill, meta } from "@/components/crm/kit";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/portal/$token")({
  head: () => meta("Customer portal", "Your trip, invoices and documents."),
  component: CustomerPortal,
});

type Invoice = {
  id: string;
  reference: string;
  amount: number;
  paid: number;
  balance: number;
  status: string;
  dueDate: string | null;
  paymentLink: string | null;
};

type Voucher = {
  id: string;
  type: string;
  supplierName: string;
  checkIn: string | null;
  checkOut: string | null;
  reference: string;
  downloadUrl: string;
};

type DayPlan = {
  id: number;
  title: string;
  desc: string;
  hotel: string;
  meals: string;
  transport: string;
  activities: string;
  inclusions?: string[];
  exclusions?: string[];
};

type Portal = {
  id: string;
  reference: string;
  customerName: string;
  destination: string;
  departureDate: string;
  returnDate: string;
  status: string;
  totalAmount: number;
  paidAmount: number;
  currency: string;
  invoices: Invoice[];
  vouchers: Voucher[];
  /** Day-wise itinerary days (from itinerary record extra.itineraryDays) */
  itineraryDays?: DayPlan[];
  itineraryInclusions?: string[];
  itineraryExclusions?: string[];
  /** Org branding */
  orgName?: string;
  orgLogo?: string;
  orgBrandColor?: string;
  orgPhone?: string;
  orgEmail?: string;
};

function money(v: number, code: string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: code || "INR",
    maximumFractionDigits: 0,
  }).format(v);
}

function CustomerPortal() {
  const { token } = Route.useParams();
  const qc = useQueryClient();
  const [paying, setPaying] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [activeTab, setActiveTab] = useState<"trip" | "preferences">("trip");

  const query = useQuery({
    queryKey: ["portal", token],
    queryFn: () => api.get<Portal>(`/portal/${encodeURIComponent(token)}`, { auth: false }),
    retry: false,
  });

  // Portal preferences — stored server-side so they persist across devices
  const prefsQuery = useQuery({
    queryKey: ["portal-prefs", token],
    queryFn: () =>
      api.get<{ prefs: Record<string, string> }>(
        `/portal/${encodeURIComponent(token)}/preferences`,
        { auth: false },
      ),
    retry: false,
    enabled: query.isSuccess,
  });
  const prefs = prefsQuery.data?.prefs ?? {};

  const setPref = useMutation({
    mutationFn: (body: { key: string; value: string }) =>
      api.put(`/portal/${encodeURIComponent(token)}/preferences`, body, { auth: false }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["portal-prefs", token] });
      toast.success("Preference saved");
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const payMutation = useMutation({
    mutationFn: (invoiceId: string) =>
      api.post<{ paymentLink: string | null; message: string | null }>(
        `/portal/${encodeURIComponent(token)}/pay`,
        { invoiceId },
        { auth: false },
      ),
    onSuccess: (data) => {
      if (data.paymentLink) {
        window.location.href = data.paymentLink;
      } else if (data.message) {
        toast.message(data.message);
      }
      qc.invalidateQueries({ queryKey: ["portal", token] });
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  const updateProfileMutation = useMutation({
    mutationFn: (body: { name: string; phone: string }) =>
      api.patch(`/portal/${encodeURIComponent(token)}/profile`, body, { auth: false }),
    onSuccess: () => {
      toast.success("Profile updated");
      setEditingProfile(false);
      qc.invalidateQueries({ queryKey: ["portal", token] });
    },
    onError: (e: unknown) => toast.error((e as Error).message),
  });

  if (query.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="grid min-h-screen place-items-center px-6">
        <div className="max-w-md text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
            Expired
          </p>
          <h1 className="mt-2 text-2xl font-semibold">This portal link is no longer valid</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Ask your travel company for a fresh link.
          </p>
        </div>
      </div>
    );
  }

  const p = query.data;
  const code = p.currency || "INR";
  const brandColor = p.orgBrandColor || "#0f766e";
  const days = Array.isArray(p.itineraryDays) ? p.itineraryDays : [];

  return (
    <div
      className="min-h-screen bg-background"
      style={{ "--brand": brandColor } as React.CSSProperties}
    >
      {/* Branded header */}
      <header
        className="sticky top-0 z-10 border-b bg-card shadow-sm"
        style={{ borderColor: `${brandColor}22` }}
      >
        <div className="mx-auto flex max-w-3xl items-center gap-3 px-4 py-3">
          {p.orgLogo ? (
            <img
              src={p.orgLogo}
              alt={p.orgName ?? "Agency logo"}
              className="h-9 w-auto rounded object-contain"
            />
          ) : (
            <div
              className="grid h-9 w-9 place-items-center rounded-lg text-white text-sm font-bold"
              style={{ backgroundColor: brandColor }}
            >
              {(p.orgName ?? "T").charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground truncate">
              {p.orgName ?? "Travel Agency"}
            </p>
            {(p.orgPhone || p.orgEmail) && (
              <p className="text-[11px] text-muted-foreground truncate">
                {[p.orgPhone, p.orgEmail].filter(Boolean).join(" · ")}
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8">
        {/* Tab bar */}
        <div className="mb-6 flex gap-2 rounded-xl bg-muted/50 p-1">
          {(["trip", "preferences"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setActiveTab(t)}
              className={`flex-1 rounded-[9px] py-2 text-sm font-medium capitalize transition-colors ${
                activeTab === t
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t === "trip" ? "My Trip" : "Preferences"}
            </button>
          ))}
        </div>

        {activeTab === "preferences" && (
          <div className="space-y-4">
            <Card title="Portal Preferences">
              <p className="mb-4 text-xs text-muted-foreground">
                These settings are saved to your booking and work on any device.
              </p>
              <div className="space-y-3">
                {[
                  {
                    key: "language",
                    label: "Language",
                    options: [
                      { value: "en", label: "English" },
                      { value: "hi", label: "हिन्दी" },
                      { value: "es", label: "Español" },
                    ],
                  },
                  {
                    key: "theme",
                    label: "Theme",
                    options: [
                      { value: "light", label: "Light" },
                      { value: "dark", label: "Dark" },
                    ],
                  },
                  {
                    key: "notifications",
                    label: "Notifications",
                    options: [
                      { value: "all", label: "All updates" },
                      { value: "payments", label: "Payments only" },
                      { value: "none", label: "None" },
                    ],
                  },
                  {
                    key: "dateFormat",
                    label: "Date format",
                    options: [
                      { value: "DD/MM/YYYY", label: "DD/MM/YYYY" },
                      { value: "MM/DD/YYYY", label: "MM/DD/YYYY" },
                    ],
                  },
                ].map(({ key, label, options }) => (
                  <div key={key} className="flex items-center justify-between gap-3">
                    <span className="text-sm text-foreground">{label}</span>
                    <select
                      value={prefs[key] ?? options[0]?.value ?? ""}
                      disabled={setPref.isPending}
                      onChange={(e) => setPref.mutate({ key, value: e.target.value })}
                      className="h-9 rounded-[10px] border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                    >
                      {options.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === "trip" && (
          <>
        {/* Trip header */}
        <div className="mb-6 flex items-start gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white"
            style={{ backgroundColor: brandColor }}
          >
            <MapPin className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-semibold">Trip {p.reference}</h1>
              <Pill tone="gray">{p.status}</Pill>
            </div>
            {editingProfile ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Your name"
                  className="h-9 rounded-[10px] border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
                <input
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="Phone number"
                  className="h-9 rounded-[10px] border border-input bg-background px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
                <Button
                  size="sm"
                  disabled={updateProfileMutation.isPending || !editName.trim()}
                  onClick={() => updateProfileMutation.mutate({ name: editName.trim(), phone: editPhone.trim() })}
                  style={{ backgroundColor: brandColor }}
                  className="text-white"
                >
                  <Save className="h-3.5 w-3.5" />
                  Save
                </Button>
                <Button size="sm" variant="outline" onClick={() => setEditingProfile(false)}>
                  <X className="h-3.5 w-3.5" />
                </Button>
              </div>
            ) : (
              <div className="mt-0.5 flex items-center gap-2">
                <p className="text-sm text-muted-foreground">{p.customerName}</p>
                <button
                  onClick={() => { setEditName(p.customerName); setEditPhone(""); setEditingProfile(true); }}
                  className="text-xs text-muted-foreground hover:text-foreground"
                  title="Edit profile"
                >
                  <Pencil className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Trip details */}
        <Card title="Trip Details">
          <div className="grid gap-3 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
              {p.destination || "—"}
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
              {p.departureDate || "—"}
              {p.returnDate ? ` → ${p.returnDate}` : ""}
            </div>
            <div className="flex items-center gap-2">
              <Receipt className="h-4 w-4 text-muted-foreground shrink-0" />
              Total {money(p.totalAmount, code)}
            </div>
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-muted-foreground shrink-0" />
              Paid {money(p.paidAmount, code)}
            </div>
          </div>
        </Card>

        {/* Day-wise itinerary */}
        {days.length > 0 && (
          <Card title="Day-wise Itinerary" className="mt-4">
            {/* Package inclusions / exclusions */}
            {((p.itineraryInclusions?.length ?? 0) > 0 ||
              (p.itineraryExclusions?.length ?? 0) > 0) && (
              <div className="mb-4 grid gap-3 sm:grid-cols-2">
                {(p.itineraryInclusions?.length ?? 0) > 0 && (
                  <div className="rounded-[12px] border border-green-200 bg-green-50 p-3 dark:border-green-900/40 dark:bg-green-950/30">
                    <div className="mb-2 flex items-center gap-1.5">
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-600" />
                      <p className="text-xs font-semibold text-green-700 dark:text-green-400">
                        Inclusions
                      </p>
                    </div>
                    <ul className="space-y-1">
                      {p.itineraryInclusions!.filter(Boolean).map((inc, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-foreground">
                          <span className="text-green-600 mt-0.5">✓</span>
                          {inc}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {(p.itineraryExclusions?.length ?? 0) > 0 && (
                  <div className="rounded-[12px] border border-red-200 bg-red-50 p-3 dark:border-red-900/40 dark:bg-red-950/30">
                    <div className="mb-2 flex items-center gap-1.5">
                      <XCircle className="h-3.5 w-3.5 text-red-500" />
                      <p className="text-xs font-semibold text-red-600 dark:text-red-400">
                        Exclusions
                      </p>
                    </div>
                    <ul className="space-y-1">
                      {p.itineraryExclusions!.filter(Boolean).map((exc, i) => (
                        <li key={i} className="flex items-start gap-1.5 text-xs text-foreground">
                          <span className="text-red-500 mt-0.5">✕</span>
                          {exc}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            <div className="space-y-3">
              {days.map((d) => (
                <div
                  key={d.id}
                  className="rounded-[14px] border border-border/70 bg-muted/25 p-3"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <div
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-white text-xs font-bold"
                      style={{ backgroundColor: brandColor }}
                    >
                      D{d.id}
                    </div>
                    <p className="text-sm font-semibold">{d.title}</p>
                  </div>
                  {d.desc && (
                    <p className="mb-2 text-xs text-muted-foreground leading-relaxed">{d.desc}</p>
                  )}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {d.hotel && d.hotel !== "Check-out day" && (
                      <div className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-1.5">
                        <BedDouble className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate">{d.hotel}</span>
                      </div>
                    )}
                    {d.transport && (
                      <div className="flex items-center gap-1.5 rounded-md bg-muted px-2 py-1.5">
                        <Bus className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate">{d.transport}</span>
                      </div>
                    )}
                    {d.activities && (
                      <div className="col-span-2 flex items-center gap-1.5 rounded-md bg-muted px-2 py-1.5">
                        <Star className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                        <span className="truncate">{d.activities}</span>
                      </div>
                    )}
                    {d.meals && (
                      <div className="col-span-2 flex items-center gap-1.5 rounded-md bg-muted px-2 py-1.5">
                        <span className="text-muted-foreground">🍽</span>
                        <span>{d.meals}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Invoices */}
        {p.invoices.length > 0 && (
          <Card title="Invoices" className="mt-4">
            <div className="space-y-3">
              {p.invoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{inv.reference}</p>
                    <p className="text-xs text-muted-foreground">
                      Due {inv.dueDate || "—"} · {inv.status}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    <p>{money(inv.amount, code)}</p>
                    <p className="text-xs text-muted-foreground">
                      Balance {money(inv.balance, code)}
                    </p>
                  </div>
                  {inv.balance > 0 && (
                    <button
                      onClick={() => {
                        setPaying(inv.id);
                        payMutation.mutate(inv.id);
                      }}
                      disabled={payMutation.isPending && paying === inv.id}
                      className="inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-60"
                      style={{ backgroundColor: brandColor }}
                    >
                      <CreditCard className="h-3.5 w-3.5" />
                      {payMutation.isPending && paying === inv.id ? "Opening…" : "Pay now"}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Documents / Vouchers */}
        {p.vouchers.length > 0 && (
          <Card title="Documents" className="mt-4">
            <div className="space-y-2">
              {p.vouchers.map((v) => (
                <a
                  key={v.id}
                  href={
                    v.downloadUrl.startsWith("http")
                      ? v.downloadUrl
                      : `${
                          (import.meta.env["VITE_API_URL"] as string | undefined)?.replace(
                            /\/api\/v1\/?$/,
                            "",
                          ) || ""
                        }${v.downloadUrl}`
                  }
                  className="flex items-center justify-between gap-3 rounded-lg border p-3 text-sm hover:bg-muted transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    {v.reference || v.type}
                  </span>
                  <Download className="h-4 w-4" />
                </a>
              ))}
            </div>
          </Card>
        )}

        {/* Footer */}
        <p className="mt-8 text-center text-[11px] text-muted-foreground">
          Powered by travl.js CRM · {p.orgName ?? ""}
          {p.orgPhone ? ` · ${p.orgPhone}` : ""}
          {p.orgEmail ? ` · ${p.orgEmail}` : ""}
        </p>
          </>
        )}
      </div>
    </div>
  );
}
