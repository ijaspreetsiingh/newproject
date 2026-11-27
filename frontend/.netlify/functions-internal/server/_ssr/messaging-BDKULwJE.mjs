import { a as api } from "./client-DkmsE4TM.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/messaging-BDKULwJE.js
/**
* Shared outbound-message helpers.
*
* Every screen that offers "Send WhatsApp" must give the user a real choice:
* send through the CRM inbox/provider, open WhatsApp Web, or send an email.
* Keeping the endpoint calls here means the behaviour stays identical on
* leads, quotations, invoices and bookings.
*/
function whatsappDigits(phone) {
	return (phone ?? "").replace(/\D/g, "");
}
function whatsappWebUrl(phone, message) {
	const digits = whatsappDigits(phone);
	if (!digits) return null;
	return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
function mailtoUrl(email, subject, message) {
	if (!email) return null;
	return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
}
/** Finds the existing thread for this contact, or creates one, then sends. */
async function sendInCrmWhatsApp(input) {
	const phone = whatsappDigits(input.phone);
	if (!phone) throw new Error("Add a valid phone number before sending on WhatsApp");
	let conversationId;
	try {
		conversationId = ((await api.get("/conversations", { query: { pageSize: 500 } })).items ?? []).find((item) => whatsappDigits(item.contactPhone) === phone)?.id;
	} catch {}
	if (!conversationId) conversationId = (await api.post("/conversations", {
		channel: "WhatsApp",
		contactName: input.name,
		contactPhone: input.phone,
		contactEmail: input.email ?? "",
		status: "In progress"
	})).id;
	const response = await api.post(`/conversations/${conversationId}/messages`, {
		body: input.message,
		channel: "WhatsApp",
		direction: "out"
	});
	if (input.recordId) await api.post(`/timeline/${input.recordId}`, {
		type: "whatsapp",
		body: input.message,
		meta: {
			conversationId,
			delivery: response.delivery ?? null,
			event: "whatsapp_sent"
		}
	}).catch(() => void 0);
	return {
		conversationId,
		delivery: response.delivery ?? null
	};
}
/** Logs an outbound email/WhatsApp draft opened outside the CRM. */
async function logOutboundActivity(input) {
	if (!input.recordId) return;
	await api.post(`/timeline/${input.recordId}`, {
		type: input.type,
		body: input.body,
		...input.meta ? { meta: input.meta } : {}
	}).catch(() => void 0);
}
//#endregion
export { whatsappWebUrl as a, whatsappDigits as i, mailtoUrl as n, sendInCrmWhatsApp as r, logOutboundActivity as t };
