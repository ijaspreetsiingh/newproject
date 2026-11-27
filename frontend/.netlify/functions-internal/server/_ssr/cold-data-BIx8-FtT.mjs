import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient } from "../_libs/tanstack__react-query.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { D as useCreateTask, F as useDeleteRecord, Lt as useUpdateRecord, S as useCreateDialerCampaign, T as useCreateRecord, jt as useUpdateDialerCampaign, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { Q as RotateCcw, T as Trash2, Tn as Columns3, gt as PhoneCall, h as UserPlus, un as Funnel, v as Upload, vt as Pencil } from "../_libs/lucide-react.mjs";
import { P as StatusPill, R as Toolbar, S as Pill, _ as FormDrawer, c as DropdownMenuContent, f as DropdownMenuTrigger, j as SrNo, n as Card, o as DropdownMenu, r as DataTable, s as DropdownMenuCheckboxItem, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as AlertDialogDescription, c as AlertDialogTitle, i as AlertDialogContent, l as AlertDialogTrigger, n as AlertDialogAction, o as AlertDialogFooter, r as AlertDialogCancel, s as AlertDialogHeader, t as AlertDialog } from "./alert-dialog-CpdG1u9Y.mjs";
import { r as extraString, s as numericId } from "./adapters-DrmNjlR3.mjs";
import { i as SOURCES } from "./crm-data-DHnPecvX.mjs";
import { t as useStaffOptions } from "./staff-Dwbpi-Am.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/cold-data-BIx8-FtT.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
function recordToCold(record) {
	const status = record.status === "Contacted" ? "Called" : record.status === "Converted" ? "Interested" : record.status;
	return {
		id: numericId(record.id),
		recordId: record.id,
		name: record.name,
		phone: record.phone,
		source: record.source || "Manual Upload",
		assigned: record.owner || "Unassigned",
		status,
		notes: record.notes || extraString(record, "notes", "—")
	};
}
function Confirm({ trigger, title, description, action, destructive, onConfirm }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialog, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTrigger, {
		asChild: true,
		children: trigger
	}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTitle, { children: title }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogDescription, { children: description })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogCancel, { children: "Cancel" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogAction, {
		onClick: onConfirm,
		className: destructive ? "bg-destructive text-destructive-foreground hover:bg-destructive/90" : "",
		children: action
	})] })] })] });
}
function Dialpad({ onCall }) {
	const [open, setOpen] = (0, import_react.useState)(false);
	const [num, setNum] = (0, import_react.useState)("");
	const keys = [
		"1",
		"2",
		"3",
		"4",
		"5",
		"6",
		"7",
		"8",
		"9",
		"*",
		"0",
		"#"
	];
	const dial = () => {
		if (!num.trim()) {
			toast.error("Enter a number to dial");
			return;
		}
		onCall(num.trim());
		setNum("");
		setOpen(false);
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
		open,
		onOpenChange: setOpen,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
			asChild: true,
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-4 w-4" }), "Dialpad"]
			})
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
			className: "sm:max-w-sm",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Dialpad" }) }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					value: num,
					onChange: (e) => setNum(e.target.value),
					placeholder: "+91 98765 43210",
					className: "h-10 w-full rounded-[10px] border border-input bg-card px-3 text-center text-lg tracking-wider outline-none focus:ring-2 focus:ring-ring/30"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "grid grid-cols-3 gap-2",
					children: keys.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setNum((v) => v + k),
						children: k
					}, k))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						variant: "outline",
						onClick: () => setNum((v) => v.slice(0, -1)),
						children: "Backspace"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
						onClick: dial,
						children: "Call"
					})]
				})
			]
		})]
	});
}
function ColdData() {
	const staffOptions = useStaffOptions();
	const coldQuery = useModuleRecords("cold-data", { pageSize: 500 });
	const updateCold = useUpdateRecord("cold-data");
	const deleteCold = useDeleteRecord("cold-data");
	const createLead = useCreateRecord("leads");
	const createCustomer = useCreateRecord("customers");
	const createTask = useCreateTask();
	const queryClient = useQueryClient();
	const createDialer = useCreateDialerCampaign();
	const updateDialer = useUpdateDialerCampaign();
	const [cols, setCols] = (0, import_react.useState)({});
	const [dialLog, setDialLog] = (0, import_react.useState)([]);
	const rows = (coldQuery.data?.items ?? []).map(recordToCold);
	const convert = async (row) => {
		if (!row.recordId) return;
		try {
			const lead = await createLead.mutateAsync({
				name: row.name,
				phone: row.phone,
				source: row.source,
				owner: row.assigned,
				notes: row.notes,
				status: "New"
			});
			await updateCold.mutateAsync({
				id: row.recordId,
				input: { status: "Converted" }
			});
			await createCustomer.mutateAsync({
				name: row.name,
				phone: row.phone,
				source: row.source,
				status: "Prospect",
				notes: `Auto-converted from Cold Data ${row.recordId}`,
				extra: {
					leadReference: lead.reference ?? String(lead.id),
					coldRecordId: row.recordId
				}
			});
			const tomorrow = /* @__PURE__ */ new Date();
			tomorrow.setDate(tomorrow.getDate() + 1);
			tomorrow.setHours(10, 0, 0, 0);
			await createTask.mutateAsync({
				title: `Follow up with ${row.name}`,
				date: tomorrow.toISOString(),
				type: "followup",
				priority: "Normal",
				owner: row.assigned ?? "Unassigned",
				contactPhone: row.phone,
				notes: `Auto-created from Cold Data conversion ${row.recordId}`,
				relatedModule: "leads",
				relatedRecordId: lead.id
			});
			queryClient.invalidateQueries({ queryKey: ["workspace", "leads"] });
			queryClient.invalidateQueries({ queryKey: ["workspace", "customers"] });
			queryClient.invalidateQueries({ queryKey: ["tasks"] });
			toast.success(`${row.name} converted to CRM Lead · Contact created · Follow-up scheduled`);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Could not convert cold contact");
		}
	};
	const all = [
		{
			key: "sr",
			label: "Sr No",
			render: SrNo
		},
		{
			key: "name",
			label: "Name",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "font-medium",
				children: c.name
			})
		},
		{
			key: "contact",
			label: "Contact",
			render: (c) => c.phone
		},
		{
			key: "source",
			label: "Source",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: c.source
			})
		},
		{
			key: "assigned",
			label: "Assigned To",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "violet",
				children: c.assigned
			})
		},
		{
			key: "status",
			label: "Status",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(StatusPill, { v: c.status })
		},
		{
			key: "notes",
			label: "Notes",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "text-xs text-muted-foreground",
				children: c.notes
			})
		},
		{
			key: "act",
			label: "Actions",
			render: (c) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex gap-1",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Confirm, {
						title: "Convert to CRM Lead",
						description: `Move ${c.name} (${c.phone}) into your CRM leads pipeline?`,
						action: "Convert",
						onConfirm: () => {
							convert(c);
						},
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							title: "Convert to CRM Lead",
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(UserPlus, { className: "h-3.5 w-3.5" })
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
						title: `Edit Cold Lead — ${c.name}`,
						submit: "Save Cold Lead",
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							title: "Edit",
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pencil, { className: "h-3.5 w-3.5" })
						}),
						sections: [{
							title: "Cold Lead",
							fields: [
								{
									label: "Name",
									value: c.name
								},
								{
									label: "Phone",
									value: c.phone
								},
								{
									label: "Source",
									type: "select",
									options: SOURCES,
									value: c.source
								},
								{
									label: "Assigned To",
									type: "select",
									options: staffOptions,
									value: c.assigned
								},
								{
									label: "Status",
									type: "select",
									options: [
										"Not Called",
										"Called",
										"No Answer",
										"Interested"
									],
									value: c.status
								},
								{
									label: "Notes",
									type: "textarea",
									value: c.notes
								}
							]
						}],
						onSubmit: (values) => {
							if (!c.recordId) return;
							updateCold.mutate({
								id: c.recordId,
								input: {
									name: values["Name"] ?? c.name,
									phone: values["Phone"] ?? c.phone,
									source: values["Source"] ?? c.source,
									owner: values["Assigned To"] ?? c.assigned,
									status: values["Status"] ?? c.status,
									notes: values["Notes"] ?? c.notes
								}
							}, {
								onSuccess: () => toast.success("Cold contact updated"),
								onError: (e) => toast.error(e instanceof Error ? e.message : "Could not update cold contact")
							});
						}
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Confirm, {
						title: "Delete Cold Lead",
						description: `This will permanently remove ${c.name} from cold data. Continue?`,
						action: "Delete",
						destructive: true,
						onConfirm: () => c.recordId && deleteCold.mutate(c.recordId, {
							onSuccess: () => toast.success(`${c.name} removed from cold data`),
							onError: (e) => toast.error(e instanceof Error ? e.message : "Could not delete cold contact")
						}),
						trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							title: "Delete",
							className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-muted-foreground hover:bg-accent hover:text-accent-foreground",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
						})
					})
				]
			})
		}
	];
	const shown = all.filter((c) => cols[c.key] !== false);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Cold Data",
			subtitle: "Dial, convert or edit your cold contact list."
		}),
		coldQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading cold contacts from the backend…"
		}),
		coldQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load cold contacts: ", coldQuery.error instanceof Error ? coldQuery.error.message : "Please try again."]
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialpad, { onCall: (n) => {
				if (typeof window !== "undefined") window.location.href = `tel:${n.replace(/[^+\d*#]/g, "")}`;
				setDialLog((l) => [`${n} — dial request opened on this device.`, ...l]);
			} }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				size: "sm",
				disabled: createDialer.isPending || updateDialer.isPending || rows.length === 0,
				onClick: () => createDialer.mutate({
					name: `Cold Data — ${(/* @__PURE__ */ new Date()).toLocaleDateString()}`,
					sourceModule: "cold-data",
					limit: Math.min(rows.length, 2e3)
				}, {
					onSuccess: (campaign) => updateDialer.mutate({
						id: campaign.id,
						input: { status: "Running" }
					}, {
						onSuccess: () => toast.success(`Dialer campaign started with ${campaign.total} cold contacts. Calls are placed from AutoDialer using your device phone app.`),
						onError: (error) => toast.error(error instanceof Error ? error.message : "Queue created but could not start campaign")
					}),
					onError: (error) => toast.error(error instanceof Error ? error.message : "Could not start cold data dialing")
				}),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PhoneCall, { className: "h-4 w-4" }),
					"Start Dialing (",
					rows.length,
					")"
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
				className: "inline-flex h-9 cursor-pointer items-center gap-2 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04] hover:bg-accent",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-4 w-4" }),
					"Bulk Upload",
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						className: "sr-only",
						type: "file",
						accept: ".csv,.xlsx,.xls",
						onChange: (event) => {
							const file = event.target.files?.[0];
							if (!file) return;
							(async () => {
								try {
									const isCsv = file.name.toLowerCase().endsWith(".csv");
									const bytes = new Uint8Array(await file.arrayBuffer());
									let binary = "";
									for (let offset = 0; offset < bytes.length; offset += 32768) binary += String.fromCharCode(...bytes.subarray(offset, offset + 32768));
									const base64 = isCsv ? void 0 : btoa(binary);
									const csv = isCsv ? new TextDecoder().decode(bytes) : void 0;
									const result = await api.post("/workspace/cold-data/import", {
										filename: file.name,
										...csv !== void 0 ? { csv } : { base64 }
									});
									await coldQuery.refetch();
									toast.success(`${result.created} contacts imported${result.skipped ? `, ${result.skipped} skipped` : ""}`);
									if (result.issues.length) toast.warning(`${result.issues.length} rows need review`);
								} catch (error) {
									toast.error(error instanceof Error ? error.message : "Could not import contacts");
								} finally {
									event.target.value = "";
								}
							})();
						}
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
				asChild: true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Columns3, { className: "h-4 w-4" }), "Columns"]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent, { children: all.map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuCheckboxItem, {
				checked: cols[c.key] !== false,
				onCheckedChange: (v) => setCols({
					...cols,
					[c.key]: !!v
				}),
				children: c.label
			}, c.key)) })] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FormDrawer, {
				title: "Filters",
				submit: "Apply Filters",
				trigger: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Funnel, { className: "h-4 w-4" }), "Filters"]
				}),
				sections: [{
					title: "Filter Cold Data",
					fields: [
						{
							label: "Status",
							type: "select",
							options: [
								"All",
								"Not Called",
								"Called",
								"No Answer",
								"Interested"
							]
						},
						{
							label: "Source",
							type: "select",
							options: ["All", ...SOURCES]
						},
						{
							label: "Assigned To",
							type: "select",
							options: ["All", ...staffOptions]
						},
						{
							label: "From Date",
							type: "date"
						},
						{
							label: "To Date",
							type: "date"
						}
					]
				}]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				size: "sm",
				onClick: () => {
					setCols({});
					setDialLog([]);
					toast.success("Cold data view reset");
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-4 w-4" }), "Reset"]
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Bulk upload cold contacts, convert them to CRM leads in 1 click, or dial them directly from the built-in dialpad."
		}),
		dialLog.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, {
			title: "Cold Notes (from Dialpad)",
			className: "mb-3",
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "space-y-1",
				children: dialLog.slice(0, 5).map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-muted-foreground",
					children: n
				}, i))
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DataTable, {
			checkbox: true,
			cols: shown,
			rows,
			total: rows.length,
			label: "cold contacts"
		})
	] });
}
//#endregion
export { ColdData as component };
