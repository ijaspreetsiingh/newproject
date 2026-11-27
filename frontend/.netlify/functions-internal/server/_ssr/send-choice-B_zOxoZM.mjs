import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Mt as MessageCircle, Rt as Mail, q as Send } from "../_libs/lucide-react.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as whatsappWebUrl, n as mailtoUrl, r as sendInCrmWhatsApp, t as logOutboundActivity } from "./messaging-BDKULwJE.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/send-choice-B_zOxoZM.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
/**
* Asks where an outbound document/update should be sent: the CRM WhatsApp
* inbox (through the connected provider), WhatsApp Web, or email. Every send
* action on quotations, invoices and itineraries goes through this so the user
* is never silently thrown to an external site.
*/
function SendChoice({ trigger, name, phone, email, message, subject = "Travel update", recordId, disabled }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [sending, setSending] = (0, import_react.useState)(false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: disabled ? "cursor-not-allowed" : void 0,
				children: trigger
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Send to ", name] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-[12px] border border-border/70 bg-muted/25 p-3 text-sm",
						children: message
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-muted-foreground",
						children: "CRM WhatsApp sends through your connected WhatsApp provider and keeps the message in the lead timeline. WhatsApp Web opens the chat in your browser."
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap justify-end gap-2",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								disabled: !email,
								title: email ? `Email ${name}` : "No email address saved",
								onClick: () => {
									const url = mailtoUrl(email, subject, message);
									if (!url) {
										toast.error("Add an email address before sending an email");
										return;
									}
									logOutboundActivity({
										recordId,
										type: "email",
										body: message,
										meta: { subject }
									});
									setOpen(false);
									window.location.href = url;
									toast.info("Email draft opened. Review and send it from your mail app.");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Mail, { className: "h-4 w-4" }), "Email"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								variant: "outline",
								disabled: !phone,
								onClick: () => {
									const url = whatsappWebUrl(phone, message);
									if (!url) {
										toast.error("Add a valid phone number before opening WhatsApp");
										return;
									}
									logOutboundActivity({
										recordId,
										type: "whatsapp",
										body: message,
										meta: { channel: "WhatsApp Web" }
									});
									setOpen(false);
									window.open(url, "_blank", "noopener,noreferrer");
									toast.info("WhatsApp Web opened. Review and send the message there.");
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), "WhatsApp Web"]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								disabled: sending || !phone,
								onClick: async () => {
									if (!phone) {
										toast.error("Add a valid phone number before sending");
										return;
									}
									setSending(true);
									try {
										const result = await sendInCrmWhatsApp({
											name,
											phone,
											email,
											message,
											recordId
										});
										setOpen(false);
										if (result.delivery === "sent") toast.success(`Message sent to ${name}`);
										else toast.success("Message saved in the CRM WhatsApp inbox. Provider delivery is queued.");
									} catch (error) {
										toast.error(error instanceof Error ? error.message : "Could not send WhatsApp message");
									} finally {
										setSending(false);
									}
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" }), sending ? "Sending…" : "CRM WhatsApp"]
							})
						]
					})
				]
			})]
		})]
	});
}
//#endregion
export { SendChoice as t };
