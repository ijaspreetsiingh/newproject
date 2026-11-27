import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Lt as useUpdateRecord, St as useTimeline, T as useCreateRecord, rt as useModuleRecords, st as usePaymentLedger, u as useBulkRecordAction, ut as useRecordPayment } from "./hooks-BX3CM8Hn.mjs";
import { $t as IndianRupee, C as TrendingUp, D as Ticket, Fn as CircleCheck, Kt as LayoutList, Lt as MapPin, Q as RotateCcw, Rn as ChevronDown, W as Share2, Xn as Bus, Y as Save, Yn as CalendarCheck, c as Wallet, g as UserCog, hn as FilePlusCorner, jn as Circle, lt as Plane, nt as Receipt, pn as FileText, q as Send, qt as LayoutGrid, rr as BedDouble, u as Users, wn as Compass, xn as Download } from "../_libs/lucide-react.mjs";
import { A as SheetTrigger, C as Progress, D as SheetContent, E as Sheet, F as Stepper, I as TabBar, L as Timeline, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, T as SegmentedControl, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, t as Avatar, w as SearchBox, x as PageHeader, y as KanbanBoard } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { c as recordToLead, i as formatDate } from "./adapters-DrmNjlR3.mjs";
import { a as STAFF, c as inr, r as LEADS, t as DESTS } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { n as WaCall } from "./leads.index-CNZzpR9i.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/bookings-gMwnRfD2.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function recordToBooking(record) {
	const extra = record.extra ?? {};
	const startISO = (record.date || record.createdAt).slice(0, 10);
	const endISO = String(extra["returnDate"] ?? startISO);
	const daysTo = Math.ceil(((/* @__PURE__ */ new Date(`${startISO}T00:00:00`)).getTime() - Date.now()) / 864e5);
	const status = record.status === "In progress" ? "On Trip" : record.status === "Draft" || record.status === "Pending" || record.status === "On hold" ? "Draft" : record.status === "Completed" || record.status === "Cancelled" ? record.status : "Confirmed";
	const paid = Number(extra["received"] ?? extra["paid"]) || 0;
	const paymentStatus = paid >= record.amount && record.amount > 0 ? "Paid" : paid > 0 ? "Partial" : "Unpaid";
	return {
		id: record.reference || record.id,
		recordId: record.id,
		tour: record.detail || record.name,
		customer: record.name,
		phone: record.phone,
		email: record.email,
		guests: record.pax ?? 1,
		dest: record.destination,
		start: formatDate(startISO),
		end: formatDate(endISO),
		startISO,
		endISO,
		days: Math.max(1, Number(extra["days"]) || Math.ceil(((/* @__PURE__ */ new Date(`${endISO}T00:00:00`)).getTime() - (/* @__PURE__ */ new Date(`${startISO}T00:00:00`)).getTime()) / 864e5) || 1),
		arrival: String(extra["arrival"] ?? "—"),
		arrivalTime: String(extra["arrivalTime"] ?? "—"),
		arrivalPrec: String(extra["arrivalPrec"] ?? "—"),
		returnTrain: String(extra["returnTrain"] ?? "—"),
		dropTime: String(extra["dropTime"] ?? "—"),
		dropPrec: String(extra["dropPrec"] ?? "—"),
		pkg: record.amount,
		paid,
		status,
		paymentStatus,
		daysTo,
		ops: record.owner || "Unassigned",
		driver: String(extra["driver"] ?? "—"),
		vehicle: String(extra["vehicle"] ?? "—"),
		extra,
		documents: Array.isArray(extra["documents"]) ? extra["documents"] : []
	};
}
var TOURISH = [
	"Delight",
	"Getaway",
	"Explorer",
	"Signature",
	"Family Special",
	"Honeymoon",
	"Group Tour",
	"Luxury Retreat"
];
var FLIGHTS = [
	"AI-865",
	"6E-2043",
	"SG-819",
	"UK-995",
	"6E-6117",
	"IX-1224"
];
var TRAINS = [
	"Rajdhani 12951",
	"Shatabdi 12007",
	"Duronto 12213",
	"Tejas 82501"
];
var TIMES = [
	"06:45",
	"09:20",
	"11:05",
	"14:20",
	"17:40",
	"21:15",
	"23:05"
];
var STATUS_CYCLE = [
	"Confirmed",
	"On Trip",
	"Draft",
	"Completed",
	"Confirmed",
	"Cancelled",
	"On Trip",
	"Confirmed",
	"Completed",
	"Draft",
	"Confirmed",
	"On Trip"
];
var VEHICLES = [
	"Innova Crysta · HP-01-AB-4521",
	"Tempo Traveller 12-seater · HP-01-TT-8890",
	"Force Urbania · MH-12-XY-1122",
	"Sedan Dzire · GA-03-CD-7788"
];
var HOTELS = [
	"The Himalayan, Manali",
	"Taj Exotica, Goa",
	"Dal View Resort, Srinagar",
	"Backwater Bliss, Alleppey",
	"Rixos Premium, Dubai",
	"The Oberoi, Shimla"
];
var pad = (n) => String(n).padStart(2, "0");
var pmtOf = (pkg, paid) => paid >= pkg ? "Paid" : paid > 0 ? "Partial" : "Unpaid";
!LEADS.length || LEADS.slice(0, 30).map((l, i) => {
	const dest = DESTS[i % DESTS.length];
	const pkg = 42e3 + i % 8 * 21e3;
	const paid = i % 5 === 4 ? 0 : pkg - i % 4 * 9e3 - i % 3 * 3e3;
	const sd = 2 + i % 26;
	const ed = Math.min(30, sd + 4);
	return {
		id: `TRV-2026-${1041 + i}`,
		tour: `${dest} ${TOURISH[i % TOURISH.length]}`,
		customer: l.name,
		phone: l.phone,
		email: l.email,
		guests: l.pax + 1,
		dest,
		start: `${pad(sd)} Dec 2026`,
		end: `${pad(ed)} Dec 2026`,
		startISO: `2026-12-${pad(sd)}`,
		days: 5,
		arrival: FLIGHTS[i % FLIGHTS.length],
		arrivalTime: TIMES[i % TIMES.length],
		arrivalPrec: i % 3 === 0 ? "Delayed 25m" : "On time",
		returnTrain: TRAINS[i % TRAINS.length],
		dropTime: TIMES[(i + 3) % TIMES.length],
		dropPrec: i % 4 === 0 ? "Early 10m" : "On time",
		pkg,
		paid,
		status: STATUS_CYCLE[i % STATUS_CYCLE.length],
		paymentStatus: pmtOf(pkg, paid),
		daysTo: i % 12,
		ops: l.assigned === "Unassigned" ? STAFF[i % STAFF.length] : l.assigned,
		driver: STAFF[(i + 5) % STAFF.length],
		vehicle: VEHICLES[i % VEHICLES.length],
		extra: {},
		documents: []
	};
});
var TABS = [
	"All",
	"Draft",
	"Confirmed",
	"On Trip",
	"Completed",
	"Cancelled"
];
var KANBAN_COLS = [
	{
		key: "Draft",
		title: "Draft",
		tone: "gray"
	},
	{
		key: "Confirmed",
		title: "Confirmed",
		tone: "green"
	},
	{
		key: "On Trip",
		title: "On Trip",
		tone: "violet"
	},
	{
		key: "Completed",
		title: "Completed",
		tone: "blue"
	},
	{
		key: "Cancelled",
		title: "Cancelled",
		tone: "red"
	}
];
function Bookings() {
	const staffOptions = useStaffOptions();
	const bookingsQuery = useModuleRecords("bookings", { pageSize: 500 });
	const createBooking = useCreateRecord("bookings");
	const updateBooking = useUpdateRecord("bookings");
	const bulkBookings = useBulkRecordAction("bookings");
	const rows = (0, import_react.useMemo)(() => (bookingsQuery.data?.items ?? []).map(recordToBooking), [bookingsQuery.data]);
	const [view, setView] = (0, import_react.useState)("table");
	const [tab, setTab] = (0, import_react.useState)("All");
	const [q, setQ] = (0, import_react.useState)("");
	const [fDest, setFDest] = (0, import_react.useState)("All");
	const [fOps, setFOps] = (0, import_react.useState)("All");
	const [fPay, setFPay] = (0, import_react.useState)("All");
	const [from, setFrom] = (0, import_react.useState)("");
	const [to, setTo] = (0, import_react.useState)("");
	const [active, setActive] = (0, import_react.useState)(null);
	const filtered = rows.filter((b) => tab === "All" || b.status === tab).filter((b) => (b.customer + b.id + b.dest + b.tour + b.ops).toLowerCase().includes(q.toLowerCase()) && (fDest === "All" || b.dest === fDest) && (fOps === "All" || b.ops === fOps) && (fPay === "All" || b.paymentStatus === fPay) && (!from || b.startISO >= from) && (!to || b.startISO <= to));
	const confirmed = rows.filter((b) => b.status === "Confirmed").length;
	const onTrip = rows.filter((b) => b.status === "On Trip").length;
	const departures = rows.filter((b) => b.daysTo <= 7 && (b.status === "Confirmed" || b.status === "On Trip")).length;
	const bookedValue = rows.filter((b) => b.status !== "Cancelled").reduce((s, b) => s + b.pkg, 0);
	const received = rows.filter((b) => b.status !== "Cancelled").reduce((s, b) => s + b.paid, 0);
	const dueBalance = bookedValue - received;
	const avgValue = Math.round(bookedValue / Math.max(1, rows.length));
	const tabCount = (t) => t === "All" ? rows.length : rows.filter((b) => b.status === t).length;
	const openDrawer = (b) => setActive(b);
	const cols = [
		{
			key: "id",
			label: "Booking / Tour",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-semibold text-primary",
				children: b.id
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: b.tour
			})] }),
			sortValue: (b) => b.id
		},
		{
			key: "customer",
			label: "Customer & Guests",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: b.customer,
					size: 30,
					tone: "blue"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "font-medium",
					children: b.customer
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground",
					children: [
						b.guests,
						" pax · ",
						b.phone
					]
				})] })]
			}),
			sortValue: (b) => b.customer
		},
		{
			key: "dest",
			label: "Destination",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: b.dest
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-xs text-muted-foreground",
				children: [
					b.start,
					" → ",
					b.end
				]
			})] }),
			sortValue: (b) => b.dest
		},
		{
			key: "pkg",
			label: "Booked Value",
			align: "right",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: inr(b.pkg)
			}),
			sortValue: (b) => b.pkg
		},
		{
			key: "balance",
			label: "Balance Due",
			align: "right",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: b.pkg - b.paid > 0 ? "font-medium text-destructive" : "font-medium text-success",
				children: inr(b.pkg - b.paid)
			}),
			sortValue: (b) => b.pkg - b.paid
		},
		{
			key: "pay",
			label: "Payment",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: b.paymentStatus }),
			sortValue: (b) => b.paymentStatus
		},
		{
			key: "status",
			label: "Status",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: b.status }),
			sortValue: (b) => b.status
		},
		{
			key: "ops",
			label: "Ops Owner",
			render: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: b.ops
			}),
			sortValue: (b) => b.ops
		},
		{
			key: "act",
			label: "Quick",
			render: () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				onClick: (e) => e.stopPropagation(),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WaCall, {})
			}),
			hideable: false
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Travel Bookings",
			subtitle: `${rows.length} bookings · ${departures} departures in 7 days · ${inr(dueBalance)} due to collect`,
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => downloadCsv("booking-register.csv", [
					{
						key: "id",
						label: "Booking reference"
					},
					{
						key: "customer",
						label: "Customer"
					},
					{
						key: "phone",
						label: "Phone"
					},
					{
						key: "email",
						label: "Email"
					},
					{
						key: "tour",
						label: "Tour"
					},
					{
						key: "dest",
						label: "Destination"
					},
					{
						key: "startISO",
						label: "Departure"
					},
					{
						key: "endISO",
						label: "Return"
					},
					{
						key: "guests",
						label: "Travellers"
					},
					{
						key: "pkg",
						label: "Booking value"
					},
					{
						key: "paid",
						label: "Received"
					},
					{
						key: "status",
						label: "Status"
					},
					{
						key: "ops",
						label: "Operations owner"
					}
				], filtered),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookingWizard, {
				onSave: (b) => {
					createBooking.mutateAsync({
						name: b.customer,
						detail: b.tour,
						destination: b.dest,
						date: b.startISO,
						amount: b.pkg,
						pax: b.guests,
						email: b.email,
						phone: b.phone,
						status: "Draft",
						owner: b.ops,
						extra: {
							...b.extra,
							returnDate: b.endISO ?? "",
							days: b.days,
							arrival: b.arrival,
							arrivalTime: b.arrivalTime,
							arrivalPrec: b.arrivalPrec,
							returnTrain: b.returnTrain,
							dropTime: b.dropTime,
							dropPrec: b.dropPrec,
							paid: b.paid,
							driver: b.driver,
							vehicle: b.vehicle
						}
					}).then(async (saved) => {
						const sourceLeadId = typeof b.extra["sourceLeadId"] === "string" ? b.extra["sourceLeadId"] : "";
						if (sourceLeadId) await api.post("/relations", {
							fromId: sourceLeadId,
							toId: saved.id,
							kind: "booked"
						});
						toast.success(`Draft booking ${saved.reference} saved and linked`);
					}).catch((error) => toast.error(errorMessage(error)));
				},
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilePlusCorner, { className: "h-4 w-4" }), "New Booking"]
				})
			})] })
		}),
		bookingsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-xs text-muted-foreground",
			children: "Loading bookings from your workspace…"
		}),
		bookingsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive",
			children: "Could not load bookings from the workspace API."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
			cols: 4,
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Confirmed",
					value: confirmed,
					sub: "Ready to travel",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarCheck, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "On Trip",
					value: onTrip,
					sub: "Guests travelling now",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Departures (7D)",
					value: departures,
					sub: "Next 7 days",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Booked Value",
					value: inr(bookedValue),
					sub: "Active bookings",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Received",
					value: inr(received),
					sub: "Collections to date",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Due Balance",
					value: inr(dueBalance),
					sub: "Pending collection",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-5 w-5" }),
					tone: "red"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Avg Booking Value",
					value: inr(avgValue),
					sub: "Per booking",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" }),
					tone: "violet"
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-3 py-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SegmentedControl, {
					value: view,
					onChange: setView,
					options: [{
						value: "table",
						label: "Table",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutList, { className: "h-3.5 w-3.5" })
					}, {
						value: "board",
						label: "Timeline / Board",
						icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(LayoutGrid, { className: "h-3.5 w-3.5" })
					}]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-1 flex-wrap justify-end gap-1",
					children: TABS.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setTab(t),
						className: "rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors " + (tab === t ? "bg-primary text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.12)]" : "text-muted-foreground hover:bg-muted hover:text-foreground"),
						children: [
							t,
							" (",
							tabCount(t),
							")"
						]
					}, t))
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FilterBar, {
				flush: true,
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => {
						setQ("");
						setFDest("All");
						setFOps("All");
						setFPay("All");
						setFrom("");
						setTo("");
						setTab("All");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), "Clear all"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: () => {
						localStorage.setItem("crm:bookings:saved-view", JSON.stringify({
							view,
							tab,
							q,
							fDest,
							fOps,
							fPay,
							from,
							to
						}));
						toast.success("Current booking filters saved on this device");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save view"]
				})] }),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: "Search by booking ID, customer, destination...",
						value: q,
						onChange: setQ
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fDest,
						onChange: setFDest,
						options: ["All", ...DESTS]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fOps,
						onChange: setFOps,
						options: ["All", ...staffOptions]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: fPay,
						onChange: setFPay,
						options: [
							"All",
							"Paid",
							"Partial",
							"Unpaid"
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: from,
						onChange: (e) => setFrom(e.target.value),
						className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						value: to,
						onChange: (e) => setTo(e.target.value),
						className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
					})
				]
			})]
		}),
		view === "table" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
			cols,
			rows: filtered,
			getRowId: (b) => b.id,
			onRowClick: openDrawer,
			label: "bookings",
			toolbar: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-between border-b px-3 py-2 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [filtered.length, " bookings in view"] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [inr(filtered.reduce((s, b) => s + b.pkg, 0)), " pipeline value"] })]
			}),
			bulkActions: (ids, clear) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const owner = window.prompt("Enter the active staff member's exact name to assign these bookings:");
						if (!owner?.trim()) return;
						const recordIds = rows.filter((booking) => ids.includes(booking.id) && booking.recordId).map((booking) => booking.recordId);
						if (!recordIds.length) {
							toast.error("Select saved bookings to assign");
							return;
						}
						bulkBookings.mutate({
							action: "assign",
							ids: recordIds,
							value: owner.trim()
						}, {
							onSuccess: () => {
								toast.success(`${recordIds.length} booking(s) assigned to ${owner.trim()}`);
								clear();
							},
							onError: (error) => toast.error(errorMessage(error))
						});
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCog, { className: "h-3.5 w-3.5" }), "Assign Ops"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						toast.info("Open the Vouchers page to issue and share a confirmed customer voucher.");
						window.location.assign("/vouchers");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ticket, { className: "h-3.5 w-3.5" }), "Send Voucher"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						toast.info("Open the Itineraries page and share the saved customer itinerary.");
						window.location.assign("/itineraries");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" }), "Share Itinerary"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						toast.info("Select a saved booking and send its customer message from the booking workspace.");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-3.5 w-3.5" }), "Send Reminder"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const selected = filtered.filter((booking) => ids.includes(booking.id));
						downloadCsv("selected-bookings.csv", [
							{
								key: "id",
								label: "Booking reference"
							},
							{
								key: "customer",
								label: "Customer"
							},
							{
								key: "phone",
								label: "Phone"
							},
							{
								key: "email",
								label: "Email"
							},
							{
								key: "dest",
								label: "Destination"
							},
							{
								key: "startISO",
								label: "Departure"
							},
							{
								key: "status",
								label: "Status"
							},
							{
								key: "pkg",
								label: "Value"
							}
						], selected);
						clear();
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Export"]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "outline",
					onClick: () => {
						const recordIds = rows.filter((booking) => ids.includes(booking.id)).flatMap((booking) => booking.recordId ? [booking.recordId] : []);
						bulkBookings.mutate({
							action: "status",
							ids: recordIds,
							value: "Cancelled"
						}, {
							onSuccess: () => toast.success(`${ids.length} bookings cancelled`),
							onError: (error) => toast.error(errorMessage(error))
						});
						clear();
					},
					children: "Cancel"
				})
			] })
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(KanbanBoard, {
			columns: KANBAN_COLS,
			items: filtered,
			getColumn: (b) => b.status,
			getKey: (b) => b.id,
			onCardClick: openDrawer,
			onMove: (id, toCol) => {
				const target = toCol;
				const booking = rows.find((item) => item.id === id);
				if (!booking?.recordId) return;
				updateBooking.mutate({
					id: booking.recordId,
					input: { status: target === "On Trip" ? "In progress" : target }
				}, {
					onSuccess: () => toast.success(`${id} moved to ${target}`),
					onError: (error) => toast.error(errorMessage(error))
				});
			},
			renderCard: (b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-bold text-primary",
						children: b.id
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: b.paymentStatus })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-1 text-sm font-medium",
					children: b.customer
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					className: "text-xs text-muted-foreground",
					children: [
						b.dest,
						" · ",
						b.guests,
						" pax"
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2 flex items-center justify-between",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-sm font-semibold",
						children: inr(b.pkg)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: "violet",
						children: b.ops
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
					className: "mt-2",
					value: b.paid,
					max: b.pkg,
					tone: b.paid >= b.pkg ? "green" : "orange"
				})
			] })
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
			open: !!active,
			onOpenChange: (o) => {
				if (!o) setActive(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetContent, {
				className: "flex w-full flex-col overflow-y-auto sm:max-w-3xl xl:max-w-5xl",
				children: active && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WorkspaceBody, { b: active }, active.id)
			})
		})
	] });
}
var WTABS = [
	"Overview & Transit",
	"Day-Wise Ops",
	"Vendors & Payables",
	"Payments & Collections",
	"Documents & Vouchers",
	"Notes & Preferences",
	"Activity"
];
function daysFor(b) {
	const saved = b.extra["itineraryDays"];
	if (!Array.isArray(saved)) return [];
	return saved.map((entry, index) => {
		const day = entry && typeof entry === "object" ? entry : {};
		const dayDate = /* @__PURE__ */ new Date(`${b.startISO}T12:00:00`);
		dayDate.setDate(dayDate.getDate() + index);
		const derivedDate = dayDate.toLocaleDateString("en-IN", {
			day: "2-digit",
			month: "short",
			year: "numeric"
		});
		return {
			n: Number(day["n"] ?? day["id"] ?? index + 1),
			date: String(day["date"] ?? derivedDate),
			title: String(day["title"] ?? "Travel day"),
			hotel: String(day["hotel"] ?? "Not assigned"),
			transport: String(day["transport"] ?? "Not assigned"),
			guide: String(day["guide"] ?? "Not assigned"),
			activities: String(day["activities"] ?? ""),
			vendor: String(day["vendor"] ?? "Not assigned"),
			status: String(day["status"] ?? "Scheduled"),
			tasks: Array.isArray(day["tasks"]) ? day["tasks"].map(String) : []
		};
	});
}
function payablesFor(b) {
	return (Array.isArray(b.extra["vendorPayables"]) ? b.extra["vendorPayables"] : []).map((entry, index) => {
		const row = entry && typeof entry === "object" ? entry : {};
		const amount = Number(row["amount"]) || 0;
		const paid = Number(row["paid"]) || 0;
		return {
			id: Number(row["id"]) || index + 1,
			vendor: String(row["vendor"] ?? "Unassigned"),
			service: String(row["service"] ?? "Supplier service"),
			amount,
			paid,
			balance: Math.max(0, amount - paid)
		};
	});
}
var PREFERENCES = [
	"Vegetarian meals",
	"Window seat",
	"Early check-in",
	"Honeymoon setup",
	"No adventure sports",
	"English speaking guide"
];
function WorkspaceBody({ b }) {
	const [tab, setTab] = (0, import_react.useState)(WTABS[0]);
	const updateBooking = useUpdateRecord("bookings");
	const guests = Array.from({ length: b.guests }, (_, i) => ({
		name: i === 0 ? b.customer : `Traveller ${i + 1}`,
		type: i === 0 ? "Lead Guest" : "Traveller"
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetTitle, {
			className: "flex flex-wrap items-center gap-2",
			children: [
				b.id,
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: b.status }),
				" ",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
					tone: "violet",
					children: b.dest
				})
			]
		}) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-3 flex flex-wrap items-center gap-3 rounded-xl border bg-muted/40 p-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
					name: b.customer,
					size: 44,
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "font-semibold",
						children: b.customer
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted-foreground",
						children: [
							b.tour,
							" · ",
							b.start,
							" → ",
							b.end,
							" · ",
							b.guests,
							" pax"
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "ml-auto flex flex-wrap gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
							tone: "violet",
							children: ["Ops: ", b.ops]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							className: "inline-flex h-8 items-center rounded-md border px-3 text-sm hover:bg-accent",
							href: b.phone ? `tel:${b.phone.replace(/[^+\d]/g, "")}` : void 0,
							"aria-disabled": !b.phone,
							children: "Call"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !b.phone,
							onClick: () => b.phone && window.open(`https://wa.me/${b.phone.replace(/\D/g, "")}`, "_blank", "noopener,noreferrer"),
							children: "WhatsApp"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("a", {
							className: "inline-flex h-8 items-center rounded-md border px-3 text-sm hover:bg-accent",
							href: b.email ? `mailto:${b.email}` : void 0,
							"aria-disabled": !b.email,
							children: "Email"
						})
					]
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-4",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
				tabs: WTABS,
				value: tab,
				onChange: setTab
			})
		}),
		tab === WTABS[0] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(OverviewTransit, {
			b,
			guests
		}),
		tab === WTABS[1] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DayWise, { b }),
		tab === WTABS[2] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VendorsTab, { b }),
		tab === WTABS[3] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Payments, { b }),
		tab === WTABS[4] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Documents, { b }),
		tab === WTABS[5] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NotesPrefs, {
			booking: b,
			onSave: async (notes, prefs) => {
				if (!b.recordId) throw new Error("Save the booking before saving guest preferences");
				await updateBooking.mutateAsync({
					id: b.recordId,
					input: { extra: {
						...b.extra,
						guestNotes: notes,
						guestPreferences: prefs
					} }
				});
			}
		}),
		tab === WTABS[6] && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActivityTab, { b })
	] });
}
function OverviewTransit({ b, guests }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-4 lg:grid-cols-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Customer Details",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
					cols: 2,
					items: [
						{
							label: "Booking ID",
							value: b.id
						},
						{
							label: "Tour",
							value: b.tour
						},
						{
							label: "Lead Guest",
							value: b.customer
						},
						{
							label: "Phone",
							value: b.phone
						},
						{
							label: "Email",
							value: b.email
						},
						{
							label: "Ops Owner",
							value: b.ops
						}
					]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: `Guests (${guests.length})`,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "space-y-2",
					children: guests.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3 rounded-lg border p-2.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
								name: g.name,
								size: 30,
								tone: "blue"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-medium",
									children: g.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: g.type
								})]
							}),
							g.type === "Lead Guest" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "green",
								children: "Primary"
							})
						]
					}, g.name))
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-4",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Transit — Arrival & Return",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-9 w-9 place-items-center rounded-lg bg-info-soft text-primary",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-semibold",
									children: ["Arrival · ", b.arrival || "Not entered"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										"PNR ",
										String(b.extra["pnr"] ?? "Not entered"),
										" · ",
										b.start,
										b.arrivalTime ? ` at ${b.arrivalTime}` : ""
									]
								})]
							}),
							b.arrivalPrec && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: b.arrivalPrec === "On time" ? "green" : "orange",
								children: b.arrivalPrec
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-9 w-9 place-items-center rounded-lg bg-violet-soft text-violet",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-sm font-semibold",
									children: ["Return · ", b.returnTrain || "Not entered"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [b.end, b.dropTime ? ` · Reporting ${b.dropTime}` : ""]
								})]
							}),
							b.dropPrec && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: b.dropPrec === "On time" ? "green" : "blue",
								children: b.dropPrec
							})
						]
					})]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Pickup & Drop",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
					cols: 1,
					items: [
						{
							label: "Pickup Point",
							value: String(b.extra["pickup"] ?? "Not entered")
						},
						{
							label: "Drop Point",
							value: String(b.extra["dropPoint"] ?? "Not entered")
						},
						{
							label: "Assigned Driver",
							value: b.driver || "Not assigned"
						},
						{
							label: "Vehicle",
							value: b.vehicle || "Not assigned"
						},
						{
							label: "Emergency Contact",
							value: String(b.extra["emergencyContact"] ?? "Not entered")
						}
					]
				})
			})]
		})]
	});
}
function DayWise({ b }) {
	const days = daysFor(b);
	const updateBooking = useUpdateRecord("bookings");
	const [openDay, setOpenDay] = (0, import_react.useState)(1);
	const [done, setDone] = (0, import_react.useState)(() => b.extra["dayCompletion"] && typeof b.extra["dayCompletion"] === "object" ? b.extra["dayCompletion"] : {});
	const mark = async (key, label) => {
		if (!b.recordId) {
			toast.error("Save the booking before updating trip progress");
			return;
		}
		const next = {
			...done,
			[key]: !done[key]
		};
		try {
			await updateBooking.mutateAsync({
				id: b.recordId,
				input: { extra: {
					...b.extra,
					dayCompletion: next
				} }
			});
			setDone(next);
			toast.success(`${label} ${next[key] ? "completed" : "reopened"}`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-3",
		children: [!days.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "rounded-lg border border-dashed p-4 text-sm text-muted-foreground",
			children: "No approved day-wise itinerary is linked to this booking yet."
		}), days.map((d) => {
			const dayKey = `day-${d.n}`;
			const isOpen = openDay === d.n;
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[20px] border border-border/70 bg-card",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					onClick: () => setOpenDay(isOpen ? null : d.n),
					className: "flex w-full items-center gap-3 p-3 text-left",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-sm font-bold text-primary",
							children: ["D", d.n]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-sm font-semibold",
								children: [
									"Day ",
									d.n,
									" · ",
									d.title
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground",
								children: [
									d.date,
									" · ",
									d.tasks.length,
									" tasks · ",
									d.hotel
								]
							})]
						}),
						done[dayKey] ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: "green",
							children: "Completed"
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: d.status }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `h-4 w-4 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}` })
					]
				}), isOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid gap-2 sm:grid-cols-2",
							children: [
								{
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "h-4 w-4" }),
									k: "Hotel",
									v: d.hotel
								},
								{
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-4 w-4" }),
									k: "Transport",
									v: d.transport
								},
								{
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-4 w-4" }),
									k: "Guide",
									v: d.guide
								},
								{
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "h-4 w-4" }),
									k: "Activities",
									v: d.activities
								},
								{
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }),
									k: "Vendor",
									v: d.vendor
								},
								{
									icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarCheck, { className: "h-4 w-4" }),
									k: "Status",
									v: done[dayKey] ? "Completed" : d.status
								}
							].map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 rounded-lg bg-muted p-2.5 text-sm",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted-foreground",
										children: r.icon
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs text-muted-foreground",
										children: [r.k, ":"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-medium",
										children: r.v
									})
								]
							}, r.k))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "mb-2 mt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground",
							children: "Day Tasks"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-1.5",
							children: d.tasks.map((t, ti) => {
								const taskKey = `${dayKey}-t${ti}`;
								const isDone = !!done[taskKey];
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => void mark(taskKey, t),
									className: "flex w-full items-center gap-2 rounded-lg border p-2 text-left text-sm hover:bg-muted/40",
									children: [isDone ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4 text-success" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "h-4 w-4 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: isDone ? "text-muted-foreground line-through" : "",
										children: t
									})]
								}, t);
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "mt-3 flex justify-end",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								size: "sm",
								variant: done[dayKey] ? "outline" : "default",
								disabled: updateBooking.isPending,
								onClick: () => void mark(dayKey, `Day ${d.n}`),
								children: done[dayKey] ? "Reopen Day" : "Mark Day Complete"
							})
						})
					]
				})]
			}, d.n);
		})]
	});
}
function VendorsTab({ b }) {
	const payables = payablesFor(b);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: "Assigned Vendors",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				size: "sm",
				variant: "outline",
				disabled: !payables.length,
				onClick: () => toast.info("Supplier confirmation workflow will be available after vendor contacts are linked to these payable records."),
				children: "Request Confirmations"
			}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-2",
				children: payables.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
							name: p.vendor,
							size: 34,
							tone: "violet"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium",
								children: p.vendor
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: p.service
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold",
								children: inr(p.amount)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground",
								children: ["Balance ", inr(p.balance)]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
							tone: p.balance === 0 ? "green" : "orange",
							children: p.balance === 0 ? "Settled" : "Due"
						})
					]
				}, p.id))
			})
		})
	});
}
var milestoneCols = [
	{
		key: "milestone",
		label: "Milestone",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: m.milestone
		})
	},
	{
		key: "due",
		label: "Due Date",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: m.due
		})
	},
	{
		key: "amount",
		label: "Amount",
		align: "right",
		render: (m) => inr(m.amount)
	},
	{
		key: "received",
		label: "Received",
		align: "right",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium text-success",
			children: inr(m.received)
		})
	},
	{
		key: "status",
		label: "Status",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: m.status })
	},
	{
		key: "receipt",
		label: "Receipt",
		render: (m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
			size: "sm",
			variant: "ghost",
			disabled: !m.paymentId,
			onClick: (event) => {
				event.stopPropagation();
				if (m.paymentId) api.download(`/payments/${m.paymentId}/receipt`, `${m.milestone}.pdf`).catch((error) => toast.error(errorMessage(error)));
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" })
		})
	}
];
var payableCols = [
	{
		key: "vendor",
		label: "Vendor"
	},
	{
		key: "service",
		label: "Service",
		render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: p.service
		})
	},
	{
		key: "amount",
		label: "Amount",
		align: "right",
		render: (p) => inr(p.amount)
	},
	{
		key: "paid",
		label: "Paid",
		align: "right",
		render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium text-success",
			children: inr(p.paid)
		})
	},
	{
		key: "balance",
		label: "Balance",
		align: "right",
		render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium text-destructive",
			children: inr(p.balance)
		})
	}
];
function Payments({ b }) {
	const ledger = usePaymentLedger("bookings", b.recordId ? b.id : void 0);
	const recordPayment = useRecordPayment();
	const [paymentOpen, setPaymentOpen] = (0, import_react.useState)(false);
	const [amount, setAmount] = (0, import_react.useState)("");
	const [method, setMethod] = (0, import_react.useState)("Bank transfer");
	const [referenceNo, setReferenceNo] = (0, import_react.useState)("");
	const [paidOn, setPaidOn] = (0, import_react.useState)((/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
	const saving = recordPayment.isPending;
	const payments = ledger.data?.items ?? [];
	const totalReceived = ledger.data?.totals?.received ?? payments.filter((payment) => payment.status === "paid" || payment.status === "recorded").reduce((sum, payment) => sum + payment.amount, 0);
	const payables = Array.isArray(b.extra["vendorPayables"]) ? b.extra["vendorPayables"] : [];
	const milestones = payments.map((payment, index) => ({
		id: index + 1,
		paymentId: payment.id,
		milestone: payment.receiptNo || payment.referenceNo || "Payment " + (index + 1),
		due: payment.paidOn,
		amount: payment.amount,
		received: payment.amount,
		status: payment.status === "paid" || payment.status === "recorded" ? "Received" : payment.status
	}));
	const totalPaid = payables.reduce((s, p) => s + p.paid, 0);
	const profit = totalReceived - totalPaid;
	const margin = b.pkg > 0 ? profit / b.pkg * 100 : 0;
	const collected = b.pkg > 0 ? Math.min(100, totalReceived / b.pkg * 100) : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Customer Collections & Milestones",
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					disabled: !b.recordId || b.status === "Cancelled" || saving,
					onClick: () => {
						setAmount(String(Math.max(0, b.pkg - totalReceived)));
						setPaymentOpen(true);
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-3.5 w-3.5" }), "Record Payment"]
				}),
				children: milestones.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
					cols: milestoneCols,
					rows: milestones,
					getRowId: (m) => m.id,
					selectable: false,
					label: "payments",
					defaultPerPage: 5,
					perPageOptions: [5, 10]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-lg border border-dashed p-4 text-sm text-muted-foreground",
					children: "No customer payments have been recorded for this booking."
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Vendor Payables & Purchase Ledger",
				children: payables.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
					cols: payableCols,
					rows: payables,
					getRowId: (p) => p.id,
					selectable: false,
					label: "payables",
					defaultPerPage: 5,
					perPageOptions: [5, 10]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-lg border border-dashed p-4 text-sm text-muted-foreground",
					children: "No supplier payables are recorded yet. Add confirmed supplier costs before using the trip profit figures."
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Trip Profit",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-success-soft p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Received from Customer"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-lg font-bold text-success",
								children: inr(totalReceived)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-warning-soft p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Paid to Vendors"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-lg font-bold text-warning",
								children: inr(totalPaid)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-lg bg-info-soft p-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "Trip Profit"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-lg font-bold text-primary",
								children: inr(profit)
							})]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-1 flex items-center justify-between text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "flex items-center gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-3.5 w-3.5" }), "Collection progress"]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							Math.round(collected),
							"% of ",
							inr(b.pkg)
						] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: collected,
						tone: "blue"
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mb-1 flex items-center justify-between text-xs text-muted-foreground",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Profit margin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-semibold text-foreground",
							children: [margin.toFixed(1), "%"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
						value: margin,
						tone: "green"
					})] })]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: paymentOpen,
				onOpenChange: setPaymentOpen,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Record Booking Payment · ", b.id] }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium",
							children: ["Amount (INR)", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								min: "0.01",
								max: Math.max(0, b.pkg - totalReceived),
								step: "0.01",
								value: amount,
								onChange: (event) => setAmount(event.target.value),
								className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium",
							children: ["Method", /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: method,
								onChange: (event) => setMethod(event.target.value),
								className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Bank transfer" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "UPI" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Card" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Cash" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Cheque" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Payment gateway" })
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium",
							children: ["Transaction / UTR reference (optional)", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: referenceNo,
								onChange: (event) => setReferenceNo(event.target.value),
								className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium",
							children: ["Received on", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								value: paidOn,
								onChange: (event) => setPaidOn(event.target.value),
								className: "mt-1 h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => setPaymentOpen(false),
								children: "Cancel"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								disabled: saving,
								onClick: () => {
									const parsed = Number(amount);
									if (!b.recordId || !Number.isFinite(parsed) || parsed <= 0 || parsed > b.pkg - totalReceived) {
										toast.error("Enter an amount greater than zero and no more than the remaining booking balance");
										return;
									}
									recordPayment.mutateAsync({
										module: "bookings",
										reference: b.id,
										amount: parsed,
										currency: "INR",
										method,
										...referenceNo.trim() ? { referenceNo: referenceNo.trim() } : {},
										paidOn
									}).then(() => {
										setPaymentOpen(false);
										toast.success("Payment recorded in the booking ledger");
									}).catch((error) => toast.error(errorMessage(error)));
								},
								children: "Save Payment"
							})]
						})
					]
				})] })
			})
		]
	});
}
function Documents({ b }) {
	const updateBooking = useUpdateRecord("bookings");
	const createInvoice = useCreateRecord("finance");
	const linkedInvoicesQuery = useModuleRecords("finance", {
		pageSize: 500,
		tab: "Invoices"
	});
	const docs = b.documents;
	const [busy, setBusy] = (0, import_react.useState)(false);
	const [invoiceIssued, setInvoiceIssued] = (0, import_react.useState)(() => docs.some((document) => document.kind === "Invoice"));
	const saveDocumentReference = async (document) => {
		if (!b.recordId) throw new Error("Save this booking before generating documents");
		await updateBooking.mutateAsync({
			id: b.recordId,
			input: { extra: {
				...b.extra,
				documents: [...docs, document]
			} }
		});
	};
	const createVoucher = async (kind) => {
		if (!b.recordId) {
			toast.error("Save this booking before generating a voucher");
			return;
		}
		setBusy(true);
		try {
			const nextId = Math.max(0, ...docs.map((doc) => doc.id)) + 1;
			const no = `VCH-${b.id.replace(/[^a-z0-9]/gi, "").slice(-8)}-${nextId}`;
			const row = (await api.get("/vouchers/vouchers") ?? []).find((voucher) => voucher.bookingId === b.recordId && voucher.type === kind) ?? await api.post("/vouchers/vouchers", { item: {
				no,
				type: kind,
				status: b.status === "Cancelled" ? "Cancelled" : "Pending",
				customer: b.customer,
				contact: b.phone,
				lead: b.customer,
				property: kind === "Hotel Voucher" ? `Accommodation · ${b.dest}` : b.tour,
				dates: `${b.start} – ${b.end}`,
				amount: b.pkg,
				balance: Math.max(0, b.pkg - b.paid),
				issued: (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN"),
				bookingId: b.recordId,
				bookingReference: b.id
			} });
			const document = {
				id: nextId,
				name: `${kind} — ${b.id}`,
				kind,
				at: (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN"),
				voucherId: row.id
			};
			if (!docs.some((item) => item.voucherId === row.id)) await saveDocumentReference(document);
			toast.success(`${kind} saved to the voucher register`);
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy(false);
		}
	};
	const createBookingInvoice = async () => {
		if (!b.recordId) {
			toast.error("Save this booking before creating an invoice");
			return;
		}
		if (linkedInvoicesQuery.isLoading) {
			toast.error("Checking the finance ledger for an existing invoice. Please try again in a moment.");
			return;
		}
		setBusy(true);
		try {
			const refreshedInvoices = await linkedInvoicesQuery.refetch();
			if (refreshedInvoices.isError) throw refreshedInvoices.error;
			const invoice = (refreshedInvoices.data?.items ?? []).find((record) => record.extra?.["bookingId"] === b.recordId) ?? await createInvoice.mutateAsync({
				name: b.customer,
				detail: b.tour,
				destination: b.dest,
				owner: b.ops,
				date: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
				amount: b.pkg,
				currency: "INR",
				status: "Pending",
				tab: "Invoices",
				pax: b.guests,
				email: b.email,
				phone: b.phone,
				extra: {
					bookingId: b.recordId,
					bookingReference: b.id,
					receivedAmount: b.paid,
					items: [{
						description: b.tour,
						quantity: 1,
						rate: b.pkg,
						amount: b.pkg
					}]
				}
			});
			setInvoiceIssued(true);
			const relation = await api.post("/relations", {
				fromId: b.recordId,
				toId: invoice.id,
				kind: "invoiced"
			}).then(() => true).catch(() => false);
			const document = {
				id: Math.max(0, ...docs.map((doc) => doc.id)) + 1,
				name: `Invoice — ${invoice.reference}`,
				kind: "Invoice",
				at: (/* @__PURE__ */ new Date()).toLocaleDateString("en-IN"),
				reference: invoice.reference
			};
			if (!docs.some((item) => item.reference === invoice.reference)) await saveDocumentReference(document);
			toast.success(`Invoice ${invoice.reference} created in Finance`);
			if (!relation) toast.error("The invoice and booking document were saved, but their relation could not be created. The booking ID is still stored on the invoice.");
		} catch (error) {
			toast.error(errorMessage(error));
		} finally {
			setBusy(false);
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: "Generate Documents",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap gap-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						disabled: busy || b.status === "Cancelled",
						onClick: () => void createVoucher("Hotel Voucher"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ticket, { className: "h-3.5 w-3.5" }), "Hotel Voucher"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						disabled: busy || b.status === "Cancelled",
						onClick: () => void createVoucher("Travel Voucher"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "h-3.5 w-3.5" }), "Travel Voucher"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						variant: "outline",
						disabled: busy || invoiceIssued || linkedInvoicesQuery.isLoading || (linkedInvoicesQuery.data?.items ?? []).some((record) => record.extra?.["bookingId"] === b.recordId) || b.status === "Cancelled",
						onClick: () => void createBookingInvoice(),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Receipt, { className: "h-3.5 w-3.5" }), "Invoice"]
					})
				]
			}),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2",
				children: [docs.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-9 w-9 place-items-center rounded-lg bg-info-soft text-primary",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium",
								children: d.name
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-xs text-muted-foreground",
								children: [
									d.kind,
									" · ",
									d.at
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !d.voucherId && !d.reference,
							onClick: () => {
								const path = d.voucherId ? `/vouchers/pdf/${d.voucherId}` : `/finance/invoices/${encodeURIComponent(d.reference)}/invoice.pdf`;
								api.download(path, `${d.reference ?? d.name.replace(/[^a-z0-9_-]/gi, "-")}.pdf`).then(() => toast.success(`${d.kind} PDF downloaded`)).catch((error) => toast.error(errorMessage(error)));
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }), "Download"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "ghost",
							disabled: !b.phone,
							onClick: () => {
								const message = `Hello ${b.customer}, your ${d.kind} ${d.reference ?? ""} for booking ${b.id} is ready. Please review the details with us.`;
								window.open(`https://wa.me/${b.phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`, "_blank", "noopener,noreferrer");
								toast("WhatsApp draft opened. Attach the downloaded PDF and send it from WhatsApp.");
							},
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-3.5 w-3.5" })
						})
					]
				}, d.id)), !docs.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "rounded-lg border border-dashed p-4 text-sm text-muted-foreground",
					children: "No documents have been issued for this booking yet."
				})]
			})
		})
	});
}
function NotesPrefs({ booking, onSave }) {
	const [notes, setNotes] = (0, import_react.useState)(String(booking.extra["guestNotes"] ?? ""));
	const storedPrefs = Array.isArray(booking.extra["guestPreferences"]) ? booking.extra["guestPreferences"].map(String) : [];
	const [prefs, setPrefs] = (0, import_react.useState)(storedPrefs);
	const [saving, setSaving] = (0, import_react.useState)(false);
	const toggle = (p) => setPrefs((prev) => prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Internal Notes",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					rows: 4,
					value: notes,
					onChange: (e) => setNotes(e.target.value),
					className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
				title: "Guest Preferences",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex flex-wrap gap-2",
					children: PREFERENCES.map((p) => {
						const on = prefs.includes(p);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							onClick: () => toggle(p),
							className: `rounded-full border px-3 py-1 text-xs font-medium transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent"}`,
							children: p
						}, p);
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex justify-end",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					disabled: saving || !booking.recordId,
					onClick: () => {
						setSaving(true);
						onSave(notes, prefs).then(() => toast.success("Guest notes and preferences saved to the booking")).catch((error) => toast.error(errorMessage(error))).finally(() => setSaving(false));
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Save, { className: "h-4 w-4" }), "Save"]
				})
			})
		]
	});
}
function ActivityTab({ b }) {
	const items = (useTimeline(b.recordId).data?.events ?? []).map((event) => ({
		title: String(event.meta?.["title"] ?? event.type.replaceAll("_", " ")),
		time: formatDate(event.createdAt),
		description: event.body,
		tone: "blue"
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Booking Activity",
		children: items.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Timeline, { items }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted-foreground",
			children: "No booking activity has been recorded yet."
		})
	});
}
var STEPS = [
	"Select Lead",
	"Trip Details",
	"Guests & Transit",
	"Vendors & Costing",
	"Review & Confirm"
];
function BookingWizard({ onSave, trigger }) {
	const leadsQuery = useModuleRecords("leads", { pageSize: 500 });
	const leads = (0, import_react.useMemo)(() => (leadsQuery.data?.items ?? []).map(recordToLead).filter((lead) => lead.status !== "Lost"), [leadsQuery.data]);
	const [open, setOpen] = (0, import_react.useState)(false);
	const [step, setStep] = (0, import_react.useState)(0);
	const [leadIdx, setLeadIdx] = (0, import_react.useState)(0);
	const [dest, setDest] = (0, import_react.useState)("");
	const [tourName, setTourName] = (0, import_react.useState)("");
	const [startDate, setStartDate] = (0, import_react.useState)(() => {
		const date = /* @__PURE__ */ new Date();
		date.setDate(date.getDate() + 14);
		return date.toISOString().slice(0, 10);
	});
	const [endDate, setEndDate] = (0, import_react.useState)(() => {
		const date = /* @__PURE__ */ new Date();
		date.setDate(date.getDate() + 18);
		return date.toISOString().slice(0, 10);
	});
	const [pax, setPax] = (0, import_react.useState)(2);
	const [arrival, setArrival] = (0, import_react.useState)("");
	const [arrivalTime, setArrivalTime] = (0, import_react.useState)("");
	const [pnr, setPnr] = (0, import_react.useState)("");
	const [pickup, setPickup] = (0, import_react.useState)("");
	const [hotel, setHotel] = (0, import_react.useState)("");
	const [transport, setTransport] = (0, import_react.useState)("");
	const [activityVendor, setActivityVendor] = (0, import_react.useState)("");
	const [hotelCost, setHotelCost] = (0, import_react.useState)(0);
	const [transportCost, setTransportCost] = (0, import_react.useState)(0);
	const [activityCost, setActivityCost] = (0, import_react.useState)(0);
	const [guideCost, setGuideCost] = (0, import_react.useState)(0);
	const [price, setPrice] = (0, import_react.useState)(0);
	const [sourcePackageId, setSourcePackageId] = (0, import_react.useState)(null);
	(0, import_react.useEffect)(() => {
		const raw = window.sessionStorage.getItem("crm.packageDraft");
		if (!raw) return;
		window.sessionStorage.removeItem("crm.packageDraft");
		try {
			const pkg = JSON.parse(raw);
			if (Number(pkg.id) > 0) setSourcePackageId(Number(pkg.id));
			if (pkg.destination) setDest(pkg.destination);
			if (pkg.name) setTourName(pkg.name);
			if (Number(pkg.pax) > 0) setPax(Number(pkg.pax));
			if (Number(pkg.price) > 0 && Number(pkg.pax) > 0) setPrice(Number(pkg.price) * Number(pkg.pax));
			toast.info("Package loaded. Choose the lead and confirm dates, price and suppliers.");
		} catch {
			toast.error("Could not load the selected package into a booking");
		}
	}, []);
	(0, import_react.useEffect)(() => {
		const raw = window.sessionStorage.getItem("crm.leadDraft");
		if (!raw || !leads.length) return;
		try {
			const source = JSON.parse(raw);
			const leadIndex = leads.findIndex((lead) => lead.recordId === source.id);
			if (leadIndex < 0) return;
			sessionStorage.removeItem("crm.leadDraft");
			setLeadIdx(leadIndex);
			if (source.destination) setDest(source.destination);
			if (Number(source.pax) > 0) setPax(Number(source.pax));
			if (Number(source.budget) > 0) setPrice(Number(source.budget));
			toast.info("Lead selected in the booking wizard. Confirm travel dates, package price and supplier costs.");
		} catch {
			sessionStorage.removeItem("crm.leadDraft");
			toast.error("Could not load the selected lead into a booking");
		}
	}, [leads]);
	const cost = hotelCost + transportCost + activityCost + guideCost;
	const margin = price - cost;
	const marginPct = price > 0 ? margin / price * 100 : 0;
	const reset = () => {
		setStep(0);
		setLeadIdx(0);
	};
	const confirm = () => {
		const lead = leads[leadIdx];
		if (!lead) {
			toast.error("Create or import a lead before creating a booking");
			return;
		}
		if (!dest || !startDate || !endDate || endDate < startDate || pax < 1 || price <= 0) {
			toast.error("Choose a destination, valid travel dates, at least one traveller and a selling price");
			return;
		}
		onSave({
			id: `Draft-${Date.now()}`,
			tour: tourName.trim() || `${dest} trip`,
			customer: lead.name,
			phone: lead.phone,
			email: lead.email,
			guests: pax,
			dest,
			start: formatDate(startDate),
			end: formatDate(endDate),
			startISO: startDate,
			endISO: endDate,
			days: Math.max(1, Math.ceil(((/* @__PURE__ */ new Date(`${endDate}T00:00:00`)).getTime() - (/* @__PURE__ */ new Date(`${startDate}T00:00:00`)).getTime()) / 864e5)),
			arrival,
			arrivalTime,
			arrivalPrec: "",
			returnTrain: "",
			dropTime: "",
			dropPrec: "",
			pkg: price,
			paid: 0,
			status: "Draft",
			paymentStatus: "Unpaid",
			daysTo: Math.ceil(((/* @__PURE__ */ new Date(`${startDate}T00:00:00`)).getTime() - Date.now()) / 864e5),
			ops: lead.assigned,
			driver: "",
			vehicle: "",
			extra: {
				sourceLeadId: lead.recordId,
				sourceLeadReference: lead.reference,
				...sourcePackageId ? { sourcePackageId: String(sourcePackageId) } : {},
				pnr,
				pickup,
				hotel,
				transportVendor: transport,
				activityVendor,
				estimatedCosts: {
					hotel: hotelCost,
					transport: transportCost,
					activities: activityCost,
					guide: guideCost
				},
				estimatedMargin: margin
			},
			documents: []
		});
		setOpen(false);
		reset();
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange: (o) => {
			setOpen(o);
			if (!o) reset();
		},
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-3xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: "New Booking" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stepper, {
						steps: STEPS,
						current: step
					})
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-2",
					children: [
						step === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								leads.map((l, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => {
										setLeadIdx(i);
										if (l.dest) setDest(l.dest);
										if (l.budget > 0) setPrice(l.budget);
										if (!tourName && l.dest) setTourName(`${l.dest} Trip`);
									},
									className: `rounded-[14px] border border-border/70 bg-muted/25 p-3 text-left transition-colors ${leadIdx === i ? "border-primary ring-2 ring-ring/30" : "hover:bg-accent"}`,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Avatar, {
											name: l.name,
											size: 30,
											tone: "blue"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm font-semibold",
											children: l.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-muted-foreground",
											children: [
												l.dest || "Destination not set",
												" · ",
												l.pax,
												" pax · ",
												inr(l.budget)
											]
										})] })]
									})
								}, l.id)),
								leadsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground",
									children: "Loading saved leads…"
								}),
								!leadsQuery.isLoading && !leads.length && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "rounded-lg border border-dashed p-4 text-sm text-muted-foreground",
									children: "No eligible leads yet. Save a lead first, then create its booking here."
								})
							]
						}),
						step === 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Destination",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										className: inputCls,
										value: dest,
										onChange: (e) => setDest(e.target.value),
										children: [...new Set([dest, ...DESTS].filter(Boolean))].map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: d }, d))
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Tour Name",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: tourName,
										onChange: (e) => setTourName(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Start Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: startDate,
										onChange: (e) => setStartDate(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "End Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: endDate,
										onChange: (e) => setEndDate(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "No. of Pax",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										className: inputCls,
										value: pax,
										onChange: (e) => setPax(Number(e.target.value))
									})
								})
							]
						}),
						step === 2 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Arrival Flight / Train",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: arrival,
										onChange: (e) => setArrival(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Arrival Time",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: arrivalTime,
										onChange: (e) => setArrivalTime(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "PNR / Ticket No.",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: pnr,
										onChange: (e) => setPnr(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Pickup Point",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: pickup,
										onChange: (e) => setPickup(e.target.value)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Hotel",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
										className: inputCls,
										value: hotel,
										onChange: (e) => setHotel(e.target.value),
										children: HOTELS.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: h }, h))
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
									label: "Guests",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: `${pax} travellers (${pax - 1} adults, 1 lead)`,
										readOnly: true
									})
								})
							]
						}),
						step === 3 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-3 sm:grid-cols-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Hotel Vendor",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inputCls,
												value: hotel,
												onChange: (e) => setHotel(e.target.value)
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Transport Vendor",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inputCls,
												value: transport,
												onChange: (e) => setTransport(e.target.value)
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Activities Vendor",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												className: inputCls,
												value: activityVendor,
												onChange: (e) => setActivityVendor(e.target.value)
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-3 sm:grid-cols-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Hotel Cost (₹)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inputCls,
												value: hotelCost,
												onChange: (e) => setHotelCost(Number(e.target.value))
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Transport Cost (₹)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inputCls,
												value: transportCost,
												onChange: (e) => setTransportCost(Number(e.target.value))
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Activities Cost (₹)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inputCls,
												value: activityCost,
												onChange: (e) => setActivityCost(Number(e.target.value))
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Guide & Tickets (₹)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inputCls,
												value: guideCost,
												onChange: (e) => setGuideCost(Number(e.target.value))
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lbl, {
											label: "Selling Price (₹)",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "number",
												className: inputCls,
												value: price,
												onChange: (e) => setPrice(Number(e.target.value))
											})
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-3 sm:grid-cols-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg bg-warning-soft p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-muted-foreground",
												children: "Total Cost"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-bold text-warning",
												children: inr(cost)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg bg-success-soft p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-muted-foreground",
												children: "Margin"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-lg font-bold text-success",
												children: inr(margin)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "rounded-lg bg-info-soft p-3",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-muted-foreground",
												children: "Margin %"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
												className: "text-lg font-bold text-primary",
												children: [marginPct.toFixed(1), "%"]
											})]
										})
									]
								})
							]
						}),
						step === 4 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
								title: "Review Booking",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
									cols: 2,
									items: [
										{
											label: "Lead Guest",
											value: leads[leadIdx]?.name ?? "-"
										},
										{
											label: "Destination",
											value: dest
										},
										{
											label: "Tour",
											value: tourName
										},
										{
											label: "Travel Window",
											value: `${startDate} → ${endDate}`
										},
										{
											label: "Pax",
											value: `${pax} travellers`
										},
										{
											label: "Arrival",
											value: `${arrival} at ${arrivalTime} (PNR ${pnr})`
										},
										{
											label: "Pickup",
											value: pickup
										},
										{
											label: "Hotel",
											value: hotel
										},
										{
											label: "Vendors",
											value: `${transport}, ${activityVendor}`
										},
										{
											label: "Total Cost",
											value: inr(cost)
										},
										{
											label: "Selling Price",
											value: inr(price)
										},
										{
											label: "Margin",
											value: `${inr(margin)} (${marginPct.toFixed(1)}%)`
										}
									]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 rounded-lg bg-success-soft p-3 text-sm text-success",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "h-4 w-4" }), "Save a draft booking. Confirm supplier availability and record actual customer payments before confirming travel."]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex items-center justify-between gap-2 border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => step > 0 ? setStep(step - 1) : setOpen(false),
						children: step > 0 ? "Back" : "Cancel"
					}), step < STEPS.length - 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => setStep(step + 1),
						children: "Next"
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: confirm,
						disabled: leadsQuery.isLoading || !leads.length || price <= 0,
						children: "Save Draft Booking"
					})]
				})
			]
		})]
	});
}
var inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Lbl({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "block",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
//#endregion
export { Bookings as component };
