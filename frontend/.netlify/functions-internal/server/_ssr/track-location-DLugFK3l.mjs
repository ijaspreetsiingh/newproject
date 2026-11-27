import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { Lt as MapPin, On as Clock, Tt as Navigation, Vt as LocateFixed, Z as Route, Zn as Building2, a as Wifi, et as RefreshCw, ir as BatteryFull, o as WifiOff } from "../_libs/lucide-react.mjs";
import { M as Stat, N as Stats, P as StatusPill, S as Pill, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as STAFF } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/track-location-DLugFK3l.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var CYCLE = [
	"On field",
	"On field",
	"Office",
	"Offline",
	"On field",
	"Office",
	"On field",
	"Offline",
	"Office",
	"On field",
	"On field",
	"Office"
];
var PLACES = [
	"Sector 17, Chandigarh",
	"MG Road, Bengaluru",
	"Connaught Place, Delhi",
	"Bandra West, Mumbai",
	"Banjara Hills, Hyderabad",
	"Park Street, Kolkata",
	"Marine Drive, Kochi",
	"C.G. Road, Ahmedabad",
	"Civil Lines, Jaipur",
	"Anna Salai, Chennai",
	"Koregaon Park, Pune",
	"Salt Lake, Kolkata"
];
STAFF.slice(0, 12).map((name, i) => {
	const status = CYCLE[i % CYCLE.length];
	return {
		id: i + 1,
		name,
		status,
		location: status === "Offline" ? "— last seen " + PLACES[i % PLACES.length] : PLACES[i % PLACES.length],
		ping: status === "Offline" ? `${3 + i % 4} hrs ago` : status === "Office" ? "3 min ago" : `${1 + i % 5} min ago`,
		battery: status === "Offline" ? 8 + i % 10 : 40 + i * 7 % 55,
		accuracy: status === "Offline" ? "Low GPS" : status === "Office" ? "±12 m" : "±6 m",
		x: 12 + i * 7 % 76,
		y: 14 + i * 11 % 68
	};
});
var statusIcon = (s) => s === "On field" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "h-3.5 w-3.5" }) : s === "Office" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-3.5 w-3.5" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "h-3.5 w-3.5" });
function TrackLocation() {
	const [q, setQ] = (0, import_react.useState)("");
	const [selected, setSelected] = (0, import_react.useState)("");
	const [history, setHistory] = (0, import_react.useState)(null);
	const locationsQuery = useQuery({
		queryKey: ["location", "live"],
		queryFn: () => api.get("/location/live"),
		refetchInterval: 3e4
	});
	const rawRows = locationsQuery.data ?? [];
	const lats = rawRows.map((r) => r.latitude), lons = rawRows.map((r) => r.longitude);
	const minLat = Math.min(...lats), maxLat = Math.max(...lats), minLon = Math.min(...lons), maxLon = Math.max(...lons);
	const staffLocs = rawRows.map((r) => ({
		id: r.userId,
		name: r.name,
		status: r.status,
		location: r.address || `${r.latitude.toFixed(5)}, ${r.longitude.toFixed(5)}`,
		ping: `${Math.max(0, Math.floor((Date.now() - new Date(r.ping).getTime()) / 6e4))} min ago`,
		battery: r.battery ?? 0,
		accuracy: r.accuracyM === null ? "Accuracy unavailable" : `±${Math.round(r.accuracyM)} m`,
		x: maxLon === minLon ? 50 : 8 + (r.longitude - minLon) / (maxLon - minLon) * 84,
		y: maxLat === minLat ? 50 : 8 + (maxLat - r.latitude) / (maxLat - minLat) * 84,
		latitude: r.latitude,
		longitude: r.longitude,
		recordedAt: r.ping
	}));
	const rows = staffLocs.filter((s) => (s.name + s.location).toLowerCase().includes(q.toLowerCase()));
	const onField = staffLocs.filter((s) => s.status === "On field").length;
	const office = staffLocs.filter((s) => s.status === "Office").length;
	const offline = staffLocs.filter((s) => s.status === "Offline").length;
	const pins = staffLocs.filter((s) => s.status === "On field");
	const selectedId = selected || staffLocs[0]?.id || "";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Track Location",
			subtitle: "Field staff live tracking",
			actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => {
					locationsQuery.refetch();
					toast.success("Live location data refreshed");
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-4 w-4" }), "Refresh"]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Staff On Field",
				value: onField,
				sub: "Active GPS pings",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Navigation, { className: "h-5 w-5" }),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "In Office",
				value: office,
				sub: "Checked in",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-5 w-5" }),
				tone: "blue"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Offline",
				value: offline,
				sub: "No recent ping",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "h-5 w-5" }),
				tone: "red"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Last Sync",
				value: staffLocs.length ? `${Math.max(0, Math.floor((Date.now() - Math.max(...staffLocs.map((r) => new Date(r.recordedAt ?? "").getTime()))) / 6e4))} min ago` : "—",
				sub: "All devices",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "h-5 w-5" }),
				tone: "violet"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-[400px_1fr]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mb-3",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search staff by name or location...",
					value: q,
					onChange: setQ
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2 lg:max-h-[560px] lg:overflow-y-auto lg:pr-1",
				children: [rows.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					onClick: () => setSelected(s.id),
					className: `cursor-pointer rounded-[18px] border border-border/80 bg-card p-3 shadow-card transition-colors ${selectedId === s.id ? "border-primary" : "hover:bg-muted/40"}`,
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-9 w-9 place-items-center rounded-full bg-accent text-xs font-bold text-accent-foreground",
								children: s.name.split(" ").map((x) => x[0]).join("")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-sm font-semibold",
									children: s.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "flex items-center gap-1 truncate text-xs text-muted-foreground",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-3 w-3 shrink-0" }), s.location]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: statusIcon(s.status)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: s.status })]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-center gap-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "h-3 w-3" }),
									"Ping ",
									s.ping
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-center gap-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BatteryFull, { className: "h-3 w-3" }),
									s.battery,
									"%"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(LocateFixed, { className: "h-3 w-3" }), s.accuracy]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
								size: "sm",
								variant: "outline",
								className: "ml-auto h-7",
								onClick: (e) => {
									e.stopPropagation();
									setHistory(s);
								},
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Route, { className: "h-3.5 w-3.5" }), "View Route History"]
							})
						]
					})]
				}, s.id)), rows.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-8 text-center text-sm text-muted-foreground",
					children: "No staff match your search."
				}) })]
			})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: "Live Map",
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Pill, {
					tone: "green",
					children: [pins.length, " on field"]
				}),
				className: "lg:sticky lg:top-20",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative h-[520px] overflow-hidden rounded-xl border bg-gradient-to-br from-primary/10 via-transparent to-info-soft",
						style: {
							backgroundColor: "var(--muted)",
							backgroundImage: "linear-gradient(rgba(148,163,184,0.22) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.22) 1px, transparent 1px)",
							backgroundSize: "40px 40px"
						},
						children: [pins.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							onClick: () => {
								setSelected(s.id);
								toast(`${s.name} · ${s.location} (${s.accuracy})`);
							},
							className: "absolute -translate-x-1/2 -translate-y-1/2",
							style: {
								left: `${s.x}%`,
								top: `${s.y}%`
							},
							title: `${s.name} — ${s.location}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `grid h-9 w-9 place-items-center rounded-full border-2 shadow-md ${selectedId === s.id ? "border-primary bg-primary text-primary-foreground" : "border-card bg-success text-white"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MapPin, { className: "h-4 w-4" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mt-1 block whitespace-nowrap rounded bg-card/90 px-1.5 py-0.5 text-[10px] font-medium shadow-sm",
								children: s.name.split(" ")[0]
							})]
						}, s.id)), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "absolute bottom-3 left-3 flex items-center gap-2 rounded-[10px] border border-input bg-card/90 px-3 py-1.5 text-xs text-muted-foreground backdrop-blur",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "inline-block h-2.5 w-2.5 rounded-full bg-success" }),
								" On field",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ml-2 inline-block h-2.5 w-2.5 rounded-full bg-primary" }),
								" Selected"
							]
						})]
					}),
					locationsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs text-muted-foreground",
						children: "Loading live locations…"
					}),
					locationsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-xs text-destructive",
						children: locationsQuery.error instanceof Error ? locationsQuery.error.message : "Could not load live locations."
					})
				]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: !!history,
			onOpenChange: (o) => {
				if (!o) setHistory(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
				className: "sm:max-w-lg",
				children: history && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(HistoryBody, { s: history })
			})
		})
	] });
}
function HistoryBody({ s }) {
	const historyQuery = useQuery({
		queryKey: [
			"location",
			s.id,
			"history"
		],
		queryFn: () => api.get(`/location/${s.id}/history`),
		enabled: Boolean(s.id)
	});
	const pings = (historyQuery.data ?? []).map((p) => ({
		time: new Date(p.recordedAt).toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit"
		}),
		place: p.address || `${p.latitude.toFixed(5)}, ${p.longitude.toFixed(5)}`,
		accuracy: p.accuracyM === null ? "Accuracy unavailable" : `±${Math.round(p.accuracyM)} m`
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogTitle, { children: ["Route History · ", s.name] }) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			className: "text-xs text-muted-foreground",
			children: [
				"Location pings for today · ",
				s.ping,
				" ago last ping · Battery ",
				s.battery,
				"%"
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3 border-l-2 border-primary/30 pl-4",
			children: [
				pings.map((p) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full bg-primary" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm font-medium",
							children: p.place
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-muted-foreground",
							children: [
								p.time,
								" · ",
								p.accuracy
							]
						})
					]
				}, p.time)),
				historyQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "Loading route history…"
				}),
				historyQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-destructive",
					children: historyQuery.error instanceof Error ? historyQuery.error.message : "Could not load route history."
				}),
				!historyQuery.isLoading && pings.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: "No route pings recorded for today."
				})
			]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex justify-end",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
				variant: "outline",
				onClick: () => toast.success(`Route replay opened for ${s.name}`),
				children: "Replay on Map"
			})
		})
	] });
}
//#endregion
export { TrackLocation as component };
