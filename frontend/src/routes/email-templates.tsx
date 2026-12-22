import { createFileRoute } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Copy,
  Eye,
  Mail,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import {
  Card,
  DataTablePro,
  DescriptionList,
  FilterBar,
  meta,
  NativeSelect,
  PageHeader,
  Pill,
  SearchBox,
  Stat,
  Stats,
  StatusPill,
  TabBar,
  type ProCol,
} from "@/components/crm/kit";
import { useCreateMessageTemplate, useDeleteMessageTemplate, useMessageTemplates, useUpdateMessageTemplate, type MessageTemplateDto } from "@/lib/api/hooks";
import { formatDate, numericId } from "@/lib/api/adapters";

export const Route = createFileRoute("/email-templates")({
  head: () => meta("Email Templates", "Manage reusable email templates with variables and preview."),
  component: EmailTemplates,
});

type TemplateStatus = "Active" | "Draft" | "Archived";
type TemplateCategory = "Marketing" | "Transactional" | "Follow-up" | "Notification";

type EmailTemplate = {
  id: number;
  backendId?: string;
  name: string;
  subject: string;
  body: string;
  category: TemplateCategory;
  status: TemplateStatus;
  variables: string[];
  usage: number;
  created: string;
};

function emailTemplateFromApi(template: MessageTemplateDto): EmailTemplate {
  const category: TemplateCategory = template.category === "marketing" ? "Marketing" : template.category === "follow-up" ? "Follow-up" : template.category === "reminder" || template.category === "payment" ? "Notification" : "Transactional";
  const status: TemplateStatus = template.status === "approved" ? "Active" : template.status === "archived" ? "Archived" : "Draft";
  let variables: string[] = [];
  try { variables = Array.isArray(template.variables) ? template.variables : template.variables ? JSON.parse(template.variables) as string[] : []; } catch { variables = []; }
  return { id: numericId(template.id), backendId: template.id, name: template.name, subject: template.headerText, body: template.body, category, status, variables, usage: 0, created: formatDate(typeof template["createdAt"] === "string" ? template["createdAt"] : undefined) };
}

function emailTemplateToApi(template: EmailTemplate) {
  const category = template.category === "Marketing" ? "marketing" : template.category === "Follow-up" ? "follow-up" : "utility";
  return { channel: "Email", name: template.name.trim(), body: template.body, headerText: template.subject, footerText: "", language: "en", category, status: template.status === "Active" ? "approved" : template.status === "Archived" ? "archived" : "draft", variables: template.variables };
}

const TEMPLATES: EmailTemplate[] = [
  { id: 1, name: "Quotation Follow-up", subject: "Your quotation for {{destination}} is ready", body: "Hi {{name}},\n\nPlease find attached your quotation for {{destination}}. Valid until {{validUntil}}.\n\nRegards,\ntravl.js Travels", category: "Follow-up", status: "Active", variables: ["name", "destination", "validUntil"], usage: 42, created: "2026-10-01" },
  { id: 2, name: "Payment Reminder", subject: "Payment reminder for {{invoiceNo}}", body: "Dear {{name}},\n\nThis is a reminder that invoice {{invoiceNo}} of {{amount}} is due on {{dueDate}}.\n\nThanks,\ntravl.js Travels", category: "Transactional", status: "Active", variables: ["name", "invoiceNo", "amount", "dueDate"], usage: 28, created: "2026-10-05" },
  { id: 3, name: "Welcome Email", subject: "Welcome to travl.js Travels!", body: "Hi {{name}},\n\nWelcome! We're excited to plan your next trip. Reply to this email to get started.\n\nBest,\ntravl.js Travels", category: "Marketing", status: "Active", variables: ["name"], usage: 15, created: "2026-10-10" },
  { id: 4, name: "Booking Confirmation", subject: "Your booking {{bookingId}} is confirmed", body: "Dear {{name}},\n\nYour booking for {{destination}} ({{dates}}) is confirmed. Voucher attached.\n\nSafe travels,\ntravl.js Travels", category: "Transactional", status: "Active", variables: ["name", "bookingId", "destination", "dates"], usage: 31, created: "2026-10-12" },
  { id: 5, name: "Birthday Wishes", subject: "Happy Birthday {{name}}! 🎂", body: "Dear {{name}},\n\nWishing you a wonderful birthday! As a gift, enjoy 10% off your next trip.\n\ntravl.js Travels", category: "Marketing", status: "Draft", variables: ["name"], usage: 0, created: "2026-10-20" },
  { id: 6, name: "Visa Document Checklist", subject: "Visa documents for {{destination}}", body: "Hi {{name}},\n\nFor your {{destination}} visa, please share: passport, photo, bank statement.\n\nRegards,\ntravl.js Travels", category: "Notification", status: "Active", variables: ["name", "destination"], usage: 18, created: "2026-10-25" },
];

const CATEGORIES: TemplateCategory[] = ["Marketing", "Transactional", "Follow-up", "Notification"];
const STATUSES: TemplateStatus[] = ["Active", "Draft", "Archived"];

function emptyTemplate(): EmailTemplate {
  return { id: 0, name: "", subject: "", body: "", category: "Marketing", status: "Draft", variables: [], usage: 0, created: new Date().toISOString().slice(0, 10) };
}

function EmailTemplates() {
  const templatesQuery = useMessageTemplates("Email");
  const createTemplate = useCreateMessageTemplate();
  const updateTemplate = useUpdateMessageTemplate();
  const deleteTemplate = useDeleteMessageTemplate();
  const rows = (templatesQuery.data ?? []).map(emailTemplateFromApi);
  const [tab, setTab] = useState<"Templates" | "Add Template" | "Preview">("Templates");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All categories");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [selected, setSelected] = useState<EmailTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [draft, setDraft] = useState<EmailTemplate>(emptyTemplate());
  const [editing, setEditing] = useState<EmailTemplate | null>(null);
  const [previewVars, setPreviewVars] = useState<Record<string, string>>({ name: "Tushar Mohan", destination: "Manali", validUntil: "30 Nov 2026" });

  const filtered = rows.filter((t) => {
    if (categoryFilter !== "All categories" && t.category !== categoryFilter) return false;
    if (statusFilter !== "All statuses" && t.status !== statusFilter) return false;
    if (search && !`${t.name} ${t.subject} ${t.category}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    total: rows.length,
    active: rows.filter((t) => t.status === "Active").length,
    usage: rows.reduce((s, t) => s + t.usage, 0),
    categories: new Set(rows.map((t) => t.category)).size,
  };

  const save = async () => {
    if (!draft.name.trim() || !draft.subject.trim()) { toast.error("Name and subject are required"); return; }
    const vars = (draft.body.match(/\{\{(\w+)\}\}/g) || []).map((v) => v.replace(/[{}]/g, ""));
    const final = { ...draft, variables: [...new Set(vars)] };
    try {
      if (editing?.backendId) await updateTemplate.mutateAsync({ id: editing.backendId, input: emailTemplateToApi(final) });
      else await createTemplate.mutateAsync(emailTemplateToApi(final));
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save email template"); return; }
    toast.success(`Template "${final.name}" ${editing ? "updated" : "created"}`);
    setCreating(false); setEditing(null); setDraft(emptyTemplate()); setTab("Templates");
  };

  const openCreate = () => { setEditing(null); setDraft(emptyTemplate()); setCreating(true); setTab("Add Template"); };
  const openEdit = (t: EmailTemplate) => { setEditing(t); setDraft({ ...t }); setCreating(true); setTab("Add Template"); };
  const remove = async (t: EmailTemplate) => { if (!t.backendId) return; try { await deleteTemplate.mutateAsync(t.backendId); if (selected?.id === t.id) setSelected(null); toast.success(`Template "${t.name}" deleted`); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not delete email template"); } };
  const duplicate = async (template: EmailTemplate) => {
    const copy = {
      ...template,
      id: 0,
      name: `${template.name} (Copy)`,
      status: "Draft" as const,
      usage: 0,
      created: new Date().toISOString().slice(0, 10),
    };
    delete copy.backendId;
    try {
      await createTemplate.mutateAsync(emailTemplateToApi(copy));
      toast.success(`Template "${copy.name}" created as a draft`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not duplicate email template");
    }
  };

  const renderPreview = (t: EmailTemplate) => {
    let body = t.body;
    Object.entries(previewVars).forEach(([k, v]) => { body = body.replace(new RegExp(`{{${k}}}`, "g"), v); });
    return body;
  };

  const cols: ProCol<EmailTemplate>[] = [
    { key: "name", label: "Template", render: (t) => (
      <div>
        <p className="font-medium">{t.name}</p>
        <p className="text-xs text-muted-foreground">{t.category}</p>
      </div>
    ), sortValue: (t) => t.name },
    { key: "subject", label: "Subject", render: (t) => <span className="text-sm">{t.subject}</span>, sortValue: (t) => t.subject },
    { key: "variables", label: "Variables", render: (t) => <span className="text-xs text-muted-foreground">{t.variables.join(", ") || "—"}</span> },
    { key: "usage", label: "Usage", render: (t) => <span className="text-sm">{t.usage}</span>, sortValue: (t) => t.usage, align: "right" },
    { key: "status", label: "Status", render: (t) => <StatusPill v={t.status} />, sortValue: (t) => t.status },
    { key: "actions", label: "Actions", render: (t) => (
      <div className="flex items-center gap-1">
        <Button size="sm" variant="ghost" onClick={() => { setSelected(t); setTab("Preview"); }}><Eye className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={() => openEdit(t)}><Mail className="h-3.5 w-3.5" /></Button>
        <Button size="sm" variant="ghost" onClick={() => { if (window.confirm(`Delete template "${t.name}"?`)) remove(t); }}><Trash2 className="h-3.5 w-3.5" /></Button>
      </div>
    ) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Email Templates" subtitle={`${rows.length} templates · ${stats.active} active · ${stats.usage} total sends`}
        actions={<Button size="sm" onClick={openCreate}><Plus className="h-4 w-4" />New Template</Button>} />
      {templatesQuery.isLoading && <p className="text-sm text-muted-foreground">Loading email templates from the backend…</p>}
      {templatesQuery.isError && <p role="alert" className="text-sm text-destructive">Could not load email templates: {templatesQuery.error instanceof Error ? templatesQuery.error.message : "Please try again."}</p>}

      <Stats>
        <Stat label="Total Templates" value={stats.total} sub="All" icon={<Mail className="h-5 w-5" />} tone="blue" />
        <Stat label="Active" value={stats.active} sub="Ready to send" icon={<Mail className="h-5 w-5" />} tone="green" />
        <Stat label="Total Sends" value={stats.usage} sub="All time" icon={<Mail className="h-5 w-5" />} tone="violet" />
        <Stat label="Categories" value={stats.categories} sub="Types" icon={<Mail className="h-5 w-5" />} tone="orange" />
      </Stats>

      <TabBar tabs={["Templates", "Add Template", "Preview"]} value={tab} onChange={(v) => setTab(v as typeof tab)} />

      {tab === "Templates" && (
        <>
          <FilterBar right={
            <div className="flex flex-wrap items-center gap-2">
              <NativeSelect value={categoryFilter} onChange={setCategoryFilter} options={["All categories", ...CATEGORIES]} placeholder="Category" />
              <NativeSelect value={statusFilter} onChange={setStatusFilter} options={["All statuses", ...STATUSES]} placeholder="Status" />
            </div>
          }>
            <SearchBox placeholder="Search templates…" value={search} onChange={setSearch} />
          </FilterBar>
          <DataTablePro<EmailTemplate> cols={cols} rows={filtered} getRowId={(t) => t.id} selectable={false} onRowClick={(t) => { setSelected(t); setTab("Preview"); }} label="templates" total={filtered.length} empty="No templates found." />
        </>
      )}

      {tab === "Add Template" && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title={editing ? `Edit Template — ${editing.name}` : "New Email Template"}>
            <div className="space-y-4">
              <Field label="Name *"><input className={inputCls} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. quotation_followup" /></Field>
              <Field label="Subject *"><input className={inputCls} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} placeholder="Your {{destination}} quotation" /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Category"><NativeSelect value={draft.category} onChange={(v) => setDraft({ ...draft, category: v as TemplateCategory })} options={CATEGORIES} /></Field>
                <Field label="Status"><NativeSelect value={draft.status} onChange={(v) => setDraft({ ...draft, status: v as TemplateStatus })} options={STATUSES} /></Field>
              </div>
              <Field label="Body (use {{variable}})"><textarea className={inputCls + " min-h-[180px]"} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} placeholder="Hi {{name}}, ..." /></Field>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => { setCreating(false); setEditing(null); setDraft(emptyTemplate()); setTab("Templates"); }}>Cancel</Button>
                <Button onClick={save}>{editing ? "Save Changes" : "Create Template"}</Button>
              </div>
            </div>
          </Card>
          <Card title="Variable Preview">
            <div className="space-y-3">
              <p className="text-xs text-muted-foreground">Variables are auto-detected from body text.</p>
              {Object.keys(previewVars).map((k) => (
                <Field key={k} label={k}>
                  <input className={inputCls} value={previewVars[k]} onChange={(e) => setPreviewVars({ ...previewVars, [k]: e.target.value })} />
                </Field>
              ))}
              <Button variant="outline" size="sm" onClick={() => {
                const vars = (draft.body.match(/\{\{(\w+)\}\}/g) || []).map((v) => v.replace(/[{}]/g, ""));
                const next: Record<string, string> = {};
                vars.forEach((v) => { next[v] = previewVars[v] || v; });
                setPreviewVars(next);
                toast.success("Variables updated");
              }}>Detect Variables</Button>
            </div>
          </Card>
        </div>
      )}

      {tab === "Preview" && selected && (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card title="Template Preview">
            <div className="space-y-3">
              <p className="text-sm font-semibold">{selected.subject}</p>
              <pre className="whitespace-pre-wrap rounded-lg bg-muted/40 p-3 text-sm text-muted-foreground">{renderPreview(selected)}</pre>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => openEdit(selected)}>Edit</Button>
                <Button size="sm" variant="outline" onClick={() => void duplicate(selected)}><Copy className="h-4 w-4" />Duplicate</Button>
              </div>
            </div>
          </Card>
          <Card title="Variables">
            <div className="space-y-2">
              {selected.variables.map((v) => (
                <div key={v} className="flex items-center justify-between rounded-lg border p-2">
                  <span className="font-mono text-sm">{`{{${v}}}`}</span>
                  <input className="h-8 w-40 rounded border bg-card px-2 text-sm" value={previewVars[v] || ""} onChange={(e) => setPreviewVars({ ...previewVars, [v]: e.target.value })} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "Preview" && !selected && (
        <Card><p className="text-sm text-muted-foreground">Select a template from the list to preview.</p></Card>
      )}
    </div>
  );
}

const inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}
