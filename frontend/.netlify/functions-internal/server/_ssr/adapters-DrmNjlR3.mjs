//#region node_modules/.nitro/vite/services/ssr/assets/adapters-DrmNjlR3.js
var MONTHS = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
];
/** Stable positive integer for a backend cuid, used where a screen expects a numeric key. */
function numericId(value) {
	const trailing = value.match(/(\d+)\s*$/);
	if (trailing?.[1]) {
		const parsed = Number(trailing[1]);
		if (Number.isSafeInteger(parsed) && parsed > 0) return parsed;
	}
	let hash = 0;
	for (let i = 0; i < value.length; i += 1) hash = hash * 31 + value.charCodeAt(i) | 0;
	return Math.abs(hash) || 1;
}
/** "08 Oct 2026, 09:05 AM" — the format the table cells already print. */
function formatDateTime(iso) {
	if (!iso) return "—";
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return String(iso);
	const day = String(date.getDate()).padStart(2, "0");
	const month = MONTHS[date.getMonth()] ?? "";
	const year = date.getFullYear();
	let hours = date.getHours();
	const minutes = String(date.getMinutes()).padStart(2, "0");
	const suffix = hours >= 12 ? "PM" : "AM";
	hours = hours % 12 || 12;
	return `${day} ${month} ${year}, ${String(hours).padStart(2, "0")}:${minutes} ${suffix}`;
}
/** "08 Oct 2026" — date-only cells. */
function formatDate(iso) {
	if (!iso) return "—";
	const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
	const date = dateOnly ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])) : new Date(iso);
	if (Number.isNaN(date.getTime())) return String(iso);
	return `${String(date.getDate()).padStart(2, "0")} ${MONTHS[date.getMonth()] ?? ""} ${date.getFullYear()}`;
}
/** Reads a string out of a record's free-form `extra` bag. */
function extraString(record, key, fallback = "") {
	const value = record.extra?.[key];
	return typeof value === "string" && value ? value : fallback;
}
function extraNumber(record, key, fallback = 0) {
	const value = record.extra?.[key];
	if (typeof value === "number" && Number.isFinite(value)) return value;
	if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value);
	return fallback;
}
function extraBool(record, key, fallback = false) {
	const value = record.extra?.[key];
	if (typeof value === "boolean") return value;
	if (value === "true") return true;
	if (value === "false") return false;
	return fallback;
}
/**
* The lead board's status vocabulary is richer than the workspace default.
* A backend status is kept as-is; one of the older seed statuses is mapped onto
* the closest real stage so filters and KPI cards keep working.
*/
var LEAD_STATUS_ALIASES = {
	Fresh: "New",
	Contacted: "Call Back",
	Qualified: "Interested",
	Quoted: "Quotation Sent",
	Won: "Converted",
	Lost: "Not Interested"
};
/**
* The reverse of the alias map. The API's canonical statuses are what the
* reports count (`Quoted`, `Won`, `Lost`), so a screen click is translated back
* to them instead of inventing a second vocabulary in the database.
*/
var LEAD_STATUS_TO_API = {
	"Call Back": "Contacted",
	Interested: "Qualified",
	"Quotation Sent": "Quoted",
	Converted: "Won",
	"Not Interested": "Lost"
};
function leadStatusToApi(status) {
	return LEAD_STATUS_TO_API[status] ?? status;
}
function leadStatus(status) {
	return LEAD_STATUS_ALIASES[status] ?? status;
}
function leadStage(record) {
	if (record.stage === "Hot" || record.stage === "Warm" || record.stage === "Cold") return record.stage;
	const extraStage = record.extra?.["stage"];
	if (extraStage === "Hot" || extraStage === "Warm" || extraStage === "Cold") return extraStage;
	return "Warm";
}
/** One backend lead row as the leads table wants it. */
function recordToLead(record) {
	return {
		id: numericId(record.reference || record.id),
		recordId: record.id,
		reference: record.reference,
		name: record.name,
		phone: record.phone,
		email: record.email,
		source: record.source || "Manual",
		status: leadStatus(record.status),
		stage: leadStage(record),
		assigned: record.owner || "Unassigned",
		created: formatDateTime(record.createdAt),
		dest: record.destination || "—",
		pax: record.pax && record.pax > 0 ? record.pax : extraNumber(record, "pax", 1),
		budget: record.amount,
		updatedAt: record.updatedAt,
		notes: record.notes,
		detail: record.detail
	};
}
var FOLLOWUP_TYPES = {
	Call: "Call",
	"Phone call": "Call",
	WhatsApp: "WhatsApp",
	Meeting: "Meeting",
	Email: "Email"
};
function taskPriority(priority) {
	if (priority === "High" || priority === "Urgent") return "High";
	if (priority === "Low") return "Low";
	return "Medium";
}
/**
* The task API does not store a lead name; when a task is created from a lead
* the notes start with "Follow up with <Name>" or contain "Auto-created from
* Lead …". Extract the person name from those known prefixes; fall back to
* the contact phone so the row is still meaningful.
*/
function taskLeadName(task) {
	const withMatch = task.notes?.match(/follow up (?:with|for)\s+([A-Za-z .]+)/i);
	if (withMatch?.[1]?.trim()) return withMatch[1].trim().replace(/\s*[-–—].*$/, "").slice(0, 40).trim();
	if (task.relatedModule && task.relatedRecordId) return `Linked ${task.relatedModule} record`;
	return task.contactPhone || "Unlinked follow-up";
}
function taskToFollowUp(task) {
	const due = /* @__PURE__ */ new Date(`${task.date.slice(0, 10)}T09:00:00`);
	const dueDay = Number(task.date.slice(8, 10)) || due.getDate();
	return {
		id: numericId(task.id),
		taskId: task.id,
		title: task.title,
		lead: taskLeadName(task),
		phone: task.contactPhone,
		dest: "",
		due: formatDate(task.date),
		dueIso: task.date,
		dueDay,
		time: task.date.length > 10 ? task.date.slice(11, 16) : "09:00",
		assigned: task.owner || "Unassigned",
		type: FOLLOWUP_TYPES[task.type] ?? "Call",
		priority: taskPriority(task.priority),
		state: task.state,
		budget: 0,
		pax: 0,
		notes: task.notes,
		outcome: task.outcome || (task.done ? "Connected" : "—"),
		log: [{
			time: formatDateTime(task.createdAt),
			text: `Follow-up created — ${task.title}`,
			tone: "blue"
		}]
	};
}
//#endregion
export { formatDateTime as a, recordToLead as c, formatDate as i, taskToFollowUp as l, extraNumber as n, leadStatusToApi as o, extraString as r, numericId as s, extraBool as t };
