import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { useQuery, useQueryClient, type UseQueryResult } from "@tanstack/react-query";
import {
  Share2,
  MessageCircle,
  Globe,
  CreditCard,
  FileSpreadsheet,
  Megaphone,
  Search,
  Plane,
  BedDouble,
  MapPin,
  Plug,
  Copy,
  Check,
  Loader2,
  QrCode,
  RefreshCw,
  Send,
  Unlink,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { api, API_BASE_URL } from "@/lib/api/client";
import { errorMessage, useAuth } from "@/lib/api/auth";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import {
  FormBody,
  PageHeader,
  Pill,
  SearchBox,
  TabBar,
  meta,
  type Section,
} from "@/components/crm/kit";

export const Route = createFileRoute("/integrations")({
  head: () =>
    meta(
      "Integrations",
      "Connect Meta, WhatsApp, Google, OTA and payment integrations to travl.js CRM.",
    ),
  component: Integrations,
});

type Integration = {
  name: string;
  desc: string;
  icon: LucideIcon;
  color: string;
  connected: boolean;
  sections: Section[];
  /** Backend provider name in IntegrationConnection (null = handled by legacy channel/meta endpoints). */
  providerName?: string;
  /** URL slug for /integrations/:provider/config endpoints (null = no direct config route). */
  providerSlug?: string;
  /** Field-label → config-key mapping for the provider config save. */
  fieldMap?: Record<string, string>;
  /** Test endpoint path under /integrations/test/. */
  testPath?: string;
  /** Inbound webhook path under /inbound/ — shown in the drawer so it can be pasted in the provider dashboard. */
  webhookPath?: string;
  /** Pull endpoint (Google Sheets) invoked by the "Sync now" button. */
  syncPath?: string;
};

const INTEGRATIONS: Integration[] = [
  {
    name: "Meta Integration",
    desc: "Capture Facebook & Instagram lead ads directly into the CRM.",
    icon: Share2,
    color: "#0866FF",
    connected: false,
    webhookPath: "meta",
    sections: [
      {
        title: "Meta App Credentials",
        fields: [
          { label: "App ID", placeholder: "Meta application ID" },
          { label: "Ad Account ID", placeholder: "act_…" },
          { label: "App Secret", placeholder: "••••••••••••" },
          { label: "Page ID", placeholder: "Facebook Page ID" },
          { label: "Access Token", placeholder: "••••••••••••" },
          { label: "Webhook Verify Token", placeholder: "Set a webhook verification token" },
          { label: "Webhook URL", full: true, placeholder: "Your configured CRM webhook URL" },
        ],
      },
    ],
  },
  {
    name: "WhatsApp Integration",
    desc: "Send templates, auto-reply and log WhatsApp conversations.",
    icon: MessageCircle,
    color: "#25D366",
    connected: false,
    sections: [
      {
        title: "WhatsApp Business API",
        fields: [
          { label: "Phone Number ID", placeholder: "WhatsApp Business phone number ID" },
          { label: "Business Account ID", placeholder: "WhatsApp Business account ID" },
          { label: "Access Token", placeholder: "••••••••••••" },
          { label: "Template Namespace", placeholder: "Approved template namespace" },
          {
            label: "Webhook URL",
            full: true,
            placeholder: "Your configured CRM webhook URL",
          },
        ],
      },
    ],
  },
  {
    name: "Website Integration",
    desc: "Embed a lead capture form and push website enquiries to CRM.",
    icon: Globe,
    color: "#0EA5E9",
    connected: false,
    providerSlug: "website-form",
    testPath: "website-form",
    webhookPath: "website-form",
    fieldMap: {
      "Form ID": "formId",
      "Lead Source Label": "leadSourceLabel",
      "Allowed Domains": "allowedDomains",
      "API Key": "apiKey",
    },
    sections: [
      {
        title: "Website Form",
        fields: [
          { label: "Form ID", placeholder: "Website enquiry form identifier" },
          {
            label: "Lead Source Label",
            type: "select",
            options: ["Website", "Website - Package", "Website - Contact"],
          },
          { label: "Allowed Domains", placeholder: "your-domain.com" },
          { label: "API Key", placeholder: "••••••••••••" },
          {
            label: "Webhook URL",
            full: true,
            placeholder: "Your configured CRM webhook URL",
          },
        ],
      },
    ],
  },
  {
    name: "Swipe",
    desc: "Create GST-compliant invoices and sync payment status.",
    icon: CreditCard,
    color: "#6D4AFF",
    connected: false,
    sections: [
      {
        title: "Swipe Credentials",
        fields: [
          { label: "Merchant ID", placeholder: "Payment provider merchant ID" },
          { label: "API Key", placeholder: "••••••••••••" },
          { label: "API Secret", placeholder: "••••••••••••" },
          { label: "Environment", type: "select", options: ["Test", "Live"] },
        ],
      },
    ],
  },
  {
    name: "Google Sheets",
    desc: "Two-way sync of leads, follow ups and call logs with Sheets.",
    icon: FileSpreadsheet,
    color: "#0F9D58",
    connected: false,
    providerSlug: "google-sheets",
    testPath: "google-sheets",
    syncPath: "google-sheets",
    fieldMap: {
      "Spreadsheet ID": "spreadsheetId",
      "Sheet Name": "sheetName",
      "Service Account Email": "serviceAccountEmail",
      "Sync Frequency": "syncFrequency",
      "Private Key": "privateKey",
    },
    sections: [
      {
        title: "Sheet Connection",
        fields: [
          { label: "Spreadsheet ID", placeholder: "Google Spreadsheet ID" },
          { label: "Sheet Name", placeholder: "Leads worksheet name" },
          {
            label: "Service Account Email",
            placeholder: "Service account email",
          },
          {
            label: "Sync Frequency",
            type: "select",
            options: ["Every 15 minutes", "Hourly", "Daily", "Manual"],
          },
          { label: "Private Key", type: "textarea", placeholder: "-----BEGIN PRIVATE KEY-----" },
        ],
      },
    ],
  },
  {
    name: "Google Ads",
    desc: "Import Google Ads lead form submissions with campaign data.",
    icon: Megaphone,
    color: "#4285F4",
    connected: false,
    providerSlug: "google-ads",
    testPath: "google-ads",
    webhookPath: "google-ads",
    fieldMap: {
      "Customer ID": "customerId",
      "Developer Token": "developerToken",
      "Login Customer ID": "loginCustomerId",
      "Conversion Action": "conversionAction",
    },
    sections: [
      {
        title: "Google Ads API",
        fields: [
          { label: "Customer ID", placeholder: "Google Ads customer ID" },
          { label: "Developer Token", placeholder: "••••••••••••" },
          { label: "Login Customer ID", placeholder: "Manager account ID" },
          { label: "Conversion Action", value: "Lead Form Submit" },
        ],
      },
    ],
  },
  {
    name: "Justdial",
    desc: "Pull Justdial enquiries automatically with category mapping.",
    icon: Search,
    color: "#F97316",
    connected: false,
    providerSlug: "justdial",
    testPath: "justdial",
    webhookPath: "justdial",
    fieldMap: {
      "Vendor ID": "vendorId",
      "API Key": "apiKey",
      "City": "city",
      "Category": "category",
    },
    sections: [
      {
        title: "Justdial Partner",
        fields: [
          { label: "Vendor ID", placeholder: "Justdial vendor ID" },
          { label: "API Key", placeholder: "••••••••••••" },
          {
            label: "City",
            type: "select",
            options: ["Delhi", "Mumbai", "Bengaluru", "Hyderabad", "Pune"],
          },
          { label: "Category", value: "Travel Agents" },
        ],
      },
    ],
  },
  {
    name: "MakeMyTrip",
    desc: "Sync package enquiries and booking updates from MakeMyTrip.",
    icon: Plane,
    color: "#EB2226",
    connected: false,
    providerSlug: "makemytrip",
    testPath: "makemytrip",
    webhookPath: "makemytrip",
    fieldMap: {
      "Partner ID": "partnerId",
      "API Key": "apiKey",
      "API Secret": "apiSecret",
      "Supplier Code": "supplierCode",
    },
    sections: [
      {
        title: "MakeMyTrip Partner",
        fields: [
          { label: "Partner ID", placeholder: "MakeMyTrip partner ID" },
          { label: "API Key", placeholder: "••••••••••••" },
          { label: "API Secret", placeholder: "••••••••••••" },
          { label: "Supplier Code", placeholder: "Partner supplier code" },
        ],
      },
    ],
  },
  {
    name: "Booking.com",
    desc: "Import hotel booking enquiries and confirmations in real time.",
    icon: BedDouble,
    color: "#003580",
    connected: false,
    providerSlug: "booking-com",
    testPath: "booking-com",
    webhookPath: "booking-com",
    fieldMap: {
      "Hotel ID": "hotelId",
      "Username": "username",
      "Password": "password",
      "API Version": "apiVersion",
    },
    sections: [
      {
        title: "Booking.com Connectivity",
        fields: [
          { label: "Hotel ID", placeholder: "Booking.com property ID" },
          { label: "Username", placeholder: "Partner account username" },
          { label: "Password", placeholder: "••••••••••••" },
          { label: "API Version", type: "select", options: ["v2.0", "v1.5"] },
        ],
      },
    ],
  },
  {
    name: "Yatra",
    desc: "Capture package and flight enquiries from the Yatra partner feed.",
    icon: MapPin,
    color: "#E1231E",
    connected: false,
    providerSlug: "yatra",
    testPath: "yatra",
    webhookPath: "yatra",
    fieldMap: {
      "Partner ID": "partnerId",
      "API Key": "apiKey",
      "API Secret": "apiSecret",
      "Endpoint": "endpoint",
    },
    sections: [
      {
        title: "Yatra Partner",
        fields: [
          { label: "Partner ID", placeholder: "Yatra partner ID" },
          { label: "API Key", placeholder: "••••••••••••" },
          { label: "API Secret", placeholder: "••••••••••••" },
          { label: "Endpoint", full: true, placeholder: "Partner API endpoint" },
        ],
      },
    ],
  },
];

function Integrations() {
  const [tab, setTab] = useState("All");
  const [q, setQ] = useState("");
  const [configItem, setConfigItem] = useState<Integration | null>(null);
  const [busy, setBusy] = useState("");
  const { organization } = useAuth();
  const queryClient = useQueryClient();
  const orgSlug = organization?.slug ?? "";

  // ── Existing queries ───────────────────────────────────────────────────────
  const integrationsQuery = useQuery({ queryKey: ["integrations"], queryFn: () => api.get<Array<{ id: string; provider: string; status: string; config: Record<string, unknown> }>>("/integrations") });
  const channelsQuery = useQuery({ queryKey: ["channels"], queryFn: () => api.get<{ whatsapp: { configured: boolean; hasToken?: boolean; web?: WhatsAppWebStatus }; razorpay: { configured: boolean } }>("/channels") });
  const metaQuery = useQuery({ queryKey: ["integrations", "meta-ads"], queryFn: () => api.get<{ configured: boolean; adAccountId: string; hasToken: boolean }>("/integrations/meta-ads/config") });

  // WhatsApp Web pairing (the QR a phone scans, same protocol as WhatsApp Web).
  const webQuery = useQuery({
    queryKey: ["channels", "whatsapp-web"],
    queryFn: () =>
      api.get<WhatsAppWebStatus>("/channels/whatsapp/web"),
    refetchInterval: (query) => {
      const state = query.state.data?.state;
      return state === "connecting" || state === "qr" ? 2000 : false;
    },
  });

  // ── Provider-config queries for the 7 new providers ───────────────────────
  const providerSlugs = ["website-form", "google-sheets", "google-ads", "justdial", "makemytrip", "booking-com", "yatra"] as const;
  type ProviderSlug = typeof providerSlugs[number];
  type ProviderConfig = { configured: boolean; provider: string };

  const providerQueries: Record<ProviderSlug, UseQueryResult<ProviderConfig>> = {
    "website-form":  useQuery({ queryKey: ["integrations", "website-form"],  queryFn: () => api.get<ProviderConfig>("/integrations/website-form/config"),  retry: false }),
    "google-sheets": useQuery({ queryKey: ["integrations", "google-sheets"], queryFn: () => api.get<ProviderConfig>("/integrations/google-sheets/config"), retry: false }),
    "google-ads":    useQuery({ queryKey: ["integrations", "google-ads"],    queryFn: () => api.get<ProviderConfig>("/integrations/google-ads/config"),    retry: false }),
    "justdial":      useQuery({ queryKey: ["integrations", "justdial"],      queryFn: () => api.get<ProviderConfig>("/integrations/justdial/config"),      retry: false }),
    "makemytrip":    useQuery({ queryKey: ["integrations", "makemytrip"],    queryFn: () => api.get<ProviderConfig>("/integrations/makemytrip/config"),    retry: false }),
    "booking-com":   useQuery({ queryKey: ["integrations", "booking-com"],   queryFn: () => api.get<ProviderConfig>("/integrations/booking-com/config"),   retry: false }),
    "yatra":         useQuery({ queryKey: ["integrations", "yatra"],         queryFn: () => api.get<ProviderConfig>("/integrations/yatra/config"),         retry: false }),
  };

  const refetchProvider = (slug: ProviderSlug) => providerQueries[slug].refetch();

  // ── integrationConnected: check all 10 providers ──────────────────────────
  const integrationConnected = (item: Integration): boolean => {
    if (item.name === "Meta Integration") return Boolean(metaQuery.data?.configured);
    if (item.name === "WhatsApp Integration")
      return Boolean(channelsQuery.data?.whatsapp.configured || webQuery.data?.linked);
    if (item.name === "Swipe") return Boolean(channelsQuery.data?.razorpay.configured);
    if (item.providerSlug) {
      const q = providerQueries[item.providerSlug as ProviderSlug];
      return Boolean(q?.data?.configured);
    }
    return false;
  };

  const connectedCount = INTEGRATIONS.filter(integrationConnected).length;
  const isAnyQueryLoading = integrationsQuery.isLoading || channelsQuery.isLoading || metaQuery.isLoading;
  const isAnyQueryError   = integrationsQuery.isError   || channelsQuery.isError   || metaQuery.isError;

  /** Public inbound URL the provider should POST to, when this integration has one. */
  const webhookUrlFor = (item: Integration): string | undefined => {
    if (!orgSlug) return undefined;
    if (item.webhookPath) return `${API_BASE_URL}/inbound/${item.webhookPath}/${orgSlug}`;
    if (item.syncPath) return `${API_BASE_URL}/inbound/${item.syncPath}/${orgSlug}/sync`;
    return undefined;
  };

  const list = INTEGRATIONS.filter((i) => {
    const isConnected = integrationConnected(i);
    if (tab === "Connected" && !isConnected) return false;
    if (tab === "Available" && isConnected) return false;
    return (i.name + i.desc).toLowerCase().includes(q.toLowerCase());
  });

  // ── toggle (connect / disconnect) ─────────────────────────────────────────
  const toggle = async (item: Integration, next: boolean) => {
    setBusy(item.name);
    try {
      if (item.name === "WhatsApp Integration" && !next) {
        if (webQuery.data?.linked) {
          await api.post("/channels/whatsapp/web/disconnect", {});
          await queryClient.invalidateQueries({ queryKey: ["channels", "whatsapp-web"] });
        }
        if (channelsQuery.data?.whatsapp.configured) {
          await api.delete("/channels/whatsapp");
        }
        await Promise.all([channelsQuery.refetch(), webQuery.refetch()]);
        toast.success("WhatsApp disconnected from the workspace");
        return;
      }
      if (item.name === "Swipe" && !next) {
        await api.delete("/channels/razorpay");
        await channelsQuery.refetch();
        toast.success("Swipe disconnected from the workspace");
        return;
      }
      if (item.name === "Meta Integration" && !next) {
        const connection = integrationsQuery.data?.find((e) => e.provider === "Meta Ads");
        if (!connection) { toast.error("Meta account configuration was not found"); return; }
        await api.post(`/integrations/${connection.id}/disconnect`, {});
        await Promise.all([integrationsQuery.refetch(), metaQuery.refetch()]);
        toast.success("Meta Integration disconnected from the workspace");
        return;
      }
      // 7 new providers
      if (item.providerSlug && !next) {
        await api.delete(`/integrations/${item.providerSlug}/config`);
        await refetchProvider(item.providerSlug as ProviderSlug);
        toast.success(`${item.name} disconnected from the workspace`);
        return;
      }
      // next === true → open configure drawer
      setConfigItem(item);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  };

  // ── saveConfiguration ──────────────────────────────────────────────────────
  const saveConfiguration = async (item: Integration, values: Record<string, string>) => {
    setBusy(item.name);
    try {
      if (item.name === "Meta Integration") {
        const adAccountId = values["Ad Account ID"]?.trim();
        const accessToken = values["Access Token"]?.trim();
        if (!adAccountId) throw new Error("Enter the Meta Ad Account ID");
        if (!accessToken && !metaQuery.data?.hasToken)
          throw new Error("Enter a Meta access token with ads_read permission");
        await api.put("/integrations/meta-ads/config", {
          adAccountId,
          ...(accessToken ? { accessToken } : {}),
          ...(values["App ID"]?.trim() ? { appId: values["App ID"].trim() } : {}),
          ...(values["App Secret"]?.trim() ? { appSecret: values["App Secret"].trim() } : {}),
          ...(values["Page ID"]?.trim() ? { pageId: values["Page ID"].trim() } : {}),
          ...(values["Webhook Verify Token"]?.trim()
            ? { verifyToken: values["Webhook Verify Token"].trim() }
            : {}),
        });
        await Promise.all([integrationsQuery.refetch(), metaQuery.refetch()]);
      } else if (item.name === "WhatsApp Integration") {
        const phoneNumberId = values["Phone Number ID"]?.trim();
        const token = values["Access Token"]?.trim();
        if (!phoneNumberId) throw new Error("Enter the WhatsApp Phone Number ID");
        if (!token && !channelsQuery.data?.whatsapp.hasToken)
          throw new Error("Enter the WhatsApp access token");
        await api.put("/channels/whatsapp", {
          phoneNumberId,
          ...(token ? { token } : {}),
        });
        await channelsQuery.refetch();
      } else if (item.name === "Swipe") {
        const keyId = values["API Key"]?.trim();
        const keySecret = values["API Secret"]?.trim();
        if (!keyId || !keySecret) throw new Error("Enter the Razorpay API key and secret");
        await api.put("/channels/razorpay", { keyId, keySecret });
        await channelsQuery.refetch();
      } else if (item.providerSlug && item.fieldMap) {
        // Map label → config key and POST to /integrations/:provider/config
        const body: Record<string, string> = {};
        for (const [label, key] of Object.entries(item.fieldMap)) {
          const v = values[label]?.trim() ?? "";
          if (v) body[key] = v;
        }
        await api.put(`/integrations/${item.providerSlug}/config`, body);
        await refetchProvider(item.providerSlug as ProviderSlug);
      } else {
        throw new Error(`${item.name} does not have a backend connector configured yet`);
      }
      toast.success(`${item.name} credentials saved in the workspace`);
      setConfigItem(null);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  };

  // ── pull leads from a provider (Google Sheets) ────────────────────────────
  const syncFromProvider = async (item: Integration) => {
    setBusy(item.name);
    try {
      if (!item.syncPath || !orgSlug)
        throw new Error("Workspace slug is unavailable — reload the page and try again");
      const result = await api.post<{ synced: number; skipped: number; message: string }>(
        `/inbound/${item.syncPath}/${orgSlug}/sync`,
        {},
      );
      toast.success(result.message ?? `Imported ${result.synced} leads`);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["workspace"] }),
        queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
      ]);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  };

  // ── testConfiguration ──────────────────────────────────────────────────────
  const testConfiguration = async (item: Integration) => {
    setBusy(item.name);
    try {
      if (item.name === "Meta Integration") {
        const result = await api.post<{ campaigns: unknown[] }>("/integrations/meta-ads/sync", {});
        toast.success(`Meta API responded with ${result.campaigns.length} campaigns`);
      } else if (item.name === "WhatsApp Integration") {
        const status = await api.get<WhatsAppWebStatus>("/channels/whatsapp/web");
        if (status.linked) {
          toast.success("WhatsApp device is linked and ready to send messages");
          return;
        }
        const result = await api.get<{ ok: boolean; message: string }>("/integrations/test/whatsapp");
        (result.ok ? toast.success : toast.error)(result.message);
      } else {
        const path =
          item.name === "WhatsApp Integration" ? "whatsapp" :
          item.name === "Swipe"                ? "razorpay" :
          item.testPath                        ?? null;
        if (!path) throw new Error(`${item.name} does not have a live connector test yet`);
        const result = await api.get<{ ok: boolean; message: string }>(`/integrations/test/${path}`);
        (result.ok ? toast.success : toast.error)(result.message);
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy("");
    }
  };

  return (
    <div>
      <PageHeader
        title="Integrations"
        subtitle={`${connectedCount} of ${INTEGRATIONS.length} integrations have saved provider credentials`}
      />
      {isAnyQueryLoading && (
        <p className="mb-3 text-sm text-muted-foreground">
          Loading saved connection status from the workspace…
        </p>
      )}
      {isAnyQueryError && (
        <p role="alert" className="mb-3 text-sm text-destructive">
          Could not load integration settings:{" "}
          {errorMessage(integrationsQuery.error ?? channelsQuery.error ?? metaQuery.error)}
        </p>
      )}
      <TabBar
        tabs={["All", "Connected", "Available", "Travel Suppliers"]}
        value={tab}
        onChange={setTab}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchBox placeholder="Search integrations..." value={q} onChange={setQ} />
      </div>
      {tab === "Travel Suppliers" ? <TravelSuppliersPanel q={q} /> : null}
      <div
        className={
          tab === "Travel Suppliers" ? "hidden" : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
        }
      >
        {list.map((item) => {
          const isConnected = integrationConnected(item);
          const Icon = item.icon;
          return (
            <div
              key={item.name}
              className="flex flex-col rounded-[20px] border border-border/70 bg-card p-4 shadow-card"
            >
              <div className="flex items-start gap-3">
                <div
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-white"
                  style={{ backgroundColor: item.color }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{item.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{item.desc}</p>
                </div>
                <Pill tone={isConnected ? "green" : "gray"}>
                  {isConnected ? "Credentials saved" : "Not configured"}
                </Pill>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
                <Button
                  size="sm"
                  variant={isConnected ? "outline" : "default"}
                  disabled={busy !== ""}
                  onClick={() => void toggle(item, !isConnected)}
                >
                  <Plug className="h-3.5 w-3.5" />
                  {isConnected ? "Disconnect" : "Configure"}
                </Button>
                <ConfigDrawer
                  item={item}
                  open={configItem?.name === item.name}
                  busy={busy !== ""}
                  onOpenChange={(open) => { if (open) setConfigItem(item); else setConfigItem(null); }}
                  onSave={(values) => void saveConfiguration(item, values)}
                  onTest={() => void testConfiguration(item)}
                  extra={item.name === "WhatsApp Integration" ? <WhatsAppQrPanel /> : null}
                  webhookUrl={webhookUrlFor(item)}
                  onSync={item.syncPath ? () => void syncFromProvider(item) : undefined}
                  trigger={
                    <Button size="sm" variant="outline">
                      Configure
                    </Button>
                  }
                />
              </div>
            </div>
          );
        })}
        {list.length === 0 && (
          <p className="col-span-full rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
            No integrations match your filters.
          </p>
        )}
      </div>
    </div>
  );
}

function ConfigDrawer({
  item,
  trigger,
  open,
  busy,
  onOpenChange,
  onSave,
  onTest,
  extra,
  webhookUrl,
  onSync,
}: {
  item: Integration;
  trigger: ReactNode;
  open: boolean;
  busy: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (values: Record<string, string>) => void;
  onTest: () => void;
  extra?: ReactNode | undefined;
  webhookUrl?: string | undefined;
  onSync?: (() => void) | undefined;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  useEffect(() => { setValues({}); }, [item.name, open]);
  const wiredSections = item.sections.map((section) => ({ ...section, fields: section.fields.map((field) => ({ ...field, value: values[field.label] ?? field.value ?? "", onChange: (value: string) => setValues((current) => ({ ...current, [field.label]: value })) })) }));
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetTrigger asChild>{trigger}</SheetTrigger>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{item.name} Configuration</SheetTitle>
        </SheetHeader>
        {extra ? <div className="mt-4">{extra}</div> : null}
        <div className="mt-4">
          <FormBody sections={wiredSections} />
        </div>
        {webhookUrl ? (
          <div className="mt-4">
            <CopyRow
              label={
                item.syncPath
                  ? "Sync endpoint — call it from a cron job or press Sync now"
                  : "Inbound webhook URL — paste this in the provider dashboard"
              }
              value={webhookUrl}
            />
          </div>
        ) : null}
        <div className="sticky bottom-0 mt-5 flex flex-wrap justify-between gap-2 border-t bg-card pt-3">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={busy}
              onClick={onTest}
            >
              Test Connection
            </Button>
            {onSync ? (
              <Button variant="outline" disabled={busy} onClick={onSync}>
                <RefreshCw className="h-3.5 w-3.5" />
                Sync now
              </Button>
            ) : null}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              disabled={busy}
              onClick={() => onSave(values)}
            >
              Save
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ── WhatsApp Web QR pairing ─────────────────────────────────────────────── */

type WhatsAppWebStatus = {
  state: "idle" | "connecting" | "qr" | "connected" | "error";
  qr: string | null;
  me: string | null;
  error: string | null;
  linked: boolean;
};

function WhatsAppQrPanel() {
  const queryClient = useQueryClient();
  const [working, setWorking] = useState(false);
  const [testTo, setTestTo] = useState("");

  // Shares the ["channels","whatsapp-web"] cache with the parent screen, so the
  // connected badge flips as soon as the phone finishes the handshake.
  const statusQuery = useQuery({
    queryKey: ["channels", "whatsapp-web"],
    queryFn: () => api.get<WhatsAppWebStatus>("/channels/whatsapp/web"),
    refetchInterval: (query) => {
      const state = query.state.data?.state;
      return state === "connecting" || state === "qr" ? 2000 : false;
    },
  });

  const status = statusQuery.data;
  const state = status?.state ?? "idle";

  const connect = async () => {
    setWorking(true);
    try {
      const next = await api.post<WhatsAppWebStatus>("/channels/whatsapp/web/connect", {});
      queryClient.setQueryData(["channels", "whatsapp-web"], next);
      if (next.state === "error") toast.error(next.error ?? "Could not start WhatsApp pairing");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setWorking(false);
    }
  };

  const unlink = async () => {
    setWorking(true);
    try {
      await api.post("/channels/whatsapp/web/disconnect", {});
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["channels", "whatsapp-web"] }),
        queryClient.invalidateQueries({ queryKey: ["channels"] }),
      ]);
      toast.success("WhatsApp device unlinked");
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setWorking(false);
    }
  };

  const sendTest = async () => {
    if (!testTo.trim()) {
      toast.error("Enter a number with country code, e.g. 919876543210");
      return;
    }
    setWorking(true);
    try {
      const result = await api.post<{ status: string }>("/channels/whatsapp/web/test", {
        to: testTo.trim(),
      });
      if (result.status === "sent") toast.success("Test message sent from your linked number");
      else toast.error(`WhatsApp reported: ${result.status}`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setWorking(false);
    }
  };

  if (status?.linked) {
    return (
      <div className="rounded-xl border border-emerald-300/60 bg-emerald-50 p-3">
        <p className="text-sm font-semibold text-emerald-800">Linked to your phone</p>
        <p className="mt-0.5 text-xs text-emerald-700">
          {status.me ? `Signed in as ${status.me.split(":")[0]}` : "Device connected"} — messages
          go out from the number you scanned, no Meta Cloud API needed.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={testTo}
            onChange={(event) => setTestTo(event.target.value)}
            placeholder="Test number (919876543210)"
            className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-xs"
          />
          <Button size="sm" variant="outline" disabled={working} onClick={() => void sendTest()}>
            <Send className="h-3.5 w-3.5" />
            Send test
          </Button>
          <Button size="sm" variant="outline" disabled={working} onClick={() => void unlink()}>
            <Unlink className="h-3.5 w-3.5" />
            Unlink
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border/70 bg-muted/30 p-3">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#25D366] text-white">
          <QrCode className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">Link with QR code</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            WhatsApp → Linked devices → Link a device. Scan once and this workspace sends from
            your existing number. Works without Meta Cloud API credentials.
          </p>
        </div>
      </div>

      {status?.qr ? (
        <div className="mt-3 flex flex-col items-center gap-2">
          <img
            src={status.qr}
            alt="WhatsApp pairing QR code"
            className="h-56 w-56 rounded-lg border bg-white p-2"
          />
          <p className="text-xs text-muted-foreground">
            QR refreshes automatically. If it expires, press Refresh.
          </p>
          <Button size="sm" variant="outline" disabled={working} onClick={() => void connect()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh QR
          </Button>
        </div>
      ) : (
        <div className="mt-3">
          <Button size="sm" disabled={working || state === "connecting"} onClick={() => void connect()}>
            {working || state === "connecting" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <QrCode className="h-3.5 w-3.5" />
            )}
            {state === "connecting" ? "Waiting for WhatsApp…" : "Show QR code"}
          </Button>
        </div>
      )}

      {status?.error ? (
        <p className="mt-2 text-xs text-destructive">{status.error}</p>
      ) : null}
    </div>
  );
}

function CopyRow({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-lg border bg-muted/40 p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <div className="mt-1 flex items-center gap-2">
        <code className="min-w-0 flex-1 truncate text-xs">{value}</code>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            void navigator.clipboard.writeText(value).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1500);
            });
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
      </div>
    </div>
  );
}

/* ── Travel suppliers (encrypted BYO credentials) ─────────────────────────── */

type SupplierCredentialField = {
  key: string;
  label: string;
  secret?: boolean;
  required?: boolean;
  placeholder?: string;
  help?: string;
  type?: "text" | "password" | "url" | "select";
  options?: string[];
};

type SupplierConnectionView = {
  id: string;
  supplierKey: string;
  displayName: string;
  environment: string;
  status: string;
  isDefault: boolean;
  lastCheckedAt: string | null;
  connectedAt: string | null;
  lastError: string;
  credentials: Record<string, string>;
};

type SupplierView = {
  key: string;
  name: string;
  category: string;
  description: string;
  products: string[];
  environments: string[];
  hasAdapter: boolean;
  credentialFields: SupplierCredentialField[];
  connections: SupplierConnectionView[];
};

function TravelSuppliersPanel({ q }: { q: string }) {
  const queryClient = useQueryClient();
  const suppliersQuery = useQuery({
    queryKey: ["suppliers"],
    queryFn: () =>
      api.get<{ suppliers: SupplierView[]; vaultConfigured: boolean }>("/suppliers"),
  });
  const [active, setActive] = useState<SupplierView | null>(null);
  const [busyKey, setBusyKey] = useState("");

  const suppliers = (suppliersQuery.data?.suppliers ?? []).filter((supplier) =>
    `${supplier.name} ${supplier.description}`.toLowerCase().includes(q.toLowerCase()),
  );

  const disconnect = async (supplier: SupplierView, environment: string) => {
    setBusyKey(supplier.key);
    try {
      await api.delete(
        `/suppliers/${supplier.key}?environment=${encodeURIComponent(environment)}`,
      );
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success(`${supplier.name} disconnected`);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyKey("");
    }
  };

  if (suppliersQuery.isLoading) {
    return (
      <p className="mb-3 text-sm text-muted-foreground">
        Loading travel supplier connections…
      </p>
    );
  }

  if (suppliersQuery.isError) {
    return (
      <p role="alert" className="mb-3 text-sm text-destructive">
        Could not load travel suppliers: {errorMessage(suppliersQuery.error)}
      </p>
    );
  }

  return (
    <div>
      {suppliersQuery.data && !suppliersQuery.data.vaultConfigured ? (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-amber-300/70 bg-amber-50 p-3 text-sm text-amber-900"
        >
          The credential vault is not configured on the server. Set CREDENTIAL_MASTER_KEY before
          saving supplier credentials — nothing is stored in plain text.
        </p>
      ) : null}
      <p className="mb-4 text-sm text-muted-foreground">
        Each workspace connects its own supplier accounts. Credentials are encrypted with
        AES-256-GCM before they reach the database; saved secrets are only ever shown masked.
      </p>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {suppliers.map((supplier) => {
          const production = supplier.connections.find((c) => c.environment === "production");
          const sandbox = supplier.connections.find((c) => c.environment === "sandbox");
          const saved = production ?? sandbox;
          const connected = supplier.connections.some((c) => c.status === "connected");
          const Icon = supplier.category === "hotel" ? BedDouble : Plane;
          return (
            <div
              key={supplier.key}
              className="flex flex-col rounded-[20px] border border-border/70 bg-card p-4 shadow-card"
            >
              <div className="flex items-start gap-3">
                <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-slate-900 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-foreground">{supplier.name}</p>
                  <p className="mt-0.5 text-xs text-muted-foreground">{supplier.description}</p>
                </div>
                <Pill tone={connected ? "green" : "gray"}>
                  {connected ? "Connected" : saved ? "Saved" : "Not configured"}
                </Pill>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                <span className="rounded-md bg-muted px-2 py-0.5 uppercase tracking-wide">
                  {supplier.category}
                </span>
                {supplier.connections.map((connection) => (
                  <span
                    key={connection.id}
                    className="rounded-md border border-border/70 px-2 py-0.5"
                  >
                    {connection.environment}
                  </span>
                ))}
                <span className="rounded-md border border-border/70 px-2 py-0.5">
                  {supplier.hasAdapter ? "Live test" : "Test pending"}
                </span>
              </div>
              {saved?.lastError ? (
                <p className="mt-2 line-clamp-2 text-xs text-destructive">{saved.lastError}</p>
              ) : null}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-3">
                <Button
                  size="sm"
                  variant={saved ? "outline" : "default"}
                  disabled={busyKey !== ""}
                  onClick={() => setActive(supplier)}
                >
                  <Plug className="h-3.5 w-3.5" />
                  {saved ? "Manage" : "Configure"}
                </Button>
                {saved ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busyKey !== ""}
                    onClick={() => void disconnect(supplier, saved.environment)}
                  >
                    Disconnect
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
        {suppliers.length === 0 ? (
          <p className="col-span-full rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground">
            No travel suppliers match your search.
          </p>
        ) : null}
      </div>

      {active ? (
        <SupplierDrawer
          supplier={active}
          open
          onOpenChange={(open) => {
            if (!open) setActive(null);
          }}
        />
      ) : null}
    </div>
  );
}

function SupplierDrawer({
  supplier,
  open,
  onOpenChange,
}: {
  supplier: SupplierView;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [environment, setEnvironment] = useState("production");
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    const connection = supplier.connections.find((c) => c.environment === environment);
    setValues(connection ? { ...connection.credentials } : {});
    setTestResult(null);
    // Reset the form whenever the drawer opens or the environment changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supplier.key, environment, open]);

  const saved = supplier.connections.find((c) => c.environment === environment);

  const test = async () => {
    setBusy(true);
    try {
      const result = await api.post<{ ok: boolean; message: string; code?: string }>(
        `/suppliers/${supplier.key}/test`,
        { environment, credentials: values },
      );
      setTestResult(result);
      (result.ok ? toast.success : toast.error)(result.message);
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      await api.put(`/suppliers/${supplier.key}`, { environment, credentials: values });
      await queryClient.invalidateQueries({ queryKey: ["suppliers"] });
      toast.success(`${supplier.name} credentials saved (${environment})`);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{supplier.name} credentials</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Environment</span>
            <select
              value={environment}
              onChange={(event) => setEnvironment(event.target.value)}
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
            >
              {supplier.environments.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          {supplier.credentialFields.map((field) => (
            <label key={field.key} className="block text-sm">
              <span className="mb-1 flex items-center gap-1 font-medium">
                {field.label}
                {field.required ? <span className="text-destructive">*</span> : null}
              </span>
              {field.type === "select" ? (
                <select
                  value={values[field.key] ?? ""}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [field.key]: event.target.value }))
                  }
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                >
                  <option value="">Use environment default</option>
                  {field.options?.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type={field.secret ? "password" : "text"}
                  value={values[field.key] ?? ""}
                  placeholder={field.placeholder}
                  autoComplete={field.secret ? "new-password" : "off"}
                  onChange={(event) =>
                    setValues((current) => ({ ...current, [field.key]: event.target.value }))
                  }
                  className="h-9 w-full rounded-md border bg-background px-2 text-sm"
                />
              )}
              {field.help ? (
                <span className="mt-1 block text-xs text-muted-foreground">{field.help}</span>
              ) : null}
            </label>
          ))}

          {saved ? (
            <p className="text-xs text-muted-foreground">
              Saved for {saved.environment}
              {saved.lastCheckedAt
                ? ` · last checked ${new Date(saved.lastCheckedAt).toLocaleString()}`
                : ""}
              . Leave a secret blank to keep the stored value.
            </p>
          ) : null}

          {testResult ? (
            <p
              className={
                testResult.ok ? "text-sm text-emerald-700" : "text-sm text-destructive"
              }
            >
              {testResult.message}
            </p>
          ) : null}
        </div>

        <div className="sticky bottom-0 mt-5 flex flex-wrap justify-between gap-2 border-t bg-card pt-3">
          <Button variant="outline" disabled={busy} onClick={() => void test()}>
            {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Test Connection
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button disabled={busy} onClick={() => void save()}>
              Save
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
