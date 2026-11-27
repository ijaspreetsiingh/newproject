import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { ct as usePersistentValue } from "./hooks-BX3CM8Hn.mjs";
import { Dn as CloudUpload, Hn as Car, T as Trash2, Ut as ListChecks, Zn as Building2, at as Power, hr as Activity, n as X, ot as Plus, vt as Pencil, xn as Download } from "../_libs/lucide-react.mjs";
import { I as TabBar, M as Stat, N as Stats, P as StatusPill, R as Toolbar, S as Pill, _ as FormDrawer, r as DataTable, v as IconBtn, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { c as inr, t as DESTS } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/master-listings-Cu4Dbxtr.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var HOTELS = [
	{
		id: 1,
		name: "Manali Grand Resort",
		city: "Manali",
		category: "5 Star",
		roomType: "Deluxe Room",
		price: 4500,
		status: "Active"
	},
	{
		id: 2,
		name: "River View Cottages",
		city: "Manali",
		category: "Resort",
		roomType: "Cottage",
		price: 3200,
		status: "Active"
	},
	{
		id: 3,
		name: "Himalayan Inn",
		city: "Shimla",
		category: "3 Star",
		roomType: "Super Deluxe",
		price: 2600,
		status: "Inactive"
	},
	{
		id: 4,
		name: "Backwater Retreat",
		city: "Kerala",
		category: "4 Star",
		roomType: "Houseboat",
		price: 6800,
		status: "Active"
	}
];
var TRANSPORTS = [
	{
		id: 1,
		vehicle: "Innova Crysta",
		seats: 7,
		ac: "AC",
		perKm: 18,
		city: "Manali",
		status: "Active"
	},
	{
		id: 2,
		vehicle: "Tempo Traveller",
		seats: 17,
		ac: "AC",
		perKm: 26,
		city: "Delhi",
		status: "Active"
	},
	{
		id: 3,
		vehicle: "Swift Dzire",
		seats: 4,
		ac: "AC",
		perKm: 12,
		city: "Goa",
		status: "Inactive"
	},
	{
		id: 4,
		vehicle: "Volvo Bus",
		seats: 45,
		ac: "AC",
		perKm: 32,
		city: "Shimla",
		status: "Active"
	}
];
var ACTIVITIES = [
	{
		id: 1,
		name: "Solang Valley Paragliding",
		city: "Manali",
		duration: "2 Hours",
		price: 2500,
		status: "Active"
	},
	{
		id: 2,
		name: "River Rafting",
		city: "Kullu",
		duration: "3 Hours",
		price: 1200,
		status: "Active"
	},
	{
		id: 3,
		name: "Scuba Diving",
		city: "Andaman",
		duration: "4 Hours",
		price: 4500,
		status: "Active"
	},
	{
		id: 4,
		name: "Houseboat Sunset Cruise",
		city: "Kerala",
		duration: "90 Mins",
		price: 1800,
		status: "Inactive"
	}
];
var TYPE_DEFAULT = {
	Hotels: [
		"Budget",
		"3 Star",
		"4 Star",
		"5 Star",
		"Resort",
		"Homestay"
	],
	Transports: [
		"Sedan",
		"SUV",
		"Tempo Traveller",
		"Volvo Bus",
		"Luxury"
	],
	Activities: [
		"Adventure",
		"Sightseeing",
		"Water Sports",
		"Cultural",
		"Trekking"
	]
};
var iconCls = "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground";
function listingSections(tab, v) {
	if (tab === "Hotels") return [{
		title: "Hotel Details",
		fields: [
			{
				label: "Hotel Name",
				full: true,
				...v.name !== void 0 ? { value: v.name } : {}
			},
			{
				label: "City",
				type: "select",
				options: DESTS,
				...v.city !== void 0 ? { value: v.city } : {}
			},
			{
				label: "Category",
				type: "select",
				options: TYPE_DEFAULT["Hotels"] ?? [],
				...v.category !== void 0 ? { value: v.category } : {}
			},
			{
				label: "Room Type",
				...v.roomType !== void 0 ? { value: v.roomType } : {}
			},
			{
				label: "Price / Night (₹)",
				type: "number",
				...v.price !== void 0 ? { value: v.price } : {}
			},
			{
				label: "Status",
				type: "select",
				options: ["Active", "Inactive"],
				...v.status !== void 0 ? { value: v.status } : {}
			},
			{
				label: "Amenities",
				type: "textarea",
				full: true
			}
		]
	}];
	if (tab === "Transports") return [{
		title: "Transport Details",
		fields: [
			{
				label: "Vehicle Type",
				...v.vehicle !== void 0 ? { value: v.vehicle } : {}
			},
			{
				label: "City",
				type: "select",
				options: DESTS,
				...v.city !== void 0 ? { value: v.city } : {}
			},
			{
				label: "Seats",
				type: "number",
				...v.seats !== void 0 ? { value: v.seats } : {}
			},
			{
				label: "AC",
				type: "select",
				options: ["AC", "Non-AC"],
				...v.ac !== void 0 ? { value: v.ac } : {}
			},
			{
				label: "Per KM Rate (₹)",
				type: "number",
				...v.perKm !== void 0 ? { value: v.perKm } : {}
			},
			{
				label: "Status",
				type: "select",
				options: ["Active", "Inactive"],
				...v.status !== void 0 ? { value: v.status } : {}
			},
			{
				label: "Notes",
				type: "textarea",
				full: true
			}
		]
	}];
	return [{
		title: "Activity Details",
		fields: [
			{
				label: "Activity Name",
				full: true,
				...v.name !== void 0 ? { value: v.name } : {}
			},
			{
				label: "City",
				type: "select",
				options: DESTS,
				...v.city !== void 0 ? { value: v.city } : {}
			},
			{
				label: "Duration",
				...v.duration !== void 0 ? { value: v.duration } : {}
			},
			{
				label: "Price / Person (₹)",
				type: "number",
				...v.price !== void 0 ? { value: v.price } : {}
			},
			{
				label: "Status",
				type: "select",
				options: ["Active", "Inactive"],
				...v.status !== void 0 ? { value: v.status } : {}
			},
			{
				label: "Description",
				type: "textarea",
				full: true
			}
		]
	}];
}
function textOr(values, key, fallback) {
	return (values[key] ?? "").trim() || fallback;
}
function numberOr(values, key, fallback) {
	const raw = (values[key] ?? "").trim();
	if (!raw) return fallback;
	const parsed = Number(raw);
	return Number.isFinite(parsed) ? parsed : fallback;
}
function rowActions(tab, v, handlers) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex gap-1",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
				title: "Edit Listing",
				submit: "Update Listing",
				sections: listingSections(tab, v),
				onSubmit: handlers.onUpdate,
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					className: iconCls,
					title: "Edit",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
				title: "Toggle listing status",
				onClick: handlers.onToggle,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Power, { className: "h-3.5 w-3.5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
				title: "Delete listing",
				onClick: handlers.onDelete,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
			})
		]
	});
}
function hotelCols(handlers) {
	return [
		{
			key: "name",
			label: "Hotel Name",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium text-foreground",
				children: r.name
			})
		},
		{
			key: "city",
			label: "City",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: r.city
			})
		},
		{
			key: "category",
			label: "Category",
			render: (r) => r.category
		},
		{
			key: "roomType",
			label: "Room Type",
			render: (r) => r.roomType
		},
		{
			key: "price",
			label: "Price / Night",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(r.price)
			})
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		},
		{
			key: "act",
			label: "Actions",
			render: (r) => rowActions("Hotels", {
				name: r.name,
				city: r.city,
				category: r.category,
				roomType: r.roomType,
				price: String(r.price),
				status: r.status
			}, {
				onUpdate: (values) => handlers.update(r, {
					...values,
					name: textOr(values, "Hotel Name", r.name),
					city: textOr(values, "City", r.city),
					category: textOr(values, "Category", r.category),
					roomType: textOr(values, "Room Type", r.roomType),
					price: String(numberOr(values, "Price / Night (₹)", r.price)),
					status: textOr(values, "Status", r.status)
				}),
				onToggle: () => handlers.toggle(r),
				onDelete: () => handlers.remove(r)
			})
		}
	];
}
function transportCols(handlers) {
	return [
		{
			key: "vehicle",
			label: "Vehicle Type",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium text-foreground",
				children: r.vehicle
			})
		},
		{
			key: "city",
			label: "City",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: r.city
			})
		},
		{
			key: "seats",
			label: "Seats",
			render: (r) => r.seats
		},
		{
			key: "ac",
			label: "AC",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: r.ac === "AC" ? "green" : "gray",
				children: r.ac
			})
		},
		{
			key: "perKm",
			label: "Per KM Rate",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(r.perKm)
			})
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		},
		{
			key: "act",
			label: "Actions",
			render: (r) => rowActions("Transports", {
				vehicle: r.vehicle,
				city: r.city,
				seats: String(r.seats),
				ac: r.ac,
				perKm: String(r.perKm),
				status: r.status
			}, {
				onUpdate: (values) => handlers.update(r, values),
				onToggle: () => handlers.toggle(r),
				onDelete: () => handlers.remove(r)
			})
		}
	];
}
function activityCols(handlers) {
	return [
		{
			key: "name",
			label: "Activity & Tour",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium text-foreground",
				children: r.name
			})
		},
		{
			key: "city",
			label: "City",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: r.city
			})
		},
		{
			key: "duration",
			label: "Duration",
			render: (r) => r.duration
		},
		{
			key: "price",
			label: "Price / Person",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(r.price)
			})
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		},
		{
			key: "act",
			label: "Actions",
			render: (r) => rowActions("Activities", {
				name: r.name,
				city: r.city,
				duration: r.duration,
				price: String(r.price),
				status: r.status
			}, {
				onUpdate: (values) => handlers.update(r, values),
				onToggle: () => handlers.toggle(r),
				onDelete: () => handlers.remove(r)
			})
		}
	];
}
function MasterListings() {
	const [tab, setTab] = (0, import_react.useState)("Hotels");
	const [q, setQ] = (0, import_react.useState)("");
	const [hotels, setHotels] = usePersistentValue("master-listings", "hotels", HOTELS);
	const [transports, setTransports] = usePersistentValue("master-listings", "transports", TRANSPORTS);
	const [activities, setActivities] = usePersistentValue("master-listings", "activities", ACTIVITIES);
	const nextId = (rows) => rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
	const hot = hotels.filter((r) => (r.name + r.city + r.category).toLowerCase().includes(q.toLowerCase()));
	const trn = transports.filter((r) => (r.vehicle + r.city).toLowerCase().includes(q.toLowerCase()));
	const act = activities.filter((r) => (r.name + r.city).toLowerCase().includes(q.toLowerCase()));
	const totalItems = hotels.length + transports.length + activities.length;
	const addListing = (values) => {
		if (tab === "Hotels") {
			const name = textOr(values, "Hotel Name", "");
			if (!name) {
				toast.error("Hotel name is required");
				return;
			}
			setHotels((prev) => [{
				id: nextId(prev),
				name,
				city: textOr(values, "City", DESTS[0] ?? "Manali"),
				category: textOr(values, "Category", "3 Star"),
				roomType: textOr(values, "Room Type", "Deluxe Room"),
				price: numberOr(values, "Price / Night (₹)", 0),
				status: textOr(values, "Status", "Active")
			}, ...prev]);
		} else if (tab === "Transports") {
			const vehicle = textOr(values, "Vehicle Type", "");
			if (!vehicle) {
				toast.error("Vehicle type is required");
				return;
			}
			setTransports((prev) => [{
				id: nextId(prev),
				vehicle,
				city: textOr(values, "City", DESTS[0] ?? "Manali"),
				seats: numberOr(values, "Seats", 4),
				ac: textOr(values, "AC", "AC"),
				perKm: numberOr(values, "Per KM Rate (₹)", 0),
				status: textOr(values, "Status", "Active")
			}, ...prev]);
		} else {
			const name = textOr(values, "Activity Name", "");
			if (!name) {
				toast.error("Activity name is required");
				return;
			}
			setActivities((prev) => [{
				id: nextId(prev),
				name,
				city: textOr(values, "City", DESTS[0] ?? "Manali"),
				duration: textOr(values, "Duration", "2 Hours"),
				price: numberOr(values, "Price / Person (₹)", 0),
				status: textOr(values, "Status", "Active")
			}, ...prev]);
		}
		toast.success("Listing created");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Master Listings",
			subtitle: "Reusable inventory for hotels, transports and activities."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Hotels Inventory",
				value: String(hotels.length),
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Transport Options",
				value: String(transports.length),
				tone: "violet",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Car, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Activities & Tours",
				value: String(activities.length),
				tone: "orange",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Activity, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Master Items",
				value: String(totalItems),
				tone: "green",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListChecks, { className: "h-5 w-5" })
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-b border-border/60 px-3 py-2.5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
					className: "mb-0",
					tabs: [
						"Hotels",
						"Transports",
						"Activities"
					],
					value: tab,
					onChange: setTab
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, {
				flush: true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
						placeholder: `Search ${tab.toLowerCase()} by name or city...`,
						value: q,
						onChange: setQ
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ManageTypesModal, {
						tab,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ListChecks, { className: "h-4 w-4" }), "Manage Types"]
						})
					}, tab),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BulkUploadModal, {
						tab,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							variant: "outline",
							size: "sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, { className: "h-4 w-4" }), "Bulk Upload"]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
						title: "Add Listing",
						submit: "Create Listing",
						sections: listingSections(tab, {}),
						onSubmit: addListing,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Listing"]
						})
					})
				]
			})]
		}),
		tab === "Hotels" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			cols: hotelCols({
				update: (row, values) => setHotels((prev) => prev.map((item) => item.id === row.id ? {
					...item,
					name: textOr(values, "Hotel Name", item.name),
					city: textOr(values, "City", item.city),
					category: textOr(values, "Category", item.category),
					roomType: textOr(values, "Room Type", item.roomType),
					price: numberOr(values, "Price / Night (₹)", item.price),
					status: textOr(values, "Status", item.status)
				} : item)),
				toggle: (row) => setHotels((prev) => prev.map((item) => item.id === row.id ? {
					...item,
					status: item.status === "Active" ? "Inactive" : "Active"
				} : item)),
				remove: (row) => setHotels((prev) => prev.filter((item) => item.id !== row.id))
			}),
			rows: hot,
			label: "hotel listings"
		}),
		tab === "Transports" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			cols: transportCols({
				update: (row, values) => setTransports((prev) => prev.map((item) => item.id === row.id ? {
					...item,
					vehicle: textOr(values, "Vehicle Type", item.vehicle),
					city: textOr(values, "City", item.city),
					seats: numberOr(values, "Seats", item.seats),
					ac: textOr(values, "AC", item.ac),
					perKm: numberOr(values, "Per KM Rate (₹)", item.perKm),
					status: textOr(values, "Status", item.status)
				} : item)),
				toggle: (row) => setTransports((prev) => prev.map((item) => item.id === row.id ? {
					...item,
					status: item.status === "Active" ? "Inactive" : "Active"
				} : item)),
				remove: (row) => setTransports((prev) => prev.filter((item) => item.id !== row.id))
			}),
			rows: trn,
			label: "transport listings"
		}),
		tab === "Activities" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			cols: activityCols({
				update: (row, values) => setActivities((prev) => prev.map((item) => item.id === row.id ? {
					...item,
					name: textOr(values, "Activity Name", item.name),
					city: textOr(values, "City", item.city),
					duration: textOr(values, "Duration", item.duration),
					price: numberOr(values, "Price / Person (₹)", item.price),
					status: textOr(values, "Status", item.status)
				} : item)),
				toggle: (row) => setActivities((prev) => prev.map((item) => item.id === row.id ? {
					...item,
					status: item.status === "Active" ? "Inactive" : "Active"
				} : item)),
				remove: (row) => setActivities((prev) => prev.filter((item) => item.id !== row.id))
			}),
			rows: act,
			label: "activity listings"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mt-3 text-xs text-muted-foreground",
			children: "Note: these master listings can be picked directly while building an itinerary."
		})
	] });
}
function ManageTypesModal({ tab, trigger }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [items, setItems] = usePersistentValue("master-listings", `types-${tab.toLowerCase()}`, TYPE_DEFAULT[tab] ?? []);
	const [val, setVal] = (0, import_react.useState)("");
	const add = () => {
		if (!val.trim()) return;
		setItems((p) => [...p, val.trim()]);
		setVal("");
		toast.success("Type added");
	};
	const remove = (t) => {
		setItems((p) => p.filter((x) => x !== t));
		toast("Type removed");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: [
					"Manage ",
					tab,
					" Types"
				] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							value: val,
							onChange: (e) => setVal(e.target.value),
							placeholder: "Add new type",
							className: "h-9 flex-1 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: add,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add"]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2",
						children: [items.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between rounded-lg border px-3 py-2 text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => remove(t),
								title: "Remove type",
								className: iconCls,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
							})]
						}, t)), items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "py-4 text-center text-sm text-muted-foreground",
							children: "No types yet."
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Close"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => {
							setOpen(false);
							toast.success("Types saved");
						},
						children: "Save Types"
					})]
				})
			]
		})]
	});
}
function BulkUploadModal({ tab, trigger }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [file, setFile] = (0, import_react.useState)("");
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Bulk Upload ", tab] }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-10 text-center hover:bg-accent",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CloudUpload, { className: "h-8 w-8 text-muted-foreground" }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-sm font-medium",
								children: "Click to select or drop your CSV / XLSX file"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-muted-foreground",
								children: file || "Supported: .csv, .xlsx (max 5 MB)"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "file",
								accept: ".csv,.xlsx",
								className: "hidden",
								onChange: (e) => setFile(e.target.files?.[0]?.name ?? "")
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						className: "flex items-center gap-1.5 text-xs font-semibold text-primary",
						onClick: () => toast("Template downloaded"),
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" }),
							"Download ",
							tab,
							" upload template"
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: () => {
							setOpen(false);
							toast.success("Bulk upload started");
						},
						children: "Upload"
					})]
				})
			]
		})]
	});
}
//#endregion
export { MasterListings as component };
