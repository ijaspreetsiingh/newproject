import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { A as useCurrentOrganization, It as useUpdateOrganization, et as useMembers, it as useModuleStats, l as useBranches } from "./hooks-BX3CM8Hn.mjs";
import { Jn as CalendarClock, T as Trash2, Xt as Landmark, Zn as Building2, _ as UserCheck, _t as Percent, ln as GitBranch, ot as Plus, tn as Image, u as Users, vt as Pencil } from "../_libs/lucide-react.mjs";
import { M as Stat, N as Stats, S as Pill, _ as FormDrawer, n as Card, v as IconBtn, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/about-company-DabOLD7V.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ic = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function AboutCompany() {
	const organizationQuery = useCurrentOrganization();
	const branchesQuery = useBranches();
	const membersQuery = useMembers({ pageSize: 1 });
	const customersStats = useModuleStats("customers");
	const updateOrganization = useUpdateOrganization();
	const organization = organizationQuery.data ?? {};
	const settings = organization["settings"] && typeof organization["settings"] === "object" ? organization["settings"] : {};
	const details = settings["aboutCompany"] && typeof settings["aboutCompany"] === "object" ? settings["aboutCompany"] : {};
	const company = {
		name: String(organization["legalName"] || organization["name"] || ""),
		industry: String(details["industry"] ?? ""),
		gstin: String(organization["gstin"] ?? ""),
		pan: String(details["pan"] ?? ""),
		cin: String(details["cin"] ?? ""),
		website: String(details["website"] ?? ""),
		phone: String(organization["phone"] ?? ""),
		email: String(organization["supportEmail"] ?? ""),
		address: String(organization["address"] ?? ""),
		city: String(details["city"] ?? ""),
		state: String(details["state"] ?? ""),
		pincode: String(details["pincode"] ?? ""),
		country: String(details["country"] ?? "India")
	};
	const saveCompany = (values) => {
		updateOrganization.mutate({
			name: values["Company Name"],
			legalName: values["Company Name"],
			gstin: values["GSTIN"],
			phone: values["Phone"],
			supportEmail: values["Email"],
			address: values["Address"],
			settings: { aboutCompany: {
				...details,
				industry: values["Industry"],
				pan: values["PAN"],
				cin: values["CIN"],
				website: values["Website"],
				city: values["City"],
				state: values["State"],
				pincode: values["Pincode"],
				country: values["Country"]
			} }
		}, {
			onSuccess: () => toast.success("Company profile saved to the workspace"),
			onError: (error) => toast.error(errorMessage(error))
		});
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		organizationQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading company profile from the workspace…"
		}),
		organizationQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load company profile: ", errorMessage(organizationQuery.error)]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "About Company",
			subtitle: "Manage your organisation profile, financial and branding details."
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mb-5 rounded-[18px] border border-border/80 bg-card p-5 shadow-card",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-start gap-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-brand text-white",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Building2, { className: "h-8 w-8" })
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 flex-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-lg font-bold text-foreground",
									children: company.name || "Company profile not set"
								}), company.industry && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
									tone: "blue",
									children: company.industry
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "mt-1 text-sm text-muted-foreground",
								children: company.address
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: company.phone }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: company.email }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: company.website })
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
						title: "Edit Company",
						submit: "Save Company",
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" }), "Edit Company"]
						}),
						sections: [{
							title: "Company Details",
							fields: [
								{
									label: "Company Name",
									value: company.name
								},
								{
									label: "Industry",
									value: company.industry
								},
								{
									label: "GSTIN",
									value: company.gstin
								},
								{
									label: "PAN",
									value: company.pan
								},
								{
									label: "CIN",
									value: company.cin,
									full: true
								},
								{
									label: "Website",
									value: company.website
								},
								{
									label: "Phone",
									value: company.phone
								},
								{
									label: "Email",
									type: "email",
									value: company.email
								}
							]
						}, {
							title: "Registered Address",
							fields: [
								{
									label: "Address",
									type: "textarea",
									value: company.address,
									full: true
								},
								{
									label: "City",
									value: company.city
								},
								{
									label: "State",
									value: company.state
								},
								{
									label: "Pincode",
									value: company.pincode
								},
								{
									label: "Country",
									type: "select",
									value: company.country,
									options: [
										"India",
										"United Arab Emirates",
										"Singapore"
									]
								}
							]
						}],
						onSubmit: saveCompany
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-4",
				children: [
					["GSTIN", company.gstin],
					["PAN", company.pan],
					["CIN", company.cin],
					["Registered Email", company.email]
				].map(([k, v]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-muted-foreground",
					children: k
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm font-medium text-foreground",
					children: v
				})] }, k))
			})]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Branches",
				value: branchesQuery.data?.length ?? 0,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(GitBranch, { className: "h-5 w-5" })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Staff",
				value: membersQuery.data?.length ?? 0,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
				tone: "violet"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Total Customers",
				value: customersStats.data?.total ?? 0,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserCheck, { className: "h-5 w-5" }),
				tone: "green"
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
				label: "Years in Business",
				value: organization["createdAt"] ? Math.max(0, (/* @__PURE__ */ new Date()).getFullYear() - new Date(String(organization["createdAt"])).getFullYear()) : 0,
				icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CalendarClock, { className: "h-5 w-5" }),
				tone: "orange"
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "grid gap-4 lg:grid-cols-2",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BankAccounts, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TaxGST, {}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Branding, {})
			]
		})
	] });
}
function BankAccounts() {
	const queryClient = useQueryClient();
	const banksQuery = useQuery({
		queryKey: ["organization", "bank-accounts"],
		queryFn: () => api.get("/organizations/current/bank-accounts")
	});
	const banks = banksQuery.data ?? [];
	const remove = async (bank) => {
		try {
			await api.delete(`/organizations/current/bank-accounts/${bank.id}`);
			await queryClient.invalidateQueries({ queryKey: ["organization", "bank-accounts"] });
			toast.success(`${bank.name} account removed`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Bank Accounts",
		actions: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AddBankDialog, { onAdd: async (b) => {
			try {
				await api.post("/organizations/current/bank-accounts", b);
				await queryClient.invalidateQueries({ queryKey: ["organization", "bank-accounts"] });
				toast.success("Bank account added");
				return true;
			} catch (error) {
				toast.error(errorMessage(error));
				return false;
			}
		} }),
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2",
			children: [
				banksQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-4 text-center text-sm text-muted-foreground",
					children: "Loading saved bank accounts…"
				}),
				banksQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
					role: "alert",
					className: "py-4 text-center text-sm text-destructive",
					children: ["Could not load bank accounts: ", errorMessage(banksQuery.error)]
				}),
				banks.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-success-soft text-success",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Landmark, { className: "h-5 w-5" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-foreground",
									children: b.name
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										"A/C ",
										b.accountNumber,
										" · IFSC ",
										b.ifsc
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-muted-foreground",
									children: b.branch
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
							title: "Remove account",
							onClick: () => void remove(b),
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
						})
					]
				}, b.id)),
				banks.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "py-6 text-center text-sm text-muted-foreground",
					children: "No bank accounts added."
				})
			]
		})
	});
}
function AddBankDialog({ onAdd }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [name, setName] = (0, import_react.useState)("");
	const [acc, setAcc] = (0, import_react.useState)("");
	const [ifsc, setIfsc] = (0, import_react.useState)("");
	const [branch, setBranch] = (0, import_react.useState)("");
	const [saving, setSaving] = (0, import_react.useState)(false);
	const reset = () => {
		setName("");
		setAcc("");
		setIfsc("");
		setBranch("");
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Add Bank"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-lg",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Add Bank Account" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-3 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Bank Name"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: ic,
								value: name,
								onChange: (e) => setName(e.target.value),
								placeholder: "Bank Name"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Account Number"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: ic,
								value: acc,
								onChange: (e) => setAcc(e.target.value),
								placeholder: "Account Number"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "IFSC Code"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: ic,
								value: ifsc,
								onChange: (e) => setIfsc(e.target.value),
								placeholder: "IFSC Code"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "mb-1 block text-xs font-medium text-muted-foreground",
								children: "Branch"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: ic,
								value: branch,
								onChange: (e) => setBranch(e.target.value),
								placeholder: "Branch"
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2 pt-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setOpen(false),
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						disabled: saving || !name || !acc,
						onClick: async () => {
							setSaving(true);
							try {
								if (!await onAdd({
									name,
									accountNumber: acc,
									ifsc,
									branch
								})) return;
								reset();
								setOpen(false);
							} finally {
								setSaving(false);
							}
						},
						children: saving ? "Saving…" : "Save"
					})]
				})
			]
		})]
	});
}
function TaxGST() {
	const organizationQuery = useCurrentOrganization();
	const updateOrganization = useUpdateOrganization();
	const settings = organizationQuery.data?.["settings"] && typeof organizationQuery.data["settings"] === "object" ? organizationQuery.data["settings"] : {};
	const tax = settings["tax"] && typeof settings["tax"] === "object" ? settings["tax"] : {};
	const [mode, setMode] = (0, import_react.useState)(String(tax["mode"] ?? "CGST + SGST"));
	const [placeOfSupply, setPlaceOfSupply] = (0, import_react.useState)(String(tax["placeOfSupply"] ?? ""));
	const [hsn, setHsn] = (0, import_react.useState)(String(tax["hsn"] ?? ""));
	(0, import_react.useEffect)(() => {
		setMode(String(tax["mode"] ?? "CGST + SGST"));
		setPlaceOfSupply(String(tax["placeOfSupply"] ?? ""));
		setHsn(String(tax["hsn"] ?? ""));
	}, [
		tax["mode"],
		tax["placeOfSupply"],
		tax["hsn"]
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Tax & GST Summary",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-between border-b py-2 text-sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-muted-foreground",
						children: "GSTIN"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-medium",
						children: String(organizationQuery.data?.["gstin"] ?? "—")
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Default Tax Mode"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
						className: ic,
						value: mode,
						onChange: (e) => setMode(e.target.value),
						children: ["CGST + SGST", "IGST"].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: o }, o))
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Place of Supply"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: ic,
						value: placeOfSupply,
						onChange: (event) => setPlaceOfSupply(event.target.value),
						placeholder: "State name or GST state code"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Default HSN / SAC"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: ic,
						value: hsn,
						onChange: (event) => setHsn(event.target.value),
						placeholder: "HSN / SAC code"
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 rounded-lg bg-info-soft p-3 text-xs text-primary",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Percent, { className: "h-4 w-4" }),
						"Invoices are taxed as ",
						mode === "IGST" ? "IGST 5%" : "CGST 2.5% + SGST 2.5%",
						" by default."
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					className: "w-full",
					disabled: updateOrganization.isPending,
					onClick: () => updateOrganization.mutate({ settings: { tax: {
						mode,
						placeOfSupply,
						hsn
					} } }, {
						onSuccess: () => toast.success("Tax & GST settings saved to the workspace"),
						onError: (error) => toast.error(errorMessage(error))
					}),
					children: "Save"
				})
			]
		})
	});
}
function Branding() {
	const organizationQuery = useCurrentOrganization();
	const updateOrganization = useUpdateOrganization();
	const orgSettings = organizationQuery.data?.["settings"] && typeof organizationQuery.data["settings"] === "object" ? organizationQuery.data["settings"] : {};
	const branding = orgSettings["branding"] && typeof orgSettings["branding"] === "object" ? orgSettings["branding"] : {};
	const [terms, setTerms] = (0, import_react.useState)(String(branding["terms"] ?? ""));
	const [signature, setSignature] = (0, import_react.useState)(String(branding["emailSignature"] ?? ""));
	const logoUrl = String(organizationQuery.data?.["logoUrl"] ?? "");
	(0, import_react.useEffect)(() => {
		setTerms(String(branding["terms"] ?? ""));
		setSignature(String(branding["emailSignature"] ?? ""));
	}, [branding["terms"], branding["emailSignature"]]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
		title: "Branding",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-3",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3 rounded-[14px] border border-border/70 bg-muted/25 p-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-brand text-white",
							children: logoUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
								className: "h-full w-full object-contain",
								src: logoUrl,
								alt: "Company logo"
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image, { className: "h-6 w-6" })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm font-medium text-foreground",
								children: "Company Logo"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-muted-foreground",
								children: "PNG or SVG, recommended 256 × 256px"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								const logoUrl = window.prompt("Enter a secure HTTPS logo URL");
								if (!logoUrl) return;
								if (!/^https:\/\//i.test(logoUrl)) {
									toast.error("Logo URL must use HTTPS");
									return;
								}
								updateOrganization.mutate({ logoUrl }, {
									onSuccess: () => toast.success("Company logo URL saved"),
									onError: (error) => toast.error(errorMessage(error))
								});
							},
							children: "Change Logo"
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Email Signature"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
						value: signature,
						onChange: (event) => setSignature(event.target.value)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
					className: "block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "mb-1 block text-xs font-medium text-muted-foreground",
						children: "Invoice / Voucher Footer Terms"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
						rows: 3,
						className: "w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]",
						value: terms,
						onChange: (e) => setTerms(e.target.value)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					className: "w-full",
					disabled: updateOrganization.isPending,
					onClick: () => updateOrganization.mutate({ settings: { branding: {
						...branding,
						terms,
						emailSignature: signature
					} } }, {
						onSuccess: () => toast.success("Branding settings saved to the workspace"),
						onError: (error) => toast.error(errorMessage(error))
					}),
					children: "Save"
				})
			]
		})
	});
}
//#endregion
export { AboutCompany as component };
