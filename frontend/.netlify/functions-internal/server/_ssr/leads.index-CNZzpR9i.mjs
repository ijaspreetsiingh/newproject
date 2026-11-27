import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Mt as MessageCircle, dt as Phone } from "../_libs/lucide-react.mjs";
import { c as DropdownMenuContent, f as DropdownMenuTrigger, l as DropdownMenuItem, o as DropdownMenu, z as meta } from "./kit-DUwfeiWe.mjs";
import { _ as lazyRouteComponent, v as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/leads.index-CNZzpR9i.js
var import_jsx_runtime = require_jsx_runtime();
var $$splitComponentImporter = () => import("./leads.index-DoP4spKO.mjs");
var Route$1 = createFileRoute("/leads/")({
	head: () => meta("Manage Leads", "Manage your leads — capture, assign, call and follow up with DataTablePro & Kanban views."),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
function WaCall({ phone }) {
	const whatsappUrl = phone ? `https://wa.me/${phone.replace(/[^\d]/g, "")}` : void 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex gap-1",
		onClick: (e) => e.stopPropagation(),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				title: "WhatsApp",
				className: "grid h-7 w-7 place-items-center rounded-md bg-success-soft text-success",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
			align: "start",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					disabled: !whatsappUrl,
					onClick: () => whatsappUrl && window.open(whatsappUrl, "_blank", "noopener,noreferrer"),
					children: "Open WhatsApp Web"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					onClick: () => window.location.assign("/whatsapp/chats"),
					children: "Open WhatsApp CRM"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					disabled: !whatsappUrl,
					onClick: () => {
						if (!whatsappUrl) return;
						window.open(`${whatsappUrl}?text=${encodeURIComponent("Hello, thanks for enquiring with our travel team. Please reply with your preferred travel dates and number of travellers.")}`, "_blank", "noopener,noreferrer");
						toast("WhatsApp opened with a draft. Review and send it in WhatsApp.");
					},
					children: "Send Template Message"
				})
			]
		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			title: `Calling${phone ? ` ${phone}` : ""} via Trevion mobile app`,
			disabled: !phone,
			onClick: () => phone && window.location.assign(`tel:${phone.replace(/[^+\d]/g, "")}`),
			className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Phone, { className: "h-3.5 w-3.5" })
		})]
	});
}
//#endregion
export { WaCall as n, Route$1 as t };
