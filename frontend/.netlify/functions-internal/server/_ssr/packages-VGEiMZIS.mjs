import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { ct as usePersistentValue } from "./hooks-BX3CM8Hn.mjs";
import { C as TrendingUp, Cn as Copy, Hn as Car, In as ChevronRight, Lt as MapPin, P as Star, Rn as ChevronDown, T as Trash2, U as ShieldCheck, Un as Camera, Wn as Calendar, Xn as Bus, c as Wallet, cn as Globe, lt as Plane, n as X, nn as Hotel, ot as Plus, pn as FileText, qn as CalendarDays, rr as BedDouble, u as Users, ur as ArrowRight, ut as PlaneTakeoff, vt as Pencil, xn as Download } from "../_libs/lucide-react.mjs";
import { C as Progress, D as SheetContent, E as Sheet, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, S as Pill, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, k as SheetTitle, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { S as useNavigate } from "../_libs/@tanstack/react-router+[...].mjs";
import { c as inr, t as DESTS } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
import { t as downloadCsv } from "./export-DzWp5nf3.mjs";
import { a as GROUP_DEPARTURES, c as ONE_DAY_PACKAGES, d as SIGHTSEEING, f as TOUR_PACKAGES, i as FLIGHT_INVENTORY, l as PACKAGE_HOTEL_RATES, m as WEB_PACKAGES, n as CITY_TRANSPORT, o as HOTELS, p as VEHICLE_TYPES, r as FLIGHT_DATES, s as HOTEL_AVAILABILITY, t as ADDITIONAL_SERVICES, u as ROOM_CATEGORIES } from "./data-dI81asCi.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/packages-VGEiMZIS.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var PKG_STATUSES = [
	"Draft",
	"Active",
	"On Sale",
	"Sold Out",
	"Archived"
];
var PKG_TYPES = [
	"Fixed Departure",
	"Group Tour",
	"Custom",
	"Honeymoon",
	"Family",
	"Luxury"
];
var SEASONS = [
	"Peak",
	"Shoulder",
	"Off"
];
var MEAL_PLANS = [
	"CP",
	"MAP",
	"AP",
	"EP"
];
var MEAL_PLAN_LABEL = {
	CP: "Breakfast (CP)",
	MAP: "Breakfast + Dinner (MAP)",
	AP: "All Meals (AP)",
	EP: "Room Only (EP)"
};
var CABINS = [
	"Economy",
	"Premium Economy",
	"Business",
	"First"
];
/**
* Packages & Inventory — shared UI helpers used across every tab.
*/
var inputCls = "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Field({ label, children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("space-y-1", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
function FieldRow({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-2 gap-3",
		children
	});
}
function FieldRow3({ children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "grid grid-cols-3 gap-3",
		children
	});
}
/** Compute margin % given selling price and cost. */
function calcMargin(price, cost) {
	if (price <= 0) return 0;
	return Math.round((price - cost) / price * 1e3) / 10;
}
/** Compute markup % over cost. */
function calcMarkup(price, cost) {
	if (cost <= 0) return 0;
	return Math.round((price - cost) / cost * 1e3) / 10;
}
/** Selling price from cost + markup. */
function sellingFromMarkup(cost, markupPct) {
	return Math.round(cost * (1 + markupPct / 100));
}
/** Next auto-increment id. */
function nextId(rows) {
	return rows.reduce((m, r) => Math.max(m, r.id), 0) + 1;
}
/**
* Simple but complete CRUD table. Renders a plain table from row arrays and
* wires Add / Edit / Delete to callbacks. Generic over the original item type
* so onEdit receives the full object (looked up from `items` by id).
*/
function SimpleCrudTable({ title, description, columns, rows, items, onAdd, onEdit, onDelete, addLabel = "Add", empty = "No records found" }) {
	const findItem = (id) => items.find((i) => i.id === id);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: title }), description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "ml-2 text-xs font-normal text-muted-foreground",
			children: description
		})] }),
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			size: "sm",
			onClick: onAdd,
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), addLabel]
		}),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					className: "bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [columns.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: cn("whitespace-nowrap px-3 py-2.5 font-semibold", c.align === "right" && "text-right", c.align === "center" && "text-center"),
						children: c.label
					}, c.key)), (onEdit || onDelete) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "w-16 px-3 py-2.5 text-right font-semibold",
						children: "Actions"
					})] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					colSpan: columns.length + 1,
					className: "px-3 py-10 text-center text-muted-foreground",
					children: empty
				}) }), rows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-t hover:bg-muted/40",
					children: [r.cells.map((cell, j) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: cn("whitespace-nowrap px-3 py-2.5", columns[j]?.align === "right" && "text-right", columns[j]?.align === "center" && "text-center"),
						children: cell
					}, j)), (onEdit || onDelete) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "px-3 py-2.5",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-end gap-1",
							children: [onEdit && (() => {
								const item = findItem(r.id);
								return item ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									onClick: () => onEdit(item),
									title: "Edit",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
								}) : null;
							})(), onDelete && (() => {
								const item = findItem(r.id);
								return item ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									size: "sm",
									variant: "ghost",
									onClick: () => onDelete(item),
									title: "Delete",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
								}) : null;
							})()]
						})
					})]
				}, r.id))] })]
			})
		})
	});
}
/**
* A Sheet-based create/edit drawer with a consistent header, scrollable body and
* sticky footer. Saves boilerplate across every inventory form.
*/
function FormSheet({ open, onOpenChange, title, children, onSave, saveLabel = "Save", wide }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sheet, {
		open,
		onOpenChange,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: cn("w-full overflow-y-auto", wide ? "sm:max-w-2xl" : "sm:max-w-[640px]"),
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: title }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4 space-y-4",
					children
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 z-10 mt-5 flex justify-end gap-2 border-t border-border/70 bg-card pb-1 pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => onOpenChange(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: onSave,
						children: saveLabel
					})]
				})
			]
		})
	});
}
/** Toggle chip used inside forms to pick meal plans, tags, inclusions. */
function ChipPicker({ options, selected, onToggle }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex flex-wrap gap-1.5",
		children: options.map((o) => {
			const on = selected.includes(o);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onToggle(o),
				className: cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "bg-card text-muted-foreground hover:bg-accent"),
				children: [on && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3 w-3" }), o]
			}, o);
		})
	});
}
/** Number input bound to a number field of a draft object. */
function NumInput({ value, onChange, placeholder, className }) {
	const [text, setText] = (0, import_react.useState)(String(value ?? ""));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
		type: "number",
		className: cn(inputCls, className),
		value: text,
		placeholder,
		onChange: (e) => {
			setText(e.target.value);
			onChange(e.target.value === "" ? 0 : Number(e.target.value));
		}
	});
}
/**
* Tour Packages tab — the core of the Packages & Inventory module.
* Full CRUD, day-wise itinerary builder, cost-breakdown / margin calc,
* inclusions & exclusions, terms, seasonality and a rich detail drawer.
*/
var MEALS = [
	"Breakfast",
	"Lunch",
	"Dinner",
	"Hi-Tea"
];
var COST_KEYS = [
	"hotels",
	"transport",
	"sightseeing",
	"flights",
	"services",
	"misc"
];
var COST_LABELS = {
	hotels: "Hotels",
	transport: "Transport",
	sightseeing: "Sightseeing",
	flights: "Flights",
	services: "Services",
	misc: "Misc"
};
function emptyPackage() {
	return {
		id: 0,
		code: "",
		name: "",
		destination: DESTS[0],
		type: "Custom",
		duration: "",
		nights: 5,
		days: 6,
		pax: 2,
		cost: 0,
		price: 0,
		margin: 0,
		markup: 0,
		status: "Draft",
		season: "Peak",
		startDate: "",
		endDate: "",
		validFrom: "",
		validTo: "",
		inclusions: [],
		exclusions: [],
		terms: "",
		hotels: [],
		transports: [],
		sightseeing: [],
		costBreakdown: {
			hotels: 0,
			transport: 0,
			sightseeing: 0,
			flights: 0,
			services: 0,
			misc: 0
		},
		itinerary: [],
		createdBy: "BD Admin 3",
		featured: false,
		slug: "",
		notes: "",
		createdAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
		updatedAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
	};
}
function TourPackagesTab() {
	const staffOptions = useStaffOptions();
	useNavigate();
	const [rows, setRows] = usePersistentValue("inventory", "tourPackages", TOUR_PACKAGES);
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [typeFilter, setTypeFilter] = (0, import_react.useState)("All types");
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyPackage());
	const filtered = (0, import_react.useMemo)(() => rows.filter((p) => {
		if (statusFilter !== "All statuses" && p.status !== statusFilter) return false;
		if (typeFilter !== "All types" && p.type !== typeFilter) return false;
		if (search && !`${p.name} ${p.code} ${p.destination} ${p.type}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	}), [
		rows,
		search,
		statusFilter,
		typeFilter
	]);
	const stats = (0, import_react.useMemo)(() => ({
		total: rows.length,
		active: rows.filter((p) => p.status === "Active" || p.status === "On Sale").length,
		revenue: rows.reduce((s, p) => s + p.price * p.pax, 0),
		margin: rows.length ? Math.round(rows.reduce((s, p) => s + p.margin, 0) / rows.length * 10) / 10 : 0
	}), [rows]);
	function openCreate() {
		setEditing(null);
		setDraft(emptyPackage());
		setCreating(true);
	}
	function openEdit(p) {
		setEditing(p);
		setDraft({
			...p,
			itinerary: p.itinerary.map((d) => ({ ...d })),
			costBreakdown: { ...p.costBreakdown }
		});
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim() || !draft.duration.trim()) {
			toast.error("Name and duration are required");
			return;
		}
		const cost = COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0);
		const finalDraft = {
			...draft,
			cost,
			margin: calcMargin(draft.price, cost),
			markup: calcMarkup(draft.price, cost),
			slug: draft.slug || draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
		};
		if (editing) {
			setRows((prev) => prev.map((p) => p.id === editing.id ? {
				...finalDraft,
				id: editing.id,
				code: editing.code
			} : p));
			toast.success(`Package "${finalDraft.name}" updated`);
		} else {
			const next = {
				...finalDraft,
				id: nextId(rows),
				code: `PKG-${1e3 + rows.length + 1}`
			};
			setRows((prev) => [next, ...prev]);
			toast.success(`Package "${finalDraft.name}" created`);
		}
		setCreating(false);
		setEditing(null);
		setDraft(emptyPackage());
	}
	function remove(p) {
		setRows((prev) => prev.filter((r) => r.id !== p.id));
		if (selected?.id === p.id) setSelected(null);
		toast.success(`Package "${p.name}" deleted`);
	}
	function exportPackages() {
		downloadCsv("tour-packages.csv", [
			{
				key: "code",
				label: "Package code"
			},
			{
				key: "name",
				label: "Package"
			},
			{
				key: "destination",
				label: "Destination"
			},
			{
				key: "type",
				label: "Type"
			},
			{
				key: "duration",
				label: "Duration"
			},
			{
				key: "pax",
				label: "Travellers"
			},
			{
				key: "price",
				label: "Price per traveller (INR)"
			},
			{
				key: "cost",
				label: "Cost (INR)"
			},
			{
				key: "status",
				label: "Status"
			},
			{
				key: "startDate",
				label: "Travel starts"
			},
			{
				key: "endDate",
				label: "Travel ends"
			}
		], filtered);
		toast.success(`${filtered.length} package${filtered.length === 1 ? "" : "s"} exported`);
	}
	function downloadPackage(p) {
		if (!p) {
			toast.error("Select a saved package first");
			return;
		}
		api.download(`/inventory/tourPackages/${encodeURIComponent(String(p.id))}/pdf`, `${p.code || p.id}-package.pdf`).then(() => toast.success("Package brochure downloaded")).catch((error) => toast.error(error instanceof Error ? error.message : "Could not download package brochure"));
	}
	function duplicatePackage(p) {
		if (!p) {
			toast.error("Select a saved package first");
			return;
		}
		const duplicate = {
			...p,
			id: nextId(rows),
			code: `PKG-${1e3 + rows.length + 1}`,
			name: `${p.name} (Copy)`,
			status: "Draft",
			createdAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
			updatedAt: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
		};
		setRows((prev) => [duplicate, ...prev]);
		toast.success(`Draft copy of ${p.name} created`);
	}
	function addDay() {
		const dayNo = draft.itinerary.length + 1;
		const newDay = {
			id: dayNo,
			day: dayNo,
			title: `Day ${dayNo}`,
			city: draft.destination,
			description: "",
			meals: ["Breakfast"],
			activities: [],
			hotel: "",
			transport: "",
			sightseeing: ""
		};
		setDraft({
			...draft,
			itinerary: [...draft.itinerary, newDay]
		});
	}
	function updateDay(id, patch) {
		setDraft({
			...draft,
			itinerary: draft.itinerary.map((d) => d.id === id ? {
				...d,
				...patch
			} : d)
		});
	}
	function removeDay(id) {
		const kept = draft.itinerary.filter((d) => d.id !== id).map((d, i) => ({
			...d,
			day: i + 1,
			id: i + 1
		}));
		setDraft({
			...draft,
			itinerary: kept,
			nights: Math.max(0, kept.length - 1),
			days: kept.length
		});
	}
	const cols = [
		{
			key: "code",
			label: "Code",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs",
				children: p.code
			}),
			sortValue: (p) => p.code
		},
		{
			key: "name",
			label: "Package",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: (e) => {
					e.stopPropagation();
					setSelected(p);
				},
				className: "truncate font-semibold text-primary hover:underline",
				children: p.name
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "truncate text-xs text-muted-foreground",
				children: [
					p.destination,
					" · ",
					p.duration,
					" · ",
					p.type
				]
			})] }),
			sortValue: (p) => p.name
		},
		{
			key: "season",
			label: "Season",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: p.season === "Peak" ? "orange" : p.season === "Shoulder" ? "blue" : "gray",
				children: p.season
			}),
			sortValue: (p) => p.season
		},
		{
			key: "pax",
			label: "Pax",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: p.pax
			}),
			sortValue: (p) => p.pax,
			align: "center"
		},
		{
			key: "price",
			label: "Price / Pax",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm font-semibold",
				children: inr(p.price)
			}),
			sortValue: (p) => p.price,
			align: "right"
		},
		{
			key: "cost",
			label: "Cost",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm text-muted-foreground",
				children: inr(p.cost)
			}),
			sortValue: (p) => p.cost,
			align: "right"
		},
		{
			key: "margin",
			label: "Margin",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center justify-end gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "text-sm font-medium text-success",
					children: [p.margin, "%"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
					value: p.margin,
					max: 50,
					tone: "green",
					className: "w-16"
				})]
			}),
			sortValue: (p) => p.margin,
			align: "right"
		},
		{
			key: "dates",
			label: "Travel Window",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-xs text-muted-foreground",
				children: [
					p.startDate || "—",
					" → ",
					p.endDate || "—"
				]
			}),
			sortValue: (p) => p.startDate
		},
		{
			key: "status",
			label: "Status",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: p.status }),
			sortValue: (p) => p.status
		},
		{
			key: "actions",
			label: "Actions",
			render: (p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				onClick: (e) => e.stopPropagation(),
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => openEdit(p),
					title: "Edit",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => remove(p),
					title: "Delete",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
				})]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Tour Packages",
				subtitle: `${rows.length} packages · ${stats.active} active/on sale · ${inr(stats.revenue)} portfolio · ${stats.margin}% avg margin`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					onClick: exportPackages,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Export"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					size: "sm",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Package"]
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Tour Packages",
					value: stats.total,
					sub: "All packages",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active / On Sale",
					value: stats.active,
					sub: "Bookable now",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Portfolio Value",
					value: inr(stats.revenue),
					sub: "Price × pax",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Avg Margin",
					value: `${stats.margin}%`,
					sub: "Across packages",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: typeFilter,
						onChange: setTypeFilter,
						options: ["All types", ...PKG_TYPES],
						placeholder: "Type"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: statusFilter,
						onChange: setStatusFilter,
						options: ["All statuses", ...PKG_STATUSES],
						placeholder: "Status"
					})]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search package, code, destination…",
					value: search,
					onChange: setSearch
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-5 lg:grid-cols-[1fr_340px]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
					cols,
					rows: filtered,
					getRowId: (p) => p.id,
					onRowClick: (p) => setSelected(p),
					label: "packages",
					total: filtered.length,
					empty: "No packages match your filters."
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Top Packages by Margin",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2",
								children: [...rows].sort((a, b) => b.margin - a.margin).slice(0, 5).map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => setSelected(p),
									className: "flex w-full items-center justify-between rounded-lg border p-2 text-left hover:bg-muted/40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "truncate text-sm font-medium",
											children: p.name
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs text-muted-foreground",
											children: [
												p.destination,
												" · ",
												p.duration
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-sm font-semibold",
											children: inr(p.price)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
											tone: "green",
											children: [p.margin, "%"]
										})]
									})]
								}, p.id))
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Cost Breakdown Mix",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-2.5",
								children: COST_KEYS.map((k) => {
									const total = rows.reduce((s, p) => s + (p.costBreakdown[k] || 0), 0);
									const grand = rows.reduce((s, p) => s + COST_KEYS.reduce((x, key) => x + p.costBreakdown[key], 0), 0);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "mb-1 flex justify-between text-xs",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: COST_LABELS[k]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: inr(total)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
										value: total,
										max: grand || 1,
										tone: k === "hotels" ? "blue" : k === "transport" ? "violet" : k === "sightseeing" ? "green" : k === "flights" ? "orange" : "gray"
									})] }, k);
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quick Actions",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										className: "w-full justify-start",
										size: "sm",
										onClick: () => duplicatePackage(selected ?? rows[0] ?? null),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Copy, { className: "h-4 w-4" }), "Duplicate Package"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										className: "w-full justify-start",
										size: "sm",
										onClick: () => downloadPackage(selected ?? rows[0] ?? null),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }), "Generate PDF"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										className: "w-full justify-start",
										size: "sm",
										onClick: () => toast.info("Website publishing needs a configured distribution channel. The package remains saved in CRM."),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-4 w-4" }), "Publish to Web"]
									})
								]
							})
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit Package — ${editing.name}` : "New Tour Package",
				onSave: save,
				saveLabel: editing ? "Save Changes" : "Create Package",
				wide: true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Basic Information",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Package Name *",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.name,
										onChange: (e) => setDraft({
											...draft,
											name: e.target.value
										}),
										placeholder: "Manali Snow Escape 5N/6D"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Destination",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.destination,
										onChange: (v) => setDraft({
											...draft,
											destination: v
										}),
										options: DESTS
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Type",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.type,
											onChange: (v) => setDraft({
												...draft,
												type: v
											}),
											options: PKG_TYPES
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Duration",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inputCls,
											value: draft.duration,
											onChange: (e) => setDraft({
												...draft,
												duration: e.target.value
											}),
											placeholder: "5N/6D"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Pax",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.pax,
											onChange: (v) => setDraft({
												...draft,
												pax: v
											})
										})
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Nights",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.nights,
											onChange: (v) => setDraft({
												...draft,
												nights: v
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Days",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.days,
											onChange: (v) => setDraft({
												...draft,
												days: v
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Season",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.season,
											onChange: (v) => setDraft({
												...draft,
												season: v
											}),
											options: SEASONS
										})
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Created By",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.createdBy,
										onChange: (v) => setDraft({
											...draft,
											createdBy: v
										}),
										options: staffOptions
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.status,
										onChange: (v) => setDraft({
											...draft,
											status: v
										}),
										options: PKG_STATUSES
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Travel Start Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.startDate,
										onChange: (e) => setDraft({
											...draft,
											startDate: e.target.value
										})
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Travel End Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.endDate,
										onChange: (e) => setDraft({
											...draft,
											endDate: e.target.value
										})
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Rates Valid From",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.validFrom,
										onChange: (e) => setDraft({
											...draft,
											validFrom: e.target.value
										})
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Rates Valid To",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.validTo,
										onChange: (e) => setDraft({
											...draft,
											validTo: e.target.value
										})
									})
								})] })
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Pricing & Cost Breakdown",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Selling Price / Pax (₹)",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.price,
											onChange: (v) => setDraft({
												...draft,
												price: v
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Margin % (auto)",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-semibold text-success",
											children: [calcMargin(draft.price, COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0)), "%"]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Markup % (auto)",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-semibold",
											children: [calcMarkup(draft.price, COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0)), "%"]
										})
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										"Total cost: ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-foreground",
											children: inr(COST_KEYS.reduce((s, k) => s + (draft.costBreakdown[k] || 0), 0))
										}),
										" · Per-pax cost components below."
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 gap-3 sm:grid-cols-3",
									children: COST_KEYS.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: `${COST_LABELS[k]} Cost (₹)`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.costBreakdown[k],
											onChange: (v) => setDraft({
												...draft,
												costBreakdown: {
													...draft.costBreakdown,
													[k]: v
												}
											})
										})
									}, k))
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Inclusions & Exclusions",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Inclusions",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipPicker, {
									options: [
										"Hotel stay",
										"Breakfast",
										"Dinner",
										"All meals",
										"Transfers",
										"Sightseeing",
										"Welcome drink",
										"Candlelight dinner",
										"Flights",
										"Visa",
										"Travel insurance"
									],
									selected: draft.inclusions,
									onToggle: (v) => setDraft({
										...draft,
										inclusions: draft.inclusions.includes(v) ? draft.inclusions.filter((x) => x !== v) : [...draft.inclusions, v]
									})
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Exclusions",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipPicker, {
									options: [
										"Flights",
										"Lunch",
										"Personal expenses",
										"Adventure activities",
										"Travel insurance",
										"Visa fees",
										"Beverages",
										"Laundry",
										"Optional tours"
									],
									selected: draft.exclusions,
									onToggle: (v) => setDraft({
										...draft,
										exclusions: draft.exclusions.includes(v) ? draft.exclusions.filter((x) => x !== v) : [...draft.exclusions, v]
									})
								})
							})]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Linked Inventory",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Hotels (comma separated)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.hotels.join(", "),
										onChange: (e) => setDraft({
											...draft,
											hotels: e.target.value.split(",").map((t) => t.trim()).filter(Boolean)
										}),
										placeholder: "Snow Valley Resort, Apple Country"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Transports (comma separated)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.transports.join(", "),
										onChange: (e) => setDraft({
											...draft,
											transports: e.target.value.split(",").map((t) => t.trim()).filter(Boolean)
										}),
										placeholder: "Innova Crysta"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Sightseeing (comma separated)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.sightseeing.join(", "),
										onChange: (e) => setDraft({
											...draft,
											sightseeing: e.target.value.split(",").map((t) => t.trim()).filter(Boolean)
										}),
										placeholder: "Solang Valley, Rohtang Pass"
									})
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
						title: "Day-wise Itinerary",
						actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: addDay,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Day"]
						}),
						children: [draft.itinerary.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "py-4 text-center text-sm text-muted-foreground",
							children: "No days yet. Click \"Add Day\" to build the itinerary."
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "space-y-3",
							children: draft.itinerary.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border p-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "mb-2 flex items-center gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground",
											children: d.day
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: "flex-1 rounded-md border bg-card px-2 py-1 text-sm font-medium",
											value: d.title,
											onChange: (e) => updateDay(d.id, { title: e.target.value }),
											placeholder: `Day ${d.day} title`
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
											size: "sm",
											variant: "ghost",
											onClick: () => removeDay(d.id),
											title: "Remove day",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid gap-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
											className: "w-full rounded-md border bg-card px-2 py-1.5 text-sm",
											rows: 2,
											value: d.description,
											onChange: (e) => updateDay(d.id, { description: e.target.value }),
											placeholder: "Describe the day's plan…"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "grid grid-cols-2 gap-2 sm:grid-cols-4",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													className: "rounded-md border bg-card px-2 py-1 text-xs",
													value: d.city,
													onChange: (e) => updateDay(d.id, { city: e.target.value }),
													placeholder: "City"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													className: "rounded-md border bg-card px-2 py-1 text-xs",
													value: d.hotel,
													onChange: (e) => updateDay(d.id, { hotel: e.target.value }),
													placeholder: "Hotel"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													className: "rounded-md border bg-card px-2 py-1 text-xs",
													value: d.transport,
													onChange: (e) => updateDay(d.id, { transport: e.target.value }),
													placeholder: "Transport"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
													className: "rounded-md border bg-card px-2 py-1 text-xs",
													value: d.sightseeing,
													onChange: (e) => updateDay(d.id, { sightseeing: e.target.value }),
													placeholder: "Sightseeing"
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "mb-1 block text-[11px] font-medium text-muted-foreground",
											children: "Meals"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipPicker, {
											options: MEALS,
											selected: d.meals,
											onToggle: (v) => updateDay(d.id, { meals: d.meals.includes(v) ? d.meals.filter((x) => x !== v) : [...d.meals, v] })
										})] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: "rounded-md border bg-card px-2 py-1 text-xs",
											value: d.activities.join(", "),
											onChange: (e) => updateDay(d.id, { activities: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }),
											placeholder: "Activities (comma separated)"
										})
									]
								})]
							}, d.id))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Terms, Notes & Web",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Terms & Conditions",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										className: inputCls + " min-h-[70px]",
										value: draft.terms,
										onChange: (e) => setDraft({
											...draft,
											terms: e.target.value
										}),
										placeholder: "Cancellation, advance, refund policy…"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Notes (internal)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
										className: inputCls + " min-h-[60px]",
										value: draft.notes,
										onChange: (e) => setDraft({
											...draft,
											notes: e.target.value
										}),
										placeholder: "Internal notes not shown to client"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Web Slug",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.slug,
										onChange: (e) => setDraft({
											...draft,
											slug: e.target.value
										}),
										placeholder: "auto from name"
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Featured",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex h-9 items-center gap-2 text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "checkbox",
											checked: draft.featured,
											onChange: (e) => setDraft({
												...draft,
												featured: e.target.checked
											}),
											className: "h-4 w-4 accent-primary"
										}), "Show as featured package"]
									})
								})] })
							]
						})
					})
				]
			}),
			selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PackageDetail, {
				pkg: rows.find((p) => p.id === selected.id) ?? selected,
				onClose: () => setSelected(null),
				onEdit: () => {
					openEdit(selected);
					setSelected(null);
				},
				onDelete: () => remove(selected)
			})
		]
	});
}
function PackageDetail({ pkg, onClose, onEdit, onDelete }) {
	const navigate = useNavigate();
	const downloadPackagePdf = () => {
		api.download(`/inventory/tourPackages/${encodeURIComponent(String(pkg.id))}/pdf`, `${pkg.code || pkg.id}-package.pdf`).then(() => toast.success("Package brochure downloaded")).catch((error) => toast.error(error instanceof Error ? error.message : "Could not download package brochure"));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "fixed inset-0 z-50 flex justify-end",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "absolute inset-0 bg-foreground/20",
			onClick: onClose
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative flex h-full w-full max-w-[640px] flex-col border-l bg-card shadow-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between border-b px-4 py-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-9 w-9 place-items-center rounded-lg bg-blue-soft text-primary",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-4 w-4" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-semibold",
							children: pkg.name
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								pkg.code,
								" · ",
								pkg.destination
							]
						})] })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: onClose,
						className: "grid h-7 w-7 place-items-center rounded-lg hover:bg-accent",
						children: "✕"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex-1 space-y-4 overflow-y-auto p-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap gap-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: pkg.code
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: pkg.status }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "violet",
									children: pkg.type
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
									tone: pkg.season === "Peak" ? "orange" : pkg.season === "Shoulder" ? "blue" : "gray",
									children: [pkg.season, " Season"]
								}),
								pkg.featured && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "green",
									children: "Featured"
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-4 gap-2",
							children: [
								{
									l: "Price / Pax",
									v: inr(pkg.price),
									c: "text-foreground"
								},
								{
									l: "Cost",
									v: inr(pkg.cost),
									c: "text-muted-foreground"
								},
								{
									l: "Margin",
									v: `${pkg.margin}%`,
									c: "text-success"
								},
								{
									l: "Pax",
									v: pkg.pax,
									c: "text-foreground"
								}
							].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "rounded-lg border p-2 text-center",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-muted-foreground",
									children: s.l
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: `text-sm font-bold ${s.c}`,
									children: s.v
								})]
							}, s.l))
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, { items: [
							{
								label: "Destination",
								value: pkg.destination
							},
							{
								label: "Duration",
								value: `${pkg.duration} (${pkg.nights}N / ${pkg.days}D)`
							},
							{
								label: "Travel Window",
								value: `${pkg.startDate || "—"} → ${pkg.endDate || "—"}`
							},
							{
								label: "Rates Valid",
								value: `${pkg.validFrom || "—"} → ${pkg.validTo || "—"}`
							},
							{
								label: "Created By",
								value: pkg.createdBy
							},
							{
								label: "Created On",
								value: pkg.createdAt
							}
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Cost Breakdown (per pax)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [
									COST_KEYS.map((k) => {
										const v = pkg.costBreakdown[k] || 0;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-sm",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "flex items-center gap-2 text-muted-foreground",
												children: [k === "hotels" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hotel, { className: "h-3.5 w-3.5" }) : k === "transport" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-3.5 w-3.5" }) : k === "sightseeing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-3.5 w-3.5" }) : k === "flights" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRight, { className: "h-3.5 w-3.5" }), COST_LABELS[k]]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-medium",
												children: inr(v)
											})]
										}, k);
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between border-t pt-2 text-sm font-bold",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Total Cost" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(pkg.cost) })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Selling Price"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-primary",
											children: inr(pkg.price)
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-sm",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-muted-foreground",
											children: "Profit / Pax"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-success",
											children: [
												inr(pkg.price - pkg.cost),
												" (",
												pkg.margin,
												"%)"
											]
										})]
									})
								]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
								title: "Inclusions",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
									className: "space-y-1 text-sm",
									children: [pkg.inclusions.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
										className: "text-muted-foreground",
										children: "—"
									}), pkg.inclusions.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3 w-3 text-success" }), i]
									}, i))]
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
								title: "Exclusions",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
									className: "space-y-1 text-sm",
									children: [pkg.exclusions.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", {
										className: "text-muted-foreground",
										children: "—"
									}), pkg.exclusions.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3 w-3 text-destructive" }), i]
									}, i))]
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3 sm:grid-cols-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
									title: "Hotels",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PackageList, {
										items: pkg.hotels,
										icon: "hotel"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
									title: "Transports",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PackageList, {
										items: pkg.transports,
										icon: "bus"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
									title: "Sightseeing",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PackageList, {
										items: pkg.sightseeing,
										icon: "camera"
									})
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: `Itinerary (${pkg.itinerary.length} days)`,
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3",
								children: [pkg.itinerary.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-muted-foreground",
									children: "No itinerary defined."
								}), pkg.itinerary.map((d) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-lg border p-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "grid h-6 w-6 place-items-center rounded-full bg-primary text-xs font-bold text-primary-foreground",
													children: d.day
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm font-semibold",
													children: d.title
												}),
												d.city && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs text-muted-foreground",
													children: ["· ", d.city]
												})
											]
										}),
										d.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "mt-1.5 text-sm text-muted-foreground",
											children: d.description
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-2 flex flex-wrap gap-1.5",
											children: [
												d.meals.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
													tone: "green",
													children: m
												}, m)),
												d.hotel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
													tone: "blue",
													children: ["🏨 ", d.hotel]
												}),
												d.transport && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
													tone: "violet",
													children: ["🚐 ", d.transport]
												}),
												d.sightseeing && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
													tone: "orange",
													children: ["📷 ", d.sightseeing]
												})
											]
										})
									]
								}, d.id))]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Terms & Conditions",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: pkg.terms || "No terms defined."
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Internal Notes",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm text-muted-foreground",
								children: pkg.notes || "No notes."
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
							title: "Quick Actions",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => {
											sessionStorage.setItem("crm.packageDraft", JSON.stringify({
												id: pkg.id,
												code: pkg.code,
												name: pkg.name,
												destination: pkg.destination,
												price: pkg.price,
												pax: pkg.pax,
												itinerary: pkg.itinerary,
												inclusions: pkg.inclusions,
												exclusions: pkg.exclusions
											}));
											navigate({ to: "/quotations" });
											toast.info("Package itinerary and indicative rate carried over. Select the customer and confirm rates before saving.");
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Create Quotation"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => {
											sessionStorage.setItem("crm.packageDraft", JSON.stringify({
												id: pkg.id,
												code: pkg.code,
												name: pkg.name,
												destination: pkg.destination,
												price: pkg.price,
												pax: pkg.pax,
												itinerary: pkg.itinerary
											}));
											navigate({ to: "/bookings" });
											toast.info("Package and indicative rate carried over. Select the customer and confirm dates and suppliers before saving.");
										},
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Create Booking"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: downloadPackagePdf,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, { className: "h-4 w-4" }), "Generate PDF"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
										variant: "outline",
										size: "sm",
										onClick: () => toast.info("Website publishing needs a configured distribution channel. The package remains saved in CRM."),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-4 w-4" }), "Publish to Web"]
									})
								]
							})
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 border-t p-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: onEdit,
						children: "Edit"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						size: "sm",
						onClick: onDelete,
						children: "Delete"
					})]
				})
			]
		})]
	});
}
function PackageList({ items, icon }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1",
		children: [items.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "text-sm text-muted-foreground",
			children: "—"
		}), items.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "flex items-center gap-2 text-sm",
			children: [icon === "hotel" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hotel, { className: "h-3.5 w-3.5 text-muted-foreground" }) : icon === "bus" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-3.5 w-3.5 text-muted-foreground" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-3.5 w-3.5 text-muted-foreground" }), i]
		}, i))]
	});
}
/**
* Hotel-side inventory: per-package hotel rates (with season, occupancy &
* allocation), room-category master, and a hotel availability view.
*/
var RATE_STATUSES = [
	"Confirmed",
	"Pending",
	"Cancelled"
];
function emptyRate$1(pkgs) {
	return {
		id: 0,
		packageId: pkgs[0]?.id ?? 1,
		packageName: pkgs[0]?.name ?? "",
		hotel: "",
		city: "",
		roomCategoryId: 1,
		roomCategory: "Standard",
		mealPlan: "CP",
		season: "Peak",
		validFrom: "",
		validTo: "",
		single: 0,
		double: 0,
		triple: 0,
		extraBed: 0,
		childWithBed: 0,
		childNoBed: 0,
		nights: 1,
		allocation: 0,
		sold: 0,
		available: 0,
		markup: 25,
		status: "Pending"
	};
}
function PackageHotelsTab() {
	const [rows, setRows] = usePersistentValue("inventory", "packageHotelRates", PACKAGE_HOTEL_RATES);
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [seasonFilter, setSeasonFilter] = (0, import_react.useState)("All seasons");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyRate$1(TOUR_PACKAGES));
	const filtered = (0, import_react.useMemo)(() => rows.filter((r) => {
		if (statusFilter !== "All statuses" && r.status !== statusFilter) return false;
		if (seasonFilter !== "All seasons" && r.season !== seasonFilter) return false;
		if (search && !`${r.packageName} ${r.hotel} ${r.city} ${r.roomCategory}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	}), [
		rows,
		search,
		statusFilter,
		seasonFilter
	]);
	const stats = (0, import_react.useMemo)(() => ({
		total: rows.length,
		confirmed: rows.filter((r) => r.status === "Confirmed").length,
		blocked: rows.reduce((s, r) => s + r.allocation, 0),
		sold: rows.reduce((s, r) => s + r.sold, 0)
	}), [rows]);
	function openCreate() {
		setEditing(null);
		setDraft(emptyRate$1(TOUR_PACKAGES));
		setCreating(true);
	}
	function openEdit(r) {
		setEditing(r);
		setDraft({ ...r });
		setCreating(true);
	}
	function save() {
		if (!draft.hotel.trim()) {
			toast.error("Hotel name is required");
			return;
		}
		const final = {
			...draft,
			roomCategory: ROOM_CATEGORIES.find((c) => c.id === draft.roomCategoryId)?.name ?? draft.roomCategory,
			available: Math.max(0, draft.allocation - draft.sold)
		};
		if (editing) {
			setRows((prev) => prev.map((r) => r.id === editing.id ? {
				...final,
				id: editing.id
			} : r));
			toast.success(`Rate for ${final.hotel} updated`);
		} else {
			setRows((prev) => [{
				...final,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Rate for ${final.hotel} created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const r = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`Rate for ${r?.hotel ?? "record"} deleted`);
	}
	const tableRows = filtered.map((r) => ({
		id: r.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: r.packageName
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted-foreground",
				children: [
					r.hotel,
					" · ",
					r.city
				]
			})] }, "p"),
			r.roomCategory,
			MEAL_PLAN_LABEL[r.mealPlan],
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: r.season === "Peak" ? "orange" : r.season === "Shoulder" ? "blue" : "gray",
				children: r.season
			}, "s"),
			`${r.validFrom || "—"} → ${r.validTo || "—"}`,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono",
				children: inr(r.single)
			}, "sgl"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono",
				children: inr(r.double)
			}, "dbl"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono",
				children: inr(r.triple)
			}, "trp"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-center",
				children: r.nights
			}, "n"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: r.sold
				}),
				"/",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-muted-foreground",
					children: r.allocation
				})
			] }, "alloc"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
				tone: r.available > 0 ? "green" : "red",
				children: [r.available, " left"]
			}, "avail"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Package Hotel Rates",
				subtitle: `${rows.length} rate entries · ${stats.confirmed} confirmed · ${stats.blocked} rooms blocked · ${stats.sold} sold`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Rate"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Rate Entries",
					value: stats.total,
					sub: "Across packages",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Hotel, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Confirmed",
					value: stats.confirmed,
					sub: "Locked rates",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Rooms Blocked",
					value: stats.blocked,
					sub: "Allocated",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Rooms Sold",
					value: stats.sold,
					sub: "Booked",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BedDouble, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: seasonFilter,
						onChange: setSeasonFilter,
						options: ["All seasons", ...SEASONS],
						placeholder: "Season"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
						value: statusFilter,
						onChange: setStatusFilter,
						options: ["All statuses", ...RATE_STATUSES],
						placeholder: "Status"
					})]
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search package, hotel, city, room…",
					value: search,
					onChange: setSearch
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Per-Package Hotel Rates",
				description: "SGL / DBL / TRPL per night · season-based · with room allocation",
				columns: [
					{
						key: "pkg",
						label: "Package / Hotel"
					},
					{
						key: "room",
						label: "Room"
					},
					{
						key: "meal",
						label: "Meal Plan"
					},
					{
						key: "season",
						label: "Season"
					},
					{
						key: "valid",
						label: "Validity"
					},
					{
						key: "sgl",
						label: "SGL",
						align: "right"
					},
					{
						key: "dbl",
						label: "DBL",
						align: "right"
					},
					{
						key: "trp",
						label: "TRPL",
						align: "right"
					},
					{
						key: "n",
						label: "Nights",
						align: "center"
					},
					{
						key: "alloc",
						label: "Sold/Block"
					},
					{
						key: "avail",
						label: "Availability"
					},
					{
						key: "status",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id),
				addLabel: "New Rate"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit Rate — ${editing.hotel}` : "New Hotel Rate",
				onSave: save,
				wide: true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Package & Hotel",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Package",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: String(draft.packageId),
										onChange: (v) => {
											const p = TOUR_PACKAGES.find((x) => x.id === Number(v));
											setDraft({
												...draft,
												packageId: Number(v),
												packageName: p?.name ?? ""
											});
										},
										options: TOUR_PACKAGES.map((p) => p.name)
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Field, {
									label: "Hotel Name *",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										list: "hotel-list",
										value: draft.hotel,
										onChange: (e) => setDraft({
											...draft,
											hotel: e.target.value
										}),
										placeholder: "Snow Valley Resort"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("datalist", {
										id: "hotel-list",
										children: HOTELS.map((h) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: h.name }, h.id))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "City",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.city,
										onChange: (e) => setDraft({
											...draft,
											city: e.target.value
										}),
										placeholder: "Manali"
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Room Category",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: String(draft.roomCategoryId),
											onChange: (v) => {
												const rc = ROOM_CATEGORIES.find((c) => c.id === Number(v));
												setDraft({
													...draft,
													roomCategoryId: Number(v),
													roomCategory: rc?.name ?? ""
												});
											},
											options: ROOM_CATEGORIES.map((c) => c.name)
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Meal Plan",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.mealPlan,
											onChange: (v) => setDraft({
												...draft,
												mealPlan: v
											}),
											options: MEAL_PLANS
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Season",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.season,
											onChange: (v) => setDraft({
												...draft,
												season: v
											}),
											options: SEASONS
										})
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Valid From",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.validFrom,
										onChange: (e) => setDraft({
											...draft,
											validFrom: e.target.value
										})
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Valid To",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.validTo,
										onChange: (e) => setDraft({
											...draft,
											validTo: e.target.value
										})
									})
								})] })
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Occupancy Rates (per night)",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3 sm:grid-cols-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Single (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.single,
										onChange: (v) => setDraft({
											...draft,
											single: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Double (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.double,
										onChange: (v) => setDraft({
											...draft,
											double: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Triple (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.triple,
										onChange: (v) => setDraft({
											...draft,
											triple: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Extra Bed (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.extraBed,
										onChange: (v) => setDraft({
											...draft,
											extraBed: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Child w/ Bed (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.childWithBed,
										onChange: (v) => setDraft({
											...draft,
											childWithBed: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Child w/o Bed (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.childNoBed,
										onChange: (v) => setDraft({
											...draft,
											childNoBed: v
										})
									})
								})
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Allocation & Status",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Nights",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.nights,
											onChange: (v) => setDraft({
												...draft,
												nights: v
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Allocation (rooms)",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.allocation,
											onChange: (v) => setDraft({
												...draft,
												allocation: v,
												available: Math.max(0, v - draft.sold)
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Sold (rooms)",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
											value: draft.sold,
											onChange: (v) => setDraft({
												...draft,
												sold: v,
												available: Math.max(0, draft.allocation - v)
											})
										})
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Markup %",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.markup,
										onChange: (v) => setDraft({
											...draft,
											markup: v
										})
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.status,
										onChange: (v) => setDraft({
											...draft,
											status: v
										}),
										options: RATE_STATUSES
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-sm",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-muted-foreground",
										children: "Available rooms"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-bold text-primary",
										children: Math.max(0, draft.allocation - draft.sold)
									})]
								})
							]
						})
					})
				]
			})
		]
	});
}
function emptyRoom() {
	return {
		id: 0,
		name: "",
		code: "",
		maxPax: 2,
		baseOccupancy: 2,
		description: "",
		status: "Active"
	};
}
function RoomCategoriesTab() {
	const [rows, setRows] = usePersistentValue("inventory", "roomCategories", ROOM_CATEGORIES);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyRoom());
	function openCreate() {
		setEditing(null);
		setDraft(emptyRoom());
		setCreating(true);
	}
	function openEdit(r) {
		setEditing(r);
		setDraft({ ...r });
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim()) {
			toast.error("Name is required");
			return;
		}
		if (editing) {
			setRows((prev) => prev.map((r) => r.id === editing.id ? {
				...draft,
				id: editing.id
			} : r));
			toast.success(`Room category "${draft.name}" updated`);
		} else {
			setRows((prev) => [{
				...draft,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Room category "${draft.name}" created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const r = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`"${r?.name}" deleted`);
	}
	const tableRows = rows.map((r) => ({
		id: r.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs",
				children: r.code
			}, "code"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.name
			}, "name"),
			r.baseOccupancy,
			r.maxPax,
			r.description,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Room Categories",
				subtitle: `${rows.length} room types used in hotel rate cards`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Category"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Room Category Master",
				columns: [
					{
						key: "code",
						label: "Code"
					},
					{
						key: "name",
						label: "Category"
					},
					{
						key: "base",
						label: "Base Occ.",
						align: "center"
					},
					{
						key: "max",
						label: "Max Pax",
						align: "center"
					},
					{
						key: "desc",
						label: "Description"
					},
					{
						key: "status",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.name}` : "New Room Category",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Deluxe"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Code",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.code,
									onChange: (e) => setDraft({
										...draft,
										code: e.target.value
									}),
									placeholder: "DLX"
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Base Occupancy",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
									value: draft.baseOccupancy,
									onChange: (v) => setDraft({
										...draft,
										baseOccupancy: v
									})
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Max Pax",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
									value: draft.maxPax,
									onChange: (v) => setDraft({
										...draft,
										maxPax: v
									})
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Description",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[60px]",
									value: draft.description,
									onChange: (e) => setDraft({
										...draft,
										description: e.target.value
									}),
									placeholder: "Room amenities, size…"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Status",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.status,
									onChange: (v) => setDraft({
										...draft,
										status: v
									}),
									options: ["Active", "Inactive"]
								})
							})
						]
					})
				})
			})
		]
	});
}
function HotelAvailabilityTab() {
	const [rows] = usePersistentValue("inventory", "hotelAvailability", HOTEL_AVAILABILITY);
	const [search, setSearch] = (0, import_react.useState)("");
	const filtered = rows.filter((r) => !search || `${r.hotel} ${r.city} ${r.roomCategory} ${r.date}`.toLowerCase().includes(search.toLowerCase()));
	const byHotel = (0, import_react.useMemo)(() => {
		const map = /* @__PURE__ */ new Map();
		filtered.forEach((r) => {
			const key = `${r.hotel} · ${r.city}`;
			map.set(key, [...map.get(key) ?? [], r]);
		});
		return Array.from(map.entries());
	}, [filtered]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Hotel Availability",
				subtitle: `${rows.length} date entries across ${new Set(rows.map((r) => r.hotel)).size} hotels`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: () => toast.success("Availability synced from supplier"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-4 w-4" }), "Sync"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search hotel, city, room, date…",
				value: search,
				onChange: setSearch
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-4",
				children: byHotel.map(([hotel, entries]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: hotel,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-sm",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 font-semibold",
										children: "Date"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 font-semibold",
										children: "Room"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-center font-semibold",
										children: "Total"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-center font-semibold",
										children: "Sold"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-center font-semibold",
										children: "Avail."
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 text-right font-semibold",
										children: "Rate"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "px-3 py-2.5 font-semibold",
										children: "Utilisation"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: entries.map((e) => {
								const util = e.total > 0 ? Math.round(e.sold / e.total * 100) : 0;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-t hover:bg-muted/40",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2.5 font-medium",
											children: e.date
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2.5",
											children: e.roomCategory
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2.5 text-center",
											children: e.total
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2.5 text-center",
											children: e.sold
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2.5 text-center",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: e.available > 0 ? "green" : "red",
												children: e.available
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2.5 text-right font-semibold",
											children: inr(e.rate)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2.5",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "h-1.5 w-20 overflow-hidden rounded-full bg-muted",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														className: `h-full rounded-full ${util > 80 ? "bg-destructive" : util > 50 ? "bg-warning" : "bg-success"}`,
														style: { width: `${util}%` }
													})
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs text-muted-foreground",
													children: [util, "%"]
												})]
											})
										})
									]
								}, e.id);
							}) })]
						})
					})
				}, hotel))
			})
		]
	});
}
/**
* Sightseeing master with per-attraction rate lists (per pax / per vehicle /
* fixed), season-based validity, guide charges and min pax.
*/
function emptySight() {
	return {
		id: 0,
		name: "",
		city: "",
		duration: "",
		category: "",
		description: "",
		status: "Active",
		rates: []
	};
}
function emptyRate(sid) {
	return {
		id: 0,
		sightseeingId: sid,
		basis: "Per Pax",
		perPax: 0,
		vehicleType: "—",
		perVehicle: 0,
		guide: 0,
		season: "Peak",
		validFrom: "",
		validTo: "",
		minPax: 1,
		status: "Active"
	};
}
function SightseeingTab() {
	const [rows, setRows] = usePersistentValue("inventory", "sightseeing", SIGHTSEEING);
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [expanded, setExpanded] = (0, import_react.useState)(SIGHTSEEING[0]?.id ?? null);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptySight());
	const [rateEditing, setRateEditing] = (0, import_react.useState)(null);
	const [rateDraft, setRateDraft] = (0, import_react.useState)(emptyRate(0));
	const filtered = (0, import_react.useMemo)(() => rows.filter((s) => {
		if (statusFilter !== "All statuses" && s.status !== statusFilter) return false;
		if (search && !`${s.name} ${s.city} ${s.category}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	}), [
		rows,
		search,
		statusFilter
	]);
	const stats = (0, import_react.useMemo)(() => ({
		total: rows.length,
		active: rows.filter((s) => s.status === "Active").length,
		rateEntries: rows.reduce((s, x) => s + x.rates.length, 0),
		cities: new Set(rows.map((s) => s.city)).size
	}), [rows]);
	function openCreate() {
		setEditing(null);
		setDraft(emptySight());
		setCreating(true);
	}
	function openEdit(s) {
		setEditing(s);
		setDraft({
			...s,
			rates: s.rates.map((r) => ({ ...r }))
		});
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim()) {
			toast.error("Name is required");
			return;
		}
		if (editing) {
			setRows((prev) => prev.map((s) => s.id === editing.id ? {
				...draft,
				id: editing.id
			} : s));
			toast.success(`Sightseeing "${draft.name}" updated`);
		} else {
			setRows((prev) => [{
				...draft,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Sightseeing "${draft.name}" created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const s = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`"${s?.name}" deleted`);
	}
	function openRateCreate(sid) {
		setRateEditing({
			sid,
			rate: null
		});
		setRateDraft(emptyRate(sid));
	}
	function openRateEdit(sid, rate) {
		setRateEditing({
			sid,
			rate
		});
		setRateDraft({ ...rate });
	}
	function saveRate() {
		if (!rateEditing) return;
		const { sid, rate } = rateEditing;
		setRows((prev) => prev.map((s) => {
			if (s.id !== sid) return s;
			if (rate) return {
				...s,
				rates: s.rates.map((r) => r.id === rate.id ? {
					...rateDraft,
					id: rate.id
				} : r)
			};
			return {
				...s,
				rates: [...s.rates, {
					...rateDraft,
					id: nextId(s.rates)
				}]
			};
		}));
		toast.success(rate ? "Rate updated" : "Rate added");
		setRateEditing(null);
	}
	function removeRate(sid, rid) {
		setRows((prev) => prev.map((s) => s.id === sid ? {
			...s,
			rates: s.rates.filter((r) => r.id !== rid)
		} : s));
		toast.success("Rate deleted");
	}
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Sightseeing Management",
				subtitle: `${rows.length} attractions · ${stats.active} active · ${stats.rateEntries} rate entries · ${stats.cities} cities`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Sightseeing"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Attractions",
					value: stats.total,
					sub: "Master list",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: stats.active,
					sub: "Available to book",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Rate Entries",
					value: stats.rateEntries,
					sub: "Per pax / vehicle",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Cities Covered",
					value: stats.cities,
					sub: "Destinations",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
					value: statusFilter,
					onChange: setStatusFilter,
					options: [
						"All statuses",
						"Active",
						"Inactive"
					],
					placeholder: "Status"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search attraction, city, category…",
					value: search,
					onChange: setSearch
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [filtered.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid place-items-center rounded-xl border border-dashed bg-card py-14 text-sm text-muted-foreground",
					children: "No sightseeing found"
				}), filtered.map((s) => {
					const open = expanded === s.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								onClick: () => setExpanded(open ? null : s.id),
								className: "grid h-8 w-8 shrink-0 place-items-center rounded-lg border hover:bg-accent",
								children: open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-4 w-4" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-4 w-4" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-orange-soft text-warning",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-5 w-5" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold",
									children: s.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										s.city,
										" · ",
										s.duration,
										" · ",
										s.category
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "hidden items-center gap-2 sm:flex",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
									tone: "blue",
									children: [s.rates.length, " rates"]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: s.status })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "grid h-8 w-8 place-items-center rounded-lg border hover:bg-accent",
									onClick: () => openEdit(s),
									title: "Edit",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									className: "grid h-8 w-8 place-items-center rounded-lg border hover:bg-accent",
									onClick: () => remove(s.id),
									title: "Delete",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
								})]
							})
						]
					}), open && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 border-t pt-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mb-3 flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-semibold",
								children: "Rate List"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								className: "inline-flex h-8 items-center gap-1 rounded-lg bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90",
								onClick: () => openRateCreate(s.id),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-3.5 w-3.5" }), "Add Rate"]
							})]
						}), s.rates.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "py-4 text-center text-sm text-muted-foreground",
							children: "No rates yet. Click \"Add Rate\"."
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "bg-muted/60 text-left text-xs uppercase tracking-wide text-muted-foreground",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 font-semibold",
											children: "Basis"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 font-semibold",
											children: "Vehicle"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 text-right font-semibold",
											children: "Per Pax"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 text-right font-semibold",
											children: "Per Vehicle"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 text-right font-semibold",
											children: "Guide"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 text-center font-semibold",
											children: "Min Pax"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 font-semibold",
											children: "Season"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 font-semibold",
											children: "Validity"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 font-semibold",
											children: "Status"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "px-3 py-2 text-right font-semibold",
											children: "Actions"
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", { children: s.rates.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "border-t hover:bg-muted/40",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: "violet",
												children: r.basis
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: r.vehicleType
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2 text-right",
											children: r.perPax ? inr(r.perPax) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2 text-right",
											children: r.perVehicle ? inr(r.perVehicle) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2 text-right",
											children: r.guide ? inr(r.guide) : "—"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2 text-center",
											children: r.minPax
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
												tone: r.season === "Peak" ? "orange" : r.season === "Shoulder" ? "blue" : "gray",
												children: r.season
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "px-3 py-2 text-xs text-muted-foreground",
											children: [
												r.validFrom || "—",
												" → ",
												r.validTo || "—"
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "px-3 py-2",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-end gap-1",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "grid h-7 w-7 place-items-center rounded-md border hover:bg-accent",
													onClick: () => openRateEdit(s.id, r),
													title: "Edit",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													className: "grid h-7 w-7 place-items-center rounded-md border hover:bg-accent",
													onClick: () => removeRate(s.id, r.id),
													title: "Delete",
													children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
												})]
											})
										})
									]
								}, r.id)) })]
							})
						})]
					})] }, s.id);
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.name}` : "New Sightseeing",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Solang Valley"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "City",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.city,
									onChange: (e) => setDraft({
										...draft,
										city: e.target.value
									}),
									placeholder: "Manali"
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Duration",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.duration,
										onChange: (e) => setDraft({
											...draft,
											duration: e.target.value
										}),
										placeholder: "Full day"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Category",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.category,
										onChange: (e) => setDraft({
											...draft,
											category: e.target.value
										}),
										placeholder: "Adventure"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.status,
										onChange: (v) => setDraft({
											...draft,
											status: v
										}),
										options: ["Active", "Inactive"]
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Description",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[70px]",
									value: draft.description,
									onChange: (e) => setDraft({
										...draft,
										description: e.target.value
									})
								})
							})
						]
					})
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: !!rateEditing,
				onOpenChange: (o) => !o && setRateEditing(null),
				title: rateEditing?.rate ? "Edit Rate" : "New Rate",
				onSave: saveRate,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Rate Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Basis",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: rateDraft.basis,
										onChange: (v) => setRateDraft({
											...rateDraft,
											basis: v
										}),
										options: [
											"Per Pax",
											"Per Vehicle",
											"Fixed"
										]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Vehicle Type",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: rateDraft.vehicleType,
										onChange: (v) => setRateDraft({
											...rateDraft,
											vehicleType: v
										}),
										options: ["—", ...VEHICLE_TYPES.map((x) => x.name)]
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Season",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: rateDraft.season,
										onChange: (v) => setRateDraft({
											...rateDraft,
											season: v
										}),
										options: SEASONS
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Per Pax (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: rateDraft.perPax,
										onChange: (v) => setRateDraft({
											...rateDraft,
											perPax: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Per Vehicle (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: rateDraft.perVehicle,
										onChange: (v) => setRateDraft({
											...rateDraft,
											perVehicle: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Guide (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: rateDraft.guide,
										onChange: (v) => setRateDraft({
											...rateDraft,
											guide: v
										})
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Min Pax",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: rateDraft.minPax,
										onChange: (v) => setRateDraft({
											...rateDraft,
											minPax: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Valid From",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: rateDraft.validFrom,
										onChange: (e) => setRateDraft({
											...rateDraft,
											validFrom: e.target.value
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Valid To",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: rateDraft.validTo,
										onChange: (e) => setRateDraft({
											...rateDraft,
											validTo: e.target.value
										})
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Status",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: rateDraft.status,
									onChange: (v) => setRateDraft({
										...rateDraft,
										status: v
									}),
									options: ["Active", "Inactive"]
								})
							})
						]
					})
				})
			})
		]
	});
}
/**
* City transport rates + vehicle-type master.
* City transport: per-km rate, min km/day, driver allowance, night halt,
* toll/parking, garage-to-garage flag.
*/
var CITIES = [
	"Manali",
	"Goa",
	"Srinagar",
	"Dubai",
	"Kochi",
	"Delhi",
	"Jaipur",
	"Shimla"
];
function emptyTransport() {
	return {
		id: 0,
		city: CITIES[0],
		vehicleTypeId: 1,
		vehicleType: "Sedan",
		ratePerKm: 0,
		minKmPerDay: 0,
		driverAllowance: 0,
		nightHalt: 0,
		tollParking: 0,
		garageToGarage: false,
		status: "Active"
	};
}
function CityTransportTab() {
	const [rows, setRows] = usePersistentValue("inventory", "cityTransport", CITY_TRANSPORT);
	const [search, setSearch] = (0, import_react.useState)("");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyTransport());
	const filtered = rows.filter((r) => !search || `${r.city} ${r.vehicleType}`.toLowerCase().includes(search.toLowerCase()));
	const stats = {
		total: rows.length,
		active: rows.filter((r) => r.status === "Active").length,
		avgRate: rows.length ? Math.round(rows.reduce((s, r) => s + r.ratePerKm, 0) / rows.length) : 0,
		cities: new Set(rows.map((r) => r.city)).size
	};
	function openCreate() {
		setEditing(null);
		setDraft(emptyTransport());
		setCreating(true);
	}
	function openEdit(r) {
		setEditing(r);
		setDraft({ ...r });
		setCreating(true);
	}
	function save() {
		const vt = VEHICLE_TYPES.find((v) => v.id === draft.vehicleTypeId);
		const final = {
			...draft,
			vehicleType: vt?.name ?? draft.vehicleType
		};
		if (editing) {
			setRows((prev) => prev.map((r) => r.id === editing.id ? {
				...final,
				id: editing.id
			} : r));
			toast.success(`Transport for ${final.city} updated`);
		} else {
			setRows((prev) => [{
				...final,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Transport for ${final.city} created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const r = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`Transport for ${r?.city} deleted`);
	}
	const tableRows = filtered.map((r) => ({
		id: r.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: r.city
			}, "city"),
			r.vehicleType,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(r.ratePerKm)
			}, "rk"),
			`${r.minKmPerDay} km`,
			inr(r.driverAllowance),
			inr(r.nightHalt),
			inr(r.tollParking),
			r.garageToGarage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: "G2G"
			}, "g") : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: "—"
			}, "g"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "City Transport Rates",
				subtitle: `${rows.length} rate entries · ${stats.cities} cities · ₹${stats.avgRate}/km avg`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Rate"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Rate Entries",
					value: stats.total,
					sub: "City × vehicle",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Car, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: stats.active,
					sub: "Bookable",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Car, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Avg Rate/Km",
					value: `₹${stats.avgRate}`,
					sub: "Across cities",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Cities",
					value: stats.cities,
					sub: "Covered",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bus, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search city, vehicle…",
				value: search,
				onChange: setSearch
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "City-wise Transport Rates",
				columns: [
					{
						key: "city",
						label: "City"
					},
					{
						key: "vt",
						label: "Vehicle"
					},
					{
						key: "rk",
						label: "Rate/Km",
						align: "right"
					},
					{
						key: "mk",
						label: "Min Km/Day",
						align: "center"
					},
					{
						key: "da",
						label: "Driver Allow.",
						align: "right"
					},
					{
						key: "nh",
						label: "Night Halt",
						align: "right"
					},
					{
						key: "tp",
						label: "Toll/Parking",
						align: "right"
					},
					{
						key: "g2g",
						label: "Garage2Garage"
					},
					{
						key: "st",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.city}` : "New Transport Rate",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "City",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.city,
									onChange: (v) => setDraft({
										...draft,
										city: v
									}),
									options: CITIES
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Vehicle Type",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: String(draft.vehicleTypeId),
									onChange: (v) => setDraft({
										...draft,
										vehicleTypeId: Number(v)
									}),
									options: VEHICLE_TYPES.map((x) => x.name)
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Rate / Km (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.ratePerKm,
										onChange: (v) => setDraft({
											...draft,
											ratePerKm: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Min Km / Day",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.minKmPerDay,
										onChange: (v) => setDraft({
											...draft,
											minKmPerDay: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Driver Allowance (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.driverAllowance,
										onChange: (v) => setDraft({
											...draft,
											driverAllowance: v
										})
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Night Halt (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.nightHalt,
										onChange: (v) => setDraft({
											...draft,
											nightHalt: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Toll / Parking (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.tollParking,
										onChange: (v) => setDraft({
											...draft,
											tollParking: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.status,
										onChange: (v) => setDraft({
											...draft,
											status: v
										}),
										options: ["Active", "Inactive"]
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: draft.garageToGarage,
									onChange: (e) => setDraft({
										...draft,
										garageToGarage: e.target.checked
									}),
									className: "h-4 w-4 accent-primary"
								}), "Garage-to-garage billing (charges both ways)"]
							})
						]
					})
				})
			})
		]
	});
}
function emptyVehicle() {
	return {
		id: 0,
		name: "",
		code: "",
		capacity: 4,
		ac: "AC",
		fuelType: "Diesel",
		bags: 2,
		category: "Cab",
		status: "Active"
	};
}
function VehicleTypesTab() {
	const [rows, setRows] = usePersistentValue("inventory", "vehicleTypes", VEHICLE_TYPES);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyVehicle());
	function openCreate() {
		setEditing(null);
		setDraft(emptyVehicle());
		setCreating(true);
	}
	function openEdit(v) {
		setEditing(v);
		setDraft({ ...v });
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim()) {
			toast.error("Name is required");
			return;
		}
		if (editing) {
			setRows((prev) => prev.map((v) => v.id === editing.id ? {
				...draft,
				id: editing.id
			} : v));
			toast.success(`Vehicle "${draft.name}" updated`);
		} else {
			setRows((prev) => [{
				...draft,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Vehicle "${draft.name}" created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const v = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`"${v?.name}" deleted`);
	}
	const tableRows = rows.map((v) => ({
		id: v.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-mono text-xs",
				children: v.code
			}, "code"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: v.name
			}, "name"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-center",
				children: v.capacity
			}, "cap"),
			v.ac === "AC" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: "AC"
			}, "ac") : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "gray",
				children: "Non-AC"
			}, "ac"),
			v.fuelType,
			v.bags,
			v.category,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: v.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Vehicle Types",
				subtitle: `${rows.length} vehicle types in the fleet master`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Vehicle"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Vehicle Type Master",
				columns: [
					{
						key: "code",
						label: "Code"
					},
					{
						key: "name",
						label: "Vehicle"
					},
					{
						key: "cap",
						label: "Capacity",
						align: "center"
					},
					{
						key: "ac",
						label: "AC"
					},
					{
						key: "fuel",
						label: "Fuel"
					},
					{
						key: "bags",
						label: "Bags",
						align: "center"
					},
					{
						key: "cat",
						label: "Category"
					},
					{
						key: "st",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.name}` : "New Vehicle Type",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Innova Crysta"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Code",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.code,
									onChange: (e) => setDraft({
										...draft,
										code: e.target.value
									}),
									placeholder: "INV"
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Capacity (seats)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.capacity,
										onChange: (v) => setDraft({
											...draft,
											capacity: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Bags Capacity",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.bags,
										onChange: (v) => setDraft({
											...draft,
											bags: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "AC",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.ac,
										onChange: (v) => setDraft({
											...draft,
											ac: v
										}),
										options: ["AC", "Non-AC"]
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Fuel Type",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.fuelType,
									onChange: (e) => setDraft({
										...draft,
										fuelType: e.target.value
									}),
									placeholder: "Diesel"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Category",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.category,
									onChange: (e) => setDraft({
										...draft,
										category: e.target.value
									}),
									placeholder: "MPV"
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Status",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.status,
									onChange: (v) => setDraft({
										...draft,
										status: v
									}),
									options: ["Active", "Inactive"]
								})
							})
						]
					})
				})
			})
		]
	});
}
/**
* Flight inventory (blocked seats) + flight dates linked to packages.
* Flight inventory: airline, sector, cabin, blocked/sold/available seats,
* fare, markup, selling, supplier, PNR, blocking validity.
*/
var AIRLINES = [
	"IndiGo",
	"Air India",
	"SpiceJet",
	"Vistara",
	"Emirates",
	"Singapore Airlines",
	"Malaysia Airlines"
];
var INV_STATUSES = [
	"Available",
	"Blocked",
	"Sold Out"
];
function emptyFlight() {
	return {
		id: 0,
		airline: AIRLINES[0],
		flightNo: "",
		from: "",
		to: "",
		departDate: "",
		departTime: "",
		arriveTime: "",
		cabin: "Economy",
		blocked: 0,
		sold: 0,
		available: 0,
		fare: 0,
		markup: 20,
		selling: 0,
		supplier: "",
		pnr: "",
		blockingValidTill: "",
		status: "Available"
	};
}
function FlightInventoryTab() {
	const [rows, setRows] = usePersistentValue("inventory", "flightInventory", FLIGHT_INVENTORY);
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyFlight());
	const filtered = rows.filter((f) => {
		if (statusFilter !== "All statuses" && f.status !== statusFilter) return false;
		if (search && !`${f.airline} ${f.flightNo} ${f.from} ${f.to}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		total: rows.length,
		available: rows.filter((f) => f.status === "Available").length,
		blockedSeats: rows.reduce((s, f) => s + f.blocked, 0),
		soldSeats: rows.reduce((s, f) => s + f.sold, 0)
	};
	function openCreate() {
		setEditing(null);
		setDraft(emptyFlight());
		setCreating(true);
	}
	function openEdit(f) {
		setEditing(f);
		setDraft({ ...f });
		setCreating(true);
	}
	function save() {
		if (!draft.flightNo.trim()) {
			toast.error("Flight number is required");
			return;
		}
		const final = {
			...draft,
			available: Math.max(0, draft.blocked - draft.sold),
			selling: sellingFromMarkup(draft.fare, draft.markup)
		};
		if (editing) {
			setRows((prev) => prev.map((f) => f.id === editing.id ? {
				...final,
				id: editing.id
			} : f));
			toast.success(`Flight ${final.flightNo} updated`);
		} else {
			setRows((prev) => [{
				...final,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Flight ${final.flightNo} created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const f = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`Flight ${f?.flightNo} deleted`);
	}
	const tableRows = filtered.map((f) => ({
		id: f.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: f.airline
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-mono text-xs text-muted-foreground",
				children: f.flightNo
			})] }, "al"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "font-medium",
				children: [
					f.from,
					" → ",
					f.to
				]
			}, "sec"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-xs",
				children: [
					f.departDate,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
					f.departTime,
					"–",
					f.arriveTime
				]
			}, "dt"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: f.cabin
			}, "cab"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-center",
				children: f.blocked
			}, "blk"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-center",
				children: f.sold
			}, "sld"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: f.available > 0 ? "green" : "red",
				children: f.available
			}, "av"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-right",
				children: inr(f.fare)
			}, "fare"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-right font-semibold",
				children: inr(f.selling)
			}, "sell"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-xs",
				children: [
					f.supplier,
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono",
						children: f.pnr
					})
				]
			}, "sup"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: f.blockingValidTill
			}, "bv"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: f.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Flight Inventory",
				subtitle: `${rows.length} flights · ${stats.blockedSeats} seats blocked · ${stats.soldSeats} sold · ${stats.available} open`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Flight"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Flights",
					value: stats.total,
					sub: "Inventory entries",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Seats Blocked",
					value: stats.blockedSeats,
					sub: "Allocated",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Seats Sold",
					value: stats.soldSeats,
					sub: "Booked",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Available",
					value: stats.available,
					sub: "Open flights",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
					tone: "green"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
					value: statusFilter,
					onChange: setStatusFilter,
					options: ["All statuses", ...INV_STATUSES],
					placeholder: "Status"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search airline, flight no, sector…",
					value: search,
					onChange: setSearch
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Blocked Seat Inventory",
				description: "Airline · sector · cabin · blocked seats · fare → selling with markup",
				columns: [
					{
						key: "al",
						label: "Airline / Flight"
					},
					{
						key: "sec",
						label: "Sector"
					},
					{
						key: "dt",
						label: "Date & Time"
					},
					{
						key: "cab",
						label: "Cabin"
					},
					{
						key: "blk",
						label: "Blocked",
						align: "center"
					},
					{
						key: "sld",
						label: "Sold",
						align: "center"
					},
					{
						key: "av",
						label: "Avail."
					},
					{
						key: "fare",
						label: "Fare",
						align: "right"
					},
					{
						key: "sell",
						label: "Selling",
						align: "right"
					},
					{
						key: "sup",
						label: "Supplier / PNR"
					},
					{
						key: "bv",
						label: "Block Valid Till"
					},
					{
						key: "st",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id),
				addLabel: "New Flight"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.flightNo}` : "New Flight Inventory",
				onSave: save,
				wide: true,
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Flight Details",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Airline",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.airline,
										onChange: (v) => setDraft({
											...draft,
											airline: v
										}),
										options: AIRLINES
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Flight No *",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.flightNo,
										onChange: (e) => setDraft({
											...draft,
											flightNo: e.target.value
										}),
										placeholder: "6E-2041"
									})
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "From",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inputCls,
											value: draft.from,
											onChange: (e) => setDraft({
												...draft,
												from: e.target.value
											}),
											placeholder: "DEL"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "To",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											className: inputCls,
											value: draft.to,
											onChange: (e) => setDraft({
												...draft,
												to: e.target.value
											}),
											placeholder: "GOI"
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Cabin",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
											value: draft.cabin,
											onChange: (v) => setDraft({
												...draft,
												cabin: v
											}),
											options: CABINS
										})
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Depart Date",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "date",
											className: inputCls,
											value: draft.departDate,
											onChange: (e) => setDraft({
												...draft,
												departDate: e.target.value
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Depart Time",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "time",
											className: inputCls,
											value: draft.departTime,
											onChange: (e) => setDraft({
												...draft,
												departTime: e.target.value
											})
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
										label: "Arrive Time",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "time",
											className: inputCls,
											value: draft.arriveTime,
											onChange: (e) => setDraft({
												...draft,
												arriveTime: e.target.value
											})
										})
									})
								] })
							]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Seats & Pricing",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Blocked Seats",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.blocked,
										onChange: (v) => setDraft({
											...draft,
											blocked: v,
											available: Math.max(0, v - draft.sold)
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Sold",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.sold,
										onChange: (v) => setDraft({
											...draft,
											sold: v,
											available: Math.max(0, draft.blocked - v)
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Available (auto)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-bold text-primary",
										children: Math.max(0, draft.blocked - draft.sold)
									})
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Fare (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.fare,
										onChange: (v) => setDraft({
											...draft,
											fare: v,
											selling: sellingFromMarkup(v, draft.markup)
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Markup %",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.markup,
										onChange: (v) => setDraft({
											...draft,
											markup: v,
											selling: sellingFromMarkup(draft.fare, v)
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Selling (auto)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-bold text-success",
										children: inr(sellingFromMarkup(draft.fare, draft.markup))
									})
								})
							] })]
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
						title: "Supplier & Blocking",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Supplier",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.supplier,
									onChange: (e) => setDraft({
										...draft,
										supplier: e.target.value
									}),
									placeholder: "Travelport"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "PNR",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.pnr,
									onChange: (e) => setDraft({
										...draft,
										pnr: e.target.value
									}),
									placeholder: "G6E2041"
								})
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Blocking Valid Till",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									className: inputCls,
									value: draft.blockingValidTill,
									onChange: (e) => setDraft({
										...draft,
										blockingValidTill: e.target.value
									})
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Status",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.status,
									onChange: (v) => setDraft({
										...draft,
										status: v
									}),
									options: INV_STATUSES
								})
							})] })]
						})
					})
				]
			})
		]
	});
}
function emptyFlightDate() {
	return {
		id: 0,
		packageId: TOUR_PACKAGES[0]?.id ?? 1,
		packageName: TOUR_PACKAGES[0]?.name ?? "",
		airline: AIRLINES[0],
		flightNo: "",
		sector: "",
		departDate: "",
		seats: 0,
		booked: 0,
		status: "Active"
	};
}
function FlightDatesTab() {
	const [rows, setRows] = usePersistentValue("inventory", "flightDates", FLIGHT_DATES);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyFlightDate());
	function openCreate() {
		setEditing(null);
		setDraft(emptyFlightDate());
		setCreating(true);
	}
	function openEdit(d) {
		setEditing(d);
		setDraft({ ...d });
		setCreating(true);
	}
	function save() {
		if (!draft.flightNo.trim()) {
			toast.error("Flight number is required");
			return;
		}
		if (editing) {
			setRows((prev) => prev.map((d) => d.id === editing.id ? {
				...draft,
				id: editing.id
			} : d));
			toast.success(`Flight date updated`);
		} else {
			setRows((prev) => [{
				...draft,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Flight date created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success("Flight date deleted");
	}
	const tableRows = rows.map((d) => ({
		id: d.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: d.packageName
			}) }, "pk"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: d.airline }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-mono text-xs text-muted-foreground",
				children: d.flightNo
			})] }, "fl"),
			d.sector,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: d.departDate
			}, "dd"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-center",
				children: d.seats
			}, "s"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-center",
				children: d.booked
			}, "b"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
				tone: d.seats - d.booked > 0 ? "green" : "red",
				children: [d.seats - d.booked, " left"]
			}, "left"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: d.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Flight Dates",
				subtitle: `${rows.length} departure dates linked to packages`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Date"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Package Flight Departures",
				description: "Flight sectors linked to specific package departures",
				columns: [
					{
						key: "pk",
						label: "Package"
					},
					{
						key: "fl",
						label: "Airline / Flight"
					},
					{
						key: "sec",
						label: "Sector"
					},
					{
						key: "dd",
						label: "Depart Date"
					},
					{
						key: "s",
						label: "Seats",
						align: "center"
					},
					{
						key: "b",
						label: "Booked",
						align: "center"
					},
					{
						key: "left",
						label: "Available"
					},
					{
						key: "st",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? "Edit Flight Date" : "New Flight Date",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Package",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: String(draft.packageId),
									onChange: (v) => {
										const p = TOUR_PACKAGES.find((x) => x.id === Number(v));
										setDraft({
											...draft,
											packageId: Number(v),
											packageName: p?.name ?? ""
										});
									},
									options: TOUR_PACKAGES.map((p) => p.name)
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Airline",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.airline,
									onChange: (v) => setDraft({
										...draft,
										airline: v
									}),
									options: AIRLINES
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Flight No *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.flightNo,
									onChange: (e) => setDraft({
										...draft,
										flightNo: e.target.value
									}),
									placeholder: "6E-2041"
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Sector",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.sector,
									onChange: (e) => setDraft({
										...draft,
										sector: e.target.value
									}),
									placeholder: "DEL → GOI"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Depart Date",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "date",
									className: inputCls,
									value: draft.departDate,
									onChange: (e) => setDraft({
										...draft,
										departDate: e.target.value
									})
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Seats",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.seats,
										onChange: (v) => setDraft({
											...draft,
											seats: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Booked",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.booked,
										onChange: (v) => setDraft({
											...draft,
											booked: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.status,
										onChange: (v) => setDraft({
											...draft,
											status: v
										}),
										options: ["Active", "Inactive"]
									})
								})
							] })
						]
					})
				})
			})
		]
	});
}
/**
* Additional services, web (B2C) packages, one-day packages and group
* departures — four smaller inventory sub-modules with full CRUD.
*/
var SERVICE_CATEGORIES = [
	"Insurance",
	"Visa",
	"Airport",
	"Connectivity",
	"Experience"
];
var GROUP_STATUSES = [
	"Open",
	"Closed",
	"Departed",
	"Cancelled"
];
function emptyService() {
	return {
		id: 0,
		name: "",
		category: SERVICE_CATEGORIES[0],
		price: 0,
		unit: "per person",
		description: "",
		status: "Active"
	};
}
function AdditionalServicesTab() {
	const [rows, setRows] = usePersistentValue("inventory", "additionalServices", ADDITIONAL_SERVICES);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyService());
	function openCreate() {
		setEditing(null);
		setDraft(emptyService());
		setCreating(true);
	}
	function openEdit(s) {
		setEditing(s);
		setDraft({ ...s });
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim()) {
			toast.error("Name is required");
			return;
		}
		if (editing) {
			setRows((prev) => prev.map((s) => s.id === editing.id ? {
				...draft,
				id: editing.id
			} : s));
			toast.success(`Service "${draft.name}" updated`);
		} else {
			setRows((prev) => [{
				...draft,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Service "${draft.name}" created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const s = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`"${s?.name}" deleted`);
	}
	const tableRows = rows.map((s) => ({
		id: s.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-8 w-8 place-items-center rounded-lg bg-blue-soft text-primary",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldCheck, { className: "h-4 w-4" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: s.name
				})]
			}, "n"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: s.category
			}, "cat"),
			inr(s.price),
			s.unit,
			s.description,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: s.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Additional Services",
				subtitle: `${rows.length} add-on services · ${rows.filter((s) => s.status === "Active").length} active`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Service"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Services Master",
				columns: [
					{
						key: "n",
						label: "Service"
					},
					{
						key: "cat",
						label: "Category"
					},
					{
						key: "price",
						label: "Price",
						align: "right"
					},
					{
						key: "unit",
						label: "Unit"
					},
					{
						key: "desc",
						label: "Description"
					},
					{
						key: "st",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.name}` : "New Service",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Travel Insurance"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Category",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.category,
									onChange: (v) => setDraft({
										...draft,
										category: v
									}),
									options: SERVICE_CATEGORIES
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Price (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.price,
										onChange: (v) => setDraft({
											...draft,
											price: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Unit",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.unit,
										onChange: (e) => setDraft({
											...draft,
											unit: e.target.value
										}),
										placeholder: "per person"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Status",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
										value: draft.status,
										onChange: (v) => setDraft({
											...draft,
											status: v
										}),
										options: ["Active", "Inactive"]
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Description",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[60px]",
									value: draft.description,
									onChange: (e) => setDraft({
										...draft,
										description: e.target.value
									})
								})
							})
						]
					})
				})
			})
		]
	});
}
function emptyWeb() {
	return {
		id: 0,
		name: "",
		destination: DESTS[0],
		duration: "",
		price: 0,
		slug: "",
		summary: "",
		rating: 0,
		featured: false,
		published: false,
		highlights: [],
		tourPackageId: null
	};
}
function WebPackagesTab() {
	const [rows, setRows] = usePersistentValue("inventory", "webPackages", WEB_PACKAGES);
	const [search, setSearch] = (0, import_react.useState)("");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyWeb());
	const filtered = rows.filter((w) => !search || `${w.name} ${w.destination}`.toLowerCase().includes(search.toLowerCase()));
	const stats = {
		total: rows.length,
		published: rows.filter((w) => w.published).length,
		featured: rows.filter((w) => w.featured).length,
		avgPrice: rows.length ? Math.round(rows.reduce((s, w) => s + w.price, 0) / rows.length) : 0
	};
	function openCreate() {
		setEditing(null);
		setDraft(emptyWeb());
		setCreating(true);
	}
	function openEdit(w) {
		setEditing(w);
		setDraft({ ...w });
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim()) {
			toast.error("Name is required");
			return;
		}
		const final = {
			...draft,
			slug: draft.slug || draft.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
		};
		if (editing) {
			setRows((prev) => prev.map((w) => w.id === editing.id ? {
				...final,
				id: editing.id
			} : w));
			toast.success(`Web package "${final.name}" updated`);
		} else {
			setRows((prev) => [{
				...final,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`Web package "${final.name}" created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const w = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`"${w?.name}" deleted`);
	}
	function togglePublish(w) {
		setRows((prev) => prev.map((x) => x.id === w.id ? {
			...x,
			published: !x.published
		} : x));
		toast.success(`"${w.name}" ${w.published ? "unpublished" : "published"}`);
	}
	const tableRows = filtered.map((w) => ({
		id: w.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: w.name
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: w.slug
			})] }, "n"),
			w.destination,
			w.duration,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(w.price)
			}, "p"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "flex items-center gap-1 text-xs",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-3.5 w-3.5 text-warning fill-warning" }), w.rating]
			}, "r"),
			w.featured ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "orange",
				children: "Featured"
			}, "f") : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-muted-foreground",
				children: "—"
			}, "f"),
			w.published ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "green",
				children: "Live"
			}, "pub") : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "gray",
				children: "Draft"
			}, "pub"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: () => togglePublish(w),
				className: "text-xs font-medium text-primary hover:underline",
				children: w.published ? "Unpublish" : "Publish"
			}, "t")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Web Packages (B2C)",
				subtitle: `${rows.length} packages · ${stats.published} active · ${stats.featured} featured · ${inr(stats.avgPrice)} avg — active packages hi Website builder me drag & drop ke liye dikhte hain`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Web Package"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Web Packages",
					value: stats.total,
					sub: "B2C catalog",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Published",
					value: stats.published,
					sub: "Live on site",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Featured",
					value: stats.featured,
					sub: "Homepage",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Star, { className: "h-5 w-5" }),
					tone: "orange"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Avg Price",
					value: inr(stats.avgPrice),
					sub: "Across packages",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Globe, { className: "h-5 w-5" }),
					tone: "violet"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search name, destination…",
				value: search,
				onChange: setSearch
			}) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "B2C Web Packages",
				columns: [
					{
						key: "n",
						label: "Package / Slug"
					},
					{
						key: "dest",
						label: "Destination"
					},
					{
						key: "dur",
						label: "Duration"
					},
					{
						key: "p",
						label: "Price",
						align: "right"
					},
					{
						key: "r",
						label: "Rating",
						align: "center"
					},
					{
						key: "f",
						label: "Featured"
					},
					{
						key: "pub",
						label: "Status"
					},
					{
						key: "t",
						label: "Toggle"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id),
				addLabel: "New Web Package"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.name}` : "New Web Package",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Manali Weekend Special"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Destination",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.destination,
									onChange: (v) => setDraft({
										...draft,
										destination: v
									}),
									options: DESTS
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Duration",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.duration,
										onChange: (e) => setDraft({
											...draft,
											duration: e.target.value
										}),
										placeholder: "3N/4D"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Price (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.price,
										onChange: (v) => setDraft({
											...draft,
											price: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Rating",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.rating,
										onChange: (v) => setDraft({
											...draft,
											rating: v
										})
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Slug",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.slug,
									onChange: (e) => setDraft({
										...draft,
										slug: e.target.value
									}),
									placeholder: "auto from name"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Summary",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									className: inputCls + " min-h-[60px]",
									value: draft.summary,
									onChange: (e) => setDraft({
										...draft,
										summary: e.target.value
									}),
									placeholder: "Short marketing summary"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Highlights (comma separated)",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: (draft.highlights ?? []).join(", "),
									onChange: (e) => setDraft({
										...draft,
										highlights: e.target.value.split(",").map((x) => x.trim()).filter(Boolean)
									}),
									placeholder: "Houseboat stay, Airport transfers, Daily breakfast"
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Detailed itinerary + inclusions (optional)",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									className: inputCls,
									value: String(draft.tourPackageId ?? ""),
									onChange: (e) => setDraft({
										...draft,
										tourPackageId: e.target.value ? Number(e.target.value) : null
									}),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "",
										children: "Not linked — popup me sirf summary dikhega"
									}), TOUR_PACKAGES.map((tour) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", {
										value: tour.id,
										children: [
											tour.name,
											" (",
											tour.duration,
											")"
										]
									}, tour.id))]
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex h-9 items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: draft.featured,
									onChange: (e) => setDraft({
										...draft,
										featured: e.target.checked
									}),
									className: "h-4 w-4 accent-primary"
								}), "Featured on homepage"]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "flex h-9 items-center gap-2 text-sm",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: draft.published,
									onChange: (e) => setDraft({
										...draft,
										published: e.target.checked
									}),
									className: "h-4 w-4 accent-primary"
								}), "Published (live)"]
							})] })
						]
					})
				})
			})
		]
	});
}
function emptyOneDay() {
	return {
		id: 0,
		name: "",
		city: "",
		duration: "8 hrs",
		price: 0,
		pickupCity: "",
		inclusions: [],
		status: "Active"
	};
}
function OneDayPackagesTab() {
	const [rows, setRows] = usePersistentValue("inventory", "oneDayPackages", ONE_DAY_PACKAGES);
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyOneDay());
	function openCreate() {
		setEditing(null);
		setDraft(emptyOneDay());
		setCreating(true);
	}
	function openEdit(o) {
		setEditing(o);
		setDraft({
			...o,
			inclusions: [...o.inclusions]
		});
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim()) {
			toast.error("Name is required");
			return;
		}
		if (editing) {
			setRows((prev) => prev.map((o) => o.id === editing.id ? {
				...draft,
				id: editing.id
			} : o));
			toast.success(`"${draft.name}" updated`);
		} else {
			setRows((prev) => [{
				...draft,
				id: nextId(rows)
			}, ...prev]);
			toast.success(`"${draft.name}" created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const o = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`"${o?.name}" deleted`);
	}
	const tableRows = rows.map((o) => ({
		id: o.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: o.name
			}, "n"),
			o.city,
			o.duration,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: o.pickupCity
			}, "pc"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(o.price)
			}, "p"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: o.inclusions.join(", ") || "—"
			}, "inc"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: o.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "One-Day Packages",
				subtitle: `${rows.length} day tours · ${rows.filter((o) => o.status === "Active").length} active`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Day Tour"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Day Tours & Excursions",
				columns: [
					{
						key: "n",
						label: "Tour"
					},
					{
						key: "city",
						label: "City"
					},
					{
						key: "dur",
						label: "Duration"
					},
					{
						key: "pc",
						label: "Pickup City"
					},
					{
						key: "p",
						label: "Price",
						align: "right"
					},
					{
						key: "inc",
						label: "Inclusions"
					},
					{
						key: "st",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id),
				addLabel: "New Day Tour"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.name}` : "New One-Day Package",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Delhi City Tour"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "City",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.city,
									onChange: (e) => setDraft({
										...draft,
										city: e.target.value
									}),
									placeholder: "Delhi"
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Duration",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.duration,
										onChange: (e) => setDraft({
											...draft,
											duration: e.target.value
										}),
										placeholder: "8 hrs"
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Price (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.price,
										onChange: (v) => setDraft({
											...draft,
											price: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Pickup City",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.pickupCity,
										onChange: (e) => setDraft({
											...draft,
											pickupCity: e.target.value
										}),
										placeholder: "Delhi NCR"
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Inclusions",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChipPicker, {
									options: [
										"AC cab",
										"Guide",
										"Monument tickets",
										"Lunch",
										"Water bottle",
										"Parking"
									],
									selected: draft.inclusions,
									onToggle: (v) => setDraft({
										...draft,
										inclusions: draft.inclusions.includes(v) ? draft.inclusions.filter((x) => x !== v) : [...draft.inclusions, v]
									})
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Status",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.status,
									onChange: (v) => setDraft({
										...draft,
										status: v
									}),
									options: ["Active", "Inactive"]
								})
							})
						]
					})
				})
			})
		]
	});
}
function emptyGroup() {
	return {
		id: 0,
		code: "",
		name: "",
		destination: DESTS[0],
		departDate: "",
		returnDate: "",
		duration: "",
		minPax: 6,
		maxPax: 15,
		bookedPax: 0,
		pricePerPax: 0,
		costPerPax: 0,
		margin: 0,
		status: "Open",
		leader: ""
	};
}
function GroupDeparturesTab() {
	const staffOptions = useStaffOptions();
	const [rows, setRows] = usePersistentValue("inventory", "groupDepartures", GROUP_DEPARTURES);
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const [editing, setEditing] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyGroup());
	const filtered = rows.filter((g) => {
		if (statusFilter !== "All statuses" && g.status !== statusFilter) return false;
		if (search && !`${g.name} ${g.code} ${g.destination}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		total: rows.length,
		open: rows.filter((g) => g.status === "Open").length,
		totalPax: rows.reduce((s, g) => s + g.bookedPax, 0),
		revenue: rows.reduce((s, g) => s + g.bookedPax * g.pricePerPax, 0)
	};
	function openCreate() {
		setEditing(null);
		setDraft(emptyGroup());
		setCreating(true);
	}
	function openEdit(g) {
		setEditing(g);
		setDraft({ ...g });
		setCreating(true);
	}
	function save() {
		if (!draft.name.trim()) {
			toast.error("Name is required");
			return;
		}
		const final = {
			...draft,
			margin: draft.pricePerPax > 0 ? Math.round((draft.pricePerPax - draft.costPerPax) / draft.pricePerPax * 1e3) / 10 : 0
		};
		if (editing) {
			setRows((prev) => prev.map((g) => g.id === editing.id ? {
				...final,
				id: editing.id,
				code: editing.code
			} : g));
			toast.success(`"${final.name}" updated`);
		} else {
			const next = {
				...final,
				id: nextId(rows),
				code: `GRP-${(/* @__PURE__ */ new Date()).getFullYear()}-${String(rows.length + 1).padStart(2, "0")}`
			};
			setRows((prev) => [next, ...prev]);
			toast.success(`"${final.name}" created`);
		}
		setCreating(false);
		setEditing(null);
	}
	function remove(id) {
		const g = rows.find((x) => x.id === id);
		setRows((prev) => prev.filter((x) => x.id !== id));
		toast.success(`"${g?.name}" deleted`);
	}
	const tableRows = filtered.map((g) => ({
		id: g.id,
		cells: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-mono text-xs",
				children: g.code
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium",
				children: g.name
			})] }, "c"),
			g.destination,
			`${g.departDate} → ${g.returnDate}`,
			g.duration,
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "font-medium",
					children: g.bookedPax
				}),
				"/",
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-muted-foreground",
					children: g.maxPax
				})
			] }, "pax"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Progress, {
					value: g.bookedPax,
					max: g.maxPax,
					tone: g.bookedPax >= g.maxPax ? "red" : g.bookedPax >= g.minPax ? "green" : "orange",
					showLabel: true,
					className: "w-20"
				})
			}, "fill"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(g.pricePerPax)
			}, "pp"),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
				tone: "green",
				children: [g.margin, "%"]
			}, "m"),
			g.leader,
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: g.status }, "st")
		]
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Group Departures",
				subtitle: `${rows.length} departures · ${stats.open} open · ${stats.totalPax} pax · ${inr(stats.revenue)} revenue`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					className: "inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-colors hover:bg-primary/90",
					onClick: openCreate,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Departure"]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Departures",
					value: stats.total,
					sub: "All groups",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Open",
					value: stats.open,
					sub: "Accepting bookings",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Pax",
					value: stats.totalPax,
					sub: "Booked",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Revenue",
					value: inr(stats.revenue),
					sub: "From groups",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plane, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
					value: statusFilter,
					onChange: setStatusFilter,
					options: ["All statuses", ...GROUP_STATUSES],
					placeholder: "Status"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search name, code, destination…",
					value: search,
					onChange: setSearch
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SimpleCrudTable, {
				title: "Group Departure Packages",
				description: "Group tours with departure dates, min/max pax & fill tracking",
				columns: [
					{
						key: "c",
						label: "Code / Name"
					},
					{
						key: "dest",
						label: "Destination"
					},
					{
						key: "dt",
						label: "Dates"
					},
					{
						key: "dur",
						label: "Duration"
					},
					{
						key: "pax",
						label: "Booked/Max"
					},
					{
						key: "fill",
						label: "Fill"
					},
					{
						key: "pp",
						label: "Price/Pax",
						align: "right"
					},
					{
						key: "m",
						label: "Margin"
					},
					{
						key: "lead",
						label: "Leader"
					},
					{
						key: "st",
						label: "Status"
					}
				],
				rows: tableRows,
				items: rows,
				onAdd: openCreate,
				onEdit: openEdit,
				onDelete: (item) => remove(item.id),
				addLabel: "New Departure"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormSheet, {
				open: creating,
				onOpenChange: setCreating,
				title: editing ? `Edit — ${editing.name}` : "New Group Departure",
				onSave: save,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Details",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Name *",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: draft.name,
									onChange: (e) => setDraft({
										...draft,
										name: e.target.value
									}),
									placeholder: "Kashmir Winter Group"
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Destination",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.destination,
									onChange: (v) => setDraft({
										...draft,
										destination: v
									}),
									options: DESTS
								})
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Depart Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.departDate,
										onChange: (e) => setDraft({
											...draft,
											departDate: e.target.value
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Return Date",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "date",
										className: inputCls,
										value: draft.returnDate,
										onChange: (e) => setDraft({
											...draft,
											returnDate: e.target.value
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Duration",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: draft.duration,
										onChange: (e) => setDraft({
											...draft,
											duration: e.target.value
										}),
										placeholder: "6N/7D"
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Min Pax",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.minPax,
										onChange: (v) => setDraft({
											...draft,
											minPax: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Max Pax",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.maxPax,
										onChange: (v) => setDraft({
											...draft,
											maxPax: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Booked Pax",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.bookedPax,
										onChange: (v) => setDraft({
											...draft,
											bookedPax: v
										})
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow3, { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Price / Pax (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.pricePerPax,
										onChange: (v) => setDraft({
											...draft,
											pricePerPax: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Cost / Pax (₹)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NumInput, {
										value: draft.costPerPax,
										onChange: (v) => setDraft({
											...draft,
											costPerPax: v
										})
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Margin (auto)",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex h-9 items-center rounded-lg border bg-muted/40 px-3 text-sm font-bold text-success",
										children: [draft.pricePerPax > 0 ? Math.round((draft.pricePerPax - draft.costPerPax) / draft.pricePerPax * 1e3) / 10 : 0, "%"]
									})
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(FieldRow, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Group Leader",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.leader,
									onChange: (v) => setDraft({
										...draft,
										leader: v
									}),
									options: staffOptions
								})
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
								label: "Status",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
									value: draft.status,
									onChange: (v) => setDraft({
										...draft,
										status: v
									}),
									options: GROUP_STATUSES
								})
							})] })
						]
					})
				})
			})
		]
	});
}
/**
* Packages & Inventory module — top-level orchestrator.
* Renders the tab bar and the active sub-module. Each tab is a self-contained
* component with its own CRUD; this file just switches between them.
*/
var TABS = [
	{
		label: "Tour Packages",
		icon: MapPin,
		component: TourPackagesTab
	},
	{
		label: "Package Hotels",
		icon: BedDouble,
		component: PackageHotelsTab
	},
	{
		label: "Room Categories",
		icon: BedDouble,
		component: RoomCategoriesTab
	},
	{
		label: "Hotel Availability",
		icon: CalendarDays,
		component: HotelAvailabilityTab
	},
	{
		label: "Sightseeing",
		icon: Camera,
		component: SightseeingTab
	},
	{
		label: "City Transport",
		icon: Car,
		component: CityTransportTab
	},
	{
		label: "Vehicle Types",
		icon: Bus,
		component: VehicleTypesTab
	},
	{
		label: "Flight Inventory",
		icon: Plane,
		component: FlightInventoryTab
	},
	{
		label: "Flight Dates",
		icon: PlaneTakeoff,
		component: FlightDatesTab
	},
	{
		label: "Additional Services",
		icon: ShieldCheck,
		component: AdditionalServicesTab
	},
	{
		label: "Web Packages",
		icon: Globe,
		component: WebPackagesTab
	},
	{
		label: "One-Day Packages",
		icon: CalendarDays,
		component: OneDayPackagesTab
	},
	{
		label: "Group Departures",
		icon: Users,
		component: GroupDeparturesTab
	}
];
function PackagesModule() {
	const [tab, setTab] = (0, import_react.useState)("Tour Packages");
	const ActiveComponent = (TABS.find((t) => t.label === tab) ?? TABS[0]).component;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid gap-6 xl:grid-cols-[232px_minmax(0,1fr)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("aside", {
			className: "xl:sticky xl:top-[72px] xl:self-start",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mb-2 px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground",
				children: "Inventory"
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "flex gap-1 overflow-x-auto rounded-[16px] border border-border/70 bg-card p-1.5 xl:flex-col xl:overflow-visible",
				children: TABS.map((t) => {
					const Icon = t.icon;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						onClick: () => setTab(t.label),
						className: cn("flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[11px] px-3 py-2 text-left text-[12.5px] font-medium transition-colors xl:w-full", tab === t.label ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground"),
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-4 w-4 shrink-0" }), t.label]
					}, t.label);
				})
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "min-w-0",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ActiveComponent, {})
		})]
	});
}
var SplitComponent = PackagesModule;
//#endregion
export { SplitComponent as component };
