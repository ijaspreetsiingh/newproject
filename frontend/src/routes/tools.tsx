import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Mail,
  HardDrive,
  CalendarDays,
  Users,
  Server,
  Send,
  ExternalLink,
  KeyRound,
  CheckCircle2,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, FormDrawer, PageHeader, Pill, meta, type Section } from "@/components/crm/kit";
import { useMe, useTools } from "@/lib/api/hooks";
import { api } from "@/lib/api/client";
import { errorMessage } from "@/lib/api/auth";

export const Route = createFileRoute("/tools")({
  component: Tools,
  head: () =>
    meta("Tools", "Connect Google Workspace, Microsoft 365 and custom SMTP email accounts."),
});

type Tool = {
  name: string;
  desc: string;
  icon: LucideIcon;
  color: string;
  /**
   * False when the CRM does not use this scope yet. The OAuth sign-in is real,
   * but claiming the capability is "active" would over-sell it — Gmail/Outlook
   * send mail today; Drive, Calendar and Teams are not wired to any CRM action.
   */
  available?: boolean;
};

const GOOGLE: Tool[] = [
  { name: "Gmail", desc: "Send client emails directly from the CRM inbox.", icon: Mail, color: "#EA4335", available: true },
  { name: "Drive", desc: "Attach and sync itineraries, vouchers and documents.", icon: HardDrive, color: "#0F9D58", available: false },
  { name: "Calendar", desc: "Sync follow-ups, meetings and travel dates.", icon: CalendarDays, color: "#4285F4", available: false },
];

const MICROSOFT: Tool[] = [
  { name: "Outlook", desc: "Two-way email sync with your Outlook mailbox.", icon: Mail, color: "#0078D4", available: true },
  { name: "Teams", desc: "Share quotations and chat with your sales team.", icon: Users, color: "#6264A7", available: false },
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

/** Returns the credential form sections for a provider. */
function credentialSections(provider: "google" | "microsoft"): Section[] {
  const isGoogle = provider === "google";
  const consoleUrl = isGoogle
    ? "https://console.cloud.google.com/apis/credentials"
    : "https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps";
  const redirectUri = `${window.location.origin.replace("5173", "4000")}/api/v1/oauth/${provider}/callback`;

  return [
    {
      title: isGoogle ? "Google OAuth App Credentials" : "Microsoft Azure App Credentials",
      fields: [
        { label: "Client ID", placeholder: isGoogle ? "1234567890-abc...apps.googleusercontent.com" : "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx" },
        { label: "Client Secret", placeholder: "••••••••••••••••••••" },
      ],
    },
    {
      title: "Setup instructions",
      fields: [
        {
          label: "Step 1",
          value: isGoogle
            ? `Open Google Cloud Console → APIs & Services → Credentials → Create OAuth 2.0 Client ID → Application type: Web application`
            : `Open Azure portal → App registrations → New registration → Supported account types: Any Azure AD directory`,
          type: "textarea",
        },
        {
          label: "Step 2 — Authorised redirect URI",
          value: redirectUri,
          type: "textarea",
        },
        {
          label: isGoogle ? "Step 3 — Enable APIs" : "Step 3 — API permissions",
          value: isGoogle
            ? `In Google Cloud Console → APIs & Services → Library, enable: Gmail API, Google Calendar API, Google Drive API`
            : `In Azure portal → API permissions → Add: Mail.Send, Calendars.ReadWrite, Files.ReadWrite (all Delegated, Microsoft Graph)`,
          type: "textarea",
        },
        {
          label: "Console URL",
          value: consoleUrl,
          type: "textarea",
        },
      ],
    },
  ];
}

type OAuthStatus = {
  configured: boolean;
  connected: boolean;
  hasCredentials: boolean;
  email?: string;
  expiresAt?: number;
};

function Tools() {
  const toolsQuery = useTools();
  const meQuery = useMe();

  const oauthQuery = useQuery({
    queryKey: ["oauth", "status"],
    queryFn: () =>
      api.get<Record<string, OAuthStatus>>("/oauth/status"),
    staleTime: 30_000,
  });
  const oauthStatus = oauthQuery.data;

  // Handle OAuth callback result (oauth=success/error in URL params).
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const result = params.get("oauth");
    const provider = params.get("provider");
    const reason = params.get("reason");
    if (result === "success" && provider) {
      toast.success(`${provider === "google" ? "Google" : "Microsoft"} account connected successfully.`);
      void oauthQuery.refetch();
      window.history.replaceState({}, "", "/tools");
    } else if (result === "error" && provider) {
      toast.error(`${provider} connect failed: ${reason ?? "unknown error"}`);
      window.history.replaceState({}, "", "/tools");
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tools = (Array.isArray(toolsQuery.data) ? toolsQuery.data : []) as Array<{
    provider: string;
    name: string;
    description: string;
    status: string;
    connected: boolean;
    accountEmail: string;
    settings?: Record<string, unknown>;
  }>;

  const [busy, setBusy] = useState("");

  const connection = (provider: string) => tools.find((t) => t.provider === provider);
  const oauthProviderFor = (provider: string): "google" | "microsoft" | null => {
    if (["gmail", "google-drive", "google-calendar"].includes(provider)) return "google";
    if (["outlook", "teams"].includes(provider)) return "microsoft";
    return null;
  };
  const oauthConnected = (provider: string) => {
    const op = oauthProviderFor(provider);
    return op ? (oauthStatus?.[op]?.connected ?? false) : false;
  };
  const oauthEmail = (provider: string) => {
    const op = oauthProviderFor(provider);
    return op ? (oauthStatus?.[op]?.email ?? "") : "";
  };
  const toolStatus = (provider: string) => {
    const op = oauthProviderFor(provider);
    if (op) return oauthConnected(provider) ? "Connected" : "Not connected";
    return connection(provider)?.status ?? "Not connected";
  };

  const customConnected = connection("smtp")?.connected ?? false;
  // Only scopes the CRM actually uses count towards "connected" — a real
  // Google sign-in does not make Drive or Calendar active.
  const googleTools = GOOGLE.filter((t) => t.available !== false);
  const microsoftTools = MICROSOFT.filter((t) => t.available !== false);
  const googleConnected = (oauthStatus?.["google"]?.connected ?? false) ? googleTools.length : 0;
  const microsoftConnected = (oauthStatus?.["microsoft"]?.connected ?? false) ? microsoftTools.length : 0;
  const connectedCount = googleConnected + microsoftConnected + (customConnected ? 1 : 0);
  const totalCount = googleTools.length + microsoftTools.length + 1;

  /** Save credentials and immediately open the OAuth consent screen. */
  const saveAndConnect = async (provider: "google" | "microsoft", values: Record<string, string>) => {
    setBusy(provider);
    try {
      const result = await api.put<{ saved: boolean; url: string }>(
        `/oauth/${provider}/credentials`,
        { clientId: values["Client ID"] ?? "", clientSecret: values["Client Secret"] ?? "" },
      );
      toast.success("Credentials saved. Opening Google sign-in…");
      // Small delay so the toast is visible before the redirect.
      setTimeout(() => { window.location.href = result.url; }, 800);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  /** Just start the OAuth flow (credentials already saved). */
  const startOAuth = async (provider: "google" | "microsoft") => {
    setBusy(provider);
    try {
      const result = await api.get<{ url: string | null; configured: boolean; message?: string }>(
        `/oauth/${provider}/start`,
      );
      if (result.url) {
        window.location.href = result.url;
      } else {
        toast.message(result.message ?? "Credentials not saved yet. Use 'Set up' first.");
      }
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const disconnectOAuth = async (provider: "google" | "microsoft") => {
    setBusy(provider);
    try {
      await api.delete(`/oauth/${provider}`);
      await oauthQuery.refetch();
      toast.success(`${provider === "google" ? "Google" : "Microsoft"} account disconnected.`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const removeCredentials = async (provider: "google" | "microsoft") => {
    setBusy(provider);
    try {
      await api.delete(`/oauth/${provider}/credentials`);
      await oauthQuery.refetch();
      toast.success("OAuth app credentials removed.");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const toggle = async (provider: string) => {
    const op = oauthProviderFor(provider);
    if (!op) {
      setBusy(provider);
      try {
        if (toolStatus(provider) !== "Not connected") {
          await api.delete(`/tools/${provider}`);
          toast.success(`${provider} account details removed`);
        } else {
          await api.post(`/tools/${provider}/connect`, {});
          toast.info(`${provider} setup saved.`);
        }
        await toolsQuery.refetch();
      } catch (err) {
        toast.error(errorMessage(err));
      } finally {
        setBusy("");
      }
    }
  };

  const testConnection = async (provider: string) => {
    setBusy(provider);
    try {
      const result = await api.post<{ ok: boolean; message: string }>(`/tools/${provider}/test`, {});
      (result.ok ? toast.success : toast.error)(result.message);
      await toolsQuery.refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const sendSmtpTest = async () => {
    const address = meQuery.data?.user.email;
    if (!address) { toast.error("Your account email is not available for the test message"); return; }
    setBusy("smtp");
    try {
      const result = await api.post<{ status?: string; queued?: boolean }>("/channels/email/test", { to: address });
      if (result.queued || result.status === "queued")
        toast.info(`Test email queued for ${address}; delivery is not yet confirmed.`);
      else toast.success(`Test email sent to ${address}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const saveSmtp = async (values: Record<string, string>) => {
    setBusy("smtp");
    try {
      await api.put("/channels/email", {
        host: values["SMTP Host"],
        port: Number(values["Port"] || 587),
        user: values["Username"],
        pass: values["Password"] || undefined,
        from: values["From Address"] || values["Username"],
        secure: values["Encryption"] === "SSL",
      });
      toast.success("SMTP settings saved to the workspace");
      await toolsQuery.refetch();
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  const disconnectSmtp = async () => {
    setBusy("smtp");
    try {
      await api.delete("/channels/email");
      await toolsQuery.refetch();
      toast.success("SMTP account disconnected");
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy("");
    }
  };

  return (
    <div>
      <PageHeader
        title="Tools"
        subtitle="Connect your email, calendar and productivity accounts. Each company sets up their own credentials — no shared platform keys needed."
      />

      {toolsQuery.isLoading && (
        <p className="mb-4 text-sm text-muted-foreground">Loading integration status…</p>
      )}
      {toolsQuery.isError && (
        <p role="alert" className="mb-4 text-sm text-destructive">
          Could not load integration status: {errorMessage(toolsQuery.error)}
        </p>
      )}

      <Card title="Connected Accounts" className="mb-5">
        <div className="grid gap-3 sm:grid-cols-3">
          <SummaryTile
            label="Google Workspace"
            value={`${googleConnected}/${googleTools.length}`}
            connected={oauthStatus?.["google"]?.connected ?? false}
          />
          <SummaryTile
            label="Microsoft 365"
            value={`${microsoftConnected}/${microsoftTools.length}`}
            connected={oauthStatus?.["microsoft"]?.connected ?? false}
          />
          <SummaryTile
            label="Custom Email (SMTP)"
            value={customConnected ? "Connected" : "Not connected"}
            connected={customConnected}
          />
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {connectedCount} of {totalCount} tools connected.
        </p>
      </Card>

      {/* ── Google + Microsoft OAuth panels ── */}
      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        {(["google", "microsoft"] as const).map((provider) => {
          const st = oauthStatus?.[provider];
          const connected = st?.connected ?? false;
          const configured = st?.configured ?? false;
          const hasCredentials = st?.hasCredentials ?? false;
          const email = st?.email;
          const isGoogle = provider === "google";
          const isBusy = busy === provider;

          return (
            <Card
              key={provider}
              title={isGoogle ? "Google Workspace" : "Microsoft 365"}
              actions={
                connected ? (
                  <Pill tone="green">
                    <CheckCircle2 className="mr-1 inline h-3 w-3" />
                    Connected{email ? ` · ${email}` : ""}
                  </Pill>
                ) : (
                  <Pill tone="gray">Not connected</Pill>
                )
              }
            >
              <p className="mb-4 text-xs leading-relaxed text-muted-foreground">
                {isGoogle
                  ? "Lets the CRM send client emails via Gmail, create calendar events for bookings, and attach documents from Drive — all from your own Google account."
                  : "Lets the CRM send via Outlook, sync calendar events and share files via OneDrive — using your company Microsoft account."}
              </p>

              {/* Credentials section */}
              <div className="mb-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">
                      {isGoogle ? "Google OAuth App" : "Azure App Registration"}
                    </span>
                  </div>
                  <Pill tone={hasCredentials || (configured && !hasCredentials) ? "blue" : "gray"}>
                    {hasCredentials ? "Credentials saved" : configured ? "Using platform default" : "Not set up"}
                  </Pill>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {hasCredentials
                    ? "Your own OAuth app credentials are saved. You can re-configure or remove them below."
                    : configured
                    ? "Using a platform-level OAuth app. You can override with your own credentials."
                    : isGoogle
                    ? "Create a Google Cloud project, enable Gmail + Calendar + Drive APIs, and paste your Client ID and Secret."
                    : "Register an app in Azure portal, add Microsoft Graph permissions, and paste your Client ID and Secret."}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <FormDrawer
                    title={isGoogle ? "Google OAuth App Setup" : "Microsoft Azure App Setup"}
                    sections={credentialSections(provider)}
                    onSubmit={(values) => void saveAndConnect(provider, values)}
                    trigger={
                      <Button size="sm" variant="outline" disabled={isBusy}>
                        <KeyRound className="h-3.5 w-3.5" />
                        {hasCredentials ? "Update credentials" : "Set up credentials"}
                      </Button>
                    }
                  />
                  <a
                    href={
                      isGoogle
                        ? "https://console.cloud.google.com/apis/credentials"
                        : "https://portal.azure.com/#view/Microsoft_AAD_RegisteredApps"
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-muted"
                  >
                    <ExternalLink className="h-3 w-3" />
                    {isGoogle ? "Google Cloud Console" : "Azure Portal"}
                  </a>
                  {hasCredentials && !connected && (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={isBusy}
                      className="text-destructive hover:text-destructive"
                      onClick={() => void removeCredentials(provider)}
                    >
                      Remove credentials
                    </Button>
                  )}
                </div>
              </div>

              {/* Connect / Disconnect */}
              <div className="flex flex-wrap gap-2">
                {connected ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={isBusy}
                    onClick={() => void disconnectOAuth(provider)}
                  >
                    Disconnect account
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    disabled={isBusy || !configured}
                    onClick={() => void startOAuth(provider)}
                    title={!configured ? "Save your OAuth app credentials first" : undefined}
                  >
                    {isGoogle ? "Sign in with Google" : "Sign in with Microsoft"}
                  </Button>
                )}
              </div>

              {/* Per-tool status rows */}
              <div className="mt-3 space-y-1.5">
                {(isGoogle ? GOOGLE : MICROSOFT).map((t) => {
                  const toolProv =
                    t.name === "Drive" ? "google-drive" : t.name === "Calendar" ? "google-calendar" :
                    t.name === "Gmail" ? "gmail" : t.name === "Outlook" ? "outlook" : "teams";
                  const Icon = t.icon;
                  const available = t.available !== false;
                  const active = available && connected;
                  return (
                    <div
                      key={t.name}
                      className="flex items-center gap-2.5 rounded-[10px] border border-border/60 bg-background px-3 py-2"
                    >
                      <div
                        className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-white"
                        style={{ backgroundColor: t.color }}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold">{t.name}</p>
                        <p className="truncate text-[11px] text-muted-foreground">{t.desc}</p>
                      </div>
                      <Pill tone={active ? "green" : "gray"}>
                        {!available ? "Not enabled yet" : active ? "Connected" : "Not connected"}
                      </Pill>
                      {active && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={isBusy}
                          onClick={() => void testConnection(toolProv)}
                          className="text-xs"
                        >
                          Test
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      {/* ── Custom SMTP ── */}
      <Card title="Custom Email (SMTP)">
        <div className="flex flex-wrap items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-violet-soft text-violet">
            <Server className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">SMTP Mail Server</p>
            <p className="text-xs text-muted-foreground">
              Send invoices, vouchers and follow-up emails from your own domain via any email
              provider. Works with Gmail App Password, Outlook, Zoho, Brevo and any SMTP host.
            </p>
            <div className="mt-2 space-y-0.5 text-xs text-muted-foreground">
              <p>
                <strong className="text-foreground">Gmail:</strong> host{" "}
                <code>smtp.gmail.com</code> · port <code>587</code> · TLS · username: your Gmail
                address · password: an App Password (Google Account → Security → 2-Step
                Verification → App passwords).
              </p>
              <p>
                <strong className="text-foreground">Outlook / Microsoft 365:</strong> host{" "}
                <code>smtp.office365.com</code> · port <code>587</code> · TLS.
              </p>
              <p>
                <strong className="text-foreground">Zoho / Brevo / others:</strong> use the SMTP
                host shown in your provider's settings.
              </p>
            </div>
          </div>
          <Pill tone={customConnected ? "green" : "gray"}>
            {customConnected ? "Connected" : "Disconnected"}
          </Pill>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {customConnected && (
            <Button size="sm" variant="outline" disabled={busy !== ""} onClick={() => void disconnectSmtp()}>
              Disconnect
            </Button>
          )}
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
