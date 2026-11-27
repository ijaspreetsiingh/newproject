import { z as meta } from "./kit-DUwfeiWe.mjs";
import { _ as lazyRouteComponent, v as createFileRoute } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as STAFF } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/follow-ups-Bha5fgoX.js
var $$splitComponentImporter = () => import("./follow-ups-DOOnd1y3.mjs");
var Route = createFileRoute("/follow-ups")({
	head: () => meta("Follow Ups", "Work every overdue, due-today and upcoming follow up across your travel sales team."),
	component: lazyRouteComponent($$splitComponentImporter, "component")
});
var NAMES = [
	"Tushar Mohan",
	"Aman Khanna",
	"Riya Sethi",
	"Sahil Bansal",
	"Nikita Chopra",
	"Harsh Agarwal",
	"Simran Dutta",
	"Varun Jain",
	"Ishita Grover",
	"Gaurav Sood",
	"Megha Mittal",
	"Kunal Ahuja"
];
var TITLES = [
	"Call for deal confirmation",
	"Send revised quotation",
	"Confirm hotel booking",
	"Payment reminder",
	"Share Manali itinerary",
	"Finalize meeting",
	"Call back — Goa package",
	"WhatsApp brochure follow up",
	"Email Dubai quotation",
	"Confirm cab transfer"
];
var DESTS = [
	"Manali",
	"Goa",
	"Kashmir",
	"Kerala",
	"Dubai",
	"Bali",
	"Thailand",
	"Ladakh",
	"Shimla",
	"Andaman"
];
var TYPES = [
	"Call",
	"WhatsApp",
	"Meeting",
	"Email"
];
var PRIOS = [
	"High",
	"Medium",
	"Low"
];
var TIMES = [
	"10:00 AM",
	"11:30 AM",
	"02:30 PM",
	"03:20 PM",
	"04:15 PM",
	"06:00 PM",
	"07:30 PM",
	"08:40 PM"
];
var NOTES = [
	"Client asked for revised Manali quote",
	"Wants 3N/4D Goa with flights",
	"Budget is tight, needs EMI options",
	"Comparing Dubai vs Bali",
	"Family of 4, needs Innova cab",
	"Waiting for passport copy"
];
var CALL_OUTCOMES = [
	"Connected",
	"No Answer",
	"Busy",
	"Switch Off",
	"Wrong Number"
];
var pick = (a, i) => a[i % a.length];
Array.from({ length: 36 }, (_, i) => {
	const state = i % 9 === 0 ? "Overdue" : i % 9 === 1 ? "Due Today" : i % 9 <= 5 ? "Upcoming" : "Completed";
	const dueDay = state === "Overdue" ? 17 + i % 5 : state === "Due Today" ? 23 : state === "Upcoming" ? 24 + i % 5 : 8 + i % 14;
	const time = pick(TIMES, i);
	const staff = pick(STAFF, i + 2);
	const log = [{
		time: `${String(dueDay).padStart(2, "0")} Nov 2026, ${time}`,
		text: `Follow-up created — ${pick(TITLES, i)}`,
		tone: "blue"
	}];
	if (state === "Completed") log.push({
		time: `${String(dueDay).padStart(2, "0")} Nov 2026, 06:20 PM`,
		text: `Marked complete by ${staff}`,
		tone: "green"
	});
	return {
		id: 5001 + i,
		title: pick(TITLES, i),
		lead: pick(NAMES, i * 3 + 1),
		phone: `+91 9${String(812345670 + i * 7919).slice(0, 9)}`,
		dest: pick(DESTS, i),
		due: `${String(dueDay).padStart(2, "0")} Nov 2026, ${time}`,
		dueIso: (/* @__PURE__ */ new Date(`${String(dueDay).padStart(2, "0")} Nov 2026 ${time}`)).toISOString(),
		dueDay,
		time,
		assigned: staff,
		type: pick(TYPES, i),
		priority: pick(PRIOS, i + (state === "Overdue" ? 0 : 1)),
		state,
		budget: 45e3 + i % 9 * 12500,
		pax: i % 4 + 1,
		notes: pick(NOTES, i),
		outcome: state === "Completed" ? "Connected" : "—",
		log
	};
});
//#endregion
export { Route as n, CALL_OUTCOMES as t };
