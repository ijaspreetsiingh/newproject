import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Copy, Eye, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  useCreateMessageTemplate,
  useDeleteMessageTemplate,
  useMessageTemplates,
  useUpdateMessageTemplate,
  type MessageTemplateDto,
} from "@/lib/api/hooks";
import { numericId } from "@/lib/api/adapters";
import {
  Card,
  Empty,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  meta,
  type Tone,
} from "@/components/crm/kit";

export const Route = createFileRoute("/whatsapp/templates")({
  head: () =>
    meta(
      "Message Templates",
      "Manage reusable WhatsApp and SMS message templates.",
    ),
  component: WhatsAppTemplates,
});

type Template = {
  id: number;
  backendId?: string;
  name: string;
  category: string;
  language: string;
  header: string;
  body: string;
  footer: string;
  status: string;
};

function apiTemplateToTemplate(template: MessageTemplateDto): Template {
  const status = template.status.charAt(0).toUpperCase() + template.status.slice(1);
  const category =
    template.category === "follow-up"
      ? "Follow-up"
      : template.category.charAt(0).toUpperCase() + template.category.slice(1);
  const language =
    template.language === "hi"
      ? "Hindi"
      : template.language === "mr"
        ? "Marathi"
        : template.language === "ta"
          ? "Tamil"
          : "English";
  return {
    id: numericId(template.id),
    backendId: template.id,
    name: template.name,
    category,
    language,
    header: template.headerText,
    body: template.body,
    footer: template.footerText,
    status,
  };
}

function templateToApi(template: Template, status = template.status, channel = "WhatsApp") {
  const language =
    template.language === "Hindi"
      ? "hi"
      : template.language === "Marathi"
        ? "mr"
        : template.language === "Tamil"
          ? "ta"
          : "en";
  const category = template.category.toLowerCase();
  return {
    channel,
    name: template.name.trim(),
    body: template.body,
    status: status.toLowerCase(),
    category,
    language,
    headerText: template.header,
    footerText: template.footer,
  };
}

const CATEGORIES = ["Marketing", "Utility", "Authentication", "Follow-up", "Reminder", "Payment"];
const LANGUAGES = ["English", "Hindi", "Marathi", "Tamil"];

const SEED: Template[] = [
  {
    id: 1,
    name: "diwali_offer_2026",
    category: "Marketing",
    language: "English",
    header: "🎉 Diwali Special Offer",
    body: "Hi {{name}}, get flat 15% off on all {{destination}} packages. Book before {{expiry}}!",
    footer: "Reply STOP to opt out",
    status: "Approved",
  },
  {
    id: 2,
    name: "booking_confirmation",
    category: "Utility",
    language: "English",
    header: "Booking Confirmed ✅",
    body: "Hi {{name}}, your {{destination}} trip is confirmed for {{dates}}. Vouchers attached.",
    footer: "travl.js Travels",
    status: "Approved",
  },
  {
    id: 3,
    name: "followup_quotation",
    category: "Follow-up",
    language: "English",
    header: "Your Quotation",
    body: "Hi {{name}}, did you get a chance to review the quotation of {{amount}}? Let us know your thoughts.",
    footer: "",
    status: "Approved",
  },
  {
    id: 4,
    name: "payment_reminder",
    category: "Payment",
    language: "English",
    header: "Payment Reminder",
    body: "Hi {{name}}, a friendly reminder that invoice {{invoice_no}} of {{amount}} is due on {{due_date}}.",
    footer: "travl.js Travels",
    status: "Approved",
  },
  {
    id: 5,
    name: "meeting_reminder",
    category: "Reminder",
    language: "Hindi",
    header: "Meeting Reminder",
    body: "Hi {{name}}, this is a reminder for your meeting on {{date}} at {{time}}.",
    footer: "",
    status: "Pending",
  },
  {
    id: 6,
    name: "otp_verification",
    category: "Authentication",
    language: "English",
    header: "travl.js Verification",
    body: "{{otp}} is your verification code. Do not share it with anyone.",
    footer: "Valid for 10 minutes",
    status: "Approved",
  },
  {
    id: 7,
    name: "hotel_options",
    category: "Utility",
    language: "English",
    header: "Hotel Options",
    body: "Hi {{name}}, here are 3 curated hotel options for {{destination}} starting at {{price}} per night.",
    footer: "",
    status: "Approved",
  },
  {
    id: 8,
    name: "uae_visa_status",
    category: "Utility",
    language: "English",
    header: "UAE Visa Update",
    body: "Hi {{name}}, your UAE visa for {{traveller}} has been {{status}}. Travel on {{travel_date}}.",
    footer: "travl.js Travels",
    status: "Rejected",
  },
  {
    id: 9,
    name: "winback_offer",
    category: "Follow-up",
    language: "English",
    header: "We Miss You!",
    body: "Hey {{name}}, here's a special {{discount}} off your next booking. Valid for 15 days.",
    footer: "travl.js Travels",
    status: "Approved",
  },
  {
    id: 10,
    name: "goa_winter_campaign",
    category: "Marketing",
    language: "English",
    header: "Goa Winter Escape",
    body: "Hi {{name}}! 4N/5D Goa from ₹{{price}} with flights & 4-star stay. Offer ends {{expiry}}.",
    footer: "Reply STOP to opt out",
    status: "Draft",
  },
  {
    id: 11,
    name: "emi_due_reminder",
    category: "Payment",
    language: "English",
    header: "EMI Instalment Due",
    body: "Hi {{name}}, your instalment of {{amount}} for {{destination}} is due on {{due_date}}.",
    footer: "",
    status: "Approved",
  },
  {
    id: 12,
    name: "kashmir_group_departure",
    category: "Marketing",
    language: "English",
    header: "🏔️ Kashmir Group Tour",
    body: "Join our {{destination}} group departure on {{date}}. {{seats}} seats left at ₹{{price}}.",
    footer: "travl.js Travels",
    status: "Pending",
  },
];

function catTone(c: string): Tone {
  if (c === "Marketing") return "violet";
  if (c === "Utility") return "blue";
  if (c === "Authentication") return "gray";
  if (c === "Follow-up") return "orange";
  if (c === "Payment") return "red";
  return "green";
}

const varsOf = (body: string): string[] =>
  Array.from(new Set(body.match(/\{\{[^}]+\}\}/g) ?? [])).map((v) => v.replace(/[{}]/g, ""));

function PhonePreview({
  header,
  body,
  footer,
  channel = "WhatsApp",
  className,
}: {
  header: string;
  body: string;
  footer: string;
  channel?: "WhatsApp" | "SMS";
  className?: string;
}) {
  const parts = body.split(/(\{\{[^}]+\}\})/g);
  return (
    <div
      className={`overflow-hidden rounded-[26px] border-4 border-muted bg-success-soft/30 ${className ?? ""}`}
    >
      <div className="flex items-center gap-2 bg-success px-3 py-2 text-white">
        <div className="grid h-7 w-7 place-items-center rounded-full bg-white/25 text-[10px] font-bold">
          TT
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold">{channel === "SMS" ? "Text message" : "travl.js Travels"}</p>
          <p className="text-[9px] opacity-80">{channel === "SMS" ? "Sender ID set by provider" : "Business Account · online"}</p>
        </div>
      </div>
      <div className="min-h-[110px] bg-muted/40 p-3">
        <div className="rounded-xl rounded-tl-sm bg-card p-3 shadow-sm">
          {header && <p className="text-sm font-bold text-foreground">{header}</p>}
          <p className="mt-1 whitespace-pre-wrap text-sm text-foreground">
            {parts.map((p, i) =>
              /^\{\{[^}]+\}\}$/.test(p) ? (
                <span key={i} className="rounded bg-primary/10 px-1 font-medium text-primary">
                  {p.replace(/[{}]/g, "")}
                </span>
              ) : (
                <span key={i}>{p}</span>
              ),
            )}
          </p>
          {footer && <p className="mt-2 text-[11px] text-muted-foreground">{footer}</p>}
          <p className="mt-1 text-right text-[10px] text-muted-foreground">11:24 AM</p>
        </div>
      </div>
    </div>
  );
}

function WhatsAppTemplates() {
  const [channel, setChannel] = useState<"WhatsApp" | "SMS">("WhatsApp");
  const templatesQuery = useMessageTemplates(channel);
  const createTemplate = useCreateMessageTemplate();
  const updateTemplate = useUpdateMessageTemplate();
  const deleteTemplate = useDeleteMessageTemplate();
  const items = (templatesQuery.data ?? []).map(apiTemplateToTemplate);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [editing, setEditing] = useState<Template | null>(null);
  const [open, setOpen] = useState(false);

  const rows = useMemo(
    () =>
      items.filter((t) => {
        if (cat !== "All" && t.category !== cat) return false;
        return (t.name + t.body + t.header).toLowerCase().includes(q.toLowerCase());
      }),
    [items, cat, q],
  );

  const catCount = (c: string) => items.filter((t) => t.category === c).length;

  const openNew = () => {
    setEditing({
      id: 0,
      name: "",
      category: "Marketing",
      language: "English",
      header: "",
      body: "Hi {{name}}, ",
      footer: channel === "WhatsApp" ? "travl.js Travels" : "",
      status: channel === "WhatsApp" ? "Draft" : "Approved",
    });
    setOpen(true);
  };

  const openEdit = (t: Template) => {
    setEditing({ ...t });
    setOpen(true);
  };

  const persist = async (t: Template, message: string) => {
    try {
      if (t.backendId)
        await updateTemplate.mutateAsync({ id: t.backendId, input: templateToApi(t, t.status, channel) });
      else await createTemplate.mutateAsync(templateToApi(t, t.status, channel));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Could not save ${channel} template`);
      return;
    }
    setOpen(false);
    toast.success(message);
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error("Template name is required");
      return;
    }
    if (!editing.body.trim()) {
      toast.error("Message text is required");
      return;
    }
    persist(editing, `Template "${editing.name}" saved`);
  };

  const saveAndSubmit = async () => {
    if (!editing) return;
    if (!editing.name.trim()) {
      toast.error("Template name is required");
      return;
    }
    if (!editing.body.trim()) {
      toast.error("Message text is required");
      return;
    }
    const pending = { ...editing, status: "Pending" };
    try {
      if (pending.backendId)
        await updateTemplate.mutateAsync({
          id: pending.backendId,
          input: templateToApi(pending, "Pending"),
        });
      else await createTemplate.mutateAsync(templateToApi(pending, "Pending"));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit template");
      return;
    }
    setOpen(false);
    toast.success(`"${editing.name}" submitted for WhatsApp approval`);
  };

  const duplicate = async (t: Template) => {
    const { backendId: _backendId, ...copy } = t;
    try {
      await createTemplate.mutateAsync(
        templateToApi({ ...copy, id: 0, name: `${t.name}_copy`, status: channel === "WhatsApp" ? "Draft" : "Approved" }, channel === "WhatsApp" ? "Draft" : "Approved", channel),
      );
      toast.success("Template duplicated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not duplicate template");
    }
  };

  const remove = async (t: Template) => {
    if (!t.backendId) return;
    try {
      await deleteTemplate.mutateAsync(t.backendId);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete template");
      return;
    }
    toast.success(`Template "${t.name}" deleted`);
  };

  const submitForApproval = async (t: Template) => {
    if (!t.backendId) return;
    try {
      await updateTemplate.mutateAsync({ id: t.backendId, input: templateToApi(t, "Pending", channel) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit template");
      return;
    }
    toast.success(`"${t.name}" submitted for WhatsApp approval`);
  };

  return (
    <div>
      <PageHeader
        title={`${channel} Templates`}
        subtitle={channel === "WhatsApp"
          ? `${items.length} templates · ${items.filter((t) => t.status === "Approved").length} approved · ${items.filter((t) => t.status === "Pending").length} pending review`
          : `${items.length} reusable SMS templates`}
        actions={
          <Button size="sm" onClick={openNew}>
            <Plus className="h-4 w-4" />
            New Template
          </Button>
        }
      />
      {templatesQuery.isLoading && (
        <p className="mb-3 text-sm text-muted-foreground">
          Loading {channel} templates from the backend…
        </p>
      )}
      {templatesQuery.isError && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          Could not load {channel} templates:{" "}
          {templatesQuery.error instanceof Error
            ? templatesQuery.error.message
            : "Please try again."}
        </p>
      )}

      <div className="mb-4 flex gap-2">
        {(["WhatsApp", "SMS"] as const).map((item) => (
          <Button key={item} size="sm" variant={channel === item ? "default" : "outline"} onClick={() => { setChannel(item); setCat("All"); }}>
            {item}
          </Button>
        ))}
      </div>

      <Stats cols={4}>
        <Stat label="Total templates" value={items.length} sub="All categories" />
        <Stat
          label={channel === "WhatsApp" ? "Approved" : "Ready to use"}
          value={items.filter((t) => t.status === "Approved").length}
          tone="green"
          sub="Ready to send"
        />
        <Stat
          label={channel === "WhatsApp" ? "Pending review" : "SMS templates"}
          value={channel === "WhatsApp" ? items.filter((t) => t.status === "Pending").length : items.length}
          tone="orange"
          sub={channel === "WhatsApp" ? "Awaiting Meta approval" : "Saved and available in campaigns"}
        />
        <Stat
          label="Rejected / Draft"
          value={items.filter((t) => t.status === "Rejected" || t.status === "Draft").length}
          tone="red"
          sub="Needs changes"
        />
      </Stats>

      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
        <SearchBox placeholder="Search templates..." value={q} onChange={setQ} />
        <div className="flex flex-wrap gap-1">
          {["All", ...CATEGORIES].map((c) => (
            <button
              key={c}
              onClick={() => setCat(c)}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                cat === c
                  ? "border-primary bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {c}
              <span
                className={`rounded-full px-1 text-[10px] ${cat === c ? "bg-primary-foreground/20" : "bg-muted"}`}
              >
                {c === "All" ? items.length : catCount(c)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {rows.length === 0 && <Empty text="No templates found for this filter" />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {rows.map((t) => {
          const vars = varsOf(t.body);
          return (
            <Card key={t.id} className="flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.language} · {t.category}
                  </p>
                </div>
                <StatusPill v={t.status} />
              </div>

              <div className="mt-3">
                <PhonePreview header={t.header} body={t.body} footer={t.footer} channel={channel} />
              </div>

              <div className="mt-3 flex flex-wrap gap-1">
                <Pill tone={catTone(t.category)}>{t.category}</Pill>
                {vars.length === 0 && <Pill tone="gray">No variables</Pill>}
                {vars.map((v) => (
                  <span
                    key={v}
                    className="inline-flex items-center rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                  >
                    {`{{${v}}}`}
                  </span>
                ))}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                <Button variant="outline" size="sm" onClick={() => openEdit(t)}>
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Button>
                <Button variant="outline" size="sm" onClick={() => duplicate(t)}>
                  <Copy className="h-3.5 w-3.5" />
                  Duplicate
                </Button>
                {channel === "WhatsApp" && t.status !== "Approved" && (
                  <Button variant="outline" size="sm" onClick={() => submitForApproval(t)}>
                    <Send className="h-3.5 w-3.5" />
                    Submit
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto text-destructive"
                  onClick={() => { if (window.confirm(`Delete template "${t.name}"?`)) remove(t); }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-3xl">
          <SheetHeader>
            <SheetTitle>
              {items.some((t) => t.id === editing?.id) ? "Edit Template" : "New Template"}
            </SheetTitle>
          </SheetHeader>
          {editing && (
            <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_300px]">
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Template name <span className="text-destructive">*</span>
                    </span>
                    <input
                      value={editing.name}
                      onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                      placeholder="e.g. winter_goa_offer"
                      className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Category
                    </span>
                    <select
                      value={editing.category}
                      onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                      className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Language
                    </span>
                    <select
                      value={editing.language}
                      onChange={(e) => setEditing({ ...editing, language: e.target.value })}
                      className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none"
                    >
                      {LANGUAGES.map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                  {channel === "WhatsApp" && <label className="block">
                    <span className="mb-1 block text-xs font-medium text-muted-foreground">
                      Status
                    </span>
                    <select
                      value={editing.status}
                      onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                      className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] outline-none"
                    >
                      {["Draft", "Pending", "Approved", "Rejected"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                  </label>}
                </div>

                {channel === "WhatsApp" && <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Header (optional)
                  </span>
                  <input
                    value={editing.header}
                    onChange={(e) => setEditing({ ...editing, header: e.target.value })}
                    placeholder="🎉 Festive Offer"
                    className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  />
                </label>}

                <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    {channel} message <span className="text-destructive">*</span> — use {"{{variables}}"}
                  </span>
                  <textarea
                    value={editing.body}
                    onChange={(e) => setEditing({ ...editing, body: e.target.value })}
                    rows={5}
                    maxLength={channel === "SMS" ? 1600 : 4000}
                    className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  />
                  {channel === "SMS" && <span className="mt-1 block text-right text-[11px] text-muted-foreground">{editing.body.length}/1600 characters</span>}
                </label>

                <div className="flex flex-wrap gap-1">
                  {["name", "destination", "amount", "dates", "price", "expiry"].map((v) => (
                    <button
                      key={v}
                      onClick={() => setEditing({ ...editing, body: `${editing.body}{{${v}}}` })}
                      className="rounded border bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                    >
                      {`{{${v}}}`}
                    </button>
                  ))}
                </div>

                {channel === "WhatsApp" && <label className="block">
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    Footer (optional)
                  </span>
                  <input
                    value={editing.footer}
                    onChange={(e) => setEditing({ ...editing, footer: e.target.value })}
                    className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
                  />
                </label>}
              </div>

              <div className="space-y-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                  <Eye className="h-3.5 w-3.5" />
                  LIVE PREVIEW
                </p>
                <PhonePreview header={channel === "WhatsApp" ? editing.header : ""} body={editing.body} footer={channel === "WhatsApp" ? editing.footer : ""} />
                <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Variables detected
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {varsOf(editing.body).length === 0 ? (
                      <span className="text-xs text-muted-foreground">None</span>
                    ) : (
                      varsOf(editing.body).map((v) => (
                        <span
                          key={v}
                          className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary"
                        >
                          {`{{${v}}}`}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          <div className="sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            {channel === "WhatsApp" && editing && editing.status !== "Approved" && (
              <Button variant="outline" onClick={saveAndSubmit}>
                <Send className="h-4 w-4" />
                Submit for approval
              </Button>
            )}
            <Button onClick={save}>Save Template</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
