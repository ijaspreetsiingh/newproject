import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { FileSpreadsheet, Mail, Send, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  Card,
  DataTable,
  FormDrawer,
  PageHeader,
  Pill,
  SearchBox,
  StatusPill,
  SrNo,
  TabBar,
  Toolbar,
  meta,
  type Col,
} from "@/components/crm/kit";
import { LEADS, type Lead } from "@/lib/crm-data";
import { recordToLead } from "@/lib/api/adapters";
import { useAllModuleRecords, useCampaigns, useCreateCampaign, useMessageTemplates, useMe, useSendCampaign } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";

export const Route = createFileRoute("/email-marketing")({
  head: () =>
    meta(
      "Email Marketing",
      "Select or upload leads and send bulk email campaigns with delivery tracking.",
    ),
  component: EmailMarketing,
});

type EmailCampaign = {
  name: string;
  recipients: number;
  sent: number;
  opened: number;
  clicked: number;
  bounced: number;
  status: string;
};

const EMAIL_CAMPAIGNS: EmailCampaign[] = [
  {
    name: "November Newsletter",
    recipients: 8420,
    sent: 8420,
    opened: 3210,
    clicked: 640,
    bounced: 118,
    status: "Completed",
  },
  {
    name: "Diwali Greetings",
    recipients: 6100,
    sent: 6100,
    opened: 2890,
    clicked: 512,
    bounced: 74,
    status: "Completed",
  },
  {
    name: "Manali Winter Offer",
    recipients: 3200,
    sent: 0,
    opened: 0,
    clicked: 0,
    bounced: 0,
    status: "Scheduled",
  },
  {
    name: "Customer Feedback Survey",
    recipients: 1500,
    sent: 1500,
    opened: 760,
    clicked: 190,
    bounced: 22,
    status: "Completed",
  },
];

const MAPPING: string[][] = [
  ["Full Name", "Name", "Tushar Mohan"],
  ["Mobile", "Phone", "+91 98123 45670"],
  ["Email", "Email", "tushar.mohan@gmail.com"],
  ["City", "Destination", "Manali"],
  ["Budget", "Budget", "45000"],
];

const EMAIL_TEMPLATES = [
  "newsletter_default",
  "offer_blast",
  "festive_greetings",
  "feedback_request",
];

function EmailMarketing() {
  const [tab, setTab] = useState("Select Leads");
  return (
    <div>
      <PageHeader
        title="Email Marketing"
        subtitle="Reach your leads with targeted email campaigns."
      />
      <TabBar tabs={["Select Leads", "Upload Excel"]} value={tab} onChange={setTab} />
      {tab === "Select Leads" && <SelectLeads />}
      {tab === "Upload Excel" && <UploadExcel />}

      <div className="mt-6">
        <h2 className="mb-3 text-sm font-semibold text-foreground">Email Campaign History</h2>
        <CampaignHistoryTable />
      </div>
    </div>
  );
}

function SelectLeads() {
  const [q, setQ] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  // Segments are built from every lead in the workspace, not the first 500.
  const leadsQuery = useAllModuleRecords("leads");
  const rows = (leadsQuery.data?.items ?? []).map(recordToLead).filter((l) =>
    (l.name + l.phone + l.email).toLowerCase().includes(q.toLowerCase()),
  );

  const cols: Col<Lead>[] = [
    {
      key: "sel",
      label: "",
      render: (l) => (
        <input
          type="checkbox"
          className="accent-primary"
          checked={selected.has(l.id)}
          onChange={() => toggle(l.id)}
        />
      ),
    },
    { key: "name", label: "Name", render: (l) => <span className="font-medium">{l.name}</span> },
    {
      key: "contact",
      label: "Contact",
      render: (l) => (
        <div>
          <p>{l.phone}</p>
          <p className="text-xs text-muted-foreground">{l.email}</p>
        </div>
      ),
    },
    { key: "source", label: "Source", render: (l) => <Pill tone="blue">{l.source}</Pill> },
    { key: "status", label: "Status", render: (l) => <StatusPill v={l.status} /> },
    {
      key: "assigned",
      label: "Assigned To",
      render: (l) => <span className="text-xs">{l.assigned}</span>,
    },
  ];

  return (
    <div>
      <Toolbar>
        <SearchBox placeholder="Search leads by name, email, phone..." value={q} onChange={setQ} />
        <Pill tone="violet">{selected.size} recipients selected</Pill>
        <ComposeEmail count={selected.size} recordIds={rows.filter((lead) => selected.has(lead.id)).flatMap((lead) => lead.recordId ? [lead.recordId] : [])} />
      </Toolbar>
      {leadsQuery.isLoading ? <p className="p-4 text-sm text-muted-foreground">Loading leads…</p> : leadsQuery.isError ? <p className="p-4 text-sm text-destructive">{leadsQuery.error instanceof Error ? leadsQuery.error.message : "Could not load leads."}</p> : <DataTable checkbox={false} cols={cols} rows={rows} total={rows.length} label="leads" />}
    </div>
  );
}

function ComposeEmail({ count, recordIds }: { count: number; recordIds: string[] }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [body, setBody] = useState("");
  const [testCopy, setTestCopy] = useState(false);
  const templatesQuery = useMessageTemplates("Email");
  const createCampaign = useCreateCampaign();
  const sendCampaign = useSendCampaign();
  const me = useMe();
  const send = () => {
    if (!subject.trim() || !body.trim()) { toast.error("Subject and email body are required."); return; }
    if (testCopy) {
      void api.post("/campaigns/test-email", { subject: subject.trim(), body }).then(() => {
        toast.success(`Test copy sent to ${me.data?.user.email ?? "your account email"}`); setOpen(false);
      }).catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Test email failed. Check the email channel setup."));
      return;
    }
    if (recordIds.length === 0) { toast.error("Select at least one lead with an email address."); return; }
    createCampaign.mutate({ name: subject.trim().slice(0, 120), channel: "email", subject: subject.trim(), body,
      audienceModule: "leads", statuses: [], recordIds }, {
      onSuccess: (campaign) => sendCampaign.mutate(campaign.id, { onSuccess: () => { toast.success("Email campaign queued"); setOpen(false); }, onError: (e) => toast.error(e instanceof Error ? e.message : "Campaign saved, but email sending failed. Check SMTP/provider setup.") }),
      onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create email campaign"),
    });
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Mail className="h-4 w-4" />
          Compose Email
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Compose Email · {count} recipient(s)</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <label className="block text-xs font-medium">Subject<input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Your December travel deals are here" className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" /></label>
          <label className="block text-xs font-medium">Template<select value={templateName} onChange={(e) => { setTemplateName(e.target.value); const tpl = templatesQuery.data?.find((t) => t.name === e.target.value); if (tpl) { setSubject(tpl.headerText || tpl.name); setBody(tpl.body); } }} className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"><option value="">Choose saved template</option>{(templatesQuery.data ?? []).map((t) => <option key={t.id}>{t.name}</option>)}{!templatesQuery.data?.length && <option value="" disabled>No saved email templates yet — create one in Email Templates</option>}</select></label>
          <label className="block text-xs font-medium">Body<textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Hi {{name}}, ..." rows={6} className="mt-1 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={testCopy} onChange={(e) => setTestCopy(e.target.checked)} className="h-4 w-4 accent-primary" />Send a test copy to myself</label>
          <div className="flex justify-end"><Button onClick={send} disabled={createCampaign.isPending || sendCampaign.isPending}>{createCampaign.isPending || sendCampaign.isPending ? "Sending…" : "Send Email"}</Button></div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function UploadExcel() {
  const [file, setFile] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ created: number; skipped: number; issues: Array<{ row: number; message: string }>; recordIds: string[] } | null>(null);
  const [mapping, setMapping] = useState<Array<{ source: string; target: string; sample: string }>>(MAPPING.map(([source, target, sample]) => ({ source: source ?? "", target: target ?? "skip", sample: sample ?? "" })));
  const [pendingFile, setPendingFile] = useState<{ filename: string; csv?: string; base64?: string } | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [testCopy, setTestCopy] = useState(false);
  const upload = async (selected: File) => {
    setBusy(true); setFile(selected.name); setResult(null);
    try {
      const isCsv = selected.name.toLowerCase().endsWith(".csv");
      const bytes = new Uint8Array(await selected.arrayBuffer());
      let binary = ""; for (let offset = 0; offset < bytes.length; offset += 0x8000) binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
      const filePayload = { filename: selected.name, ...(isCsv ? { csv: new TextDecoder().decode(bytes) } : { base64: btoa(binary) }) };
      const preview = await api.post<{ columns: Array<{ source: string; target: string; sample: string }> }>("/workspace/leads/import/preview", filePayload);
      setPendingFile(filePayload); setMapping(preview.columns); toast.success(`${selected.name} uploaded · ${preview.columns.length} columns detected; review mappings before import`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not upload Excel file"); }
    finally { setBusy(false); }
  };
  const importFile = async () => {
    if (!pendingFile) return;
    setBusy(true);
    try {
      const fieldMapping = Object.fromEntries(mapping.filter((column) => column.target !== "skip").map((column) => [column.source, column.target]));
      const response = await api.post<{ created: number; skipped: number; issues: Array<{ row: number; message: string }>; recordIds: string[] }>("/workspace/leads/import", { ...pendingFile, mapping: fieldMapping });
      setResult(response); toast.success(`${response.created} leads imported${response.skipped ? `; ${response.skipped} skipped` : ""}`);
      if (response.issues.length) toast.warning(`${response.issues.length} rows need review`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not import Excel file"); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <Card>
        <label
          className="grid w-full place-items-center rounded-xl border-2 border-dashed bg-muted/30 py-14 text-sm text-muted-foreground hover:bg-accent/40"
        >
          <Upload className="mb-2 h-7 w-7" />
          <span className="font-medium text-foreground">
            Drag & drop your Excel / CSV file here
          </span>
          <span className="mt-1 text-xs">
            or click to browse · columns auto-mapped to CRM fields
          </span>
          <input className="sr-only" type="file" accept=".csv,.xlsx,.xls" disabled={busy} onChange={(event) => { const selected = event.target.files?.[0]; if (selected) void upload(selected); event.target.value = ""; }} />
          {busy && <span className="mt-2 text-xs">{pendingFile ? "Importing validated rows…" : "Uploading and reading columns…"}</span>}
          {file && (
            <span className="mt-3 flex items-center gap-2 rounded-lg bg-success-soft px-3 py-1.5 text-xs font-semibold text-success">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              {file}
            </span>
          )}
        </label>
      </Card>

      {result && <Card title="Import Result"><p className="text-sm">{result.created} records created · {result.skipped} skipped</p>{result.issues.slice(0, 8).map((issue) => <p key={`${issue.row}-${issue.message}`} className="mt-1 text-xs text-destructive">Row {issue.row}: {issue.message}</p>)}</Card>}

      <Card title="Column Mapping Preview" actions={<Pill tone="green">{pendingFile ? "Review mappings" : "Auto-mapped"}</Pill>}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-2 font-semibold">Excel Column</th>
                <th className="py-2 pr-2 font-semibold">Mapped Field</th>
                <th className="py-2 pr-2 font-semibold">Sample Value</th>
              </tr>
            </thead>
            <tbody>
              {pendingFile && mapping.map((column, index) => (
                <tr key={column.source} className="border-b last:border-0">
                  <td className="py-2 pr-2 font-medium">{column.source}</td>
                  <td className="py-2 pr-2">{pendingFile ? <select value={column.target} onChange={(event) => setMapping((current) => current.map((item, i) => i === index ? { ...item, target: event.target.value } : item))} className="h-8 rounded border bg-card px-2 text-xs">{["skip", "name", "email", "phone", "destination", "date", "amount", "status", "owner", "branch", "source", "notes", "detail", "reference"].map((field) => <option key={field} value={field}>{field === "skip" ? "Skip column" : field[0]!.toUpperCase() + field.slice(1)}</option>)}</select> : column.target}</td>
                  <td className="py-2 pr-2 text-muted-foreground">{column.sample}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-end">
          <Button disabled={!pendingFile || busy || Boolean(result?.recordIds.length)} onClick={() => void importFile()}>
            Import Contacts
          </Button>
          <Button disabled={(!testCopy && !result?.recordIds.length) || busy} onClick={() => {
            if (!subject.trim() || !body.trim()) { toast.error("Enter a subject and email body first"); return; }
            if (!testCopy && !result?.recordIds.length) { toast.error("Import a contact file first"); return; }
            const importedCount = result?.created ?? 0;
            const request = testCopy
              ? api.post("/campaigns/test-email", { subject, body })
              : api.post<{ id: string }>("/campaigns", { name: subject.slice(0, 120), channel: "email", subject, body, audienceModule: "leads", statuses: [], recordIds: result?.recordIds ?? [] }).then((campaign) => api.post(`/campaigns/${campaign.id}/send`, {}));
            void request.then(() => toast.success(testCopy ? "Test copy sent to your account email" : `Email queued for ${importedCount} imported leads`)).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Email send failed. Check provider setup."));
          }}>
            <Send className="h-4 w-4" />
            {testCopy ? "Send Test Copy" : "Send Bulk Email"}
          </Button>
        </div>
      </Card>
      <Card title="Bulk Email Content">
        <div className="grid gap-3">
          <label className="text-xs font-medium">Subject<input value={subject} onChange={(event) => setSubject(event.target.value)} className="mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" placeholder="Your travel offers" /></label>
          <label className="text-xs font-medium">Message<textarea value={body} onChange={(event) => setBody(event.target.value)} rows={5} className="mt-1 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" placeholder="Hello {{name}}, ..." /></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={testCopy} onChange={(event) => setTestCopy(event.target.checked)} />Send a test copy to myself first</label>
          {result && <p className="text-xs text-muted-foreground">This will use the {result.recordIds.length} records imported from {file}.</p>}
        </div>
      </Card>
    </div>
  );
}

function CampaignHistoryTable() {
  const campaignsQuery = useCampaigns();
  const rows: EmailCampaign[] = (campaignsQuery.data ?? []).filter((c) => c.channel === "email").map((c) => ({
    name: c.name, recipients: c.total, sent: c.sent, opened: c.opens, clicked: c.clicks,
    bounced: c.failed, status: c.status === "sent" ? "Completed" : c.status[0]?.toUpperCase() + c.status.slice(1),
  }));
  const cols: Col<EmailCampaign>[] = [
    { key: "sr", label: "Sr No", render: SrNo },
    {
      key: "name",
      label: "Campaign",
      render: (r) => <span className="font-medium">{r.name}</span>,
    },
    { key: "recipients", label: "Recipients", render: (r) => r.recipients.toLocaleString("en-IN") },
    { key: "sent", label: "Sent", render: (r) => r.sent.toLocaleString("en-IN") },
    { key: "opened", label: "Opened", render: (r) => r.opened.toLocaleString("en-IN") },
    { key: "clicked", label: "Clicked", render: (r) => r.clicked.toLocaleString("en-IN") },
    {
      key: "bounced",
      label: "Bounced",
      render: (r) => <span className="text-destructive">{r.bounced.toLocaleString("en-IN")}</span>,
    },
    { key: "status", label: "Status", render: (r) => <StatusPill v={r.status} /> },
  ];
  if (campaignsQuery.isLoading) return <p className="text-sm text-muted-foreground">Loading campaign history…</p>;
  if (campaignsQuery.isError) return <p className="text-sm text-destructive">{campaignsQuery.error instanceof Error ? campaignsQuery.error.message : "Could not load campaign history."}</p>;
  return (
    <DataTable
      cols={cols}
      rows={rows}
      total={rows.length}
      label="campaigns"
    />
  );
}
