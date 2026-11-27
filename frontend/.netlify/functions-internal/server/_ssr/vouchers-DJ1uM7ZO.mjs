import { o as __toESM } from "../_runtime.mjs";
import { t as cn } from "./utils-C_uf36nf.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { ct as usePersistentValue } from "./hooks-BX3CM8Hn.mjs";
import { $t as IndianRupee, D as Ticket, Hn as Car, Mt as MessageCircle, W as Share2, Zn as Building2, _n as Eye, c as Wallet, it as QrCode, n as X, ot as Plus, u as Users, xn as Download } from "../_libs/lucide-react.mjs";
import { A as SheetTrigger, D as SheetContent, E as Sheet, I as TabBar, M as Stat, N as Stats, O as SheetHeader, P as StatusPill, R as Toolbar, S as Pill, _ as FormDrawer, g as FormBody, k as SheetTitle, r as DataTable, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { c as inr, r as LEADS, t as DESTS } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/vouchers-DJ1uM7ZO.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var VOUCHERS = [{
	id: 1,
	no: "VCH-0002",
	type: "Hotel Voucher",
	status: "Confirmed",
	customer: "Tushar Mohan",
	contact: "+91 98123 45670",
	lead: "Tushar Mohan",
	property: "Manali Grand Resort — Deluxe Room",
	dates: "12 Dec – 17 Dec 2026",
	amount: 12e5,
	balance: 1197500,
	issued: "05 Nov 2026"
}, {
	id: 2,
	no: "VCH-0001",
	type: "Travel Voucher",
	status: "Pending",
	customer: "Aman Khanna",
	contact: "+91 98200 11223",
	lead: "Aman Khanna",
	property: "Innova Crysta — DL 3C AB 1234",
	dates: "18 Dec – 22 Dec 2026",
	amount: 322300,
	balance: 322300,
	issued: "03 Nov 2026"
}];
var iconCls = "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground";
var inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
var HEAD = [
	{
		title: "Voucher Details",
		fields: [
			{
				label: "Voucher Type",
				type: "select",
				options: ["Hotel Voucher", "Travel Voucher"],
				value: "Travel Voucher"
			},
			{
				label: "Voucher Number",
				value: "VCH-0003"
			},
			{
				label: "Issue Date",
				type: "date",
				value: "2026-11-05"
			},
			{
				label: "Status",
				type: "select",
				options: [
					"Pending",
					"Confirmed",
					"Cancelled"
				],
				value: "Pending"
			}
		]
	},
	{
		title: "Link to Lead",
		fields: [{
			label: "Lead",
			type: "select",
			options: LEADS.slice(0, 8).map((l) => l.name)
		}, {
			label: "Linked Itinerary",
			type: "select",
			options: ["Manali Honeymoon Special — 6 Days", "—"]
		}]
	},
	{
		title: "Client Info",
		fields: [
			{
				label: "Client Name",
				value: "Tushar Mohan"
			},
			{
				label: "Company",
				value: "Mohan Enterprises"
			},
			{
				label: "Email",
				type: "email",
				value: "tushar.mohan@gmail.com"
			},
			{
				label: "Phone",
				value: "+91 98123 45670"
			}
		]
	},
	{
		title: "Travel / Stay",
		fields: [
			{
				label: "Destination",
				type: "select",
				options: DESTS,
				value: "Manali"
			},
			{
				label: "Total Travel (KM)",
				type: "number",
				value: "620"
			},
			{
				label: "Travel / Stay From",
				type: "date",
				value: "2026-12-12"
			},
			{
				label: "Travel / Stay To",
				type: "date",
				value: "2026-12-17"
			}
		]
	}
];
var BANK = [{
	title: "Bank Details & QR Code",
	fields: [
		{
			label: "Bank Name",
			value: ""
		},
		{
			label: "Account Number",
			value: ""
		},
		{
			label: "IFSC Code",
			value: ""
		},
		{
			label: "UPI ID",
			value: ""
		},
		{
			label: "Show Payment QR Code",
			type: "toggle",
			value: "off"
		}
	]
}];
var DEFAULT_BANK = {
	bankName: "",
	accountNumber: "",
	ifsc: "",
	upi: "",
	showQr: "off"
};
function voucherCols(handlers) {
	return [
		{
			key: "info",
			label: "Voucher Info",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "font-medium text-foreground",
				children: r.no
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: r.type
			})] })
		},
		{
			key: "type",
			label: "Type",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: r.type === "Hotel Voucher" ? "blue" : "violet",
				children: r.type
			})
		},
		{
			key: "status",
			label: "Status",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: r.status })
		},
		{
			key: "customer",
			label: "Customer & Contact",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: r.customer }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-muted-foreground",
				children: r.contact
			})] })
		},
		{
			key: "lead",
			label: "Linked Lead",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.lead
			})
		},
		{
			key: "property",
			label: "Property / Vehicle",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs",
				children: r.property
			})
		},
		{
			key: "dates",
			label: "Travel / Stay Dates",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.dates
			})
		},
		{
			key: "amount",
			label: "Total Amount",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-semibold",
				children: inr(r.amount)
			})
		},
		{
			key: "balance",
			label: "Balance Due",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: cn("font-medium", r.balance > 0 ? "text-destructive" : "text-success"),
				children: inr(r.balance)
			})
		},
		{
			key: "issued",
			label: "Issue Date",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: r.issued
			})
		},
		{
			key: "act",
			label: "Actions",
			render: (r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoucherPreview, {
						r,
						bank: handlers.bank,
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: iconCls,
							title: "Preview / PDF",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						className: iconCls,
						title: "Share on WhatsApp",
						onClick: () => {
							const phone = r.contact.replace(/\D/g, "");
							if (!phone) {
								toast.error("Add a valid customer phone number before sharing");
								return;
							}
							const text = `Hello ${r.customer}, your ${r.type.toLowerCase()} ${r.no} for ${r.dates} is ready. Amount: ${inr(r.amount)}; balance due: ${inr(r.balance)}. Please download the voucher PDF from CRM and attach it before sending.`;
							window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
							toast.info("WhatsApp draft opened. Review the message and attach the downloaded voucher PDF before sending.");
						},
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RecordPayment, {
						r,
						onSubmit: (values) => handlers.recordPayment(r, values),
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							className: iconCls,
							title: "Record Payment",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-3.5 w-3.5" })
						})
					})
				]
			})
		}
	];
}
function Vouchers() {
	const [tab, setTab] = (0, import_react.useState)("Hotel Voucher");
	const [q, setQ] = (0, import_react.useState)("");
	const [vouchers, setVouchers] = usePersistentValue("vouchers", "vouchers", VOUCHERS);
	const [bank, setBank] = usePersistentValue("vouchers", "bank", DEFAULT_BANK);
	const cols = voucherCols({
		bank,
		recordPayment: (row, values) => {
			const received = Number(values["Amount Received (₹)"] ?? 0);
			if (!Number.isFinite(received) || received <= 0) {
				toast.error("Enter the amount received");
				return;
			}
			if (received > row.balance) {
				toast.error(`Amount exceeds the outstanding balance of ${inr(row.balance)}`);
				return;
			}
			if (!row.bookingReference) {
				toast.error("Link this voucher to a saved booking before recording customer money so the finance ledger stays accurate");
				return;
			}
			const mode = values["Payment Mode"] ?? "";
			const reference = (values["Reference / UTR"] ?? "").trim();
			if (!mode || !reference) {
				toast.error("Enter the payment mode and bank or payment reference");
				return;
			}
			const payment = {
				amount: received,
				date: values["Payment Date"] || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
				mode,
				reference
			};
			api.post("/payments", {
				module: "bookings",
				reference: row.bookingReference,
				amount: received,
				currency: "INR",
				method: mode,
				referenceNo: reference,
				paidOn: payment.date,
				note: `Voucher ${row.no}`
			}).then(() => {
				setVouchers((prev) => prev.map((item) => {
					if (item.id !== row.id) return item;
					const balance = Math.max(0, item.balance - received);
					return {
						...item,
						balance,
						payments: [...item.payments ?? [], payment],
						status: balance === 0 ? "Confirmed" : item.status
					};
				}));
				toast.success(`${inr(received)} payment recorded in the booking ledger for ${row.no}`);
			}).catch((error) => toast.error(error instanceof Error ? error.message : "Could not record payment in the booking ledger"));
		}
	});
	const rows = vouchers.filter((r) => r.type === tab).filter((r) => (r.no + r.customer + r.property).toLowerCase().includes(q.toLowerCase()));
	const value = vouchers.reduce((s, r) => s + r.amount, 0);
	const due = vouchers.reduce((s, r) => s + r.balance, 0);
	const uniqueClients = new Set(vouchers.map((r) => r.customer)).size;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Vouchers",
			subtitle: "Issue vouchers, collect payments and track outstanding balances."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Vouchers",
				value: String(vouchers.length),
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Ticket, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Unique Clients",
				value: String(uniqueClients),
				tone: "violet",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Voucher Value",
				value: inr(value),
				tone: "green",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(IndianRupee, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Due Balance",
				value: inr(due),
				tone: "red",
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wallet, { className: "h-5 w-5" })
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-4 overflow-hidden rounded-[20px] border border-border/70 bg-card shadow-[0_1px_2px_rgba(0,0,0,0.03)]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "border-b border-border/60 px-3 py-2.5",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
					className: "mb-0",
					tabs: ["Hotel Voucher", "Travel Voucher"],
					value: tab,
					onChange: setTab
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, {
				flush: true,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search vouchers by number, client or property...",
					value: q,
					onChange: setQ
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoucherDrawer, {
					title: "Create Travel Voucher",
					submit: "Create Voucher",
					bank,
					onBankChange: setBank,
					nextNo: `VCH-${String(Math.max(0, ...vouchers.map((row) => Number(row.no.replace(/\D/g, "")) || 0)) + 1).padStart(4, "0")}`,
					onCreate: (row) => {
						setVouchers((prev) => [{
							...row,
							id: Math.max(0, ...prev.map((voucher) => voucher.id)) + 1
						}, ...prev]);
						toast.success(`Voucher ${row.no} created`);
					},
					trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Create Travel Voucher"]
					})
				})]
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			cols,
			rows,
			label: "vouchers"
		})
	] });
}
function VoucherFormBody({ items, setItems, inclusions, setInclusions, terms, setTerms, taxRate, setTaxRate }) {
	const subtotal = items.reduce((s, i) => s + i.qty * i.rate, 0);
	const tax = Math.round(subtotal * taxRate / 100);
	const grand = subtotal + tax;
	const update = (id, patch) => setItems((prev) => prev.map((i) => i.id === id ? {
		...i,
		...patch
	} : i));
	const addItem = () => setItems((prev) => [...prev, {
		id: (prev.at(-1)?.id ?? 0) + 1,
		desc: "",
		qty: 1,
		rate: 0
	}]);
	const removeItem = (id) => setItems((prev) => prev.filter((i) => i.id !== id));
	const addInclusion = () => setInclusions((prev) => [...prev, ""]);
	const updateInclusion = (idx, v) => setInclusions((prev) => prev.map((x, i) => i === idx ? v : x));
	const removeInclusion = (idx) => setInclusions((prev) => prev.filter((_, i) => i !== idx));
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "mb-3 text-sm font-semibold text-foreground",
						children: "Item Details"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: items.map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-end gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "min-w-[200px] flex-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: "Description"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: inputCls,
										value: i.desc,
										onChange: (e) => update(i.id, { desc: e.target.value }),
										placeholder: "Service / vehicle"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "w-20",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: "Qty"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										className: inputCls,
										value: i.qty,
										onChange: (e) => update(i.id, { qty: Number(e.target.value) })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
									className: "w-28",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: "Rate"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										className: inputCls,
										value: i.rate,
										onChange: (e) => update(i.id, { rate: Number(e.target.value) })
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "pb-2 text-sm font-medium",
									children: inr(i.qty * i.rate)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => removeItem(i.id),
									disabled: items.length === 1,
									title: "Remove item",
									className: cn(iconCls, "mb-0.5 disabled:opacity-40"),
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
								})
							]
						}, i.id))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						className: "mt-3",
						onClick: addItem,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Item"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "mb-3 text-sm font-semibold text-foreground",
						children: "Package Inclusions"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-2",
						children: inclusions.map((inc, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-muted-foreground",
									children: "•"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: inputCls,
									value: inc,
									onChange: (e) => updateInclusion(idx, e.target.value),
									placeholder: "Add inclusion"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									onClick: () => removeInclusion(idx),
									title: "Remove inclusion",
									className: iconCls,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3.5 w-3.5" })
								})
							]
						}, idx))
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						variant: "outline",
						size: "sm",
						className: "mt-3",
						onClick: addInclusion,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Inclusion"]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
					className: "mb-3 text-sm font-semibold text-foreground",
					children: "Terms & Conditions"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					rows: 3,
					className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
					value: terms,
					onChange: (e) => setTerms(e.target.value)
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-[16px] border border-border/70 bg-muted/25 p-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
						className: "mb-3 text-sm font-semibold text-foreground",
						children: "Financial Summary"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
						className: "mb-3 block max-w-48 text-xs font-medium text-muted-foreground",
						children: ["Tax rate (%) · confirm with finance", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "number",
							min: "0",
							max: "100",
							step: "0.01",
							className: `${inputCls} mt-1`,
							value: taxRate,
							onChange: (e) => setTaxRate(Math.max(0, Math.min(100, Number(e.target.value) || 0)))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-1.5 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								k: "Subtotal",
								v: inr(Math.round(subtotal))
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Row, {
								k: `Tax @ ${taxRate}%`,
								v: inr(tax)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-between border-t pt-1.5 text-base font-bold",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Grand Total" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: inr(Math.round(grand)) })]
							})
						]
					})
				]
			})
		]
	});
}
function Row({ k, v }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex justify-between",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-muted-foreground",
			children: k
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "font-medium",
			children: v
		})]
	});
}
var DEFAULT_TERMS = "Voucher is valid for the travel or stay dates shown. Cancellation and refund terms are subject to the confirmed supplier terms and the company policy shared with the customer.";
var HEAD_DEFAULTS = {
	"Voucher Type": "Travel Voucher",
	"Voucher Number": "VCH-0003",
	"Issue Date": (/* @__PURE__ */ new Date()).toISOString().slice(0, 10),
	Status: "Pending",
	Lead: "",
	"Linked Itinerary": "",
	"Client Name": "",
	Company: "",
	Email: "",
	Phone: "",
	Destination: "",
	"Total Travel (KM)": "",
	"Travel / Stay From": "",
	"Travel / Stay To": ""
};
function prettyDate(value) {
	if (!value) return "—";
	const date = /* @__PURE__ */ new Date(`${value}T00:00:00`);
	if (Number.isNaN(date.getTime())) return value;
	return date.toLocaleDateString("en-IN", {
		day: "2-digit",
		month: "short",
		year: "numeric"
	});
}
function wireSections(sections, values, onChange) {
	return sections.map((section) => ({
		...section,
		fields: section.fields.map((field) => ({
			...field,
			value: values[field.label] ?? field.value ?? "",
			onChange: (value) => onChange(field.label, value)
		}))
	}));
}
function VoucherDrawer({ trigger, title, submit, bank, nextNo, onCreate, onBankChange }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [head, setHead] = (0, import_react.useState)({
		...HEAD_DEFAULTS,
		"Voucher Number": nextNo
	});
	const [bankDraft, setBankDraft] = (0, import_react.useState)({ ...bank });
	const [items, setItems] = (0, import_react.useState)([{
		id: 1,
		desc: "",
		qty: 1,
		rate: 0
	}]);
	const [inclusions, setInclusions] = (0, import_react.useState)([""]);
	const [terms, setTerms] = (0, import_react.useState)(DEFAULT_TERMS);
	const [taxRate, setTaxRate] = (0, import_react.useState)(0);
	const subtotal = items.reduce((sum, item) => sum + item.qty * item.rate, 0);
	const grand = subtotal + Math.round(subtotal * taxRate / 100);
	const save = () => {
		const client = (head["Client Name"] ?? "").trim();
		if (!client) {
			toast.error("Client name is required");
			return;
		}
		if (!items.some((item) => item.desc.trim() && item.qty > 0) || grand <= 0) {
			toast.error("Add at least one service with a description and positive total");
			return;
		}
		onCreate({
			id: 0,
			no: (head["Voucher Number"] ?? "").trim() || nextNo,
			type: head["Voucher Type"] === "Hotel Voucher" ? "Hotel Voucher" : "Travel Voucher",
			status: head["Status"] ?? "Pending",
			customer: client,
			contact: head["Phone"] ?? "",
			lead: head["Lead"] ?? client,
			property: items.find((item) => item.desc.trim())?.desc.trim() || `${head["Destination"] ?? "Custom"} package`,
			dates: `${prettyDate(head["Travel / Stay From"])} – ${prettyDate(head["Travel / Stay To"])}`,
			amount: grand,
			balance: grand,
			issued: prettyDate(head["Issue Date"])
		});
		onBankChange({
			bankName: bankDraft["Bank Name"] ?? bank.bankName,
			accountNumber: bankDraft["Account Number"] ?? bank.accountNumber,
			ifsc: bankDraft["IFSC Code"] ?? bank.ifsc,
			upi: bankDraft["UPI ID"] ?? bank.upi,
			showQr: bankDraft["Show Payment QR Code"] ?? bank.showQr
		});
		setOpen(false);
		setHead({
			...HEAD_DEFAULTS,
			"Voucher Number": nextNo
		});
		setItems([{
			id: 1,
			desc: "",
			qty: 1,
			rate: 0
		}]);
		setInclusions([...inclusions]);
		setTerms(DEFAULT_TERMS);
		setTaxRate(0);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Sheet, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTrigger, {
			asChild: true,
			children: trigger
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(SheetContent, {
			className: "w-full overflow-y-auto sm:max-w-3xl",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SheetTitle, { children: title }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 space-y-5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormBody, { sections: wireSections(HEAD, head, (label, value) => setHead((current) => ({
							...current,
							[label]: value
						}))) }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(VoucherFormBody, {
							items,
							setItems,
							inclusions,
							setInclusions,
							terms,
							setTerms,
							taxRate,
							setTaxRate
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormBody, { sections: wireSections(BANK, bankDraft, (label, value) => setBankDraft((current) => ({
							...current,
							[label]: value
						}))) })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "sticky bottom-0 mt-5 flex justify-end gap-2 border-t bg-card pt-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: save,
						children: submit
					})]
				})
			]
		})]
	});
}
function RecordPayment({ r, trigger, onSubmit }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
		title: `Record Payment — ${r.no}`,
		submit: "Record Payment",
		trigger,
		onSubmit,
		sections: [{
			title: "Payment Details",
			fields: [
				{
					label: "Voucher",
					value: r.no
				},
				{
					label: "Balance Due",
					value: inr(r.balance)
				},
				{
					label: "Amount Received (₹)",
					type: "number",
					value: String(r.balance)
				},
				{
					label: "Payment Date",
					type: "date",
					value: (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
				},
				{
					label: "Payment Mode",
					type: "select",
					options: [
						"UPI",
						"Bank Transfer",
						"Cash",
						"Cheque",
						"Card"
					],
					value: ""
				},
				{
					label: "Reference / UTR",
					value: ""
				}
			]
		}]
	});
}
function VoucherPreview({ r, bank, trigger }) {
	const Icon = r.type === "Hotel Voucher" ? Building2 : Car;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
		asChild: true,
		children: trigger
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
		className: "max-h-[90vh] overflow-y-auto sm:max-w-2xl",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Voucher Preview" }) }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mx-auto w-full max-w-[680px] rounded-lg border bg-white p-8 text-slate-800 shadow-sm",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between border-b pb-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-lg font-extrabold text-slate-900",
							children: "TREVION TRAVELS"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: r.type
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "text-right text-xs text-slate-500",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: r.no }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: ["Issued: ", r.issued] })]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-5 flex items-center gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-12 w-12 place-items-center rounded-lg bg-slate-100",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-6 w-6 text-slate-500" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-base font-bold text-slate-900",
							children: r.property
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-slate-500",
							children: r.dates
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 grid grid-cols-2 gap-2 text-sm",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-500",
									children: "Guest:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: r.customer })
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-500",
									children: "Contact:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: r.contact })
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-500",
									children: "Status:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: r.status })
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-slate-500",
									children: "Linked Lead:"
								}),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: r.lead })
							] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex items-center justify-between border-t pt-3 text-sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-500",
								children: "Total:"
							}),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: inr(r.amount) })
						] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-slate-500",
								children: "Balance Due:"
							}),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", {
								className: "text-rose-600",
								children: inr(r.balance)
							})
						] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-4 flex items-center gap-3 rounded-md border border-slate-200 p-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-14 w-14 place-items-center rounded bg-slate-100",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(QrCode, { className: "h-7 w-7 text-slate-400" })
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-slate-500",
							children: [
								bank.bankName,
								" · A/c ",
								bank.accountNumber,
								" · IFSC ",
								bank.ifsc,
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {}),
								"UPI: ",
								bank.upi
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex justify-end gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					onClick: () => {
						api.download(`/vouchers/pdf/${r.id}`, `${r.no}.pdf`).then(() => toast.success("PDF downloaded")).catch(() => toast.error("Could not download the PDF"));
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Download PDF"]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					onClick: () => {
						const phone = r.contact.replace(/\D/g, "");
						if (!phone) {
							toast.error("Add a valid customer phone number before sharing");
							return;
						}
						const text = `Hello ${r.customer}, your ${r.type.toLowerCase()} ${r.no} for ${r.dates} is ready. Amount: ${inr(r.amount)}; balance due: ${inr(r.balance)}. Download the voucher PDF from CRM and attach it before sending.`;
						window.open(`https://wa.me/${phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
						toast.info("WhatsApp draft opened. Review it and attach the downloaded PDF before sending.");
					},
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Share2, { className: "h-4 w-4" }), "Share on WhatsApp"]
				})]
			})
		]
	})] });
}
//#endregion
export { Vouchers as component };
