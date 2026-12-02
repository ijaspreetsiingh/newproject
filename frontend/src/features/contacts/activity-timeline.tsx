/**
 * Activity timeline — a chronological communication history for a contact.
 * Shows calls, WhatsApp, emails, meetings and notes, and lets the agent log
 * a new interaction. Used inside the contact detail drawer.
 */
import { useState } from "react";
import {
  Phone, MessageCircle, Mail, CalendarClock, StickyNote, Plus, ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Pill } from "@/components/crm/kit";
import { useAuth } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import type { Activity, ActivityType } from "./types";
import { inputCls, Field, FormSheet } from "./shared";

const TYPE_META: Record<ActivityType, { icon: typeof Phone; tone: string; label: string }> = {
  Call: { icon: Phone, tone: "text-primary bg-info-soft", label: "Call" },
  WhatsApp: { icon: MessageCircle, tone: "text-success bg-success-soft", label: "WhatsApp" },
  Email: { icon: Mail, tone: "text-violet bg-violet-soft", label: "Email" },
  Meeting: { icon: CalendarClock, tone: "text-warning bg-warning-soft", label: "Meeting" },
  Note: { icon: StickyNote, tone: "text-muted-foreground bg-muted", label: "Note" },
};

export function ActivityTimeline({
  activities,
  onAdd,
}: {
  activities: Activity[];
  onAdd: (a: Activity) => Promise<void> | void;
}) {
  const { user } = useAuth();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState<Omit<Activity, "id">>({
    contactId: 0, type: "Call", title: "", description: "",
    date: new Date().toISOString().slice(0, 10), time: "", by: "", outcome: "",
  });

  async function save() {
    if (!draft.title.trim()) { toast.error("Title is required"); return; }
    try {
      // The signed-in person logs the activity, not a placeholder name.
      await onAdd({ ...draft, by: draft.by.trim() || user?.name || "", id: Date.now() });
      toast.success("Activity saved to the contact timeline");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the activity");
      return;
    }
    setAdding(false);
    setDraft({ ...draft, title: "", description: "", outcome: "" });
  }

  const sorted = [...activities].sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time));

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold">Communication History</p>
        <Button size="sm" variant="outline" onClick={() => setAdding(true)}><Plus className="h-3.5 w-3.5" />Log Activity</Button>
      </div>

      {sorted.length === 0 && (
        <div className="grid place-items-center rounded-lg border border-dashed py-8 text-sm text-muted-foreground">
          No activity yet. Log the first interaction.
        </div>
      )}

      <ol className="relative space-y-3 border-l pl-5">
        {sorted.map((a) => {
          const meta = TYPE_META[a.type];
          const Icon = meta.icon;
          return (
            <li key={a.id} className="relative">
              <span className={cn("absolute -left-[22px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-card", meta.tone)}>
                <Icon className="h-3 w-3" />
              </span>
              <div className="rounded-lg border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Pill tone="blue">{meta.label}</Pill>
                  <p className="text-sm font-medium">{a.title}</p>
                  <span className="ml-auto text-[11px] text-muted-foreground">{a.date} · {a.time}</span>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                  <span>by {a.by}</span>
                  {a.outcome && a.outcome !== "—" && <span className="flex items-center gap-1"><ChevronRight className="h-3 w-3" />{a.outcome}</span>}
                </div>
              </div>
            </li>
          );
        })}
      </ol>

      <FormSheet open={adding} onOpenChange={setAdding} title="Log Activity" onSave={save} saveLabel="Log Activity">
        <div className="grid gap-3">
          <Field label="Type">
            <select className={inputCls} value={draft.type} onChange={(e) => setDraft({ ...draft, type: e.target.value as ActivityType })}>
              {Object.entries(TYPE_META).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
          </Field>
          <Field label="Title *">
            <input className={inputCls} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Follow-up call" />
          </Field>
          <Field label="Description">
            <textarea className={inputCls + " min-h-[70px]"} value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} placeholder="What was discussed?" />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Date"><input type="date" className={inputCls} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></Field>
            <Field label="Time"><input type="time" className={inputCls} value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} /></Field>
            <Field label="By"><input className={inputCls} value={draft.by} onChange={(e) => setDraft({ ...draft, by: e.target.value })} /></Field>
          </div>
          <Field label="Outcome">
            <input className={inputCls} value={draft.outcome} onChange={(e) => setDraft({ ...draft, outcome: e.target.value })} placeholder="e.g. Interested, Quotation sent" />
          </Field>
        </div>
      </FormSheet>
    </div>
  );
}
