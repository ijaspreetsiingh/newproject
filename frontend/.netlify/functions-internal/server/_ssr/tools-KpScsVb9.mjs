import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Et as useTools, Q as useMe } from "./hooks-BX3CM8Hn.mjs";
import { K as Server, Rt as Mail, an as HardDrive, q as Send, qn as CalendarDays, u as Users } from "../_libs/lucide-react.mjs";
import { S as Pill, _ as FormDrawer, n as Card, x as PageHeader } from "./kit-DUwfeiWe.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/tools-KpScsVb9.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var GOOGLE = [
	{
		name: "Gmail",
		desc: "Send and receive client emails from the CRM inbox.",
		icon: Mail,
		color: "#EA4335"
	},
	{
		name: "Drive",
		desc: "Attach and sync itineraries, vouchers and documents.",
		icon: HardDrive,
		color: "#0F9D58"
	},
	{
		name: "Calendar",
		desc: "Sync follow ups, meetings and travel dates.",
		icon: CalendarDays,
		color: "#4285F4"
	}
];
var MICROSOFT = [{
	name: "Outlook",
	desc: "Two-way email sync with your Outlook mailbox.",
	icon: Mail,
	color: "#0078D4"
}, {
	name: "Teams",
	desc: "Share quotations and chat with your sales team.",
	icon: Users,
	color: "#6264A7"
}];
var smtpForm = [{
	title: "SMTP Server",
	fields: [
		{
			label: "SMTP Host",
			placeholder: "smtp.your-provider.com"
		},
		{
			label: "Port",
			type: "number",
			value: "587"
		},
		{
			label: "Username",
			placeholder: "mailbox@your-domain.com"
		},
		{
			label: "Password",
			placeholder: "••••••••••••"
		},
		{
			label: "From Address",
			placeholder: "notifications@your-domain.com"
		},
		{
			label: "Encryption",
			type: "select",
			options: [
				"TLS",
				"SSL",
				"None"
			]
		}
	]
}];
function Tools() {
	const toolsQuery = useTools();
	const meQuery = useMe();
	const tools = Array.isArray(toolsQuery.data) ? toolsQuery.data : [];
	const [busy, setBusy] = (0, import_react.useState)("");
	const connection = (provider) => tools.find((tool) => tool.provider === provider);
	const status = (provider) => connection(provider)?.status ?? "Not connected";
	const customConnected = connection("smtp")?.connected ?? false;
	const connectedCount = tools.filter((tool) => tool.connected).length;
	const totalCount = GOOGLE.length + MICROSOFT.length + 1;
	const toggle = async (provider) => {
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
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	const testConnection = async (provider) => {
		setBusy(provider);
		try {
			const result = await api.post(`/tools/${provider}/test`, {});
			(result.ok ? toast.success : toast.error)(result.message);
			await toolsQuery.refetch();
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	const sendSmtpTest = async () => {
		const address = meQuery.data?.user.email;
		if (!address) {
			toast.error("Your account email is not available for the test message");
			return;
		}
		setBusy("smtp");
		try {
			const result = await api.post("/channels/email/test", { to: address });
			if (result.queued || result.status === "queued") toast.info(`Test email queued for ${address}; delivery is not yet confirmed.`);
			else toast.success(`Test email sent to ${address}`);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	const saveSmtp = async (values) => {
		setBusy("smtp");
		try {
			await api.put("/channels/email", {
				host: values["SMTP Host"],
				port: Number(values["Port"] || 587),
				user: values["Username"],
				pass: values["Password"] || void 0,
				from: values["From Address"] || values["Username"],
				secure: values["Encryption"] === "SSL"
			});
			toast.success("SMTP settings saved to the workspace");
			await toolsQuery.refetch();
		} catch (error) {
			toast.error(errorMessage(error));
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
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy("");
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Tools",
			subtitle: "Manage connected productivity and email tools."
		}),
		toolsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-4 text-sm text-muted-foreground",
			children: "Loading integration status from your workspace…"
		}),
		toolsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-4 text-sm text-destructive",
			children: ["Could not load integration status: ", errorMessage(toolsQuery.error)]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
			title: "Connected Accounts",
			className: "mb-5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-3 sm:grid-cols-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryTile, {
						label: "Google Workspace",
						value: `${[
							"gmail",
							"google-drive",
							"google-calendar"
						].filter((provider) => connection(provider)?.connected).length}/${GOOGLE.length}`,
						connected: [
							"gmail",
							"google-drive",
							"google-calendar"
						].some((provider) => connection(provider)?.connected)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryTile, {
						label: "Microsoft 365",
						value: `${["outlook", "teams"].filter((provider) => connection(provider)?.connected).length}/${MICROSOFT.length}`,
						connected: ["outlook", "teams"].some((provider) => connection(provider)?.connected)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SummaryTile, {
						label: "Custom Email",
						value: customConnected ? "Connected" : "Not connected",
						connected: customConnected
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-3 text-xs text-muted-foreground",
				children: [
					connectedCount,
					" of ",
					totalCount,
					" tools connected."
				]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Google Workspace Tools",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: GOOGLE.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolRow, {
							tool: t,
							status: status(t.name === "Drive" ? "google-drive" : t.name === "Calendar" ? "google-calendar" : "gmail"),
							busy: busy !== "",
							onToggle: () => void toggle(t.name === "Drive" ? "google-drive" : t.name === "Calendar" ? "google-calendar" : "gmail"),
							onTest: () => void testConnection(t.name === "Drive" ? "google-drive" : t.name === "Calendar" ? "google-calendar" : "gmail")
						}, t.name))
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Microsoft Toolkit",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: MICROSOFT.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ToolRow, {
							tool: t,
							status: status(t.name === "Outlook" ? "outlook" : "teams"),
							busy: busy !== "",
							onToggle: () => void toggle(t.name === "Outlook" ? "outlook" : "teams"),
							onTest: () => void testConnection(t.name === "Outlook" ? "outlook" : "teams")
						}, t.name))
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Custom Email Connection",
					className: "lg:col-span-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-violet-soft text-violet",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Server, { className: "h-5 w-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm font-semibold text-foreground",
										children: "SMTP Mail Server"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: "Send invoices, vouchers and follow-up emails from your own domain."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "mt-2 text-xs text-muted-foreground",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "Gmail:" }),
											" host ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "smtp.gmail.com" }),
											", port ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "587" }),
											", encryption ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "TLS" }),
											", username your Gmail address, password an ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", { children: "App Password" }),
											" (Google Account → Security → 2-Step Verification → App passwords). Outlook: host ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "smtp.office365.com" }),
											", port ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: "587" }),
											"."
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: customConnected ? "green" : "gray",
								children: customConnected ? "Connected" : "Disconnected"
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex flex-wrap items-center gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: customConnected ? "outline" : "default",
								disabled: busy !== "",
								onClick: () => void disconnectSmtp(),
								children: customConnected ? "Disconnect" : "Not configured"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
								title: "SMTP Settings",
								sections: smtpForm,
								onSubmit: (values) => void saveSmtp(values),
								trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "outline",
									children: "Configure SMTP"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "outline",
								disabled: busy !== "" || !customConnected,
								onClick: () => void sendSmtpTest(),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), "Send Test Email"]
							})
						]
					})]
				})
			]
		})
	] });
}
function SummaryTile({ label, value, connected }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "rounded-[14px] border border-border/70 bg-muted/25 p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs font-medium text-muted-foreground",
				children: label
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1 text-lg font-bold text-foreground",
				children: value
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: connected ? "green" : "gray",
				children: connected ? "Active" : "Inactive"
			})
		]
	});
}
function ToolRow({ tool, status, busy, onToggle, onTest }) {
	const connected = status === "Connected";
	const Icon = tool.icon;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid h-10 w-10 shrink-0 place-items-center rounded-lg text-white",
				style: { backgroundColor: tool.color },
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-semibold text-foreground",
					children: tool.name
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: tool.desc
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: connected ? "green" : status === "Pending verification" ? "orange" : "gray",
				children: status
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "outline",
				disabled: busy || !connected,
				onClick: onTest,
				children: "Test"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: connected ? "outline" : "default",
				disabled: busy,
				onClick: onToggle,
				children: status === "Not connected" ? "Set up" : connected ? "Disconnect" : "Remove"
			})
		]
	});
}
//#endregion
export { Tools as component };
