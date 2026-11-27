import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { F as useDeleteRecord, Lt as useUpdateRecord, T as useCreateRecord, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { Et as MousePointerClick, J as Search, T as Trash2, Vn as ChartColumn, _n as Eye, gn as Facebook, ot as Plus, u as Users } from "../_libs/lucide-react.mjs";
import { I as TabBar, M as Stat, N as Stats, P as StatusPill, a as DescriptionList, b as NativeSelect, h as FilterBar, i as DataTablePro, n as Card, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { n as extraNumber, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { c as inr, s as demoOnly } from "./crm-data-DHnPecvX.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/facebook-ads-CWnDR5UJ.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
demoOnly([
	{
		id: 1,
		name: "Manali Winter Push",
		objective: "Lead Generation",
		status: "Active",
		budget: 15e3,
		spend: 8200,
		impressions: 45e3,
		clicks: 1200,
		leads: 85,
		ctr: 2.67,
		cpl: 96.5,
		startDate: "2026-11-01",
		endDate: "2026-11-30",
		form: "Manali Enquiry Form"
	},
	{
		id: 2,
		name: "Goa Honeymoon Blast",
		objective: "Lead Generation",
		status: "Active",
		budget: 2e4,
		spend: 12400,
		impressions: 62e3,
		clicks: 1850,
		leads: 120,
		ctr: 2.98,
		cpl: 103.3,
		startDate: "2026-11-05",
		endDate: "2026-12-05",
		form: "Goa Honeymoon Form"
	},
	{
		id: 3,
		name: "Dubai Luxury Leads",
		objective: "Conversions",
		status: "Paused",
		budget: 25e3,
		spend: 9800,
		impressions: 31e3,
		clicks: 620,
		leads: 28,
		ctr: 2,
		cpl: 350,
		startDate: "2026-10-20",
		endDate: "2026-11-20",
		form: "Dubai Package Form"
	},
	{
		id: 4,
		name: "Kashmir Winter Special",
		objective: "Awareness",
		status: "Completed",
		budget: 1e4,
		spend: 1e4,
		impressions: 88e3,
		clicks: 2400,
		leads: 65,
		ctr: 2.73,
		cpl: 153.8,
		startDate: "2026-10-01",
		endDate: "2026-10-31",
		form: "Kashmir Enquiry Form"
	},
	{
		id: 5,
		name: "Thailand Group Tour",
		objective: "Traffic",
		status: "Draft",
		budget: 18e3,
		spend: 0,
		impressions: 0,
		clicks: 0,
		leads: 0,
		ctr: 0,
		cpl: 0,
		startDate: "2026-12-01",
		endDate: "2026-12-31",
		form: "Thailand Group Form"
	}
]);
var OBJECTIVES = [
	"Lead Generation",
	"Traffic",
	"Conversions",
	"Awareness"
];
var STATUSES = [
	"Active",
	"Paused",
	"Draft",
	"Completed"
];
function emptyCampaign() {
	return {
		id: 0,
		name: "",
		objective: "Lead Generation",
		status: "Draft",
		budget: 0,
		spend: 0,
		impressions: 0,
		clicks: 0,
		leads: 0,
		ctr: 0,
		cpl: 0,
		startDate: "",
		endDate: "",
		form: ""
	};
}
function FacebookAds() {
	const [tab, setTab] = (0, import_react.useState)("Campaigns");
	const [search, setSearch] = (0, import_react.useState)("");
	const [statusFilter, setStatusFilter] = (0, import_react.useState)("All statuses");
	const campaignsQuery = useModuleRecords("campaigns", { pageSize: 500 });
	const createCampaign = useCreateRecord("campaigns");
	const updateCampaign = useUpdateRecord("campaigns");
	const deleteCampaign = useDeleteRecord("campaigns");
	const metaConfigQuery = useQuery({
		queryKey: ["integrations", "meta-ads-config"],
		queryFn: () => api.get("/integrations/meta-ads/config")
	});
	const [metaDialog, setMetaDialog] = (0, import_react.useState)(false);
	const [metaAccountId, setMetaAccountId] = (0, import_react.useState)("");
	const [metaToken, setMetaToken] = (0, import_react.useState)("");
	const [metaBusy, setMetaBusy] = (0, import_react.useState)(false);
	const rows = (campaignsQuery.data?.items ?? []).map((r) => {
		const extra = r.extra ?? {};
		const objective = String(extra["objective"] ?? "Lead Generation");
		const spend = extraNumber(r, "spend");
		const impressions = extraNumber(r, "impressions");
		const clicks = extraNumber(r, "clicks");
		const leads = extraNumber(r, "leads");
		return {
			id: numericId(r.id),
			recordId: r.id,
			name: r.name,
			objective,
			status: r.status === "Active" ? "Active" : r.status === "Paused" ? "Paused" : r.status === "Completed" ? "Completed" : "Draft",
			budget: r.amount,
			spend,
			impressions,
			clicks,
			leads,
			ctr: impressions ? Math.round(clicks / impressions * 1e4) / 100 : 0,
			cpl: leads ? Math.round(spend / leads * 100) / 100 : 0,
			startDate: String(extra["startDate"] ?? ""),
			endDate: String(extra["endDate"] ?? ""),
			form: String(extra["form"] ?? ""),
			...typeof extra["metaCampaignId"] === "string" ? { metaCampaignId: extra["metaCampaignId"] } : {}
		};
	});
	const [selected, setSelected] = (0, import_react.useState)(null);
	const [creating, setCreating] = (0, import_react.useState)(false);
	const [draft, setDraft] = (0, import_react.useState)(emptyCampaign());
	const [editing, setEditing] = (0, import_react.useState)(null);
	const filtered = rows.filter((c) => {
		if (statusFilter !== "All statuses" && c.status !== statusFilter) return false;
		if (search && !`${c.name} ${c.objective} ${c.form}`.toLowerCase().includes(search.toLowerCase())) return false;
		return true;
	});
	const stats = {
		total: rows.length,
		active: rows.filter((c) => c.status === "Active").length,
		spend: rows.reduce((s, c) => s + c.spend, 0),
		leads: rows.reduce((s, c) => s + c.leads, 0),
		impressions: rows.reduce((s, c) => s + c.impressions, 0)
	};
	const save = () => {
		if (!draft.name.trim()) {
			toast.error("Campaign name is required");
			return;
		}
		const input = {
			name: draft.name.trim(),
			status: draft.status,
			amount: draft.budget,
			detail: draft.objective,
			date: draft.startDate,
			extra: {
				objective: draft.objective,
				spend: draft.spend,
				impressions: draft.impressions,
				clicks: draft.clicks,
				leads: draft.leads,
				startDate: draft.startDate,
				endDate: draft.endDate,
				form: draft.form
			}
		};
		if (editing) {
			if (!editing.recordId) return;
			updateCampaign.mutate({
				id: editing.recordId,
				input
			}, {
				onSuccess: () => toast.success(`Campaign "${draft.name}" updated`),
				onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update campaign")
			});
		} else createCampaign.mutate(input, {
			onSuccess: () => toast.success(`Campaign "${draft.name}" created`),
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not create campaign")
		});
		setCreating(false);
		setEditing(null);
		setDraft(emptyCampaign());
		setTab("Campaigns");
	};
	const openCreate = () => {
		setEditing(null);
		setDraft(emptyCampaign());
		setCreating(true);
		setTab("Create Ad");
	};
	const openEdit = (c) => {
		setEditing(c);
		setDraft({ ...c });
		setCreating(true);
		setTab("Create Ad");
	};
	const remove = (c) => {
		if (!c.recordId) return;
		deleteCampaign.mutate(c.recordId, {
			onSuccess: () => {
				if (selected?.id === c.id) setSelected(null);
				toast.success(`Campaign "${c.name}" deleted`);
			},
			onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete campaign")
		});
	};
	const saveMetaConfig = async () => {
		if (!metaAccountId.trim()) {
			toast.error("Enter the Meta ad account ID");
			return;
		}
		setMetaBusy(true);
		try {
			await api.put("/integrations/meta-ads/config", {
				adAccountId: metaAccountId.trim(),
				...metaToken.trim() ? { accessToken: metaToken.trim() } : {}
			});
			await metaConfigQuery.refetch();
			setMetaToken("");
			toast.success("Meta Ads account connected securely");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not connect Meta Ads");
		} finally {
			setMetaBusy(false);
		}
	};
	const syncMetaCampaigns = async () => {
		setMetaBusy(true);
		try {
			const response = await api.post("/integrations/meta-ads/sync", {});
			for (const remote of response.campaigns) {
				const current = rows.find((row) => row.metaCampaignId === remote.id);
				const input = {
					name: remote.name,
					status: remote.status,
					amount: remote.budget,
					source: "Meta Ads",
					detail: remote.objective,
					date: remote.startDate,
					extra: {
						objective: remote.objective,
						spend: remote.spend,
						impressions: remote.impressions,
						clicks: remote.clicks,
						leads: remote.leads,
						startDate: remote.startDate,
						endDate: remote.endDate,
						metaCampaignId: remote.id,
						metaSyncedAt: response.syncedAt
					}
				};
				if (current?.recordId) await updateCampaign.mutateAsync({
					id: current.recordId,
					input
				});
				else await createCampaign.mutateAsync(input);
			}
			await campaignsQuery.refetch();
			toast.success(`${response.campaigns.length} Meta campaigns synced with live Insights metrics`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Meta campaign sync failed. Check token permissions and account ID.");
		} finally {
			setMetaBusy(false);
		}
	};
	const cols = [
		{
			key: "name",
			label: "Campaign",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				onClick: (e) => {
					e.stopPropagation();
					setSelected(c);
					setTab("Ad Details");
				},
				className: "font-medium text-primary hover:underline",
				children: c.name
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "text-xs text-muted-foreground",
				children: [
					c.objective,
					" · ",
					c.form
				]
			})] }),
			sortValue: (c) => c.name
		},
		{
			key: "status",
			label: "Status",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: c.status }),
			sortValue: (c) => c.status
		},
		{
			key: "budget",
			label: "Budget",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: inr(c.budget)
			}),
			sortValue: (c) => c.budget,
			align: "right"
		},
		{
			key: "spend",
			label: "Spend",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: inr(c.spend)
			}),
			sortValue: (c) => c.spend,
			align: "right"
		},
		{
			key: "impressions",
			label: "Impressions",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: c.impressions.toLocaleString("en-IN")
			}),
			sortValue: (c) => c.impressions,
			align: "right"
		},
		{
			key: "clicks",
			label: "Clicks",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: c.clicks
			}),
			sortValue: (c) => c.clicks,
			align: "right"
		},
		{
			key: "leads",
			label: "Leads",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm font-semibold",
				children: c.leads
			}),
			sortValue: (c) => c.leads,
			align: "right"
		},
		{
			key: "ctr",
			label: "CTR",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
				className: "text-sm",
				children: [c.ctr, "%"]
			}),
			sortValue: (c) => c.ctr,
			align: "right"
		},
		{
			key: "cpl",
			label: "CPL",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-sm",
				children: inr(c.cpl)
			}),
			sortValue: (c) => c.cpl,
			align: "right"
		},
		{
			key: "actions",
			label: "Actions",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => openEdit(c),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Facebook, { className: "h-3.5 w-3.5" })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
					size: "sm",
					variant: "ghost",
					onClick: () => remove(c),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
				})]
			})
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
				title: "Facebook Ads",
				subtitle: `${rows.length} campaigns · ${stats.active} active · ${stats.leads} leads · ${inr(stats.spend)} spend`,
				actions: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex gap-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => {
								setMetaAccountId(metaConfigQuery.data?.adAccountId ?? "");
								setMetaDialog(true);
							},
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Facebook, { className: "h-4 w-4" }), "Meta Account"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							variant: "outline",
							disabled: !metaConfigQuery.data?.configured || metaBusy,
							onClick: () => void syncMetaCampaigns(),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "h-4 w-4" }), metaBusy ? "Syncing…" : "Sync from Meta"]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
							size: "sm",
							onClick: openCreate,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "New Campaign"]
						})
					]
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
				open: metaDialog,
				onOpenChange: setMetaDialog,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Connect Meta Ads" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-sm text-muted-foreground",
							children: "Use a Meta access token with ads_read permission and your ad account ID. The token is write-only and stays on the backend."
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium",
							children: ["Ad account ID", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								value: metaAccountId,
								onChange: (e) => setMetaAccountId(e.target.value),
								placeholder: "act_1234567890 or 1234567890",
								className: inputCls + " mt-1"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-xs font-medium",
							children: ["Access token", /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "password",
								value: metaToken,
								onChange: (e) => setMetaToken(e.target.value),
								placeholder: metaConfigQuery.data?.hasToken ? "Saved token (leave blank to keep)" : "Meta system user or user access token",
								className: inputCls + " mt-1"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex justify-end gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								variant: "outline",
								onClick: () => setMetaDialog(false),
								children: "Close"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
								disabled: metaBusy,
								onClick: () => void saveMetaConfig(),
								children: metaBusy ? "Saving…" : "Save Meta Connection"
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-muted-foreground",
							children: "Live metrics come from Meta Marketing API Insights and require ads_read permission."
						})
					]
				})] })
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Campaigns",
					value: stats.total,
					sub: "All",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Facebook, { className: "h-5 w-5" }),
					tone: "blue"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Active",
					value: stats.active,
					sub: "Running",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Facebook, { className: "h-5 w-5" }),
					tone: "green"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Total Spend",
					value: inr(stats.spend),
					sub: "This month",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "h-5 w-5" }),
					tone: "violet"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
					label: "Leads Generated",
					value: stats.leads,
					sub: "From ads",
					icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
					tone: "orange"
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TabBar, {
				tabs: [
					"Campaigns",
					"Create Ad",
					"Ad Details"
				],
				value: tab,
				onChange: (v) => setTab(v)
			}),
			campaignsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Loading campaign data…"
			}) }),
			campaignsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-destructive",
				children: campaignsQuery.error instanceof Error ? campaignsQuery.error.message : "Could not load campaigns."
			}) }),
			tab === "Campaigns" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FilterBar, {
				right: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
					value: statusFilter,
					onChange: setStatusFilter,
					options: ["All statuses", ...STATUSES],
					placeholder: "Status"
				}),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
					placeholder: "Search campaigns…",
					value: search,
					onChange: setSearch
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTablePro, {
				cols,
				rows: filtered,
				getRowId: (c) => c.id,
				onRowClick: (c) => {
					setSelected(c);
					setTab("Ad Details");
				},
				label: "campaigns",
				total: filtered.length,
				empty: "No campaigns found."
			})] }),
			tab === "Create Ad" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
				title: editing ? `Edit Campaign — ${editing.name}` : "Create Facebook Ad Campaign",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid gap-4 sm:grid-cols-2",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Campaign Name *",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.name,
								onChange: (e) => setDraft({
									...draft,
									name: e.target.value
								}),
								placeholder: "Manali Winter Push"
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Objective",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(NativeSelect, {
								value: draft.objective,
								onChange: (v) => setDraft({
									...draft,
									objective: v
								}),
								options: OBJECTIVES
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Budget (₹)",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								className: inputCls,
								value: draft.budget,
								onChange: (e) => setDraft({
									...draft,
									budget: Number(e.target.value)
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
								options: STATUSES
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Start Date",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								className: inputCls,
								value: draft.startDate,
								onChange: (e) => setDraft({
									...draft,
									startDate: e.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "End Date",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "date",
								className: inputCls,
								value: draft.endDate,
								onChange: (e) => setDraft({
									...draft,
									endDate: e.target.value
								})
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Lead Form",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								className: inputCls,
								value: draft.form,
								onChange: (e) => setDraft({
									...draft,
									form: e.target.value
								}),
								placeholder: "Manali Enquiry Form"
							})
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "mt-4 flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => {
							setCreating(false);
							setEditing(null);
							setDraft(emptyCampaign());
							setTab("Campaigns");
						},
						children: "Cancel"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: save,
						children: editing ? "Save Changes" : "Create Campaign"
					})]
				})]
			}),
			tab === "Ad Details" && selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid gap-5 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Card, {
					title: "Campaign Details",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DescriptionList, {
						items: [
							{
								label: "Name",
								value: selected.name
							},
							{
								label: "Objective",
								value: selected.objective
							},
							{
								label: "Status",
								value: selected.status
							},
							{
								label: "Budget",
								value: inr(selected.budget)
							},
							{
								label: "Spend",
								value: inr(selected.spend)
							},
							{
								label: "Start Date",
								value: selected.startDate
							},
							{
								label: "End Date",
								value: selected.endDate
							},
							{
								label: "Lead Form",
								value: selected.form
							}
						],
						cols: 2
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "mt-3 flex gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => openEdit(selected),
							children: "Edit"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
							size: "sm",
							variant: "outline",
							onClick: () => remove(selected),
							children: "Delete"
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
					title: "Performance Metrics",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Stats, {
						cols: 2,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Impressions",
								value: selected.impressions.toLocaleString("en-IN"),
								sub: "Total views",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-5 w-5" }),
								tone: "blue"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Clicks",
								value: selected.clicks,
								sub: "Link clicks",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MousePointerClick, { className: "h-5 w-5" }),
								tone: "green"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "Leads",
								value: selected.leads,
								sub: "Form submissions",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Users, { className: "h-5 w-5" }),
								tone: "violet"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Stat, {
								label: "CTR",
								value: `${selected.ctr}%`,
								sub: "Click-through rate",
								icon: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChartColumn, { className: "h-5 w-5" }),
								tone: "orange"
							})
						]
					})
				})]
			}),
			tab === "Ad Details" && !selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-sm text-muted-foreground",
				children: "Select a campaign to view details."
			}) })
		]
	});
}
var inputCls = "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]";
function Field({ label, children }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
			className: "text-xs font-medium text-muted-foreground",
			children: label
		}), children]
	});
}
//#endregion
export { FacebookAds as component };
