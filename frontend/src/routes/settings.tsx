import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Bell,
  Bot,
  Receipt,
  CalendarClock,
  Tags,
  ListChecks,
  Building2,
  ShieldCheck,
  ArrowUp,
  ArrowDown,
  ChevronRight,
  Plus,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  AutosaveIndicator,
  Card,
  Empty,
  FormDrawer,
  IconBtn,
  PageHeader,
  Skeleton,
  StatusPill,
  meta,
  useAutosave,
} from "@/components/crm/kit";
import { errorMessage } from "@/lib/api/auth";
import { AiAgentSettings } from "@/features/settings/ai-agent-section";
import {
  useAttendanceSettings,
  useChangeMyPassword,
  useCurrentOrganization,
  useModuleStatuses,
  useUpdateAttendanceSettings,
  useUpdateModuleStatuses,
  useUpdateOrganization,
} from "@/lib/api/hooks";

export const Route = createFileRoute("/settings")({
  head: () =>
    meta(
      "Settings",
      "Configure notifications, invoicing, attendance, roles, lead statuses, company and security.",
    ),
  component: Settings,
});

const SECTIONS: { label: string; icon: LucideIcon }[] = [
  { label: "AI Agent", icon: Bot },
  { label: "Notification Settings", icon: Bell },
  { label: "Invoice Settings", icon: Receipt },
  { label: "Attendance Configuration", icon: CalendarClock },
  { label: "Role Labels Configuration", icon: Tags },
  { label: "Lead Status Configuration", icon: ListChecks },
  { label: "Company Settings", icon: Building2 },
  { label: "Security Settings", icon: ShieldCheck },
];

const ic =
  "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

/* ------------------------------------------------------------------ */
/* Organisation shape + settings-JSON helpers                          */
/* ------------------------------------------------------------------ */
type OrgDto = {
  name?: string;
  legalName?: string;
  gstin?: string;
  supportEmail?: string;
  phone?: string;
  address?: string;
  currency?: string;
  financialYear?: string;
  timezone?: string;
  logoUrl?: string;
  brandColor?: string;
  settings?: Record<string, unknown>;
};

type SectionProps = {
  org: OrgDto | undefined;
  save: (patch: Record<string, unknown>) => Promise<unknown>;
  saving: boolean;
};

/** Reads one settings-JSON bucket, merged over its defaults. */
function readBucket<T extends object>(settings: Record<string, unknown> | undefined, key: string, fallback: T): T {
  const raw = settings?.[key];
  if (raw && typeof raw === "object" && !Array.isArray(raw)) return { ...fallback, ...(raw as Partial<T>) };
  return fallback;
}

const Loading = () => (
  <div className="space-y-3 py-2">
    <Skeleton className="h-4 w-1/3" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-full" />
    <Skeleton className="h-10 w-2/3" />
  </div>
);

function Settings() {
  const [section, setSection] = useState("Notification Settings");
  const orgQuery = useCurrentOrganization();
  const updateOrg = useUpdateOrganization();
  const org = orgQuery.data as OrgDto | undefined;
  const save = (patch: Record<string, unknown>) => updateOrg.mutateAsync(patch);

  return (
    <div>
      <PageHeader
        title="Settings"
        subtitle="Manage your organisation preferences and configurations."
      />
      <div className="grid items-start gap-5 lg:grid-cols-[272px_minmax(0,1fr)]">
        <nav className="rounded-[18px] border border-border/80 bg-card p-1.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] lg:sticky lg:top-[76px]">
          <p className="px-2.5 pb-1.5 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground/80">
            Configuration
          </p>
          {SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.label;
            return (
              <button
                key={s.label}
                onClick={() => setSection(s.label)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-[11px] px-2.5 py-2 text-left text-[13px] font-medium transition-colors",
                  active
                    ? "bg-[#f1f1f4] text-foreground dark:bg-white/10"
                    : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    active ? "text-foreground" : "text-muted-foreground",
                  )}
                  strokeWidth={1.9}
                />
                <span className="truncate">{s.label}</span>
                {active && (
                  <ChevronRight className="ml-auto h-3.5 w-3.5 shrink-0 text-muted-foreground/70" />
                )}
              </button>
            );
          })}
        </nav>
        <div className="min-w-0 space-y-4">
          {orgQuery.isError ? (
            <Empty text={errorMessage(orgQuery.error)} />
          ) : (
            <>
              {section === "AI Agent" && <AiAgentSettings />}
              {section === "Notification Settings" && (
                <NotificationSettings org={org} save={save} saving={updateOrg.isPending} />
              )}
              {section === "Invoice Settings" && (
                <InvoiceSettings org={org} save={save} saving={updateOrg.isPending} />
              )}
              {section === "Attendance Configuration" && <AttendanceSettings />}
              {section === "Role Labels Configuration" && (
                <RoleLabels org={org} save={save} saving={updateOrg.isPending} />
              )}
              {section === "Lead Status Configuration" && <LeadStatuses />}
              {section === "Company Settings" && (
                <CompanySettings org={org} save={save} saving={updateOrg.isPending} />
              )}
              {section === "Security Settings" && (
                <SecuritySettings org={org} save={save} saving={updateOrg.isPending} />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Notification Settings ---------------- */
const EVENTS = [
  "New Lead",
  "Lead Assigned",
  "Follow Up Due",
  "Meeting Reminder",
  "WhatsApp Reply",
  "Invoice Paid",
  "Leave Request",
  "AutoDialer Completed",
];
const TONES = ["Default", "Chime", "Bell", "Alert", "Popup", "Doorbell"];
type NotifRow = { web: boolean; app: boolean; sound: boolean; tone: string };
const DEFAULT_ROW: NotifRow = { web: true, app: true, sound: true, tone: "Default" };

const defaultEvents = (): Record<string, NotifRow> =>
  Object.fromEntries(
    EVENTS.map((e, i): [string, NotifRow] => [
      e,
      { web: true, app: true, sound: i % 4 !== 3, tone: TONES[i % TONES.length] ?? "Default" },
    ]),
  );

function NotificationSettings({ org, save, saving }: SectionProps) {
  const [rows, setRows] = useState<Record<string, NotifRow>>(defaultEvents);

  useEffect(() => {
    if (!org) return;
    const stored = readBucket<{ events: Record<string, NotifRow> }>(org.settings, "notifications", { events: defaultEvents() });
    setRows({ ...defaultEvents(), ...stored.events });
  }, [org]);

  const update = (ev: string, patch: Partial<NotifRow>) =>
    setRows((r) => ({ ...r, [ev]: { ...(r[ev] ?? DEFAULT_ROW), ...patch } }));

  const allOn = EVENTS.every((e) => {
    const r = rows[e];
    return !!r && r.web && r.app && r.sound;
  });
  const selectAll = (v: boolean) =>
    setRows((r) =>
      Object.fromEntries(
        EVENTS.map((e): [string, NotifRow] => [
          e,
          { web: v, app: v, sound: v, tone: r[e]?.tone ?? "Default" },
        ]),
      ),
    );

  const onSave = () =>
    void save({ settings: { notifications: { events: rows } } })
      .then(() => toast.success("Notification settings saved"))
      .catch((error: unknown) => toast.error(errorMessage(error)));

  const savedRows = useMemo(() => {
    const stored = readBucket<{ events: Record<string, NotifRow> }>(org?.settings, "notifications", { events: defaultEvents() });
    return { ...defaultEvents(), ...stored.events };
  }, [org]);
  const autosaveStatus = useAutosave(rows, savedRows, (values) =>
    save({ settings: { notifications: { events: values } } }),
  );

  return (
    <Card
      title="Notification Settings"
      actions={
        <label className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <Switch checked={allOn} onCheckedChange={selectAll} />
          Select all
        </label>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full text-[13px]">
          <thead className="border-b border-border/70 text-left text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
            <tr>
              <th className="px-3 py-2.5 font-semibold">CRM Event</th>
              <th className="px-3 py-2.5 text-center font-semibold">WEB Popup</th>
              <th className="px-3 py-2.5 text-center font-semibold">APP Popup</th>
              <th className="px-3 py-2.5 text-center font-semibold">Sound</th>
              <th className="px-3 py-2.5 font-semibold">Tone</th>
            </tr>
          </thead>
          <tbody>
            {EVENTS.map((ev) => {
              const r = rows[ev] ?? DEFAULT_ROW;
              return (
                <tr
                  key={ev}
                  className="border-t border-border/70 transition-colors hover:bg-muted/40"
                >
                  <td className="whitespace-nowrap px-3 py-2.5 font-medium text-foreground">
                    {ev}
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <Switch checked={r.web} onCheckedChange={(v) => update(ev, { web: v })} />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <Switch checked={r.app} onCheckedChange={(v) => update(ev, { app: v })} />
                  </td>
                  <td className="px-3 py-2.5 text-center">
                    <Switch checked={r.sound} onCheckedChange={(v) => update(ev, { sound: v })} />
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      className="h-8 rounded-[8px] border border-input bg-card px-2 text-xs outline-none"
                      value={r.tone}
                      onChange={(e) => update(ev, { tone: e.target.value })}
                    >
                      {TONES.map((t) => (
                        <option key={t}>{t}</option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-5 flex items-center justify-end gap-3 border-t border-border/70 pt-4">
        <AutosaveIndicator status={autosaveStatus} />
        <Button disabled={saving} onClick={onSave}>Save</Button>
      </div>
    </Card>
  );
}

/* ---------------- Invoice Settings ---------------- */
type InvoiceShape = { gstMode: string; prefix: string; dueDays: number; currency: string; terms: string; qr: boolean };
const INVOICE_DEFAULT: InvoiceShape = {
  gstMode: "CGST + SGST",
  prefix: "INV-",
  dueDays: 7,
  currency: "INR",
  terms: "50% advance required to confirm booking. Balance payable before travel date. Cancellation as per company policy.",
  qr: true,
};

function InvoiceSettings({ org, save, saving }: SectionProps) {
  const [form, setForm] = useState<InvoiceShape>(INVOICE_DEFAULT);

  useEffect(() => {
    if (!org) return;
    setForm(readBucket<InvoiceShape>(org.settings, "invoice", INVOICE_DEFAULT));
  }, [org]);

  const set = <K extends keyof InvoiceShape>(key: K, value: InvoiceShape[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onSave = () =>
    void save({ settings: { invoice: form } })
      .then(() => toast.success("Invoice settings saved"))
      .catch((error: unknown) => toast.error(errorMessage(error)));

  const savedInvoice = useMemo(() => readBucket<InvoiceShape>(org?.settings, "invoice", INVOICE_DEFAULT), [org]);
  const autosaveStatus = useAutosave(form, savedInvoice, (values) => save({ settings: { invoice: values } }));

  return (
    <Card title="Invoice Settings">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Default GST Mode
          </span>
          <select className={ic} value={form.gstMode} onChange={(e) => set("gstMode", e.target.value)}>
            {["CGST + SGST", "IGST"].map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Invoice Prefix
          </span>
          <input className={ic} value={form.prefix} onChange={(e) => set("prefix", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Payment Due (days)
          </span>
          <input
            type="number"
            className={ic}
            value={form.dueDays}
            onChange={(e) => set("dueDays", Number(e.target.value))}
          />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Currency
          </span>
          <select className={ic} value={form.currency} onChange={(e) => set("currency", e.target.value)}>
            {[["INR", "INR (₹)"], ["USD", "USD ($)"], ["AED", "AED (د.إ)"], ["EUR", "EUR (€)"]].map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Invoice Terms &amp; Conditions
          </span>
          <textarea
            rows={3}
            className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
            value={form.terms}
            onChange={(e) => set("terms", e.target.value)}
          />
        </label>
      </div>
      <div className="mt-3 flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3">
        <div>
          <p className="text-sm font-medium text-foreground">UPI / QR Code on Invoice</p>
          <p className="text-xs text-muted-foreground">Print a payment QR code on every invoice.</p>
        </div>
        <Switch checked={form.qr} onCheckedChange={(v) => set("qr", v)} />
      </div>
      <div className="mt-5 flex items-center justify-end gap-3 border-t border-border/70 pt-4">
        <AutosaveIndicator status={autosaveStatus} />
        <Button disabled={saving} onClick={onSave}>Save</Button>
      </div>
    </Card>
  );
}

/* ---------------- Attendance Configuration ---------------- */
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const DEFAULT_WORKING_DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function AttendanceSettings() {
  const query = useAttendanceSettings();
  const update = useUpdateAttendanceSettings();
  const [form, setForm] = useState({
    workingDays: DEFAULT_WORKING_DAYS,
    shiftStart: "09:30",
    shiftEnd: "18:30",
    graceMinutes: 15,
    halfDayHours: 4,
    autoAbsentAfterMinutes: 0,
  });

  useEffect(() => {
    const data = query.data;
    if (!data) return;
    setForm({
      workingDays: data.workingDays,
      shiftStart: data.shiftStart,
      shiftEnd: data.shiftEnd,
      graceMinutes: data.graceMinutes,
      halfDayHours: Math.round(data.halfDayAfterMinutes / 60),
      autoAbsentAfterMinutes: data.autoAbsentAfterMinutes,
    });
  }, [query.data]);

  const toggleDay = (d: string) =>
    setForm((f) => ({
      ...f,
      workingDays: f.workingDays.includes(d)
        ? f.workingDays.filter((x) => x !== d)
        : [...f.workingDays, d],
    }));

  const onSave = () => {
    if (form.workingDays.length === 0) {
      toast.error("Select at least one working day");
      return;
    }
    void update
      .mutateAsync({
        workingDays: form.workingDays,
        shiftStart: form.shiftStart,
        shiftEnd: form.shiftEnd,
        graceMinutes: form.graceMinutes,
        halfDayAfterMinutes: form.halfDayHours * 60,
        autoAbsentAfterMinutes: form.autoAbsentAfterMinutes,
      })
      .then(() => toast.success("Attendance configuration saved"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  if (query.isLoading) return <Card title="Attendance Configuration"><Loading /></Card>;
  if (query.isError) return <Card title="Attendance Configuration"><Empty text={errorMessage(query.error)} /></Card>;

  return (
    <Card title="Attendance Configuration">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Work Start Time
          </span>
          <input type="time" className={ic} value={form.shiftStart} onChange={(e) => setForm((f) => ({ ...f, shiftStart: e.target.value }))} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Work End Time
          </span>
          <input type="time" className={ic} value={form.shiftEnd} onChange={(e) => setForm((f) => ({ ...f, shiftEnd: e.target.value }))} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Grace Period (minutes)
          </span>
          <input type="number" className={ic} value={form.graceMinutes} onChange={(e) => setForm((f) => ({ ...f, graceMinutes: Number(e.target.value) }))} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Half-Day After (hours)
          </span>
          <input type="number" className={ic} value={form.halfDayHours} onChange={(e) => setForm((f) => ({ ...f, halfDayHours: Number(e.target.value) }))} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Auto-Mark Absent After (minutes · 0 to disable)
          </span>
          <input
            type="number"
            className={ic}
            value={form.autoAbsentAfterMinutes}
            onChange={(e) => setForm((f) => ({ ...f, autoAbsentAfterMinutes: Number(e.target.value) }))}
          />
        </label>
      </div>
      <div className="mt-3">
        <p className="mb-2 text-xs font-medium text-muted-foreground">Working Days</p>
        <div className="flex flex-wrap gap-2">
          {DAYS.map((d) => (
            <button
              key={d}
              onClick={() => toggleDay(d)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                form.workingDays.includes(d)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground",
              )}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-5 flex justify-end border-t border-border/70 pt-4">
        <Button disabled={update.isPending} onClick={onSave}>Save</Button>
      </div>
    </Card>
  );
}

/* ---------------- Role Labels Configuration ---------------- */
const DEFAULT_ROLES = [
  "Company Admin",
  "Team Leader",
  "Sales Executive",
  "Telecaller",
  "Accountant",
  "Support Staff",
];

function RoleLabels({ org, save, saving }: SectionProps) {
  const [roles, setRoles] = useState<string[]>(DEFAULT_ROLES);

  useEffect(() => {
    if (!org) return;
    const stored = org.settings?.["roleLabels"];
    setRoles(Array.isArray(stored) && stored.every((r) => typeof r === "string") ? (stored as string[]) : DEFAULT_ROLES);
  }, [org]);

  const onSave = () => {
    const clean = roles.map((r) => r.trim()).filter(Boolean);
    if (clean.length === 0) {
      toast.error("Add at least one role label");
      return;
    }
    void save({ settings: { roleLabels: clean } })
      .then(() => toast.success("Role labels saved"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  const cleanRoles = useMemo(() => roles.map((r) => r.trim()).filter(Boolean), [roles]);
  const savedRoles = useMemo(() => {
    const stored = org?.settings?.["roleLabels"];
    return Array.isArray(stored) && stored.every((r) => typeof r === "string") ? (stored as string[]) : DEFAULT_ROLES;
  }, [org]);
  const autosaveStatus = useAutosave(cleanRoles, savedRoles, (values) => {
    if (values.length === 0) throw new Error("Add at least one role label");
    return save({ settings: { roleLabels: values } });
  });

  return (
    <Card
      title="Role Labels Configuration"
      actions={
        <Button size="sm" variant="outline" onClick={() => setRoles((r) => [...r, "New Role"])}>
          <Plus className="h-4 w-4" />
          Add Role
        </Button>
      }
    >
      <p className="mb-3 text-xs text-muted-foreground">
        These labels are used across the CRM to describe staff designations.
      </p>
      <div className="space-y-2">
        {roles.map((role, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className={ic}
              value={role}
              onChange={(e) => setRoles((r) => r.map((x, idx) => (idx === i ? e.target.value : x)))}
            />
            <IconBtn title="Remove role" onClick={() => setRoles((r) => r.filter((_, idx) => idx !== i))}>
              <Trash2 className="h-3.5 w-3.5" />
            </IconBtn>
          </div>
        ))}
      </div>
      <div className="mt-5 flex items-center justify-end gap-3 border-t border-border/70 pt-4">
        <AutosaveIndicator status={autosaveStatus} />
        <Button disabled={saving} onClick={onSave}>Save</Button>
      </div>
    </Card>
  );
}

/* ---------------- Lead Status Configuration ---------------- */
function LeadStatuses() {
  const query = useModuleStatuses();
  const update = useUpdateModuleStatuses();
  const [statuses, setStatuses] = useState<string[]>([]);

  useEffect(() => {
    const leads = query.data?.modules.find((m) => m.id === "leads");
    if (leads) setStatuses(leads.statuses);
  }, [query.data]);

  const move = (i: number, dir: -1 | 1) =>
    setStatuses((s) => {
      const j = i + dir;
      if (j < 0 || j >= s.length) return s;
      const copy = [...s];
      const a = copy[i];
      const b = copy[j];
      if (a === undefined || b === undefined) return s;
      copy[i] = b;
      copy[j] = a;
      return copy;
    });

  const onSave = () => {
    const clean = statuses.map((s) => s.trim()).filter(Boolean);
    if (clean.length === 0) {
      toast.error("Add at least one status");
      return;
    }
    void update
      .mutateAsync({ leads: clean })
      .then(() => toast.success("Lead statuses saved"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  if (query.isLoading) return <Card title="Lead Status Configuration"><Loading /></Card>;
  if (query.isError) return <Card title="Lead Status Configuration"><Empty text={errorMessage(query.error)} /></Card>;

  const customised = query.data?.modules.find((m) => m.id === "leads")?.customised ?? false;

  return (
    <Card
      title="Lead Status Configuration"
      actions={
        <Button size="sm" variant="outline" onClick={() => setStatuses((s) => [...s, "New Status"])}>
          <Plus className="h-4 w-4" />
          Add Status
        </Button>
      }
    >
      <p className="mb-3 text-xs text-muted-foreground">
        The order below is the pipeline order used across leads{!customised && " (showing the shipped defaults)"}.
      </p>
      <div className="space-y-2">
        {statuses.map((name, i) => (
          <div
            key={i}
            className="flex flex-wrap items-center gap-2 rounded-[12px] border border-border/80 bg-muted/20 p-2"
          >
            <StatusPill v={name || "New"} />
            <input
              className={cn(ic, "min-w-[160px] flex-1")}
              value={name}
              onChange={(e) => setStatuses((s) => s.map((x, idx) => (idx === i ? e.target.value : x)))}
            />
            <IconBtn title="Move up" onClick={() => move(i, -1)}>
              <ArrowUp className="h-3.5 w-3.5" />
            </IconBtn>
            <IconBtn title="Move down" onClick={() => move(i, 1)}>
              <ArrowDown className="h-3.5 w-3.5" />
            </IconBtn>
            <IconBtn title="Remove status" onClick={() => setStatuses((s) => s.filter((_, idx) => idx !== i))}>
              <Trash2 className="h-3.5 w-3.5" />
            </IconBtn>
          </div>
        ))}
      </div>
      <div className="mt-5 flex justify-end border-t border-border/70 pt-4">
        <Button disabled={update.isPending} onClick={onSave}>Save</Button>
      </div>
    </Card>
  );
}

/* ---------------- Company Settings ---------------- */
const TIMEZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "UTC"];
const CURRENCIES: [string, string][] = [["INR", "INR (₹)"], ["USD", "USD ($)"], ["AED", "AED (د.إ)"], ["EUR", "EUR (€)"]];

function CompanySettings({ org, save, saving }: SectionProps) {
  const [form, setForm] = useState({
    name: "",
    legalName: "",
    gstin: "",
    supportEmail: "",
    phone: "",
    address: "",
    currency: "INR",
    financialYear: "April – March",
    timezone: "Asia/Kolkata",
    logoUrl: "",
  });

  useEffect(() => {
    if (!org) return;
    setForm({
      name: org.name ?? "",
      legalName: org.legalName ?? "",
      gstin: org.gstin ?? "",
      supportEmail: org.supportEmail ?? "",
      phone: org.phone ?? "",
      address: org.address ?? "",
      currency: org.currency ?? "INR",
      financialYear: org.financialYear ?? "April – March",
      timezone: org.timezone ?? "Asia/Kolkata",
      logoUrl: org.logoUrl ?? "",
    });
  }, [org]);

  const set = (key: keyof typeof form, value: string) => setForm((f) => ({ ...f, [key]: value }));

  const onSave = () => {
    if (form.name.trim().length < 2) {
      toast.error("Company name must be at least 2 characters");
      return;
    }
    const payload: Record<string, unknown> = {
      name: form.name.trim(),
      legalName: form.legalName.trim(),
      gstin: form.gstin.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      currency: form.currency,
      financialYear: form.financialYear,
      timezone: form.timezone,
      logoUrl: form.logoUrl.trim(),
    };
    if (form.supportEmail.trim()) payload["supportEmail"] = form.supportEmail.trim();
    void save(payload)
      .then(() => toast.success("Company settings saved"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  const autosaveValue = useMemo(
    () => ({
      name: form.name.trim(),
      legalName: form.legalName.trim(),
      gstin: form.gstin.trim(),
      supportEmail: form.supportEmail.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      currency: form.currency,
      financialYear: form.financialYear,
      timezone: form.timezone,
      logoUrl: form.logoUrl.trim(),
    }),
    [form],
  );
  const savedCompany = useMemo(
    () => ({
      name: org?.name ?? "",
      legalName: org?.legalName ?? "",
      gstin: org?.gstin ?? "",
      supportEmail: org?.supportEmail ?? "",
      phone: org?.phone ?? "",
      address: org?.address ?? "",
      currency: org?.currency ?? "INR",
      financialYear: org?.financialYear ?? "April – March",
      timezone: org?.timezone ?? "Asia/Kolkata",
      logoUrl: org?.logoUrl ?? "",
    }),
    [org],
  );
  const autosaveStatus = useAutosave(autosaveValue, savedCompany, (values) => {
    if (values.name.length < 2) throw new Error("Company name must be at least 2 characters");
    return save({
      name: values.name,
      legalName: values.legalName,
      gstin: values.gstin,
      supportEmail: values.supportEmail,
      phone: values.phone,
      address: values.address,
      currency: values.currency,
      financialYear: values.financialYear,
      timezone: values.timezone,
      logoUrl: values.logoUrl,
    });
  });

  return (
    <Card title="Company Settings">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Company Name
          </span>
          <input className={ic} value={form.name} onChange={(e) => set("name", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
            Legal Name
          </span>
          <input className={ic} value={form.legalName} onChange={(e) => set("legalName", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">GSTIN</span>
          <input className={ic} value={form.gstin} onChange={(e) => set("gstin", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Support Email</span>
          <input type="email" className={ic} value={form.supportEmail} onChange={(e) => set("supportEmail", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Phone</span>
          <input className={ic} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Financial Year</span>
          <input className={ic} value={form.financialYear} onChange={(e) => set("financialYear", e.target.value)} />
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Address</span>
          <input className={ic} value={form.address} onChange={(e) => set("address", e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Time Zone</span>
          <select className={ic} value={form.timezone} onChange={(e) => set("timezone", e.target.value)}>
            {TIMEZONES.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Currency</span>
          <select className={ic} value={form.currency} onChange={(e) => set("currency", e.target.value)}>
            {CURRENCIES.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">Logo URL</span>
          <input className={ic} value={form.logoUrl} onChange={(e) => set("logoUrl", e.target.value)} placeholder="https://…/logo.png" />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3">
        <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand text-white">
          {form.logoUrl ? (
            <img src={form.logoUrl} alt="Company logo" className="h-full w-full object-contain" />
          ) : (
            <Building2 className="h-6 w-6" />
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-medium text-foreground">Company Logo</p>
          <p className="text-xs text-muted-foreground">Shown on invoices, quotations and vouchers. Paste a hosted image URL above and save.</p>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-end gap-3 border-t border-border/70 pt-4">
        <AutosaveIndicator status={autosaveStatus} />
        <Button disabled={saving} onClick={onSave}>Save</Button>
      </div>
    </Card>
  );
}

/* ---------------- Security Settings ---------------- */
type SecurityShape = {
  twoFa: boolean;
  sessionTimeout: string;
  passwordPolicy: string;
  ipAllowlist: string;
  loginAlerts: boolean;
};
const SECURITY_DEFAULT: SecurityShape = {
  twoFa: true,
  sessionTimeout: "30 minutes",
  passwordPolicy: "Strong (8+ chars, mixed)",
  ipAllowlist: "",
  loginAlerts: true,
};

function SecuritySettings({ org, save, saving }: SectionProps) {
  const [form, setForm] = useState<SecurityShape>(SECURITY_DEFAULT);
  const changePassword = useChangeMyPassword();

  useEffect(() => {
    if (!org) return;
    setForm(readBucket<SecurityShape>(org.settings, "security", SECURITY_DEFAULT));
  }, [org]);

  const set = <K extends keyof SecurityShape>(key: K, value: SecurityShape[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const onSave = () =>
    void save({ settings: { security: form } })
      .then(() => toast.success("Security settings saved"))
      .catch((error: unknown) => toast.error(errorMessage(error)));

  const savedSecurity = useMemo(() => readBucket<SecurityShape>(org?.settings, "security", SECURITY_DEFAULT), [org]);
  const autosaveStatus = useAutosave(form, savedSecurity, (values) => save({ settings: { security: values } }));

  const onChangePassword = (values: Record<string, string>) => {
    const currentPassword = values["Current Password"] ?? "";
    const newPassword = values["New Password"] ?? "";
    const confirm = values["Confirm New Password"] ?? "";
    if (!currentPassword || !newPassword) {
      toast.error("Enter your current and new password");
      return;
    }
    if (newPassword !== confirm) {
      toast.error("New passwords do not match");
      return;
    }
    void changePassword
      .mutateAsync({ currentPassword, newPassword })
      .then(() => toast.success("Password updated"))
      .catch((error: unknown) => toast.error(errorMessage(error)));
  };

  return (
    <Card title="Security Settings">
      <div className="space-y-3">
        <div className="flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Two-Factor Authentication</p>
            <p className="text-xs text-muted-foreground">Require an OTP on every new login.</p>
          </div>
          <Switch checked={form.twoFa} onCheckedChange={(v) => set("twoFa", v)} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
              Session Timeout
            </span>
            <select className={ic} value={form.sessionTimeout} onChange={(e) => set("sessionTimeout", e.target.value)}>
              {["15 minutes", "30 minutes", "1 hour", "4 hours"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
              Password Policy
            </span>
            <select className={ic} value={form.passwordPolicy} onChange={(e) => set("passwordPolicy", e.target.value)}>
              {["Basic (6+ chars)", "Strong (8+ chars, mixed)", "Strict (12+ chars, symbol)"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
          <label className="block sm:col-span-2">
            <span className="mb-1.5 block text-[11.5px] font-medium text-muted-foreground">
              IP Allowlist (one per line)
            </span>
            <textarea
              rows={3}
              className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
              value={form.ipAllowlist}
              onChange={(e) => set("ipAllowlist", e.target.value)}
              placeholder={"103.21.44.10\n49.36.180.22"}
            />
          </label>
        </div>
        <div className="flex items-center justify-between rounded-[14px] border border-border/80 bg-muted/30 px-4 py-3">
          <div>
            <p className="text-sm font-medium text-foreground">Login Alerts</p>
            <p className="text-xs text-muted-foreground">
              Email a notification for logins from a new device.
            </p>
          </div>
          <Switch checked={form.loginAlerts} onCheckedChange={(v) => set("loginAlerts", v)} />
        </div>
      </div>
      <div className="mt-5 flex items-center justify-end gap-2 border-t border-border/70 pt-4">
        <AutosaveIndicator status={autosaveStatus} />
        <FormDrawer
          title="Change Password"
          submit="Update Password"
          onSubmit={onChangePassword}
          trigger={<Button variant="outline">Change Password</Button>}
          sections={[
            {
              title: "Change Password",
              fields: [
                { label: "Current Password", placeholder: "••••••••" },
                { label: "New Password", placeholder: "••••••••" },
                { label: "Confirm New Password", placeholder: "••••••••" },
              ],
            },
          ]}
        />
        <Button disabled={saving} onClick={onSave}>Save</Button>
      </div>
    </Card>
  );
}
