import { o as __toESM } from "../_runtime.mjs";
import { t as cva } from "../_libs/class-variance-authority+clsx.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime, _ as DialogTrigger, d as DialogClose, f as DialogContent, g as DialogTitle, h as DialogPortal, m as DialogOverlay, p as DialogDescription, u as Dialog } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { In as ChevronRight, J as Search, Ln as ChevronLeft, Nn as CirclePlay, V as SlidersHorizontal, fr as ArrowDown, jn as Circle, lr as ArrowUpDown, n as X, sr as ArrowUp, zn as Check } from "../_libs/lucide-react.mjs";
import { a as Label2, c as Root2, d as SubTrigger2, f as Trigger, i as ItemIndicator2, l as Separator2, n as Content2, o as Portal2, r as Item2, s as RadioItem2, t as CheckboxItem2, u as SubContent2 } from "../_libs/@radix-ui/react-dropdown-menu+[...].mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/kit-DUwfeiWe.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var Sheet = Dialog;
var SheetTrigger = DialogTrigger;
var SheetPortal = DialogPortal;
var SheetOverlay = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogOverlay, {
	className: cn("fixed inset-0 z-50 bg-black/40 backdrop-blur-[3px] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0", className),
	...props,
	ref
}));
SheetOverlay.displayName = DialogOverlay.displayName;
var sheetVariants = cva("fixed z-50 flex flex-col gap-4 overflow-y-auto overscroll-contain bg-card p-5 text-foreground shadow-[0_28px_90px_-24px_rgba(0,0,0,0.45)] transition ease-out data-[state=closed]:duration-200 data-[state=open]:duration-300 data-[state=open]:animate-in data-[state=closed]:animate-out", {
	variants: { side: {
		top: "inset-x-0 top-0 border-b border-border/70 sm:rounded-b-[22px] data-[state=closed]:slide-out-to-top data-[state=open]:slide-in-from-top",
		bottom: "inset-x-0 bottom-0 border-t border-border/70 sm:rounded-t-[22px] data-[state=closed]:slide-out-to-bottom data-[state=open]:slide-in-from-bottom",
		left: "inset-y-0 left-0 h-full w-[88%] max-w-md border-r border-border/70 sm:rounded-r-[22px] data-[state=closed]:slide-out-to-left data-[state=open]:slide-in-from-left",
		right: "inset-y-0 right-0 h-full w-[88%] max-w-md border-l border-border/70 sm:rounded-l-[22px] data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right"
	} },
	defaultVariants: { side: "right" }
});
var SheetContent = import_react.forwardRef(({ side = "right", className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetPortal, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetOverlay, {}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
	ref,
	className: cn(sheetVariants({ side }), className),
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogClose, {
		className: "absolute right-4 top-4 z-10 grid h-8 w-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/25 disabled:pointer-events-none",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, {
			className: "h-4 w-4",
			strokeWidth: 2.1
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "sr-only",
			children: "Close"
		})]
	}), children]
})] }));
SheetContent.displayName = DialogContent.displayName;
var SheetHeader = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col gap-1 pr-9", className),
	...props
});
SheetHeader.displayName = "SheetHeader";
var SheetFooter = ({ className, ...props }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
	className: cn("flex flex-col-reverse gap-2 sm:flex-row sm:justify-end", className),
	...props
});
SheetFooter.displayName = "SheetFooter";
var SheetTitle = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, {
	ref,
	className: cn("text-[19px] font-semibold leading-tight tracking-[-0.025em] text-foreground", className),
	...props
}));
SheetTitle.displayName = DialogTitle.displayName;
var SheetDescription = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogDescription, {
	ref,
	className: cn("text-[13px] leading-relaxed text-muted-foreground", className),
	...props
}));
SheetDescription.displayName = DialogDescription.displayName;
var DropdownMenu = Root2;
var DropdownMenuTrigger = Trigger;
var DropdownMenuSubTrigger = import_react.forwardRef(({ className, inset, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SubTrigger2, {
	ref,
	className: cn("flex cursor-default select-none items-center gap-2 rounded-[9px] px-2.5 py-2 text-[13px] outline-none focus:bg-accent data-[state=open]:bg-accent [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0", inset && "pl-8", className),
	...props,
	children: [children, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "ml-auto" })]
}));
DropdownMenuSubTrigger.displayName = SubTrigger2.displayName;
var DropdownMenuSubContent = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SubContent2, {
	ref,
	className: cn("z-50 min-w-[8rem] overflow-hidden rounded-[14px] border border-border/70 bg-popover p-1.5 text-popover-foreground shadow-[0_22px_60px_-18px_rgba(0,0,0,0.32)] data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-dropdown-menu-content-transform-origin)", className),
	...props
}));
DropdownMenuSubContent.displayName = SubContent2.displayName;
var DropdownMenuContent = import_react.forwardRef(({ className, sideOffset = 4, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Portal2, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Content2, {
	ref,
	sideOffset,
	className: cn("z-50 max-h-[var(--radix-dropdown-menu-content-available-height)] min-w-[8rem] overflow-y-auto overflow-x-hidden rounded-[14px] border border-border/70 bg-popover p-1.5 text-popover-foreground shadow-[0_22px_60px_-18px_rgba(0,0,0,0.32)]", "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 origin-(--radix-dropdown-menu-content-transform-origin)", className),
	...props
}) }));
DropdownMenuContent.displayName = Content2.displayName;
var DropdownMenuItem = import_react.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Item2, {
	ref,
	className: cn("relative flex cursor-default select-none items-center gap-2 rounded-[9px] px-2.5 py-2 text-[13px] outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50 [&>svg]:size-4 [&>svg]:shrink-0", inset && "pl-8", className),
	...props
}));
DropdownMenuItem.displayName = Item2.displayName;
var DropdownMenuCheckboxItem = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(CheckboxItem2, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-[9px] py-2 pl-8 pr-2.5 text-[13px] outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className),
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemIndicator2, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" }) })
	}), children]
}));
DropdownMenuCheckboxItem.displayName = CheckboxItem2.displayName;
var DropdownMenuRadioItem = import_react.forwardRef(({ className, children, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(RadioItem2, {
	ref,
	className: cn("relative flex cursor-default select-none items-center rounded-[9px] py-2 pl-8 pr-2.5 text-[13px] outline-none transition-colors focus:bg-accent focus:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className),
	...props,
	children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: "absolute left-2 flex h-3.5 w-3.5 items-center justify-center",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ItemIndicator2, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Circle, { className: "h-2 w-2 fill-current" }) })
	}), children]
}));
DropdownMenuRadioItem.displayName = RadioItem2.displayName;
var DropdownMenuLabel = import_react.forwardRef(({ className, inset, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Label2, {
	ref,
	className: cn("px-2.5 pb-1 pt-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground", inset && "pl-8", className),
	...props
}));
DropdownMenuLabel.displayName = Label2.displayName;
var DropdownMenuSeparator = import_react.forwardRef(({ className, ...props }, ref) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Separator2, {
	ref,
	className: cn("-mx-1 my-1 h-px bg-border/70", className),
	...props
}));
DropdownMenuSeparator.displayName = Separator2.displayName;
var DropdownMenuShortcut = ({ className, ...props }) => {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("ml-auto text-xs tracking-widest opacity-60", className),
		...props
	});
};
DropdownMenuShortcut.displayName = "DropdownMenuShortcut";
function meta(title, description) {
	return { meta: [
		{ title: `${title} | Trevion CRM` },
		{
			name: "description",
			content: description
		},
		{
			property: "og:title",
			content: `${title} | Trevion CRM`
		},
		{
			property: "og:description",
			content: description
		},
		{
			property: "og:type",
			content: "website"
		},
		{
			name: "twitter:card",
			content: "summary"
		}
	] };
}
function PageHeader({ title, subtitle, actions }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mb-7 flex flex-wrap items-end justify-between gap-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
				className: "text-[30px] font-semibold leading-tight tracking-[-0.032em] text-foreground",
				children: title
			}), subtitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "mt-1.5 max-w-3xl text-[13.5px] leading-relaxed text-muted-foreground",
				children: subtitle
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center gap-2",
			children: [actions, /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Tutorials, {})]
		})]
	});
}
function Tutorials() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
		asChild: true,
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
			variant: "outline",
			size: "sm",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, { className: "h-4 w-4" }), "Tutorials"]
		})
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
		className: "w-[380px]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: "Tutorials" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "mt-4 space-y-3",
			children: [
				"Getting started with this section",
				"Using filters & columns",
				"Bulk actions",
				"Mobile app sync"
			].map((t, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3 rounded-[14px] border border-border/80 p-3 transition-colors hover:bg-muted/40",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid h-12 w-20 shrink-0 place-items-center rounded-[10px] bg-muted text-muted-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlay, {
						className: "h-5 w-5",
						strokeWidth: 1.8
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "truncate text-[13px] font-medium",
						children: t
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "mt-0.5 text-xs text-muted-foreground",
						children: [
							"0",
							i + 2,
							":1",
							i,
							" min"
						]
					})]
				})]
			}, t))
		})]
	})] });
}
function Card({ title, actions, children, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("min-w-0 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]", className),
		children: [(title || actions) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2 border-b border-border/60 px-5 py-3.5",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-[15px] font-semibold tracking-[-0.02em] text-foreground",
				children: title
			}), actions]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "p-5",
			children
		})]
	});
}
var tones = {
	blue: "bg-info-soft text-primary",
	green: "bg-success-soft text-success",
	red: "bg-danger-soft text-destructive",
	orange: "bg-warning-soft text-warning",
	violet: "bg-violet-soft text-violet",
	gray: "bg-muted text-muted-foreground"
};
function Pill({ tone = "gray", children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
		className: cn("inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold", tones[tone]),
		children
	});
}
function toneFor(v) {
	const s = v.toLowerCase();
	if (/(overdue|hot|lost|failed|rejected|cancel|not interested|absent|inactive)/.test(s)) return "red";
	if (/(warm|pending|paused|no answer|call back|busy|draft|scheduled|upcoming)/.test(s)) return "orange";
	if (/(connected|completed|paid|converted|active|approved|accepted|confirmed|present|interested|live)/.test(s)) return "green";
	if (/(assigned|on trip|follow)/.test(s)) return "violet";
	if (/(cold|new)/.test(s)) return "blue";
	return "gray";
}
var StatusPill = ({ v }) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
	tone: toneFor(v),
	children: v
});
function Stat({ label, value, sub, icon, tone = "blue" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex min-w-0 items-center gap-3.5 bg-card px-4 py-4 sm:px-5",
		children: [icon && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: cn("grid h-9 w-9 shrink-0 place-items-center rounded-[10px]", tones[tone]),
			children: icon
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground",
					children: label
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 truncate text-[23px] font-semibold leading-tight tracking-[-0.035em] text-foreground",
					title: typeof value === "string" ? value : void 0,
					children: value
				}),
				sub && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 truncate text-[11.5px] text-muted-foreground",
					children: sub
				})
			]
		})]
	});
}
var statsCols = {
	1: "lg:grid-cols-1",
	2: "lg:grid-cols-2",
	3: "lg:grid-cols-3",
	4: "lg:grid-cols-4"
};
function Stats({ children, cols = 4 }) {
	const count = import_react.Children.count(children);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("mb-6 grid grid-cols-1 gap-px overflow-hidden rounded-[20px] border border-border/70 bg-border/60 shadow-[0_1px_2px_rgba(0,0,0,0.03)]", count > 1 && "sm:grid-cols-2", statsCols[Math.max(1, Math.min(cols, count))]),
		children
	});
}
function SearchBox({ placeholder, value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "relative min-w-[240px] flex-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			value,
			onChange: (e) => onChange?.(e.target.value),
			placeholder,
			className: "h-9 w-full rounded-full border border-border bg-card pl-9 pr-3 text-sm outline-none transition-shadow focus:ring-[3px] focus:ring-ring/15"
		})]
	});
}
function Toolbar({ children, flush }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: flush ? "flex flex-wrap items-center gap-2 border-b border-border/60 p-2.5" : "mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
		children
	});
}
function TabBar({ tabs, value, onChange, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("mb-5 inline-flex max-w-full flex-wrap gap-0.5 rounded-full bg-muted/70 p-1", className),
		children: tabs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
			onClick: () => onChange(t),
			className: cn("whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all", value === t ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.10)]" : "text-muted-foreground hover:text-foreground"),
			children: t
		}, t))
	});
}
function DataTable({ cols, rows, checkbox, total, label = "records", perPage = 15 }) {
	const [page, setPage] = (0, import_react.useState)(0);
	const pages = Math.max(1, Math.ceil(rows.length / perPage));
	const view = rows.slice(page * perPage, page * perPage + perPage);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "overflow-x-auto",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
				className: "w-full text-sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
					className: "border-b border-border/70 text-left text-[11px] font-medium uppercase tracking-[0.06em] text-muted-foreground",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [checkbox && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "w-12 px-4 py-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							className: "accent-primary"
						})
					}), cols.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
						className: "whitespace-nowrap px-4 py-3 font-semibold",
						children: c.label
					}, c.key))] })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [view.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
					colSpan: cols.length + 1,
					className: "px-3 py-10 text-center text-muted-foreground",
					children: "No data found"
				}) }), view.map((r, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
					className: "border-t border-border/70 transition-colors hover:bg-muted/40",
					children: [checkbox && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: "px-4 py-3",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "checkbox",
							className: "accent-primary"
						})
					}), cols.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						className: cn("whitespace-nowrap px-4 py-3", c.className),
						children: c.render ? c.render(r, page * perPage + i) : String(r[c.key] ?? "")
					}, c.key))]
				}, i))] })]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
				"Total: ",
				(total ?? rows.length).toLocaleString("en-IN"),
				" ",
				label
			] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-3",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Rows per page: ", perPage] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						"Page ",
						page + 1,
						" of ",
						total ? Math.ceil(total / perPage) : pages
					] }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						disabled: page === 0,
						onClick: () => setPage(page - 1),
						className: "rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						disabled: page >= pages - 1,
						onClick: () => setPage(page + 1),
						className: "rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3.5 w-3.5" })
					})
				]
			})]
		})]
	});
}
var SrNo = (_, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
	className: "text-muted-foreground",
	children: i + 1
});
var inputCls = "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function FieldInput({ f }) {
	if (f.type === "checkbox" || f.type === "toggle") return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "flex items-center gap-2 text-sm",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: "checkbox",
			checked: f.onChange ? f.value === "on" : void 0,
			defaultChecked: f.onChange ? void 0 : f.value === "on",
			onChange: (e) => f.onChange?.(e.target.checked ? "on" : "off"),
			className: "h-4 w-4 accent-primary"
		}), f.label]
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: cn("block", (f.full || f.type === "textarea") && "sm:col-span-2"),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "mb-1 block text-xs font-medium text-muted-foreground",
			children: f.label
		}), f.type === "select" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
			value: f.onChange ? f.value : void 0,
			defaultValue: f.onChange ? void 0 : f.value,
			onChange: (e) => f.onChange?.(e.target.value),
			className: inputCls,
			children: (f.options ?? ["Select"]).map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
		}) : f.type === "textarea" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
			rows: 3,
			value: f.onChange ? f.value : void 0,
			defaultValue: f.onChange ? void 0 : f.value,
			onChange: (e) => f.onChange?.(e.target.value),
			placeholder: f.placeholder,
			className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
		}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			type: f.type ?? "text",
			value: f.onChange ? f.value : void 0,
			defaultValue: f.onChange ? void 0 : f.value,
			onChange: (e) => f.onChange?.(e.target.value),
			placeholder: f.placeholder ?? f.label,
			className: inputCls
		})]
	});
}
function FormBody({ sections }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "space-y-5",
		children: sections.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "rounded-[16px] border border-border/70 bg-muted/25 p-4 dark:bg-white/[0.03]",
			children: [s.title && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
				className: "mb-3 text-[13px] font-semibold tracking-[-0.01em] text-foreground",
				children: s.title
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "grid gap-3 sm:grid-cols-2",
				children: s.fields.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FieldInput, { f }, f.label))
			})]
		}, i))
	});
}
function FormDrawer({ trigger, title, sections, submit = "Save", onSubmit }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [values, setValues] = (0, import_react.useState)({});
	const wiredSections = sections.map((section) => ({
		...section,
		title: section.title === title ? "" : section.title,
		fields: section.fields.map((field) => ({
			...field,
			value: values[field.label] ?? field.value ?? "",
			onChange: (value) => setValues((current) => ({
				...current,
				[field.label]: value
			}))
		}))
	}));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-2xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: title }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-4",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormBody, { sections: wiredSections })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "mt-auto pt-6",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "sticky bottom-0 z-10 flex justify-end gap-2 border-t border-border/70 bg-card pt-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							variant: "outline",
							onClick: () => setOpen(false),
							children: "Cancel"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							onClick: () => {
								if (onSubmit) onSubmit(values);
								else toast.success(`${title} saved`);
								setOpen(false);
							},
							children: submit
						})]
					})
				})
			]
		})]
	});
}
function IconBtn({ children, title, onClick, disabled = false }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
		title,
		disabled,
		onClick: onClick ?? (() => toast(title)),
		className: "grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50",
		children
	});
}
function Empty({ text }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "grid place-items-center rounded-[18px] border border-dashed border-border bg-card py-14 text-sm text-muted-foreground",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "mb-2 h-6 w-6" }), text]
	});
}
function Avatar({ name, size = 36, tone = "blue" }) {
	const initials = name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("grid shrink-0 place-items-center rounded-full font-semibold", tones[tone]),
		style: {
			width: size,
			height: size,
			fontSize: Math.round(size * .36)
		},
		children: initials
	});
}
var barTones = {
	blue: "bg-primary",
	green: "bg-success",
	red: "bg-destructive",
	orange: "bg-warning",
	violet: "bg-violet",
	gray: "bg-muted-foreground"
};
function Progress({ value, max = 100, tone = "blue", showLabel, className }) {
	const pct = max > 0 ? Math.min(100, Math.round(value / max * 100)) : 0;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("flex items-center gap-2", className),
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "h-1.5 w-full overflow-hidden rounded-full bg-foreground/10",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: cn("h-full rounded-full transition-all", barTones[tone]),
				style: { width: `${pct}%` }
			})
		}), showLabel && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
			className: "w-9 shrink-0 text-right text-[11px] font-semibold text-muted-foreground",
			children: [pct, "%"]
		})]
	});
}
function SegmentedControl({ options, value, onChange, className }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: cn("inline-flex flex-wrap rounded-full bg-muted/80 p-0.5", className),
		children: options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			onClick: () => onChange(o.value),
			className: cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium transition-colors", value === o.value ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]" : "text-muted-foreground hover:text-foreground"),
			children: [o.icon, o.label]
		}, o.value))
	});
}
function NativeSelect({ value, onChange, options, placeholder, className, disabled }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
		disabled,
		value: value ?? placeholder ?? options[0] ?? "",
		onChange: (e) => onChange?.(e.target.value),
		className: cn("h-9 rounded-[10px] border border-border/80 bg-card px-2.5 text-[13px] outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-primary/15", className),
		children: [placeholder && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
			value: "",
			children: placeholder
		}), options.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
			value: o,
			children: o
		}, o))]
	});
}
function FilterBar({ children, right, flush }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: flush ? "flex flex-wrap items-center gap-2 p-2.5" : "mb-4 flex flex-wrap items-center gap-2 rounded-[16px] border border-border/70 bg-card p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
		children: [children, right && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "ml-auto flex flex-wrap items-center gap-2",
			children: right
		})]
	});
}
function Stepper({ steps, current }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "mb-5 flex flex-wrap items-center gap-2",
		children: steps.map((s, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex items-center gap-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: cn("grid h-7 w-7 place-items-center rounded-full text-xs font-bold", i < current ? "bg-success text-white" : i === current ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"),
					children: i < current ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3.5 w-3.5" }) : i + 1
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: cn("text-xs font-medium", i === current ? "text-foreground" : "text-muted-foreground"),
					children: s
				}),
				i < steps.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: cn("h-0.5 w-6 rounded", i < current ? "bg-success" : "bg-muted") })
			]
		}, s))
	});
}
function Timeline({ items }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ol", {
		className: "relative space-y-4 border-l pl-5",
		children: items.map((it, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
			className: "relative",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: cn("absolute -left-[27px] grid h-5 w-5 place-items-center rounded-full ring-4 ring-card", tones[it.tone ?? "blue"]),
					children: it.icon ?? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-current" })
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-foreground",
						children: it.title
					}), it.time && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-muted-foreground",
						children: it.time
					})]
				}),
				it.description && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "mt-0.5 text-xs text-muted-foreground",
					children: it.description
				})
			]
		}, `${it.title}-${i}`))
	});
}
function DescriptionList({ items, cols = 2 }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dl", {
		className: cn("grid gap-x-6 gap-y-3", cols === 1 ? "grid-cols-1" : cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"),
		children: items.map((it) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "min-w-0",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("dt", {
				className: "text-[11px] font-semibold uppercase tracking-wide text-muted-foreground",
				children: it.label
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("dd", {
				className: "mt-0.5 truncate text-sm text-foreground",
				children: it.value
			})]
		}, it.label))
	});
}
function DataTablePro({ cols, rows, getRowId, selectable = true, bulkActions, onRowClick, total, server, label = "records", perPageOptions = [
	10,
	15,
	25,
	50
], defaultPerPage = 15, empty = "No records found", toolbar, className }) {
	const [page, setPage] = (0, import_react.useState)(0);
	const [perPage, setPerPage] = (0, import_react.useState)(defaultPerPage);
	const [sortKey, setSortKey] = (0, import_react.useState)(null);
	const [sortDir, setSortDir] = (0, import_react.useState)("asc");
	const [selected, setSelected] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const [hidden, setHidden] = (0, import_react.useState)(/* @__PURE__ */ new Set());
	const idOf = (r, i) => getRowId ? getRowId(r, i) : i;
	const visible = cols.filter((c) => !hidden.has(c.key));
	let sorted = rows;
	if (sortKey) {
		const col = cols.find((c) => c.key === sortKey);
		if (col) {
			const valOf = (r) => col.sortValue ? col.sortValue(r) : r[col.key];
			sorted = [...rows].sort((a, b) => {
				const va = valOf(a);
				const vb = valOf(b);
				const res = typeof va === "number" && typeof vb === "number" ? va - vb : String(va ?? "").localeCompare(String(vb ?? ""));
				return sortDir === "asc" ? res : -res;
			});
		}
	}
	const pageSize = server?.perPage ?? perPage;
	const pages = Math.max(1, Math.ceil((server ? server.total : sorted.length) / pageSize));
	const cur = server ? Math.min(server.page, pages - 1) : Math.min(page, pages - 1);
	const offset = cur * pageSize;
	const view = server ? rows : sorted.slice(offset, offset + pageSize);
	const pageIds = view.map((r, i) => idOf(r, offset + i));
	const goToPage = (next) => {
		if (server) server.onPageChange(next);
		else setPage(next);
	};
	const changePageSize = (next) => {
		if (server) server.onPerPageChange(next);
		else setPerPage(next);
		setPage(0);
	};
	const allChecked = pageIds.length > 0 && pageIds.every((id) => selected.has(id));
	const toggleAll = () => setSelected((s) => {
		const n = new Set(s);
		if (allChecked) pageIds.forEach((id) => n.delete(id));
		else pageIds.forEach((id) => n.add(id));
		return n;
	});
	const toggleOne = (id) => setSelected((s) => {
		const n = new Set(s);
		if (n.has(id)) n.delete(id);
		else n.add(id);
		return n;
	});
	const clear = () => setSelected(/* @__PURE__ */ new Set());
	const onSort = (k) => {
		const nextDir = sortKey === k ? sortDir === "asc" ? "desc" : "asc" : "asc";
		setSortKey(k);
		setSortDir(nextDir);
		server?.onSortChange?.(k, nextDir);
	};
	const totalShown = server ? server.total : total ?? rows.length;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: cn("min-w-0 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]", className),
		children: [
			toolbar,
			selectable && bulkActions && selected.size > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center gap-2 border-b bg-accent/60 px-3 py-2",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-xs font-semibold text-accent-foreground",
						children: [selected.size, " selected"]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-2",
						children: bulkActions(Array.from(selected), clear)
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						onClick: clear,
						className: "ml-auto text-xs font-medium text-muted-foreground hover:text-foreground",
						children: "Clear"
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: cn("overflow-x-auto", server?.loading && "opacity-60"),
				"aria-busy": server?.loading,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
					className: "w-full text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
						className: "sticky top-0 z-10 border-b border-border/60 bg-muted/40 text-left text-[10.5px] font-semibold uppercase tracking-[0.07em] text-muted-foreground backdrop-blur",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
							selectable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "w-12 px-4 py-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "checkbox",
									checked: allChecked,
									onChange: toggleAll,
									className: "accent-primary"
								})
							}),
							visible.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: cn("whitespace-nowrap px-4 py-3 font-semibold", c.align === "right" && "text-right", c.align === "center" && "text-center"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									onClick: () => onSort(c.key),
									className: "inline-flex items-center gap-1 hover:text-foreground",
									children: [c.label, sortKey === c.key ? sortDir === "asc" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUp, { className: "h-3 w-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDown, { className: "h-3 w-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpDown, { className: "h-3 w-3 opacity-40" })]
								})
							}, c.key)),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
								className: "w-10 px-2 py-3",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
									className: "grid h-6 w-6 place-items-center rounded hover:bg-muted",
									title: "Columns",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "h-3.5 w-3.5" })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuContent, {
									align: "end",
									className: "w-44",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuLabel, { children: "Toggle columns" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuSeparator, {}),
										cols.filter((c) => c.hideable !== false).map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenuItem, {
											onClick: () => setHidden((h) => {
												const n = new Set(h);
												if (n.has(c.key)) n.delete(c.key);
												else n.add(c.key);
												return n;
											}),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: cn("mr-2 grid h-4 w-4 place-items-center rounded border", !hidden.has(c.key) && "bg-primary text-primary-foreground"),
												children: !hidden.has(c.key) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3" })
											}), c.label]
										}, c.key))
									]
								})] })
							})
						] })
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", { children: [view.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tr", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
						colSpan: visible.length + (selectable ? 2 : 1),
						className: "px-3 py-10 text-center text-muted-foreground",
						children: empty
					}) }), view.map((r, i) => {
						const id = pageIds[i] ?? i;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
							className: cn("border-t border-border/70 transition-colors hover:bg-muted/40", onRowClick && "cursor-pointer", selected.has(id) && "bg-accent/40"),
							children: [
								selectable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									className: "px-4 py-3",
									onClick: (e) => e.stopPropagation(),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "checkbox",
										checked: selected.has(id),
										onChange: () => toggleOne(id),
										className: "accent-primary"
									})
								}),
								visible.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
									onClick: () => onRowClick?.(r),
									className: cn("whitespace-nowrap px-4 py-3", c.align === "right" && "text-right", c.align === "center" && "text-center", c.className),
									children: c.render ? c.render(r, offset + i) : String(r[c.key] ?? "")
								}, c.key)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {})
							]
						}, String(id));
					})] })]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-4 py-2.5 text-xs text-muted-foreground",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
					"Total: ",
					totalShown.toLocaleString("en-IN"),
					" ",
					label
				] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex items-center gap-1",
							children: ["Rows:", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								className: "h-7 px-1 text-xs",
								value: String(pageSize),
								onChange: (v) => changePageSize(Number(v)),
								options: perPageOptions.map(String)
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
							"Page ",
							cur + 1,
							" of ",
							pages
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							disabled: cur === 0 || Boolean(server?.loading),
							onClick: () => goToPage(cur - 1),
							className: "rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "h-3.5 w-3.5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							disabled: cur >= pages - 1 || Boolean(server?.loading),
							onClick: () => goToPage(cur + 1),
							className: "rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:opacity-30 disabled:hover:bg-transparent",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "h-3.5 w-3.5" })
						})
					]
				})]
			})
		]
	});
}
function KanbanBoard({ columns, items, getColumn, getKey, renderCard, onMove, onCardClick }) {
	const [drag, setDrag] = (0, import_react.useState)(null);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: "flex gap-3 overflow-x-auto pb-2",
		children: columns.map((c) => {
			const list = items.filter((it) => getColumn(it) === c.key);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				onDragOver: (e) => e.preventDefault(),
				onDrop: () => {
					if (drag !== null) {
						onMove?.(drag, c.key);
						setDrag(null);
					}
				},
				className: "flex w-72 shrink-0 flex-col rounded-[16px] border border-border/70 bg-muted/40 p-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mb-2 flex items-center justify-between px-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
						tone: c.tone ?? "gray",
						children: c.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-semibold text-muted-foreground",
						children: list.length
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-2 overflow-y-auto",
					children: [list.map((it) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						draggable: true,
						onDragStart: () => setDrag(getKey(it)),
						onDragEnd: () => setDrag(null),
						onClick: () => onCardClick?.(it),
						className: cn("cursor-grab rounded-[12px] border border-border/80 bg-card p-3 shadow-card active:cursor-grabbing", drag === getKey(it) && "opacity-50"),
						children: renderCard(it)
					}, String(getKey(it)))), list.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "rounded-lg border border-dashed py-6 text-center text-xs text-muted-foreground",
						children: "Drop here"
					})]
				})]
			}, c.key);
		})
	});
}
//#endregion
export { SheetTrigger as A, toneFor as B, Progress as C, SheetContent as D, Sheet as E, Stepper as F, TabBar as I, Timeline as L, Stat as M, Stats as N, SheetHeader as O, StatusPill as P, Toolbar as R, Pill as S, SegmentedControl as T, FormDrawer as _, DescriptionList as a, NativeSelect as b, DropdownMenuContent as c, DropdownMenuSeparator as d, DropdownMenuTrigger as f, FormBody as g, FilterBar as h, DataTablePro as i, SrNo as j, SheetTitle as k, DropdownMenuItem as l, FieldInput as m, Card as n, DropdownMenu as o, Empty as p, DataTable as r, DropdownMenuCheckboxItem as s, Avatar as t, DropdownMenuLabel as u, IconBtn as v, SearchBox as w, PageHeader as x, KanbanBoard as y, meta as z };
