import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, HardDrive, CalendarDays, Users, Server, Send, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, FormDrawer, PageHeader, Pill, meta, type Section } from "@/components/crm/kit";
import { useMe, useTools } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";

export const Route = createFileRoute("/tools")({
  head: () =>
    meta("Tools", "Connect Google Workspace, Microsoft 365 and custom SMTP email accounts."),
  component: Tools,
});

type Tool = { name: string; desc: string; icon: LucideIcon; color: string };

const GOOGLE: Tool[] = [
  {
    name: "Gmail",
    desc: "Send and receive client emails from the CRM inbox.",
    icon: Mail,
    color: "#EA4335",
  },
  {
    name: "Drive",
    desc: "Attach and sync itineraries, vouchers and documents.",
    icon: HardDrive,
    color: "#0F9D58",
  },
  {
    name: "Calendar",
    desc: "Sync follow ups, meetings and travel dates.",
    icon: CalendarDays,
    color: "#4285F4",
  },
];

const MICROSOFT: Tool[] = [
  {
    name: "Outlook",
    desc: "Two-way email sync with your Outlook mailbox.",
    icon: Mail,
    color: "#0078D4",
  },
  {
    name: "Teams",
    desc: "Share quotations and chat with your sales team.",
    icon: Users,
    color: "#6264A7",
  },
];

const smtpForm: Section[] = [
  {
    title: "SMTP Server",
    fields: [
      { label: "SMTP Host", placeholder: "smtp.your-provider.com" },
      { label: "Port", type: "number", value: "587" },
      { label: "Username", placeholder: "mailbox@your-domain.com" },
      { label: "Password", placeholder: "••••••••••••" },
      { label: "From Address", placeholder: "notifications@your-domain.com" },
      { label: "Encryption", type: "select", options: ["TLS", "SSL", "None"] },
    ],
  },
];

function Tools() {
  const toolsQuery = useTools();
  const meQuery = useMe();
  const tools = (Array.isArray(toolsQuery.data) ? toolsQuery.data : []) as Array<{ provider: string; name: string; description: string; status: string; connected: boolean; accountEmail: string; settings?: Record<string, unknown> }>;
  const [busy, setBusy] = useState("");
  const connection = (provider: string) => tools.find((tool) => tool.provider === provider);
  const status = (provider: string) => connection(provider)?.status ?? "Not connected";
  const customConnected = connection("smtp")?.connected ?? false;
  const connectedCount = tools.filter((tool) => tool.connected).length;
  const totalCount = GOOGLE.length + MICROSOFT.length + 1;

  const toggle = async (provider: string) => {
    setBusy(provider);
    try {
      if (status(provider) !== "Not connected") {
        await api.delete(`/tools/${provider}`);
        toast.success(`${provider} account details removed`);
      } else {
        await api.post(`/tools/${provider}/connect`, {});
        toast.info(`${provider} setup saved. OAuth verification is still required before CRM sync works.`);
      }
      await toolsQuery.refetch();
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setBusy(""); }
  };
  const testConnection = async (provider: string) => {
    setBusy(provider);
    try {
      const result = await api.post<{ ok: boolean; message: string }>(`/tools/${provider}/test`, {});
      (result.ok ? toast.success : toast.error)(result.message);
      await toolsQuery.refetch();
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setBusy(""); }
  };
  const sendSmtpTest = async () => {
    const address = meQuery.data?.user.email;
    if (!address) { toast.error("Your account email is not available for the test message"); return; }
    setBusy("smtp");
    try {
      const result = await api.post<{ status?: string; queued?: boolean }>("/channels/email/test", { to: address });
      if (result.queued || result.status === "queued") toast.info(`Test email queued for ${address}; delivery is not yet confirmed.`);
      else toast.success(`Test email sent to ${address}`);
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setBusy(""); }
  };
  const saveSmtp = async (values: Record<string, string>) => {
    setBusy("smtp");
    try {
      await api.put("/channels/email", { host: values["SMTP Host"], port: Number(values["Port"] || 587), user: values["Username"], pass: values["Password"] || undefined, from: values["From Address"] || values["Username"], secure: values["Encryption"] === "SSL" });
      toast.success("SMTP settings saved to the workspace");
      await toolsQuery.refetch();
    } catch (error) { toast.error(errorMessage(error)); }
    finally { setBusy(""); }
  };
  const disconnectSmtp = async () => {
    setBusy("smtp");
    try { await api.delete("/channels/email"); await toolsQuery.refetch(); toast.success("SMTP account disconnected"); }
    catch (error) { toast.error(errorMessage(error)); }
    finally { setBusy(""); }
  };

  return (
    <div>
      <PageHeader title="Tools" subtitle="Manage connected productivity and email tools." />
      {toolsQuery.isLoading && <p className="mb-4 text-sm text-muted-foreground">Loading integration status from your workspace…</p>}
      {toolsQuery.isError && <p role="alert" className="mb-4 text-sm text-destructive">Could not load integration status: {errorMessage(toolsQuery.error)}</p>}

      <Card title="Connected Accounts" className="mb-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryTile
            label="Google Workspace"
            value={`${["gmail", "google-drive", "google-calendar"].filter((provider) => connection(provider)?.connected).length}/${GOOGLE.length}`}
            connected={["gmail", "google-drive", "google-calendar"].some((provider) => connection(provider)?.connected)}
          />
          <SummaryTile
            label="Microsoft 365"
            value={`${["outlook", "teams"].filter((provider) => connection(provider)?.connected).length}/${MICROSOFT.length}`}
            connected={["outlook", "teams"].some((provider) => connection(provider)?.connected)}
          />
          <SummaryTile
            label="Custom Email"
            value={customConnected ? "Connected" : "Not connected"}
            connected={customConnected}
          />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {connectedCount} of {totalCount} tools connected.
        </p>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Google Workspace Tools">
          <div className="space-y-2">
            {GOOGLE.map((t) => (
            <ToolRow
                key={t.name}
                tool={t}
                status={status(t.name === "Drive" ? "google-drive" : t.name === "Calendar" ? "google-calendar" : "gmail")}
                busy={busy !== ""}
                onToggle={() => void toggle(t.name === "Drive" ? "google-drive" : t.name === "Calendar" ? "google-calendar" : "gmail")}
                onTest={() => void testConnection(t.name === "Drive" ? "google-drive" : t.name === "Calendar" ? "google-calendar" : "gmail")}
              />
            ))}
          </div>
        </Card>

        <Card title="Microsoft Toolkit">
          <div className="space-y-2">
            {MICROSOFT.map((t) => (
              <ToolRow
                key={t.name}
                tool={t}
                status={status(t.name === "Outlook" ? "outlook" : "teams")}
                busy={busy !== ""}
                onToggle={() => void toggle(t.name === "Outlook" ? "outlook" : "teams")}
                onTest={() => void testConnection(t.name === "Outlook" ? "outlook" : "teams")}
              />
            ))}
          </div>
        </Card>

        <Card title="Custom Email Connection" className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-violet-soft text-violet">
              <Server className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-foreground">SMTP Mail Server</p>
              <p className="text-xs text-muted-foreground">
                Send invoices, vouchers and follow-up emails from your own domain.
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                <strong>Gmail:</strong> host <code>smtp.gmail.com</code>, port <code>587</code>, encryption <code>TLS</code>,
                username your Gmail address, password an <strong>App Password</strong> (Google Account → Security → 2-Step
                Verification → App passwords). Outlook: host <code>smtp.office365.com</code>, port <code>587</code>.
              </p>
            </div>
            <Pill tone={customConnected ? "green" : "gray"}>
              {customConnected ? "Connected" : "Disconnected"}
            </Pill>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant={customConnected ? "outline" : "default"}
              disabled={busy !== ""}
              onClick={() => void disconnectSmtp()}
            >
              {customConnected ? "Disconnect" : "Not configured"}
            </Button>
            <FormDrawer
              title="SMTP Settings"
              sections={smtpForm}
              onSubmit={(values) => void saveSmtp(values)}
              trigger={
                <Button size="sm" variant="outline">
                  Configure SMTP
                </Button>
              }
            />
            <Button
              size="sm"
              variant="outline"
              disabled={busy !== "" || !customConnected}
              onClick={() => void sendSmtpTest()}
            >
              <Send className="h-3.5 w-3.5" />
              Send Test Email
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

function SummaryTile({
  label,
  value,
  connected,
}: {
  label: string;
  value: string;
  connected: boolean;
}) {
  return (
    <div className="rounded-[14px] border border-border/70 bg-muted/25 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-lg font-bold text-foreground">{value}</p>
      <Pill tone={connected ? "green" : "gray"}>{connected ? "Active" : "Inactive"}</Pill>
    </div>
  );
}

function ToolRow({
  tool,
  status,
  busy,
  onToggle,
  onTest,
}: {
  tool: Tool;
  status: string;
  busy: boolean;
  onToggle: () => void;
  onTest: () => void;
}) {
  const connected = status === "Connected";
  const Icon = tool.icon;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
      <div
        className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white"
        style={{ backgroundColor: tool.color }}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground">{tool.name}</p>
        <p className="text-xs text-muted-foreground">{tool.desc}</p>
      </div>
      <Pill tone={connected ? "green" : status === "Pending verification" ? "orange" : "gray"}>{status}</Pill>
      <Button size="sm" variant="outline" disabled={busy || !connected} onClick={onTest}>Test</Button>
      <Button size="sm" variant={connected ? "outline" : "default"} disabled={busy} onClick={onToggle}>
        {status === "Not connected" ? "Set up" : connected ? "Disconnect" : "Remove"}
      </Button>
    </div>
  );
}
