import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  LayoutGrid,
  Link2,
  Pencil,
  Plus,
  Send,
  Share2,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  meta,
  PageHeader,
  Pill,
  Stat,
  Stats,
  TabBar,
} from "@/components/crm/kit";
import { useCurrentOrganization, usePersistentValue, useWorkflows } from "@/lib/api/hooks";
import {
  defaultFormFields,
  embedSnippet,
  formPublicPath,
  newField,
  newForm,
  slugify,
  type FormField,
  type FormFieldType,
  type LeadForm,
} from "@/lib/forms";

export const Route = createFileRoute("/builder")({
  head: () =>
    meta(
      "Form Builder",
      "Build hosted lead-capture forms for your website, share them as a page or embed them with an iframe — every submission becomes a CRM lead.",
    ),
  component: BuilderPage,
});

const TABS = ["Forms", "Lead sources"];

const FIELD_TYPES: { type: FormFieldType; label: string }[] = [
  { type: "text", label: "Short text" },
  { type: "email", label: "Email" },
  { type: "tel", label: "Phone" },
  { type: "number", label: "Number" },
  { type: "date", label: "Date" },
  { type: "select", label: "Dropdown" },
  { type: "textarea", label: "Long text" },
];

const LEAD_SOURCES: { name: string; description: string; icon: typeof LayoutGrid; href: string; live?: "forms" }[] = [
  {
    name: "Hosted forms & iframe",
    description: "Every form you build here creates a lead with source attribution and can start an automation.",
    icon: LayoutGrid,
    href: "",
    live: "forms",
  },
  {
    name: "WhatsApp",
    description: "Messages and enquiries from the WhatsApp inbox become leads with the chat attached.",
    icon: Send,
    href: "/whatsapp/chats",
  },
  {
    name: "Facebook & Instagram ads",
    description: "Lead-ads webhooks drop enquiries straight into the pipeline with ad attribution.",
    icon: Share2,
    href: "/facebook-ads",
  },
  {
    name: "Google Ads & website chat",
    description: "Website form API keys and Google Ads lead forms post into the CRM.",
    icon: Globe,
    href: "/integrations",
  },
  {
    name: "Marketplaces",
    description: "MakeMyTrip, Booking.com, Yatra, Justdial and IndiaMART enquiries can be ingested as leads.",
    icon: Link2,
    href: "/integrations",
  },
  {
    name: "CSV import & public API",
    description: "Upload a spreadsheet or post from your own app — both land in the same Leads module.",
    icon: Code2,
    href: "/leads",
  },
];

function BuilderPage() {
  const [forms, setForms] = usePersistentValue<LeadForm[]>("/forms", "forms", []);
  const workflowsQuery = useWorkflows();
  const orgQuery = useCurrentOrganization();
  const orgSlug = String(orgQuery.data?.["slug"] ?? "");
  const companyName = String(orgQuery.data?.["name"] ?? "Your travel company");
  const [tab, setTab] = useState("Forms");
  const [editing, setEditing] = useState<LeadForm | null>(null);
  const [embed, setEmbed] = useState<LeadForm | null>(null);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const liveForms = useMemo(() => forms.filter((form) => form.published).length, [forms]);
  const totalFields = useMemo(() => forms.reduce((sum, form) => sum + form.fields.length, 0), [forms]);

  /* Which automations are scoped to each form, read from their saved graph. */
  const automationsByForm = useMemo(() => {
    const counts = new Map<string, number>();
    for (const workflow of workflowsQuery.data ?? []) {
      try {
        const graph = JSON.parse(workflow.graph) as {
          nodes?: Array<{ id?: string; kind?: string; config?: { value?: unknown } }>;
        };
        for (const node of graph.nodes ?? []) {
          if (node.id === "scope" && node.kind === "form_is" && typeof node.config?.value === "string") {
            counts.set(node.config.value, (counts.get(node.config.value) ?? 0) + 1);
          }
        }
      } catch {
        // Legacy workflow without a canvas graph — nothing to count.
      }
    }
    return counts;
  }, [workflowsQuery.data]);

  const startNew = () => {
    if (!orgSlug) {
      toast.error("Your workspace has no public slug yet. Open Settings → Company and save the company profile first.");
      return;
    }
    const form = newForm(orgSlug, companyName);
    const taken = new Set(forms.map((entry) => entry.slug));
    let slug = form.slug;
    let counter = 2;
    while (taken.has(slug)) {
      slug = `${form.slug}-${counter}`;
      counter += 1;
    }
    form.slug = slug;
    form.name = "Website enquiry form";
    setEditing(form);
  };

  const saveForm = (form: LeadForm) => {
    if (form.name.trim().length < 2) {
      toast.error("Give the form a name");
      return;
    }
    if (!form.fields.some((field) => field.mapTo === "name") || !form.fields.some((field) => field.mapTo === "email")) {
      toast.error("Keep the name and email fields — the CRM needs both for a lead");
      return;
    }
    if (!form.orgSlug) {
      toast.error("Your workspace has no public slug yet. Save the company profile in Settings first.");
      return;
    }
    const duplicate = forms.find((entry) => entry.slug === form.slug && entry.id !== form.id);
    if (duplicate) {
      toast.error("Another form already uses this link. Choose a different slug.");
      return;
    }
    const saved: LeadForm = {
      ...form,
      /* The public endpoint requires both, so the UI can never save them optional. */
      fields: form.fields.map((field) =>
        field.mapTo === "name" || field.mapTo === "email" ? { ...field, required: true } : field,
      ),
      updatedAt: new Date().toISOString(),
    };
    setForms((current) =>
      current.some((entry) => entry.id === saved.id)
        ? current.map((entry) => (entry.id === saved.id ? saved : entry))
        : [...current, saved],
    );
    setEditing(null);
    toast.success("Form saved");
  };

  const togglePublish = (form: LeadForm) => {
    if (!form.published && !form.orgSlug) {
      toast.error("Set your company slug in Settings before publishing");
      return;
    }
    setForms((current) =>
      current.map((entry) => (entry.id === form.id ? { ...entry, published: !entry.published, updatedAt: new Date().toISOString() } : entry)),
    );
    toast.success(form.published ? "Form unpublished" : "Form is live — share the link or embed it");
  };

  const duplicateForm = (form: LeadForm) => {
    const taken = new Set(forms.map((entry) => entry.slug));
    let slug = `${form.slug}-copy`;
    let counter = 2;
    while (taken.has(slug)) {
      slug = `${form.slug}-copy-${counter}`;
      counter += 1;
    }
    const copy: LeadForm = {
      ...form,
      id: `form_${Date.now()}`,
      name: `${form.name} (copy)`,
      slug,
      published: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      fields: form.fields.map((field) => ({ ...field, id: `${field.id}_${Date.now()}` })),
    };
    setForms((current) => [...current, copy]);
    toast.success("Form duplicated as a draft");
  };

  const removeForm = (form: LeadForm) => {
    if (!window.confirm(`Delete "${form.name}"? Its public link will stop working.`)) return;
    setForms((current) => current.filter((entry) => entry.id !== form.id));
    toast.success("Form deleted");
  };

  const copyText = async (text: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error("Could not copy — select the code and copy it manually");
    }
  };

  if (editing) {
    return (
      <FormEditor
        form={editing}
        onClose={() => setEditing(null)}
        onSave={saveForm}
        onEmbed={(form) => setEmbed(form)}
        origin={origin}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Form Builder"
        subtitle="Give every client a proper enquiry page — as a hosted link or an iframe on their own website. Submissions become leads and can trigger any workflow."
        actions={
          <Button size="sm" onClick={startNew}>
            <Plus className="h-4 w-4" />
            New form
          </Button>
        }
      />

      <Stats cols={4}>
        <Stat label="Forms" value={forms.length} tone="blue" sub={`${liveForms} live`} icon={<LayoutGrid className="h-4 w-4" />} />
        <Stat label="Live pages" value={liveForms} tone="green" sub="Hosted + iframe ready" icon={<Globe className="h-4 w-4" />} />
        <Stat label="Questions" value={totalFields} tone="violet" sub="Across all forms" icon={<Code2 className="h-4 w-4" />} />
        <Stat label="Lead sources" value={LEAD_SOURCES.length} tone="orange" sub="Forms, ads, WhatsApp, marketplaces" icon={<Link2 className="h-4 w-4" />} />
      </Stats>

      <TabBar tabs={TABS} value={tab} onChange={setTab} />

      {tab === "Forms" && (
        <>
          {forms.length === 0 && (
            <div className="grid gap-4 lg:grid-cols-[1.2fr_1fr]">
              <Card title="Start with a working form">
                <p className="text-sm text-muted-foreground">
                  A form has a hosted public page and an iframe snippet. The client fills it in, the lead appears in the
                  CRM with the destination, budget and notes, and your automations can greet them on WhatsApp instantly.
                </p>
                <Button size="sm" className="mt-3" onClick={startNew}>
                  <Plus className="h-4 w-4" />
                  Create your first form
                </Button>
              </Card>
              <Card title="What you get">
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li>• A branded hosted page — no website needed.</li>
                  <li>• A copy-paste iframe for any website or landing page.</li>
                  <li>• Real CRM leads with source attribution.</li>
                  <li>• Automatic replies through the workflow page.</li>
                </ul>
              </Card>
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {forms.map((form) => (
              <Card key={form.id}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold" title={form.name}>{form.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">/{form.orgSlug}/{form.slug}</p>
                  </div>
                  <Switch checked={form.published} onCheckedChange={() => togglePublish(form)} />
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">{form.description || form.title}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Pill tone={form.published ? "green" : "gray"}>{form.published ? "Live" : "Draft"}</Pill>
                  <Pill tone="blue">{form.fields.length} questions</Pill>
                  <Pill tone="violet">{form.fields.filter((field) => field.required).length} required</Pill>
                  {automationsByForm.get(form.id) ? (
                    <Pill tone="green">{automationsByForm.get(form.id)} automation{automationsByForm.get(form.id) === 1 ? "" : "s"}</Pill>
                  ) : null}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      if (!form.published) {
                        toast.error("Publish the form first, then open the live page");
                        return;
                      }
                      window.open(formPublicPath(form), "_blank", "noopener,noreferrer");
                    }}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setEmbed(form)}>
                    <Code2 className="h-3.5 w-3.5" />
                    Embed
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setEditing(form)}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void copyText(`${origin}${formPublicPath(form)}`, "Public form link copied")}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy link
                  </Button>
                </div>

                <div className="mt-2 flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => duplicateForm(form)}>
                    <Copy className="h-3.5 w-3.5" />
                    Duplicate
                  </Button>
                  <Button variant="ghost" size="sm" className="ml-auto text-destructive" onClick={() => removeForm(form)}>
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}

      {tab === "Lead sources" && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {LEAD_SOURCES.map((source) => {
            const Icon = source.icon;
            const live = source.live === "forms" ? liveForms > 0 : false;
            return (
              <Card key={source.name}>
                <div className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-info-soft text-primary">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{source.name}</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{source.description}</p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between">
                  <Pill tone={live ? "green" : "gray"}>{live ? "Live" : "Configure"}</Pill>
                  {source.href ? (
                    <a href={source.href} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
                      Open
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  ) : (
                    <button className="text-xs font-medium text-primary hover:underline" onClick={startNew}>
                      Create a form
                    </button>
                  )}
                </div>
              </Card>
            );
          })}
          <Card title="Not sure where a lead came from?">
            <p className="text-sm text-muted-foreground">
              Every submission stores its source and campaign fields. Leads from forms, ads and imports all appear in the
              same pipeline, filterable by source, so attribution never gets lost.
            </p>
            <a href="/leads" className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
              Open leads
              <ExternalLink className="h-3 w-3" />
            </a>
          </Card>
        </div>
      )}

      <Dialog open={Boolean(embed)} onOpenChange={(open) => !open && setEmbed(null)}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Embed “{embed?.name}”</DialogTitle>
          </DialogHeader>
          {embed && (
            <div className="space-y-3">
              {!embed.published && (
                <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning">
                  This form is still a draft. Publish it before adding it to a live website.
                </p>
              )}
              <div>
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Public link</p>
                <div className="flex gap-2">
                  <input
                    readOnly
                    value={`${origin}${formPublicPath(embed)}`}
                    className="h-9 min-w-0 flex-1 rounded-[10px] border border-input bg-muted/30 px-3 text-xs"
                  />
                  <Button variant="outline" size="sm" onClick={() => void copyText(`${origin}${formPublicPath(embed)}`, "Link copied")}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div>
                <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Iframe embed code</p>
                <textarea
                  readOnly
                  rows={7}
                  value={embedSnippet(embed, origin || "https://your-crm-domain")}
                  className="w-full rounded-[10px] border border-input bg-muted/30 px-3 py-2 font-mono text-[11px]"
                />
                <Button
                  size="sm"
                  className="mt-2 w-full"
                  onClick={() => void copyText(embedSnippet(embed, origin || "https://your-crm-domain"), "Embed code copied — paste it into any website")}
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy embed code
                </Button>
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                Paste this where the client wants the form on their site. The iframe is responsive, needs no script, and
                posts the enquiry straight into your CRM.
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Editor                                                              */
/* ------------------------------------------------------------------ */

function FormEditor({
  form,
  onClose,
  onSave,
  onEmbed,
  origin,
}: {
  form: LeadForm;
  onClose: () => void;
  onSave: (form: LeadForm) => void;
  onEmbed: (form: LeadForm) => void;
  origin: string;
}) {
  const [draft, setDraft] = useState<LeadForm>(form);

  const patch = (changes: Partial<LeadForm>) => setDraft((current) => ({ ...current, ...changes }));

  const updateField = (id: string, changes: Partial<FormField>) =>
    setDraft((current) => ({
      ...current,
      fields: current.fields.map((field) => (field.id === id ? { ...field, ...changes } : field)),
    }));

  const moveField = (id: string, direction: -1 | 1) =>
    setDraft((current) => {
      const index = current.fields.findIndex((field) => field.id === id);
      const target = index + direction;
      if (index < 0 || target < 0 || target >= current.fields.length) return current;
      const fields = [...current.fields];
      const a = fields[index];
      const b = fields[target];
      if (!a || !b) return current;
      fields[index] = b;
      fields[target] = a;
      return { ...current, fields };
    });

  const removeField = (field: FormField) => {
    if (field.mapTo === "name" || field.mapTo === "email") {
      toast.error("Name and email are required for every lead");
      return;
    }
    setDraft((current) => ({ ...current, fields: current.fields.filter((entry) => entry.id !== field.id) }));
  };

  const addField = (type: FormFieldType) => {
    const label = FIELD_TYPES.find((entry) => entry.type === type)?.label ?? "New question";
    setDraft((current) => ({
      ...current,
      fields: [
        ...current.fields,
        newField({
          label: `${label} question`,
          type,
          ...(type === "select" ? { options: ["Option 1", "Option 2"] } : {}),
        }),
      ],
    }));
  };

  const resetFields = () => setDraft((current) => ({ ...current, fields: defaultFormFields() }));

  return (
    <div>
      <PageHeader
        title={form.name === "New enquiry form" ? "New form" : `Edit — ${form.name}`}
        subtitle="Edit the questions on the left and watch the hosted page update on the right. Save to publish a new version."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={onClose}>
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>
            <Button variant="outline" size="sm" onClick={() => onEmbed(draft)}>
              <Code2 className="h-4 w-4" />
              Embed code
            </Button>
            <Button size="sm" onClick={() => onSave(draft)}>
              <Check className="h-4 w-4" />
              Save form
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <div className="space-y-4">
          <Card title="Form details">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Form name (internal)</span>
                <input
                  value={draft.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Public link slug</span>
                <input
                  value={draft.slug}
                  onChange={(event) => patch({ slug: slugify(event.target.value) })}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Page heading</span>
                <input
                  value={draft.title}
                  onChange={(event) => patch({ title: event.target.value })}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Intro text</span>
                <textarea
                  rows={2}
                  value={draft.description}
                  onChange={(event) => patch({ description: event.target.value })}
                  className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Submit button</span>
                <input
                  value={draft.submitLabel}
                  onChange={(event) => patch({ submitLabel: event.target.value })}
                  className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Accent colour</span>
                <div className="flex h-9 items-center gap-2 rounded-[10px] border border-input bg-card px-2">
                  <input
                    type="color"
                    value={draft.accent}
                    onChange={(event) => patch({ accent: event.target.value })}
                    className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent"
                  />
                  <span className="text-xs text-muted-foreground">{draft.accent}</span>
                </div>
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-[11px] font-medium text-muted-foreground">Thank-you message</span>
                <textarea
                  rows={2}
                  value={draft.successMessage}
                  onChange={(event) => patch({ successMessage: event.target.value })}
                  className="w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-primary/15"
                />
              </label>
            </div>
          </Card>

          <Card
            title="Questions"
            actions={
              <div className="flex flex-wrap items-center gap-1">
                <Button variant="outline" size="sm" onClick={resetFields}>
                  Reset
                </Button>
                <Button variant="outline" size="sm" onClick={() => addField("text")}>
                  <Plus className="h-3.5 w-3.5" />
                  Add question
                </Button>
              </div>
            }
          >
            <div className="space-y-2">
              {draft.fields.map((field, index) => (
                <div key={field.id} className="rounded-[12px] border border-border/70 p-2.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                      {index + 1}
                    </span>
                    <input
                      value={field.label}
                      onChange={(event) => updateField(field.id, { label: event.target.value })}
                      className="h-8 min-w-0 flex-1 rounded-[8px] border border-input bg-card px-2 text-xs outline-none focus:border-primary"
                    />
                    <select
                      value={field.type}
                      onChange={(event) => updateField(field.id, { type: event.target.value as FormFieldType })}
                      className="h-8 rounded-[8px] border border-input bg-card px-1.5 text-[11px] outline-none"
                    >
                      {FIELD_TYPES.map((entry) => (
                        <option key={entry.type} value={entry.type}>{entry.label}</option>
                      ))}
                    </select>
                    <label className="flex items-center gap-1 text-[10px] text-muted-foreground" title={field.mapTo === "name" || field.mapTo === "email" ? "Name and email are always required for a lead" : "Required question"}>
                      <input
                        type="checkbox"
                        checked={field.mapTo === "name" || field.mapTo === "email" ? true : field.required}
                        disabled={field.mapTo === "name" || field.mapTo === "email"}
                        onChange={(event) => updateField(field.id, { required: event.target.checked })}
                        className="h-3.5 w-3.5 accent-primary"
                      />
                      Req
                    </label>
                    <button
                      onClick={() => moveField(field.id, -1)}
                      disabled={index === 0}
                      className="grid h-6 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => moveField(field.id, 1)}
                      disabled={index === draft.fields.length - 1}
                      className="grid h-6 w-6 place-items-center rounded border text-muted-foreground hover:bg-accent disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => removeField(field)}
                      className="grid h-6 w-6 place-items-center rounded border text-destructive hover:bg-accent"
                      title="Remove question"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 pl-7">
                    <input
                      value={field.placeholder ?? ""}
                      onChange={(event) => updateField(field.id, { placeholder: event.target.value })}
                      placeholder="Placeholder / helper text"
                      className="h-7 min-w-[160px] flex-1 rounded-[8px] border border-input bg-card px-2 text-[11px] outline-none focus:border-primary"
                    />
                    <span className="text-[10px] text-muted-foreground">
                      {field.mapTo === "custom" ? "Saved to lead notes" : `Maps to lead ${field.mapTo}`}
                    </span>
                  </div>
                  {field.type === "select" && (
                    <input
                      value={(field.options ?? []).join(", ")}
                      onChange={(event) => updateField(field.id, { options: event.target.value.split(",").map((option) => option.trim()).filter(Boolean) })}
                      placeholder="Option 1, Option 2"
                      className="mt-1.5 ml-7 h-7 w-[calc(100%-1.75rem)] rounded-[8px] border border-input bg-card px-2 text-[11px] outline-none focus:border-primary"
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {FIELD_TYPES.map((entry) => (
                <Button key={entry.type} variant="outline" size="sm" onClick={() => addField(entry.type)}>
                  <Plus className="h-3 w-3" />
                  {entry.label}
                </Button>
              ))}
            </div>
          </Card>
        </div>

        <div>
          <div className="sticky top-[68px]">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-foreground">Live preview</p>
              <span className="text-[11px] text-muted-foreground">Updates as you type</span>
            </div>
            <PublicFormPreview form={draft} />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (!origin) return;
                  window.open(formPublicPath(draft), "_blank", "noopener,noreferrer");
                }}
                disabled={!draft.published}
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open live page
              </Button>
              {!draft.published && <span className="text-[11px] text-muted-foreground">Publish from the Forms tab to open the live page.</span>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Local preview: the same markup the hosted page renders, without a network round trip. */
function PublicFormPreview({ form }: { form: LeadForm }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_10px_30px_-18px_rgba(0,0,0,0.35)]">
      <div className="px-6 py-7 text-white" style={{ background: `linear-gradient(135deg, ${form.accent}, #0f172a)` }}>
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15">
            <Send className="h-4 w-4" />
          </span>
          <span className="text-[12px] font-semibold uppercase tracking-[0.18em] text-white/80">{form.companyName || "Travel desk"}</span>
        </div>
        <h2 className="mt-4 text-[26px] font-semibold leading-tight tracking-[-0.02em]">{form.title}</h2>
        {form.description && <p className="mt-2 text-[13px] leading-relaxed text-white/80">{form.description}</p>}
      </div>
      <div className="space-y-3 px-6 py-5">
        {form.fields.map((field) => (
          <div key={field.id}>
            <p className="mb-1 text-[12px] font-medium text-foreground">
              {field.label}
              {field.required && <span className="ml-0.5 text-destructive">*</span>}
            </p>
            {field.type === "textarea" ? (
              <div className="h-16 rounded-[10px] border border-input bg-muted/20" />
            ) : field.type === "select" ? (
              <div className="flex h-9 items-center justify-between rounded-[10px] border border-input bg-card px-3 text-[12px] text-muted-foreground">
                {field.options?.[0] ?? "Select an option"}
                <span className="text-[10px]">▾</span>
              </div>
            ) : (
              <div className="flex h-9 items-center rounded-[10px] border border-input bg-card px-3 text-[12px] text-muted-foreground">
                {field.placeholder || field.label}
              </div>
            )}
          </div>
        ))}
        <button
          type="button"
          className="mt-1 h-10 w-full rounded-[10px] text-sm font-semibold text-white"
          style={{ background: form.accent }}
        >
          {form.submitLabel || "Send my enquiry"}
        </button>
        <p className="text-center text-[10px] text-muted-foreground">
          We reply within one working day. Your details are only used to plan your trip.
        </p>
      </div>
    </div>
  );
}

