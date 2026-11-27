import { o as __toESM } from "../_runtime.mjs";
import { u as require_react } from "../_libs/@floating-ui/react-dom+[...].mjs";
import { F as require_jsx_runtime } from "../_libs/@radix-ui/react-alert-dialog+[...].mjs";
import { t as Button } from "./button-Bm7bGGE8.mjs";
import { a as api } from "./client-DkmsE4TM.mjs";
import { i as useQueryClient, n as useQuery } from "../_libs/tanstack__react-query.mjs";
import { n as errorMessage } from "./auth-G-xMkuFr.mjs";
import { n as toast } from "../_libs/sonner.mjs";
import { F as useDeleteRecord, T as useCreateRecord, rt as useModuleRecords } from "./hooks-BX3CM8Hn.mjs";
import { Mt as MessageCircle, T as Trash2, _n as Eye, l as Video, ot as Plus, pn as FileText, tn as Image, v as Upload, xn as Download } from "../_libs/lucide-react.mjs";
import { R as Toolbar, S as Pill, c as DropdownMenuContent, f as DropdownMenuTrigger, l as DropdownMenuItem, n as Card, o as DropdownMenu, v as IconBtn, w as SearchBox, x as PageHeader } from "./kit-DUwfeiWe.mjs";
import { a as DialogHeader, n as DialogContent, o as DialogTitle, s as DialogTrigger, t as Dialog } from "./dialog-CwkUSQli.mjs";
import { a as AlertDialogDescription, c as AlertDialogTitle, i as AlertDialogContent, l as AlertDialogTrigger, n as AlertDialogAction, o as AlertDialogFooter, r as AlertDialogCancel, s as AlertDialogHeader, t as AlertDialog } from "./alert-dialog-CpdG1u9Y.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/assets-3v0_9uGH.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var ASSETS = [
	{
		id: 1,
		name: "Manali 5N-6D Itinerary.pdf",
		type: "PDF",
		size: "2.4 MB",
		date: "04 Nov 2026",
		tags: ["Manali", "Itinerary"]
	},
	{
		id: 2,
		name: "Goa Beach Honeymoon.pdf",
		type: "PDF",
		size: "1.8 MB",
		date: "02 Nov 2026",
		tags: ["Goa", "Honeymoon"]
	},
	{
		id: 3,
		name: "Kashmir Winter Deck.pdf",
		type: "PDF",
		size: "5.1 MB",
		date: "31 Oct 2026",
		tags: ["Kashmir", "Package"]
	},
	{
		id: 4,
		name: "Dubai Visa Checklist.pdf",
		type: "PDF",
		size: "640 KB",
		date: "29 Oct 2026",
		tags: ["Dubai", "Visa"]
	},
	{
		id: 5,
		name: "Kerala Houseboat Room.jpg",
		type: "Image",
		size: "1.2 MB",
		date: "26 Oct 2026",
		tags: ["Kerala", "Hotel"]
	},
	{
		id: 6,
		name: "Bali Villa Showcase.jpg",
		type: "Image",
		size: "2.0 MB",
		date: "24 Oct 2026",
		tags: ["Bali", "Hotel"]
	},
	{
		id: 7,
		name: "Ladakh Bike Trip Promo.mp4",
		type: "Video",
		size: "48.6 MB",
		date: "21 Oct 2026",
		tags: ["Ladakh", "Promo"]
	},
	{
		id: 8,
		name: "Thailand Tour Highlights.mp4",
		type: "Video",
		size: "36.2 MB",
		date: "18 Oct 2026",
		tags: ["Thailand", "Promo"]
	},
	{
		id: 9,
		name: "Rajasthan Heritage Circuit.pdf",
		type: "PDF",
		size: "3.3 MB",
		date: "15 Oct 2026",
		tags: ["Rajasthan", "Itinerary"]
	},
	{
		id: 10,
		name: "Andaman Scuba Package.pdf",
		type: "PDF",
		size: "2.7 MB",
		date: "12 Oct 2026",
		tags: ["Andaman", "Adventure"]
	},
	{
		id: 11,
		name: "Airport Transfer Policy.pdf",
		type: "PDF",
		size: "420 KB",
		date: "09 Oct 2026",
		tags: ["Policy", "Vouchers"]
	},
	{
		id: 12,
		name: "Shimla Toy Train.jpg",
		type: "Image",
		size: "980 KB",
		date: "06 Oct 2026",
		tags: ["Shimla", "Sightseeing"]
	}
];
var TYPE_META = {
	PDF: {
		icon: FileText,
		tone: "red"
	},
	Image: {
		icon: Image,
		tone: "blue"
	},
	Video: {
		icon: Video,
		tone: "violet"
	}
};
function Assets() {
	const queryClient = useQueryClient();
	const uploadsQuery = useQuery({
		queryKey: ["assets", "uploads"],
		queryFn: () => api.get("/uploads", { query: { moduleId: "distribution" } })
	});
	const assetRecordsQuery = useModuleRecords("distribution", {
		pageSize: 500,
		tab: "Assets Library"
	});
	const createAssetRecord = useCreateRecord("distribution");
	const deleteAssetRecord = useDeleteRecord("distribution");
	const [q, setQ] = (0, import_react.useState)("");
	const [type, setType] = (0, import_react.useState)("All");
	const [sort, setSort] = (0, import_react.useState)("Newest first");
	const [preview, setPreview] = (0, import_react.useState)(null);
	const [uploadOpen, setUploadOpen] = (0, import_react.useState)(false);
	const [selectedFile, setSelectedFile] = (0, import_react.useState)(null);
	const [assetName, setAssetName] = (0, import_react.useState)("");
	const [assetTags, setAssetTags] = (0, import_react.useState)("");
	const [fileType, setFileType] = (0, import_react.useState)("PDF");
	const [shareOnWhatsApp, setShareOnWhatsApp] = (0, import_react.useState)("No");
	const [uploading, setUploading] = (0, import_react.useState)(false);
	const recordsById = new Map((assetRecordsQuery.data?.items ?? []).map((record) => [record.id, record]));
	const persistedAssets = (uploadsQuery.data ?? []).map((upload) => {
		const record = upload.recordId ? recordsById.get(upload.recordId) : void 0;
		const type = upload.mimeType.startsWith("image/") ? "Image" : upload.mimeType.startsWith("video/") ? "Video" : "PDF";
		const tags = Array.isArray(record?.extra?.["tags"]) ? record.extra["tags"].map(String) : [];
		return {
			id: upload.id,
			backendId: upload.id,
			...upload.recordId ? { recordId: upload.recordId } : {},
			url: upload.url,
			mimeType: upload.mimeType,
			name: upload.filename,
			type,
			size: `${(upload.size / 1048576).toFixed(1)} MB`,
			date: new Date(upload.createdAt).toLocaleDateString(),
			tags
		};
	});
	const sourceAssets = uploadsQuery.isSuccess ? persistedAssets : [];
	const demoAssetsEnabled = {
		"BASE_URL": "/",
		"DEV": false,
		"MODE": "production",
		"PROD": true,
		"SSR": true,
		"TSS_DEV_SERVER": "false",
		"TSS_DEV_SSR_STYLES_BASEPATH": "/",
		"TSS_DEV_SSR_STYLES_ENABLED": "true",
		"TSS_DISABLE_CSRF_MIDDLEWARE_WARNING": "false",
		"TSS_INLINE_CSS_ENABLED": "false",
		"TSS_ROUTER_BASEPATH": "",
		"TSS_SERVER_FN_BASE": "/_serverFn/",
		"VITE_API_URL": "https://api.ci.invalid/api/v1"
	}["VITE_DEMO_SEED_DATA"] === "true";
	const allAssets = sourceAssets.length > 0 || uploadsQuery.isSuccess && !demoAssetsEnabled ? sourceAssets : demoAssetsEnabled ? ASSETS : sourceAssets;
	const uploadAsset = async () => {
		if (!selectedFile) {
			toast.error("Choose a file to upload");
			return;
		}
		if (selectedFile.size > 104857600) {
			toast.error("The file must be 100 MB or smaller");
			return;
		}
		const name = assetName.trim() || selectedFile.name;
		setUploading(true);
		let recordId;
		try {
			const record = await createAssetRecord.mutateAsync({
				name,
				tab: "Assets Library",
				status: "Active",
				notes: "",
				extra: {
					tags: assetTags.split(",").map((tag) => tag.trim()).filter(Boolean),
					type: fileType,
					originalFilename: selectedFile.name
				}
			});
			recordId = record.id;
			const formData = new FormData();
			formData.append("file", selectedFile);
			formData.append("moduleId", "distribution");
			formData.append("recordId", record.id);
			await api.upload("/uploads", formData);
			await Promise.all([queryClient.invalidateQueries({ queryKey: ["assets", "uploads"] }), queryClient.invalidateQueries({ queryKey: ["workspace", "distribution"] })]);
			setUploadOpen(false);
			setSelectedFile(null);
			setAssetName("");
			setAssetTags("");
			toast.success(`Uploaded ${name} to the shared assets library`);
			if (shareOnWhatsApp === "Yes — with link") window.location.assign("/whatsapp/chats");
			setShareOnWhatsApp("No");
		} catch (error) {
			if (recordId) try {
				await deleteAssetRecord.mutateAsync(recordId);
			} catch {}
			toast.error(errorMessage(error));
		} finally {
			setUploading(false);
		}
	};
	const deleteAsset = async (asset) => {
		if (!asset.backendId) {
			toast.error("Demo assets cannot be deleted from the workspace");
			return;
		}
		try {
			await api.delete(`/uploads/${asset.backendId}`);
			if (asset.recordId) await deleteAssetRecord.mutateAsync(asset.recordId);
			await queryClient.invalidateQueries({ queryKey: ["assets", "uploads"] });
			await queryClient.invalidateQueries({ queryKey: ["workspace", "distribution"] });
			toast.success(`${asset.name} deleted from the shared library`);
		} catch (error) {
			toast.error(errorMessage(error));
		}
	};
	const rows = allAssets.filter((a) => (type === "All" || a.type === type) && (a.name + a.tags.join(" ")).toLowerCase().includes(q.toLowerCase())).sort((a, b) => sort === "Name (A–Z)" ? a.name.localeCompare(b.name) : sort === "Largest first" ? parseFloat(b.size) - parseFloat(a.size) : new Date(b.date).getTime() - new Date(a.date).getTime());
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PageHeader, {
			title: "Assets Library",
			subtitle: "Pre-built itineraries & travel documents — ready to share with clients"
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Toolbar, { children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Dialog, {
				open: uploadOpen,
				onOpenChange: setUploadOpen,
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTrigger, {
					asChild: true,
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
						size: "sm",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Plus, { className: "h-4 w-4" }), "Upload Asset"]
					})
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DialogContent, {
					className: "sm:max-w-lg",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: "Upload Asset" }) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "Asset Name"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: assetName,
									onChange: (event) => setAssetName(event.target.value),
									placeholder: "e.g. Manali 5N-6D Itinerary.pdf"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "File Type"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: fileType,
									onChange: (event) => setFileType(event.target.value),
									children: [
										"PDF",
										"Image",
										"Video"
									].map((value) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: value }, value))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "mb-1 block text-xs font-medium text-muted-foreground",
									children: "Tags (comma separated)"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
									value: assetTags,
									onChange: (event) => setAssetTags(event.target.value),
									placeholder: "Destination, Category"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "block",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mb-1 block text-xs font-medium text-muted-foreground",
										children: "Share on WhatsApp"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										className: "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
										value: shareOnWhatsApp,
										onChange: (event) => setShareOnWhatsApp(event.target.value),
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "No" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { children: "Yes — with link" })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mt-1 block text-xs text-muted-foreground",
										children: "WhatsApp sharing will open after upload so you can choose the recipient."
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
								className: "grid cursor-pointer place-items-center rounded-xl border-2 border-dashed bg-gradient-to-br from-accent to-transparent py-8 text-center transition-colors hover:border-primary",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Upload, { className: "h-5 w-5 text-primary" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "mt-2 text-sm font-medium",
										children: selectedFile?.name ?? "Drag & drop files here or browse"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-muted-foreground",
										children: "PDF, JPG, PNG or MP4 up to 100 MB"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										className: "sr-only",
										type: "file",
										accept: ".pdf,.jpg,.jpeg,.png,.webp,.gif,.mp4",
										onChange: (event) => {
											const file = event.target.files?.[0] ?? null;
											setSelectedFile(file);
											if (file && !assetName) setAssetName(file.name);
											if (file?.type.startsWith("image/")) setFileType("Image");
											else if (file?.type.startsWith("video/")) setFileType("Video");
											else setFileType("PDF");
										}
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex justify-end gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									variant: "outline",
									onClick: () => setUploadOpen(false),
									children: "Cancel"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Button, {
									disabled: uploading,
									onClick: () => void uploadAsset(),
									children: uploading ? "Uploading…" : "Upload"
								})]
							})
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
				value: type,
				onChange: (e) => setType(e.target.value),
				className: "h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]",
				children: [
					"All",
					"PDF",
					"Image",
					"Video"
				].map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
					value: o,
					children: o === "All" ? "All File Types" : o
				}, o))
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(DropdownMenu, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuTrigger, {
				asChild: true,
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
					variant: "outline",
					size: "sm",
					children: ["Sort by: ", sort]
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuContent, {
				align: "end",
				children: [
					"Newest first",
					"Name (A–Z)",
					"Largest first"
				].map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DropdownMenuItem, {
					onClick: () => {
						setSort(s);
						toast(`Sorted by ${s}`);
					},
					children: s
				}, s))
			})] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(SearchBox, {
				placeholder: "Search assets by name or tag...",
				value: q,
				onChange: setQ
			})
		] }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-xs text-muted-foreground",
			children: "Pre-built itineraries and travel documents are stored here and can be shared with clients directly on WhatsApp."
		}),
		uploadsQuery.isLoading && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "mb-3 text-sm text-muted-foreground",
			children: "Loading files from your workspace…"
		}),
		uploadsQuery.isError && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
			role: "alert",
			className: "mb-3 text-sm text-destructive",
			children: ["Could not load workspace assets: ", errorMessage(uploadsQuery.error)]
		}),
		rows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Card, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
			className: "py-10 text-center text-sm text-muted-foreground",
			children: "No assets match your filters."
		}) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
			children: rows.map((a) => {
				const meta2 = TYPE_META[a.type];
				const Icon = meta2.icon;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col rounded-[20px] border border-border/70 bg-card p-4 shadow-card",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-start gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-muted",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "h-5 w-5 text-primary" })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 flex-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "truncate text-sm font-semibold",
									title: a.name,
									children: a.name
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-xs text-muted-foreground",
									children: [
										a.size,
										" · ",
										a.date
									]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-3 flex flex-wrap gap-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: meta2.tone,
								children: a.type
							}), a.tags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
								tone: "gray",
								children: t
							}, t))]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mt-4 flex items-center gap-1 border-t pt-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
									size: "sm",
									variant: "outline",
									className: "flex-1",
									onClick: () => setPreview(a),
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Eye, { className: "h-3.5 w-3.5" }), "Preview"]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
									title: `Open WhatsApp chats to share ${a.name}`,
									onClick: () => {
										window.location.assign("/whatsapp/chats");
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-3.5 w-3.5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IconBtn, {
									title: `Downloading ${a.name}`,
									disabled: !a.backendId,
									onClick: () => {
										if (a.backendId) api.download(`/uploads/${a.backendId}`, a.name).catch((error) => toast.error(errorMessage(error)));
									},
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-3.5 w-3.5" })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialog, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTrigger, {
									asChild: true,
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										title: "Delete",
										className: "grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-destructive hover:bg-danger-soft",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" })
									})
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogContent, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogHeader, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogTitle, { children: "Delete asset?" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogDescription, { children: [
									"“",
									a.name,
									"” will be permanently removed from the shared assets library."
								] })] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(AlertDialogFooter, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogCancel, { children: "Cancel" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AlertDialogAction, {
									disabled: !a.backendId,
									onClick: () => void deleteAsset(a),
									children: "Delete"
								})] })] })] })
							]
						})
					]
				}, a.id);
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Dialog, {
			open: !!preview,
			onOpenChange: (o) => {
				if (!o) setPreview(null);
			},
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogContent, {
				className: "sm:max-w-2xl",
				children: preview && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AssetPreview, { a: preview })
			})
		})
	] });
}
function AssetPreview({ a }) {
	const Icon = TYPE_META[a.type].icon;
	const [previewUrl, setPreviewUrl] = (0, import_react.useState)("");
	(0, import_react.useEffect)(() => {
		let active = true;
		let objectUrl = "";
		if (a.backendId) api.blob(`/uploads/${a.backendId}`).then((blob) => {
			if (active) {
				objectUrl = URL.createObjectURL(blob);
				setPreviewUrl(objectUrl);
			}
		}).catch((error) => toast.error(errorMessage(error)));
		return () => {
			active = false;
			if (objectUrl) URL.revokeObjectURL(objectUrl);
		};
	}, [a.backendId]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogHeader, { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DialogTitle, { children: a.name }) }),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "grid min-h-64 place-items-center overflow-hidden rounded-xl border bg-gradient-to-br from-accent to-muted",
			children: previewUrl && a.type === "Image" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
				className: "max-h-[60vh] w-auto object-contain",
				src: previewUrl,
				alt: a.name
			}) : previewUrl && a.type === "Video" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("video", {
				className: "max-h-[60vh] w-full",
				src: previewUrl,
				controls: true
			}) : previewUrl && a.type === "PDF" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("iframe", {
				className: "h-[60vh] w-full",
				src: previewUrl,
				title: a.name
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "text-center",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Icon, { className: "mx-auto h-12 w-12 text-primary" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "mt-2 text-sm font-medium",
						children: a.backendId ? `Loading ${a.type} preview…` : "Demo preview only"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-muted-foreground",
						children: [
							a.size,
							" · uploaded ",
							a.date
						]
					})
				]
			})
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			className: "flex flex-wrap gap-1",
			children: a.tags.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Pill, {
				tone: "blue",
				children: t
			}, t))
		}),
		/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "flex justify-end gap-2",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				variant: "outline",
				disabled: !a.backendId,
				onClick: () => {
					if (a.backendId) api.download(`/uploads/${a.backendId}`, a.name).catch((error) => toast.error(errorMessage(error)));
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Download, { className: "h-4 w-4" }), "Download"]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(Button, {
				onClick: () => {
					window.location.assign("/whatsapp/chats");
				},
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MessageCircle, { className: "h-4 w-4" }), "Send on WhatsApp"]
			})]
		})
	] });
}
//#endregion
export { Assets as component };
