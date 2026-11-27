import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api, t as API_BASE_URL } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as errorMessage, r as useAuth } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Cn as Copy, Ht as LoaderCircle, J as Search, Lt as MapPin, Mt as MessageCircle, Pt as Megaphone, Sn as CreditCard, W as Share2, cn as Globe, et as RefreshCw, it as QrCode, lt as Plane, mn as FileSpreadsheet, q as Send, rr as BedDouble, st as Plug, y as Unlink, zn as Check } from "../_libs/lucide-react.mjs";
import { A as SheetTrigger, D as SheetContent, E as Sheet, I as TabBar, O as SheetHeader, S as Pill, g as FormBody, k as SheetTitle, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/integrations-CDvVvnML.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var INTEGRATIONS = [
	{
		name: "Meta Integration",
		desc: "Capture Facebook & Instagram lead ads directly into the CRM.",
		icon: Share2,
		color: "#0866FF",
		connected: false,
		webhookPath: "meta",
		sections: [{
			title: "Meta App Credentials",
			fields: [
				{
					label: "App ID",
					placeholder: "Meta application ID"
				},
				{
					label: "Ad Account ID",
					placeholder: "act_…"
				},
				{
					label: "App Secret",
					placeholder: "••••••••••••"
				},
				{
					label: "Page ID",
					placeholder: "Facebook Page ID"
				},
				{
					label: "Access Token",
					placeholder: "••••••••••••"
				},
				{
					label: "Webhook Verify Token",
					placeholder: "Set a webhook verification token"
				},
				{
					label: "Webhook URL",
					full: true,
					placeholder: "Your configured CRM webhook URL"
				}
			]
		}]
	},
	{
		name: "WhatsApp Integration",
		desc: "Send templates, auto-reply and log WhatsApp conversations.",
		icon: MessageCircle,
		color: "#25D366",
		connected: false,
		sections: [{
			title: "WhatsApp Business API",
			fields: [
				{
					label: "Phone Number ID",
					placeholder: "WhatsApp Business phone number ID"
				},
				{
					label: "Business Account ID",
					placeholder: "WhatsApp Business account ID"
				},
				{
					label: "Access Token",
					placeholder: "••••••••••••"
				},
				{
					label: "Template Namespace",
					placeholder: "Approved template namespace"
				},
				{
					label: "Webhook URL",
					full: true,
					placeholder: "Your configured CRM webhook URL"
				}
			]
		}]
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
			"API Key": "apiKey"
		},
		sections: [{
			title: "Website Form",
			fields: [
				{
					label: "Form ID",
					placeholder: "Website enquiry form identifier"
				},
				{
					label: "Lead Source Label",
					type: "select",
					options: [
						"Website",
						"Website - Package",
						"Website - Contact"
					]
				},
				{
					label: "Allowed Domains",
					placeholder: "your-domain.com"
				},
				{
					label: "API Key",
					placeholder: "••••••••••••"
				},
				{
					label: "Webhook URL",
					full: true,
					placeholder: "Your configured CRM webhook URL"
				}
			]
		}]
	},
	{
		name: "Swipe",
		desc: "Create GST-compliant invoices and sync payment status.",
		icon: CreditCard,
		color: "#6D4AFF",
		connected: false,
		sections: [{
			title: "Swipe Credentials",
			fields: [
				{
					label: "Merchant ID",
					placeholder: "Payment provider merchant ID"
				},
				{
					label: "API Key",
					placeholder: "••••••••••••"
				},
				{
					label: "API Secret",
					placeholder: "••••••••••••"
				},
				{
					label: "Environment",
					type: "select",
					options: ["Test", "Live"]
				}
			]
		}]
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
			"Private Key": "privateKey"
		},
		sections: [{
			title: "Sheet Connection",
			fields: [
				{
					label: "Spreadsheet ID",
					placeholder: "Google Spreadsheet ID"
				},
				{
					label: "Sheet Name",
					placeholder: "Leads worksheet name"
				},
				{
					label: "Service Account Email",
					placeholder: "Service account email"
				},
				{
					label: "Sync Frequency",
					type: "select",
					options: [
						"Every 15 minutes",
						"Hourly",
						"Daily",
						"Manual"
					]
				},
				{
					label: "Private Key",
					type: "textarea",
					placeholder: "-----BEGIN PRIVATE KEY-----"
				}
			]
		}]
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
			"Conversion Action": "conversionAction"
		},
		sections: [{
			title: "Google Ads API",
			fields: [
				{
					label: "Customer ID",
					placeholder: "Google Ads customer ID"
				},
				{
					label: "Developer Token",
					placeholder: "••••••••••••"
				},
				{
					label: "Login Customer ID",
					placeholder: "Manager account ID"
				},
				{
					label: "Conversion Action",
					value: "Lead Form Submit"
				}
			]
		}]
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
			"Category": "category"
		},
		sections: [{
			title: "Justdial Partner",
			fields: [
				{
					label: "Vendor ID",
					placeholder: "Justdial vendor ID"
				},
				{
					label: "API Key",
					placeholder: "••••••••••••"
				},
				{
					label: "City",
					type: "select",
					options: [
						"Delhi",
						"Mumbai",
						"Bengaluru",
						"Hyderabad",
						"Pune"
					]
				},
				{
					label: "Category",
					value: "Travel Agents"
				}
			]
		}]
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
			"Supplier Code": "supplierCode"
		},
		sections: [{
			title: "MakeMyTrip Partner",
			fields: [
				{
					label: "Partner ID",
					placeholder: "MakeMyTrip partner ID"
				},
				{
					label: "API Key",
					placeholder: "••••••••••••"
				},
				{
					label: "API Secret",
					placeholder: "••••••••••••"
				},
				{
					label: "Supplier Code",
					placeholder: "Partner supplier code"
				}
			]
		}]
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
			"API Version": "apiVersion"
		},
		sections: [{
			title: "Booking.com Connectivity",
			fields: [
				{
					label: "Hotel ID",
					placeholder: "Booking.com property ID"
				},
				{
					label: "Username",
					placeholder: "Partner account username"
				},
				{
					label: "Password",
					placeholder: "••••••••••••"
				},
				{
					label: "API Version",
					type: "select",
					options: ["v2.0", "v1.5"]
				}
			]
		}]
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
			"Endpoint": "endpoint"
		},
		sections: [{
			title: "Yatra Partner",
			fields: [
				{
					label: "Partner ID",
					placeholder: "Yatra partner ID"
				},
				{
					label: "API Key",
					placeholder: "••••••••••••"
				},
				{
					label: "API Secret",
					placeholder: "••••••••••••"
				},
				{
					label: "Endpoint",
					full: true,
					placeholder: "Partner API endpoint"
				}
			]
		}]
	}
];
function Integrations() {
	const [tab, setTab] = (0, import_react.useState)("All");
	const [q, setQ] = (0, import_react.useState)("");
	const [configItem, setConfigItem] = (0, import_react.useState)(null);
	const [busy, setBusy] = (0, import_react.useState)("");
	const { organization } = useAuth();
	const queryClient = useQueryClient();
	const orgSlug = organization?.slug ?? "";
	const integrationsQuery = useQuery({
		queryKey: ["integrations"],
		queryFn: () => api.get("/integrations")
	});
	const channelsQuery = useQuery({
		queryKey: ["channels"],
		queryFn: () => api.get("/channels")
	});
	const metaQuery = useQuery({
		queryKey: ["integrations", "meta-ads"],
		queryFn: () => api.get("/integrations/meta-ads/config")
	});
	const webQuery = useQuery({
		queryKey: ["channels", "whatsapp-web"],
		queryFn: () => api.get("/channels/whatsapp/web"),
		refetchInterval: (query) => {
			const state = query.state.data?.state;
			return state === "connecting" || state === "qr" ? 2e3 : false;
		}
	});
	const providerQueries = {
		"website-form": useQuery({
			queryKey: ["integrations", "website-form"],
			queryFn: () => api.get("/integrations/website-form/config"),
			retry: false
		}),
		"google-sheets": useQuery({
			queryKey: ["integrations", "google-sheets"],
			queryFn: () => api.get("/integrations/google-sheets/config"),
			retry: false
		}),
		"google-ads": useQuery({
			queryKey: ["integrations", "google-ads"],
			queryFn: () => api.get("/integrations/google-ads/config"),
			retry: false
		}),
		"justdial": useQuery({
			queryKey: ["integrations", "justdial"],
			queryFn: () => api.get("/integrations/justdial/config"),
			retry: false
		}),
		"makemytrip": useQuery({
			queryKey: ["integrations", "makemytrip"],
			queryFn: () => api.get("/integrations/makemytrip/config"),
			retry: false
		}),
		"booking-com": useQuery({
			queryKey: ["integrations", "booking-com"],
			queryFn: () => api.get("/integrations/booking-com/config"),
			retry: false
		}),
		"yatra": useQuery({
			queryKey: ["integrations", "yatra"],
			queryFn: () => api.get("/integrations/yatra/config"),
			retry: false
		})
	};
	const refetchProvider = (slug) => providerQueries[slug].refetch();
	const integrationConnected = (item) => {
		if (item.name === "Meta Integration") return Boolean(metaQuery.data?.configured);
		if (item.name === "WhatsApp Integration") return Boolean(channelsQuery.data?.whatsapp.configured || webQuery.data?.linked);
		if (item.name === "Swipe") return Boolean(channelsQuery.data?.razorpay.configured);
		if (item.providerSlug) {
			const q = providerQueries[item.providerSlug];
			return Boolean(q?.data?.configured);
		}
		return false;
	};
	const connectedCount = INTEGRATIONS.filter(integrationConnected).length;
	const isAnyQueryLoading = integrationsQuery.isLoading || channelsQuery.isLoading || metaQuery.isLoading;
	const isAnyQueryError = integrationsQuery.isError || channelsQuery.isError || metaQuery.isError;
	/** Public inbound URL the provider should POST to, when this integration has one. */
	const webhookUrlFor = (item) => {
		if (!orgSlug) return void 0;
		if (item.webhookPath) return `${API_BASE_URL}/inbound/${item.webhookPath}/${orgSlug}`;
		if (item.syncPath) return `${API_BASE_URL}/inbound/${item.syncPath}/${orgSlug}/sync`;
	};
	const list = INTEGRATIONS.filter((i) => {
		const isConnected = integrationConnected(i);
		if (tab === "Connected" && !isConnected) return false;
		if (tab === "Available" && isConnected) return false;
		return (i.name + i.desc).toLowerCase().includes(q.toLowerCase());
	});
	const toggle = async (item, next) => {
		setBusy(item.name);
		try {
			if (item.name === "WhatsApp Integration" && !next) {
				if (webQuery.data?.linked) {
					await api.post("/channels/whatsapp/web/disconnect", {});
					await queryClient.invalidateQueries({ queryKey: ["channels", "whatsapp-web"] });
				}
				if (channelsQuery.data?.whatsapp.configured) await api.delete("/channels/whatsapp");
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
				if (!connection) {
					toast.error("Meta account configuration was not found");
					return;
				}
				await api.post(`/integrations/${connection.id}/disconnect`, {});
				await Promise.all([integrationsQuery.refetch(), metaQuery.refetch()]);
				toast.success("Meta Integration disconnected from the workspace");
				return;
			}
			if (item.providerSlug && !next) {
				await api.delete(`/integrations/${item.providerSlug}/config`);
				await refetchProvider(item.providerSlug);
				toast.success(`${item.name} disconnected from the workspace`);
				return;
			}
			setConfigItem(item);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	const saveConfiguration = async (item, values) => {
		setBusy(item.name);
		try {
			if (item.name === "Meta Integration") {
				const adAccountId = values["Ad Account ID"]?.trim();
				const accessToken = values["Access Token"]?.trim();
				if (!adAccountId) throw new Error("Enter the Meta Ad Account ID");
				if (!accessToken && !metaQuery.data?.hasToken) throw new Error("Enter a Meta access token with ads_read permission");
				await api.put("/integrations/meta-ads/config", {
					adAccountId,
					...accessToken ? { accessToken } : {},
					...values["App ID"]?.trim() ? { appId: values["App ID"].trim() } : {},
					...values["App Secret"]?.trim() ? { appSecret: values["App Secret"].trim() } : {},
					...values["Page ID"]?.trim() ? { pageId: values["Page ID"].trim() } : {},
					...values["Webhook Verify Token"]?.trim() ? { verifyToken: values["Webhook Verify Token"].trim() } : {}
				});
				await Promise.all([integrationsQuery.refetch(), metaQuery.refetch()]);
			} else if (item.name === "WhatsApp Integration") {
				const phoneNumberId = values["Phone Number ID"]?.trim();
				const token = values["Access Token"]?.trim();
				if (!phoneNumberId) throw new Error("Enter the WhatsApp Phone Number ID");
				if (!token && !channelsQuery.data?.whatsapp.hasToken) throw new Error("Enter the WhatsApp access token");
				await api.put("/channels/whatsapp", {
					phoneNumberId,
					...token ? { token } : {}
				});
				await channelsQuery.refetch();
			} else if (item.name === "Swipe") {
				const keyId = values["API Key"]?.trim();
				const keySecret = values["API Secret"]?.trim();
				if (!keyId || !keySecret) throw new Error("Enter the Razorpay API key and secret");
				await api.put("/channels/razorpay", {
					keyId,
					keySecret
				});
				await channelsQuery.refetch();
			} else if (item.providerSlug && item.fieldMap) {
				const body = {};
				for (const [label, key] of Object.entries(item.fieldMap)) {
					const v = values[label]?.trim() ?? "";
					if (v) body[key] = v;
				}
				await api.put(`/integrations/${item.providerSlug}/config`, body);
				await refetchProvider(item.providerSlug);
			} else throw new Error(`${item.name} does not have a backend connector configured yet`);
			toast.success(`${item.name} credentials saved in the workspace`);
			setConfigItem(null);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	const syncFromProvider = async (item) => {
		setBusy(item.name);
		try {
			if (!item.syncPath || !orgSlug) throw new Error("Workspace slug is unavailable — reload the page and try again");
			const result = await api.post(`/inbound/${item.syncPath}/${orgSlug}/sync`, {});
			toast.success(result.message ?? `Imported ${result.synced} leads`);
			await Promise.all([queryClient.invalidateQueries({ queryKey: ["workspace"] }), queryClient.invalidateQueries({ queryKey: ["dashboard"] })]);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	const testConfiguration = async (item) => {
		setBusy(item.name);
		try {
			if (item.name === "Meta Integration") {
				const result = await api.post("/integrations/meta-ads/sync", {});
				toast.success(`Meta API responded with ${result.campaigns.length} campaigns`);
			} else if (item.name === "WhatsApp Integration") {
				if ((await api.get("/channels/whatsapp/web")).linked) {
					toast.success("WhatsApp device is linked and ready to send messages");
					return;
				}
				const result = await api.get("/integrations/test/whatsapp");
				(result.ok ? toast.success : toast.error)(result.message);
			} else {
				const path = item.name === "WhatsApp Integration" ? "whatsapp" : item.name === "Swipe" ? "razorpay" : item.testPath ?? null;
				if (!path) throw new Error(`${item.name} does not have a live connector test yet`);
				const result = await api.get(`/integrations/test/${path}`);
				(result.ok ? toast.success : toast.error)(result.message);
			}
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Integrations",
			subtitle: `${connectedCount} of ${INTEGRATIONS.length} integrations have saved provider credentials`
		}),
		isAnyQueryLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading saved connection status from the workspace…"
		}),
		isAnyQueryError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: [
				"Could not load integration settings:",
				" ",
				errorMessage(integrationsQuery.error ?? channelsQuery.error ?? metaQuery.error)
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
			tabs: [
				"All",
				"Connected",
				"Available"
			],
			value: tab,
			onChange: setTab
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mb-4 flex flex-wrap items-center gap-2",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search integrations...",
				value: q,
				onChange: setQ
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3",
			children: [list.map((item) => {
				const isConnected = integrationConnected(item);
				const Icon = item.icon;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col rounded-[20px] border border-border/70 bg-card p-4 shadow-card",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-11 w-11 shrink-0 place-items-center rounded-[12px] text-white",
								style: { backgroundColor: item.color },
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-foreground",
									children: item.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "mt-0.5 text-xs text-muted-foreground",
									children: item.desc
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: isConnected ? "green" : "gray",
								children: isConnected ? "Credentials saved" : "Not configured"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex flex-wrap items-center gap-2 border-t pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: isConnected ? "outline" : "default",
							disabled: busy !== "",
							onClick: () => void toggle(item, !isConnected),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plug, { className: "h-3.5 w-3.5" }), isConnected ? "Disconnect" : "Configure"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ConfigDrawer, {
							item,
							open: configItem?.name === item.name,
							busy: busy !== "",
							onOpenChange: (open) => {
								if (open) setConfigItem(item);
								else setConfigItem(null);
							},
							onSave: (values) => void saveConfiguration(item, values),
							onTest: () => void testConfiguration(item),
							extra: item.name === "WhatsApp Integration" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WhatsAppQrPanel, {}) : null,
							webhookUrl: webhookUrlFor(item),
							onSync: item.syncPath ? () => void syncFromProvider(item) : void 0,
							trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: "outline",
								children: "Configure"
							})
						})]
					})]
				}, item.name);
			}), list.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "col-span-full rounded-xl border border-dashed bg-card py-10 text-center text-sm text-muted-foreground",
				children: "No integrations match your filters."
			})]
		})
	] });
}
function ConfigDrawer({ item, trigger, open, busy, onOpenChange, onSave, onTest, extra, webhookUrl, onSync }) {
	const [values, setValues] = (0, import_react.useState)({});
	(0, import_react.useEffect)(() => {
		setValues({});
	}, [item.name, open]);
	const wiredSections = item.sections.map((section) => ({
		...section,
		fields: section.fields.map((field) => ({
			...field,
			value: values[field.label] ?? field.value ?? "",
			onChange: (value) => setValues((current) => ({
				...current,
				[field.label]: value
			}))
		}))
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, { children: [item.name, " Configuration"] }) }),
				extra ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: extra
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormBody, { sections: wiredSections })
				}),
				webhookUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CopyRow, {
						label: item.syncPath ? "Sync endpoint — call it from a cron job or press Sync now" : "Inbound webhook URL — paste this in the provider dashboard",
						value: webhookUrl
					})
				}) : null,
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex flex-wrap justify-between gap-2 border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							disabled: busy,
							onClick: onTest,
							children: "Test Connection"
						}), onSync ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							disabled: busy,
							onClick: onSync,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), "Sync now"]
						}) : null]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => onOpenChange(false),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							disabled: busy,
							onClick: () => onSave(values),
							children: "Save"
						})]
					})]
				})
			]
		})]
	});
}
function WhatsAppQrPanel() {
	const queryClient = useQueryClient();
	const [working, setWorking] = (0, import_react.useState)(false);
	const [testTo, setTestTo] = (0, import_react.useState)("");
	const status = useQuery({
		queryKey: ["channels", "whatsapp-web"],
		queryFn: () => api.get("/channels/whatsapp/web"),
		refetchInterval: (query) => {
			const state = query.state.data?.state;
			return state === "connecting" || state === "qr" ? 2e3 : false;
		}
	}).data;
	const state = status?.state ?? "idle";
	const connect = async () => {
		setWorking(true);
		try {
			const next = await api.post("/channels/whatsapp/web/connect", {});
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
			await Promise.all([queryClient.invalidateQueries({ queryKey: ["channels", "whatsapp-web"] }), queryClient.invalidateQueries({ queryKey: ["channels"] })]);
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
			const result = await api.post("/channels/whatsapp/web/test", { to: testTo.trim() });
			if (result.status === "sent") toast.success("Test message sent from your linked number");
			else toast.error(`WhatsApp reported: ${result.status}`);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setWorking(false);
		}
	};
	if (status?.linked) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-emerald-300/60 bg-emerald-50 p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm font-semibold text-emerald-800",
				children: "Linked to your phone"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-0.5 text-xs text-emerald-700",
				children: [status.me ? `Signed in as ${status.me.split(":")[0]}` : "Device connected", " — messages go out from the number you scanned, no Meta Cloud API needed."]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-wrap items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						value: testTo,
						onChange: (event) => setTestTo(event.target.value),
						placeholder: "Test number (919876543210)",
						className: "h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-xs"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						disabled: working,
						onClick: () => void sendTest(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), "Send test"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						disabled: working,
						onClick: () => void unlink(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Unlink, { className: "h-3.5 w-3.5" }), "Unlink"]
					})
				]
			})
		]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-xl border border-border/70 bg-muted/30 p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-start gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#25D366] text-white",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-4 w-4" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0 flex-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold",
						children: "Link with QR code"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: "WhatsApp → Linked devices → Link a device. Scan once and this workspace sends from your existing number. Works without Meta Cloud API credentials."
					})]
				})]
			}),
			status?.qr ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-3 flex flex-col items-center gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
						src: status.qr,
						alt: "WhatsApp pairing QR code",
						className: "h-56 w-56 rounded-lg border bg-white p-2"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "QR refreshes automatically. If it expires, press Refresh."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						disabled: working,
						onClick: () => void connect(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3.5 w-3.5" }), "Refresh QR"]
					})
				]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					disabled: working || state === "connecting",
					onClick: () => void connect(),
					children: [working || state === "connecting" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LoaderCircle, { className: "h-3.5 w-3.5 animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-3.5 w-3.5" }), state === "connecting" ? "Waiting for WhatsApp…" : "Show QR code"]
				})
			}),
			status?.error ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-2 text-xs text-destructive",
				children: status.error
			}) : null
		]
	});
}
function CopyRow({ label, value }) {
	const [copied, setCopied] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-lg border bg-muted/40 p-3",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-xs font-medium text-muted-foreground",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-1 flex items-center gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", {
				className: "min-w-0 flex-1 truncate text-xs",
				children: value
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "outline",
				onClick: () => {
					navigator.clipboard.writeText(value).then(() => {
						setCopied(true);
						window.setTimeout(() => setCopied(false), 1500);
					});
				},
				children: copied ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-3.5 w-3.5" })
			})]
		})]
	});
}
//#endregion
export { Integrations as component };
