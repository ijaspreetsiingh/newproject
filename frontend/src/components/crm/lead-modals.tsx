import { useEffect, useState, type ReactNode } from "react";
import {
  CalendarPlus,
  FileSpreadsheet,
  Mail,
  MessageCircle,
  Mic,
  PhoneCall,
  Send,
  Sparkles,
  Upload,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { NativeSelect, Pill, Stepper } from "@/components/crm/kit";
import { DESTS, LEADS, SOURCES } from "@/lib/crm-data";
import { DEFAULT_LEAD_STATUSES, isLostStatus } from "@/lib/lead-statuses";
import {
  useCreateTask,
  useModuleRecords,
  useUpdateTask,
} from "@/lib/api/hooks";
import { useStaffOptions } from "@/lib/staff";
import {
  logOutboundActivity,
  mailtoUrl,
  sendInCrmWhatsApp,
  whatsappWebUrl,
} from "@/lib/messaging";
import { cn } from "@/lib/utils";

const inputCls =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Lbl({ label, children, full }: { label: string; children: ReactNode; full?: boolean }) {
  return (
    <label className={cn("block", full && "sm:col-span-2")}>
      <span className="mb-1 block text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

/* WaCall — WhatsApp + Call row/lead actions (shared by many pages).
   Re-exported here so older imports keep working. */
export { WaCall } from "./wa-call";

/* ------------------------------------------------------------------ *
 * UpdateStatusModal — workflow status change + comment + optional follow-up
 * ------------------------------------------------------------------ */
export function UpdateStatusModal({
  trigger,
  name,
  current = "New",
  options,
  onStatus,
}: {
  trigger: ReactNode;
  name: string;
  current?: string;
  /** The workspace pipeline; omit to fall back to the shipped defaults. */
  options?: string[];
  onStatus?: (status: string, comment: string) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [fu, setFu] = useState(false);
  const [lost, setLost] = useState(false);
  const [status, setStatus] = useState(current);
  const [text, setText] = useState("");
  const pipeline = options && options.length > 0 ? options : DEFAULT_LEAD_STATUSES;
  // A record can still carry an older status after a pipeline change; keep it
  // selectable here so the dialog never silently changes it.
  const choices = pipeline.includes(current) ? pipeline : [current, ...pipeline];
  const lostStatus = pipeline.find(isLostStatus) ?? "Lost";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Update Lead Status — {name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Lbl label="Status">
            <NativeSelect value={status} onChange={setStatus} options={choices} />
          </Lbl>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted-foreground">Comment</span>
            <div className="relative">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                placeholder="Add a remark..."
                className="w-full rounded-[10px] border border-input bg-card px-3 py-2 pr-10 text-sm outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setText((t) => t + (t ? " " : "") + "Client asked to call back tomorrow evening.");
                  toast.success("Voice-to-text captured");
                }}
                className="absolute bottom-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground"
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
            </div>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={fu}
              onChange={(e) => setFu(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Schedule Follow Up
          </label>
          {fu && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Lbl label="Follow Up Title">
                <input className={inputCls} placeholder="e.g. Share Manali itinerary" />
              </Lbl>
              <Lbl label="Follow Up Date & Time">
                <input type="datetime-local" className={inputCls} />
              </Lbl>
            </div>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={lost}
              onChange={(e) => setLost(e.target.checked)}
              className="h-4 w-4 accent-primary"
            />
            Mark as Lost Lead
          </label>
          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">Lead History</p>
            <div className="space-y-2 border-l-2 border-primary/30 pl-3 text-xs">
              <p>
                <b>No Answer</b> · 04 Nov 2026, 11:20 AM — Call not picked
              </p>
              <p>
                <b>Call Back</b> · 03 Nov 2026, 05:10 PM — Asked for Manali package details
              </p>
              <p>
                <b>New</b> · 02 Nov 2026, 09:02 AM — Lead created via WhatsApp
              </p>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              const next = lost ? lostStatus : status;
              try {
                await onStatus?.(next, text);
                setOpen(false);
                toast.success(`Status updated to ${next}`);
              } catch (error) { toast.error(error instanceof Error ? error.message : "Could not update lead status"); }
            }}
          >
            Update Status
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * MeetingModal — schedule a meeting
 * ------------------------------------------------------------------ */
export function MeetingModal({
  trigger,
  leadName,
  onScheduled,
}: {
  trigger: ReactNode;
  leadName?: string;
  onScheduled?: ((
    title: string,
    at: string,
    agenda: string,
    host: string,
    options: { sendMail: boolean; sendWa: boolean },
  ) => void | Promise<void>) | undefined;
}) {
  const staffOptions = useStaffOptions();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(leadName ? `Package Discussion - ${leadName}` : "");
  const [at, setAt] = useState("");
  const [agenda, setAgenda] = useState("");
  const [host, setHost] = useState("Unassigned");
  const [sendMail, setSendMail] = useState(false);
  const [sendWa, setSendWa] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Schedule Meeting</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Lbl label="Meeting Host">
            <NativeSelect
              options={["Unassigned", ...staffOptions]}
              value={host}
              onChange={setHost}
            />
          </Lbl>
          <Lbl label="Title">
            <input
              className={inputCls}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Site visit / itinerary walkthrough"
            />
          </Lbl>
          <Lbl label="Description">
            <textarea rows={3} className={cn(inputCls, "h-auto py-2")} placeholder="Agenda..." value={agenda} onChange={(event) => setAgenda(event.target.value)} />
          </Lbl>
          <Lbl label="Scheduled At">
            <input
              type="datetime-local"
              className={inputCls}
              value={at}
              onChange={(e) => setAt(e.target.value)}
            />
          </Lbl>
          <div className="flex gap-5">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={sendMail} onChange={(event) => setSendMail(event.target.checked)} className="h-4 w-4 accent-primary" />
              Send Mail
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={sendWa} onChange={(event) => setSendWa(event.target.checked)} className="h-4 w-4 accent-primary" />
              Send on WhatsApp
            </label>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <p className="text-xs text-muted-foreground">The meeting is saved to the CRM calendar. Tick the boxes to open a pre-filled WhatsApp or email invitation after saving.</p>
          <Button
            onClick={async () => {
              if (!title.trim() || !at) { toast.error("Meeting title and date/time are required"); return; }
              try {
                await onScheduled?.(title.trim(), at, agenda.trim(), host, { sendMail, sendWa });
                setOpen(false);
              } catch (error) { toast.error(error instanceof Error ? error.message : "Could not schedule the meeting"); }
            }}
          >
            Create Meeting
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * AddLeadWizard — multi-step lead capture
 * ------------------------------------------------------------------ */
export type NewLeadInput = {
  name: string;
  phone: string;
  email: string;
  source: string;
  dest: string;
  tripType: "Group" | "FIT";
  travelDate: string;
  pax: number;
  budget: number;
  hotel: string;
  meals: string;
  transfers: boolean;
  flight: boolean;
  visa: string;
  assigned: string;
  notes: string;
};

const HOTELS = ["3 Star", "4 Star", "5 Star", "Premium Resort", "Homestay"];
const MEALS = ["Room Only", "Breakfast Only", "MAP (Breakfast + Dinner)", "AP (All Meals)"];
const VISA = ["Not Required", "e-Visa", "Sticker Visa", "In Process", "Approved"];

export function AddLeadWizard({
  trigger,
  onCreated,
}: {
  trigger: ReactNode;
  onCreated?: (lead: NewLeadInput) => void;
}) {
  const staffOptions = useStaffOptions();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [f, setF] = useState<NewLeadInput>({
    name: "",
    phone: "",
    email: "",
    source: SOURCES[0] ?? "WhatsApp",
    dest: DESTS[0] ?? "Manali",
    tripType: "FIT",
    travelDate: "",
    pax: 2,
    budget: 45000,
    hotel: HOTELS[1] ?? "4 Star",
    meals: MEALS[1] ?? "Breakfast Only",
    transfers: true,
    flight: false,
    visa: "Not Required",
    assigned: "Unassigned",
    notes: "",
  });
  const set = <K extends keyof NewLeadInput>(k: K, v: NewLeadInput[K]) =>
    setF((p) => ({ ...p, [k]: v }));
  const steps = ["Contact", "Trip Requirements", "Assignment", "Review"];
  const reset = () => {
    setStep(0);
    setF((p) => ({ ...p, name: "", phone: "", email: "", notes: "" }));
  };
  const canNext = step === 0 ? f.name.trim().length > 1 && f.phone.trim().length > 5 : true;

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) reset();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add New Lead</DialogTitle>
        </DialogHeader>
        <Stepper steps={steps} current={step} />

        {step === 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Full Name *">
              <input
                className={inputCls}
                value={f.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder="e.g. Tushar Mohan"
              />
            </Lbl>
            <Lbl label="Phone Number *">
              <input
                className={inputCls}
                value={f.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="+91 98xxxxxxxx"
              />
            </Lbl>
            <Lbl label="Email">
              <input
                type="email"
                className={inputCls}
                value={f.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder="name@gmail.com"
              />
            </Lbl>
            <Lbl label="Source">
              <NativeSelect value={f.source} onChange={(v) => set("source", v)} options={SOURCES} />
            </Lbl>
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Destination">
              <NativeSelect value={f.dest} onChange={(v) => set("dest", v)} options={DESTS} />
            </Lbl>
            <Lbl label="Trip Type">
              <NativeSelect
                value={f.tripType}
                onChange={(v) => set("tripType", v as "Group" | "FIT")}
                options={["FIT", "Group"]}
              />
            </Lbl>
            <Lbl label="Travel Date">
              <input
                type="date"
                className={inputCls}
                value={f.travelDate}
                onChange={(e) => set("travelDate", e.target.value)}
              />
            </Lbl>
            <Lbl label="No. of Travellers (pax)">
              <input
                type="number"
                className={inputCls}
                value={f.pax}
                onChange={(e) => set("pax", Number(e.target.value))}
              />
            </Lbl>
            <Lbl label="Budget (₹)">
              <input
                type="number"
                className={inputCls}
                value={f.budget}
                onChange={(e) => set("budget", Number(e.target.value))}
              />
            </Lbl>
            <Lbl label="Hotel Category">
              <NativeSelect value={f.hotel} onChange={(v) => set("hotel", v)} options={HOTELS} />
            </Lbl>
            <Lbl label="Meals">
              <NativeSelect value={f.meals} onChange={(v) => set("meals", v)} options={MEALS} />
            </Lbl>
            <Lbl label="Visa">
              <NativeSelect value={f.visa} onChange={(v) => set("visa", v)} options={VISA} />
            </Lbl>
            <div className="flex flex-wrap gap-5 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={f.transfers}
                  onChange={(e) => set("transfers", e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Airport transfers needed
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={f.flight}
                  onChange={(e) => set("flight", e.target.checked)}
                  className="h-4 w-4 accent-primary"
                />
                Flight needed
              </label>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid gap-3 sm:grid-cols-2">
            <Lbl label="Assign To">
              <NativeSelect
                value={f.assigned}
                onChange={(v) => set("assigned", v)}
                options={["Unassigned", ...staffOptions]}
              />
            </Lbl>
            <Lbl label="Priority">
              <NativeSelect options={["Hot", "Warm", "Cold"]} />
            </Lbl>
            <Lbl label="Notes" full>
              <textarea
                rows={3}
                className={cn(inputCls, "h-auto py-2")}
                value={f.notes}
                onChange={(e) => set("notes", e.target.value)}
                placeholder="Requirements, call preferences, references..."
              />
            </Lbl>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <div className="rounded-[16px] border border-border/70 bg-muted/25 p-4">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                  {(f.name || "NL").split(" ").map((w) => w[0]).slice(0, 2).join("")}
                </div>
                <div>
                  <p className="text-sm font-semibold">{f.name || "New Lead"}</p>
                  <p className="text-xs text-muted-foreground">
                    {f.phone || "—"} · {f.email || "no email"}
                  </p>
                </div>
                <Pill tone="blue">{f.source}</Pill>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ["Destination", f.dest],
                  ["Trip Type", f.tripType],
                  ["Travel Date", f.travelDate || "TBD"],
                  ["Travellers", `${f.pax} pax`],
                  ["Budget", `₹${f.budget.toLocaleString("en-IN")}`],
                  ["Hotel", f.hotel],
                  ["Meals", f.meals],
                  ["Visa", f.visa],
                  ["Transfers", f.transfers ? "Included" : "Not included"],
                  ["Flight", f.flight ? "Required" : "Not required"],
                  ["Assigned To", f.assigned],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k} className="rounded-lg bg-muted p-2.5 text-sm">
                  <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{k}</p>
                  <p className="font-medium">{v}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="flex justify-between gap-2 pt-2">
          <Button
            variant="outline"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
          >
            Back
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {step < steps.length - 1 ? (
              <Button disabled={!canNext} onClick={() => setStep((s) => s + 1)}>
                Next
              </Button>
            ) : (
              <Button
                onClick={() => {
                  onCreated?.(f);
                  setOpen(false);
                  toast.success(`Lead "${f.name}" created and assigned to ${f.assigned}`);
                  reset();
                }}
              >
                <Sparkles className="h-4 w-4" />
                Create Lead
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * CallModal — in-app dialer with outcome + notes
 * ------------------------------------------------------------------ */
export function CallModal({
  trigger,
  leadName = "Lead",
  phone = "",
  onLogged,
}: {
  trigger: ReactNode;
  leadName?: string;
  phone?: string;
  onLogged?: (o: { outcome: string; notes: string; duration: string }) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<"idle" | "calling" | "connected">("idle");
  const [secs, setSecs] = useState(0);
  const [outcome, setOutcome] = useState("Connected");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (phase !== "connected") return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  const mmss = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")}`;
  const end = () => {
    setPhase("idle");
    setSecs(0);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) end();
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Call — {leadName}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col items-center gap-2 py-2">
          <div className="relative grid h-20 w-20 place-items-center rounded-full bg-primary/10 text-lg font-bold text-primary">
            {leadName.split(" ").map((w) => w[0]).slice(0, 2).join("")}
            {phase === "connected" && (
              <span className="absolute inset-0 animate-ping rounded-full border-2 border-success/50" />
            )}
          </div>
          <p className="text-sm font-semibold">{phone || "+91 98xxxxxxxx"}</p>
          <p className="text-xs text-muted-foreground">
            {phase === "idle" ? "Ready to open your phone app" : phase === "calling" ? "Phone app opened · return here after the call" : `Call time estimate · ${mmss}`}
          </p>
          <div className="flex gap-2 pt-1">
            {phase === "idle" ? (
              <Button
                onClick={() => {
                  if (!phone) { toast.error("This lead has no phone number"); return; }
                  window.location.href = `tel:${phone.replace(/[^+\d*#]/g, "")}`;
                  setPhase("calling");
                }}
              >
                <PhoneCall className="h-4 w-4" />
                Open Phone App
              </Button>
            ) : (
              <>
                {phase === "calling" && <Button variant="outline" onClick={() => setPhase("connected")}>Mark Connected</Button>}
                <Button variant="outline" onClick={end}>End Call</Button>
              </>
            )}
          </div>
        </div>
        <div className="space-y-3">
          <Lbl label="Call Outcome">
            <NativeSelect
              value={outcome}
              onChange={setOutcome}
              options={["Connected", "No Answer", "Busy", "Switched Off", "Wrong Number"]}
            />
          </Lbl>
          <Lbl label="Notes">
            <textarea
              rows={3}
              className={cn(inputCls, "h-auto py-2")}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Discussed Manali 5N/6D package, sharing quote…"
            />
          </Lbl>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              try {
                await onLogged?.({ outcome, notes, duration: phase === "connected" ? mmss : "0s" });
                setOpen(false);
                toast.success(`Call logged · ${outcome}`);
                setNotes("");
                setOutcome("Connected");
                end();
              } catch (error) { toast.error(error instanceof Error ? error.message : "Could not log this call"); }
            }}
          >
            Save to Activity
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * FollowUpModal — schedule a follow-up
 * ------------------------------------------------------------------ */
export function FollowUpModal({
  trigger,
  leadName = "Lead",
  onScheduled,
}: {
  trigger: ReactNode;
  leadName?: string;
  onScheduled?: (o: {
    title: string;
    at: string;
    priority: string;
    clientId?: string;
    clientName?: string;
    sendWa?: boolean;
  }) => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(`Follow up: ${leadName.split(" ")[0] ?? ""}`);
  const [date, setDate] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; });
  const [time, setTime] = useState("10:00");
  const [priority, setPriority] = useState("High");
  const [reminder, setReminder] = useState("30 mins before");
  const [sendWa, setSendWa] = useState(false);
  const [clientId, setClientId] = useState<string | undefined>(undefined);
  const [clientName, setClientName] = useState(leadName);

  const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
  const leads = (leadsQuery.data?.items ?? []).map((r) => ({
    id: r.id,
    name: r.name,
    phone: r.phone,
  }));

  useEffect(() => {
    if (!clientId && leads.length > 0) {
      const match = leads.find((l) => l.name === leadName);
      if (match) {
        setClientId(match.id);
        setClientName(match.name);
      } else {
        const first = leads[0];
        if (first) {
          setClientId(first.id);
          setClientName(first.name);
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leads, leadName, clientId]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Schedule Follow Up</DialogTitle>
        </DialogHeader>
        <div className="grid gap-3 sm:grid-cols-2">
          <Lbl label="Client / Lead" full>
            <NativeSelect
              value={clientName}
              onChange={(v) => {
                const picked = leads.find((l) => l.name === v);
                if (picked) {
                  setClientId(picked.id);
                  setClientName(picked.name);
                }
              }}
              options={leads.map((l) => l.name)}
            />
          </Lbl>
          <Lbl label="Follow Up Title" full>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} />
          </Lbl>
          <Lbl label="Date">
            <input
              type="date"
              className={inputCls}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </Lbl>
          <Lbl label="Time">
            <input
              type="time"
              className={inputCls}
              value={time}
              onChange={(e) => setTime(e.target.value)}
            />
          </Lbl>
          <Lbl label="Priority">
            <NativeSelect
              value={priority}
              onChange={setPriority}
              options={["High", "Medium", "Low"]}
            />
          </Lbl>
          <Lbl label="Reminder">
            <NativeSelect
              value={reminder}
              onChange={setReminder}
              options={["At time", "5 mins before", "15 mins before", "30 mins before", "1 hour before"]}
            />
          </Lbl>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={sendWa} onChange={(event) => setSendWa(event.target.checked)} className="h-4 w-4 accent-primary" />
            Send WhatsApp reminder after scheduling
          </label>
          <Lbl label="Notes" full>
            <textarea rows={3} className={cn(inputCls, "h-auto py-2")} placeholder="What to discuss…" />
          </Lbl>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              if (!title.trim() || new Date(`${date}T${time}:00`).getTime() <= Date.now()) { toast.error("Enter a title and choose a future due time"); return; }
              const at = `${date} ${time}`;
              try {
                const payload: {
                  title: string;
                  at: string;
                  priority: string;
                  clientId?: string;
                  clientName?: string;
                  sendWa?: boolean;
                } = { title: title.trim(), at, priority, clientName, sendWa };
                if (clientId) payload.clientId = clientId;
                await onScheduled?.(payload);
                setOpen(false);
                toast.success(`Follow up scheduled for ${date} ${time}`);
              } catch (error) { toast.error(error instanceof Error ? error.message : "Could not schedule this follow-up"); }
            }}
          >
            <CalendarPlus className="h-4 w-4" />
            Schedule
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * AssignModal — assign lead to staff
 * ------------------------------------------------------------------ */
export function AssignModal({
  trigger,
  leadName = "Lead",
  current = "Unassigned",
  onAssign,
}: {
  trigger: ReactNode;
  leadName?: string;
  current?: string;
  onAssign?: (staff: string) => void | Promise<void>;
}) {
  const staffOptions = useStaffOptions();
  const [open, setOpen] = useState(false);
  const [staff, setStaff] = useState(current);
  // A lead loads after this modal mounts, so `current` is "Unassigned" at first.
  // Without this sync, Assign would silently clear the real owner.
  useEffect(() => {
    if (open) setStaff(current);
  }, [open, current]);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Assign Lead — {leadName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Lbl label="Assign To">
            <NativeSelect
              value={staff}
              onChange={setStaff}
              options={["Unassigned", ...staffOptions]}
            />
          </Lbl>
          <Lbl label="Handover Note">
            <textarea
              rows={3}
              className={cn(inputCls, "h-auto py-2")}
              placeholder="Context for the new owner…"
            />
          </Lbl>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" defaultChecked className="h-4 w-4 accent-primary" />
            Notify assignee on WhatsApp & email
          </label>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            onClick={async () => {
              try {
                await onAssign?.(staff);
                setOpen(false);
                toast.success(staff === "Unassigned" ? "Lead unassigned" : `Lead assigned to ${staff}`);
              } catch (error) { toast.error(error instanceof Error ? error.message : "Could not assign the lead"); }
            }}
          >
            <UserCheck className="h-4 w-4" />
            Assign
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * ImportLeadsModal — upload + column mapping + validation preview
 * ------------------------------------------------------------------ */
const IMPORT_FIELDS = ["Name", "Phone", "Email", "Source", "Destination", "Budget"];
const CSV_COLS = ["Column A", "Column B", "Column C", "Column D", "Column E", "Column F"];

export function ImportLeadsModal({
  trigger,
  onImported,
}: {
  trigger: ReactNode;
  onImported?: (count: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [drag, setDrag] = useState(false);
  const [mapping, setMapping] = useState<Record<string, string>>(() =>
    Object.fromEntries(IMPORT_FIELDS.map((f, i) => [f, CSV_COLS[i] ?? ""])),
  );
  const preview = LEADS.slice(0, 6).map((l, i) => ({
    name: l.name,
    phone: l.phone,
    dest: l.dest,
    budget: l.budget,
    state: i === 2 ? "Invalid phone" : i === 4 ? "Duplicate" : "Valid",
  }));
  const valid = preview.filter((p) => p.state === "Valid").length;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (!o) {
          setFileName("");
          setDrag(false);
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import Leads</DialogTitle>
        </DialogHeader>

        {!fileName ? (
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              const name = e.dataTransfer.files[0]?.name;
              setFileName(name ?? "leads-export.csv");
            }}
            className={cn(
              "grid cursor-pointer place-items-center rounded-xl border-2 border-dashed py-10 text-center transition-colors",
              drag ? "border-primary bg-primary/5" : "border-border",
            )}
          >
            <Upload className="mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm font-medium">Drop your CSV / Excel here</p>
            <p className="text-xs text-muted-foreground">or click to browse · .csv, .xlsx up to 10 MB</p>
            <input
              type="file"
              accept=".csv,.xlsx"
              className="hidden"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "leads-export.csv")}
            />
          </label>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-lg border bg-muted/50 p-3">
              <FileSpreadsheet className="h-5 w-5 text-success" />
              <div className="flex-1">
                <p className="text-sm font-medium">{fileName}</p>
                <p className="text-xs text-muted-foreground">6 rows detected · 6 columns</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setFileName("")}>
                Replace
              </Button>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-muted-foreground">
                Map columns to CRM fields
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                {IMPORT_FIELDS.map((f) => (
                  <Lbl key={f} label={f}>
                    <NativeSelect
                      value={mapping[f] ?? ""}
                      onChange={(v) => setMapping((m) => ({ ...m, [f]: v }))}
                      options={CSV_COLS}
                    />
                  </Lbl>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-2 flex items-center gap-3">
                <p className="text-xs font-semibold text-muted-foreground">Validation preview</p>
                <Pill tone="green">{valid} valid</Pill>
                <Pill tone="red">{preview.length - valid} issues</Pill>
              </div>
              <div className="overflow-x-auto rounded-lg border">
                <table className="w-full text-xs">
                  <thead className="bg-muted/60 text-left uppercase tracking-wide text-muted-foreground">
                    <tr>
                      {["Name", "Phone", "Destination", "Budget", "Status"].map((h) => (
                        <th key={h} className="px-3 py-2 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r, i) => (
                      <tr key={i} className="border-t">
                        <td className="px-3 py-2">{r.name}</td>
                        <td className="px-3 py-2">{r.phone}</td>
                        <td className="px-3 py-2">{r.dest}</td>
                        <td className="px-3 py-2">₹{r.budget.toLocaleString("en-IN")}</td>
                        <td className="px-3 py-2">
                          {r.state === "Valid" ? (
                            <Pill tone="green">Valid</Pill>
                          ) : r.state === "Duplicate" ? (
                            <Pill tone="orange">Duplicate</Pill>
                          ) : (
                            <Pill tone="red">Invalid phone</Pill>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Cancel
          </Button>
          <Button
            disabled={!fileName}
            onClick={() => {
              onImported?.(valid);
              setOpen(false);
              toast.success(`Imported ${valid} leads · ${preview.length - valid} skipped`);
            }}
          >
            <Upload className="h-4 w-4" />
            Import {valid} Leads
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ *
 * WhatsAppModal — template picker + compose
 * ------------------------------------------------------------------ */
const WA_TEMPLATES: { name: string; body: string }[] = [
  {
    name: "Package Itinerary",
    body: "Hi {{name}}, sharing the detailed itinerary & inclusions for your trip. Tap to view and confirm dates 😊",
  },
  {
    name: "Quotation Follow-up",
    body: "Hi {{name}}, following up on the quotation shared. Shall I block the rooms before the weekend?",
  },
  {
    name: "Payment Reminder",
    body: "Hi {{name}}, a gentle reminder for the booking advance. Confirming slots on receipt of payment.",
  },
  {
    name: "Visa Documents",
    body: "Hi {{name}}, please share passport scans & photos so we can start the visa process.",
  },
];

export function WhatsAppModal({
  trigger,
  leadName = "Lead",
  phone = "",
  email = "",
  recordId,
  subject = "Travel update",
  initialMessage,
  onSent,
}: {
  trigger: ReactNode;
  leadName?: string | undefined;
  phone?: string | undefined;
  email?: string | undefined;
  recordId?: string | undefined;
  subject?: string | undefined;
  initialMessage?: string | undefined;
  onSent?: ((text: string) => void) | undefined;
}) {
  const [open, setOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const first = leadName.split(" ")[0] ?? "";
  const [text, setText] = useState(
    initialMessage ?? (WA_TEMPLATES[0]?.body ?? "").replace("{{name}}", first),
  );
  const [template, setTemplate] = useState(initialMessage ? "Custom" : (WA_TEMPLATES[0]?.name ?? ""));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>WhatsApp — {leadName}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {WA_TEMPLATES.map((t) => (
              <button
                key={t.name}
                onClick={() => {
                  setTemplate(t.name);
                  setText(t.body.replace("{{name}}", first));
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs font-medium",
                  template === t.name
                    ? "border-success bg-success-soft text-success"
                    : "text-muted-foreground",
                )}
              >
                {t.name}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <MessageCircle className="h-3.5 w-3.5 text-success" />
            Sending to {phone || "+91 98xxxxxxxx"}
          </div>
          <textarea
            rows={5}
            className={cn(inputCls, "h-auto py-2")}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
                <div className="space-y-2 pt-2">
          <p className="text-xs text-muted-foreground">
            Choose where to send. CRM WhatsApp uses your connected WhatsApp provider; WhatsApp Web
            opens the chat in your browser.
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              variant="outline"
              disabled={!email}
              title={email ? `Email ${leadName}` : "No email address saved for this lead"}
              onClick={() => {
                const url = mailtoUrl(email, subject, text);
                if (!url) { toast.error("Add an email address before sending an email"); return; }
                void logOutboundActivity({ recordId, type: "email", body: text, meta: { subject } });
                onSent?.(text);
                window.location.href = url;
                setOpen(false);
                toast.info("Email draft opened. Review and send it from your mail app.");
              }}
            >
              <Mail className="h-4 w-4" />
              Email
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                const url = whatsappWebUrl(phone, text);
                if (!url) { toast.error("Add a valid phone number before opening WhatsApp"); return; }
                void logOutboundActivity({ recordId, type: "whatsapp", body: text, meta: { channel: "WhatsApp Web" } });
                onSent?.(text);
                window.open(url, "_blank", "noopener,noreferrer");
                setOpen(false);
                toast.info("WhatsApp Web opened. Review and send the message there.");
              }}
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Web
            </Button>
            <Button
              disabled={sending}
              onClick={async () => {
                if (!phone.trim()) { toast.error("Add a valid phone number before sending"); return; }
                setSending(true);
                try {
                  const result = await sendInCrmWhatsApp({
                    name: leadName,
                    phone,
                    email,
                    message: text,
                    recordId,
                  });
                  onSent?.(text);
                  setOpen(false);
                  if (result.delivery === "sent") toast.success(`Message sent to ${leadName}`);
                  else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
                } catch (error) {
                  toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
                } finally {
                  setSending(false);
                }
              }}
            >
              <Send className="h-4 w-4" />
              {sending ? "Sending…" : "CRM WhatsApp"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
