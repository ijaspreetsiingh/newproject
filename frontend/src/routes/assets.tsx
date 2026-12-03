import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  MessageCircle,
  Plus,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Card,
  IconBtn,
  PageHeader,
  Pill,
  SearchBox,
  Toolbar,
  meta,
} from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { useAllModuleRecords, useCreateRecord, useDeleteRecord } from "@/lib/api/hooks";
import { errorMessage } from "@/lib/api/auth";

export const Route = createFileRoute("/assets")({
  head: () =>
    meta(
      "Assets Library",
      "Store pre-built itineraries and travel documents and share them with clients on WhatsApp.",
    ),
  component: Assets,
});

type AssetType = "PDF" | "Image" | "Video";
type Asset = {
  id: number | string;
  backendId?: string;
  recordId?: string;
  url?: string;
  mimeType?: string;
  name: string;
  type: AssetType;
  size: string;
  date: string;
  tags: string[];
};

const ASSETS: Asset[] = [
  {
    id: 1,
    name: "Manali 5N-6D Itinerary.pdf",
    type: "PDF",
    size: "2.4 MB",
    date: "04 Nov 2026",
    tags: ["Manali", "Itinerary"],
  },
  {
    id: 2,
    name: "Goa Beach Honeymoon.pdf",
    type: "PDF",
    size: "1.8 MB",
    date: "02 Nov 2026",
    tags: ["Goa", "Honeymoon"],
  },
  {
    id: 3,
    name: "Kashmir Winter Deck.pdf",
    type: "PDF",
    size: "5.1 MB",
    date: "31 Oct 2026",
    tags: ["Kashmir", "Package"],
  },
  {
    id: 4,
    name: "Dubai Visa Checklist.pdf",
    type: "PDF",
    size: "640 KB",
    date: "29 Oct 2026",
    tags: ["Dubai", "Visa"],
  },
  {
    id: 5,
    name: "Kerala Houseboat Room.jpg",
    type: "Image",
    size: "1.2 MB",
    date: "26 Oct 2026",
    tags: ["Kerala", "Hotel"],
  },
  {
    id: 6,
    name: "Bali Villa Showcase.jpg",
    type: "Image",
    size: "2.0 MB",
    date: "24 Oct 2026",
    tags: ["Bali", "Hotel"],
  },
  {
    id: 7,
    name: "Ladakh Bike Trip Promo.mp4",
    type: "Video",
    size: "48.6 MB",
    date: "21 Oct 2026",
    tags: ["Ladakh", "Promo"],
  },
  {
    id: 8,
    name: "Thailand Tour Highlights.mp4",
    type: "Video",
    size: "36.2 MB",
    date: "18 Oct 2026",
    tags: ["Thailand", "Promo"],
  },
  {
    id: 9,
    name: "Rajasthan Heritage Circuit.pdf",
    type: "PDF",
    size: "3.3 MB",
    date: "15 Oct 2026",
    tags: ["Rajasthan", "Itinerary"],
  },
  {
    id: 10,
    name: "Andaman Scuba Package.pdf",
    type: "PDF",
    size: "2.7 MB",
    date: "12 Oct 2026",
    tags: ["Andaman", "Adventure"],
  },
  {
    id: 11,
    name: "Airport Transfer Policy.pdf",
    type: "PDF",
    size: "420 KB",
    date: "09 Oct 2026",
    tags: ["Policy", "Vouchers"],
  },
  {
    id: 12,
    name: "Shimla Toy Train.jpg",
    type: "Image",
    size: "980 KB",
    date: "06 Oct 2026",
    tags: ["Shimla", "Sightseeing"],
  },
];

const TYPE_META: Record<AssetType, { icon: typeof FileText; tone: "red" | "blue" | "violet" }> = {
  PDF: { icon: FileText, tone: "red" },
  Image: { icon: ImageIcon, tone: "blue" },
  Video: { icon: Video, tone: "violet" },
};

function Assets() {
  const queryClient = useQueryClient();
  const uploadsQuery = useQuery({ queryKey: ["assets", "uploads"], queryFn: () => api.get<Array<{ id: string; filename: string; mimeType: string; size: number; moduleId: string | null; recordId: string | null; createdAt: string; url: string }>>("/uploads", { query: { moduleId: "distribution" } }) });
  // The library counts and filters the whole catalogue, not the first 500 assets.
  const assetRecordsQuery = useAllModuleRecords("distribution", { tab: "Assets Library" });
  const createAssetRecord = useCreateRecord("distribution");
  const deleteAssetRecord = useDeleteRecord("distribution");
  const [q, setQ] = useState("");
  const [type, setType] = useState<"All" | AssetType>("All");
  const [sort, setSort] = useState("Newest first");
  const [preview, setPreview] = useState<Asset | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [assetName, setAssetName] = useState("");
  const [assetTags, setAssetTags] = useState("");
  const [fileType, setFileType] = useState<AssetType>("PDF");
  const [shareOnWhatsApp, setShareOnWhatsApp] = useState("No");
  const [uploading, setUploading] = useState(false);
  const recordsById = new Map((assetRecordsQuery.data?.items ?? []).map((record) => [record.id, record]));
  const persistedAssets: Asset[] = (uploadsQuery.data ?? []).map((upload) => {
    const record = upload.recordId ? recordsById.get(upload.recordId) : undefined;
    const type: AssetType = upload.mimeType.startsWith("image/") ? "Image" : upload.mimeType.startsWith("video/") ? "Video" : "PDF";
    const tags = Array.isArray(record?.extra?.["tags"]) ? (record.extra["tags"] as unknown[]).map(String) : [];
    return { id: upload.id, backendId: upload.id, ...(upload.recordId ? { recordId: upload.recordId } : {}), url: upload.url, mimeType: upload.mimeType, name: upload.filename, type, size: `${(upload.size / (1024 * 1024)).toFixed(1)} MB`, date: new Date(upload.createdAt).toLocaleDateString(), tags };
  });
  const sourceAssets = uploadsQuery.isSuccess ? persistedAssets : [];
  const demoAssetsEnabled = import.meta.env["VITE_DEMO_SEED_DATA"] === "true";
  const allAssets = sourceAssets.length > 0 || uploadsQuery.isSuccess && !demoAssetsEnabled ? sourceAssets : demoAssetsEnabled ? ASSETS : sourceAssets;
  const uploadAsset = async () => {
    if (!selectedFile) { toast.error("Choose a file to upload"); return; }
    if (selectedFile.size > 100 * 1024 * 1024) { toast.error("The file must be 100 MB or smaller"); return; }
    const name = assetName.trim() || selectedFile.name;
    setUploading(true);
    let recordId: string | undefined;
    try {
      const record = await createAssetRecord.mutateAsync({ name, tab: "Assets Library", status: "Active", notes: "", extra: { tags: assetTags.split(",").map((tag) => tag.trim()).filter(Boolean), type: fileType, originalFilename: selectedFile.name } });
      recordId = record.id;
      const formData = new FormData(); formData.append("file", selectedFile); formData.append("moduleId", "distribution"); formData.append("recordId", record.id);
      await api.upload("/uploads", formData);
      await Promise.all([queryClient.invalidateQueries({ queryKey: ["assets", "uploads"] }), queryClient.invalidateQueries({ queryKey: ["workspace", "distribution"] })]);
      setUploadOpen(false); setSelectedFile(null); setAssetName(""); setAssetTags("");
      toast.success(`Uploaded ${name} to the shared assets library`);
      if (shareOnWhatsApp === "Yes — with link") window.location.assign("/whatsapp/chats");
      setShareOnWhatsApp("No");
    } catch (error) {
      if (recordId) { try { await deleteAssetRecord.mutateAsync(recordId); } catch { /* keep the original upload error visible */ } }
      toast.error(errorMessage(error));
    } finally { setUploading(false); }
  };
  const deleteAsset = async (asset: Asset) => {
    if (!asset.backendId) { toast.error("Demo assets cannot be deleted from the workspace"); return; }
    try {
      await api.delete(`/uploads/${asset.backendId}`);
      if (asset.recordId) await deleteAssetRecord.mutateAsync(asset.recordId);
      await queryClient.invalidateQueries({ queryKey: ["assets", "uploads"] });
      await queryClient.invalidateQueries({ queryKey: ["workspace", "distribution"] });
      toast.success(`${asset.name} deleted from the shared library`);
    } catch (error) { toast.error(errorMessage(error)); }
  };

  const rows = allAssets.filter(
    (a) =>
      (type === "All" || a.type === type) &&
      (a.name + a.tags.join(" ")).toLowerCase().includes(q.toLowerCase()),
  ).sort((a, b) =>
    sort === "Name (A–Z)"
      ? a.name.localeCompare(b.name)
      : sort === "Largest first"
        ? parseFloat(b.size) - parseFloat(a.size)
        : new Date(b.date).getTime() - new Date(a.date).getTime(),
  );

  return (
    <div>
      <PageHeader
        title="Assets Library"
        subtitle="Pre-built itineraries & travel documents — ready to share with clients"
      />
      <Toolbar>
        <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4" />
              Upload Asset
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader><DialogTitle>Upload Asset</DialogTitle></DialogHeader>
            <div className="grid gap-3">
              <label className="block"><span className="mb-1 block text-xs font-medium text-muted-foreground">Asset Name</span><input className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" value={assetName} onChange={(event) => setAssetName(event.target.value)} placeholder="e.g. Manali 5N-6D Itinerary.pdf" /></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-muted-foreground">File Type</span><select className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" value={fileType} onChange={(event) => setFileType(event.target.value as AssetType)}>{["PDF", "Image", "Video"].map((value) => <option key={value}>{value}</option>)}</select></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-muted-foreground">Tags (comma separated)</span><input className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" value={assetTags} onChange={(event) => setAssetTags(event.target.value)} placeholder="Destination, Category" /></label>
              <label className="block"><span className="mb-1 block text-xs font-medium text-muted-foreground">Share on WhatsApp</span><select className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]" value={shareOnWhatsApp} onChange={(event) => setShareOnWhatsApp(event.target.value)}><option>No</option><option>Yes — with link</option></select><span className="mt-1 block text-xs text-muted-foreground">WhatsApp sharing will open after upload so you can choose the recipient.</span></label>
              <label className="grid cursor-pointer place-items-center rounded-xl border-2 border-dashed bg-gradient-to-br from-accent to-transparent py-8 text-center transition-colors hover:border-primary">
                <Upload className="h-5 w-5 text-primary" /><p className="mt-2 text-sm font-medium">{selectedFile?.name ?? "Drag & drop files here or browse"}</p><p className="text-xs text-muted-foreground">PDF, JPG, PNG or MP4 up to 100 MB</p><input className="sr-only" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.gif,.mp4" onChange={(event) => { const file = event.target.files?.[0] ?? null; setSelectedFile(file); if (file && !assetName) setAssetName(file.name); if (file?.type.startsWith("image/")) setFileType("Image"); else if (file?.type.startsWith("video/")) setFileType("Video"); else setFileType("PDF"); }} />
              </label>
              <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button><Button disabled={uploading} onClick={() => void uploadAsset()}>{uploading ? "Uploading…" : "Upload"}</Button></div>
            </div>
          </DialogContent>
        </Dialog>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "All" | AssetType)}
          className="h-9 rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]"
        >
          {["All", "PDF", "Image", "Video"].map((o) => (
            <option key={o} value={o}>
              {o === "All" ? "All File Types" : o}
            </option>
          ))}
        </select>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm">
              Sort by: {sort}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {["Newest first", "Name (A–Z)", "Largest first"].map((s) => (
              <DropdownMenuItem
                key={s}
                onClick={() => {
                  setSort(s);
                  toast(`Sorted by ${s}`);
                }}
              >
                {s}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <SearchBox placeholder="Search assets by name or tag..." value={q} onChange={setQ} />
      </Toolbar>

      <p className="mb-3 text-xs text-muted-foreground">
        Pre-built itineraries and travel documents are stored here and can be shared with clients
        directly on WhatsApp.
      </p>

      {uploadsQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading files from your workspace…</p>}
      {uploadsQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load workspace assets: {errorMessage(uploadsQuery.error)}</p>}
      {rows.length === 0 ? (
        <Card>
          <p className="py-10 text-center text-sm text-muted-foreground">
            No assets match your filters.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {rows.map((a) => {
            const meta2 = TYPE_META[a.type];
            const Icon = meta2.icon;
            return (
              <div key={a.id} className="flex flex-col rounded-[20px] border border-border/70 bg-card p-4 shadow-card">
                <div className="flex items-start gap-3">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-[12px] bg-muted">
                    <Icon className="h-5 w-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold" title={a.name}>
                      {a.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {a.size} · {a.date}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-1">
                  <Pill tone={meta2.tone}>{a.type}</Pill>
                  {a.tags.map((t) => (
                    <Pill key={t} tone="gray">
                      {t}
                    </Pill>
                  ))}
                </div>
                <div className="mt-4 flex items-center gap-1 border-t pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    onClick={() => setPreview(a)}
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Preview
                  </Button>
                  <IconBtn
                    title={`Open WhatsApp chats to share ${a.name}`}
                    onClick={() => { window.location.assign("/whatsapp/chats"); }}
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                  </IconBtn>
                  <IconBtn
                    title={`Downloading ${a.name}`}
                    disabled={!a.backendId}
                    onClick={() => { if (a.backendId) void api.download(`/uploads/${a.backendId}`, a.name).catch((error: unknown) => toast.error(errorMessage(error))); }}
                  >
                    <Download className="h-3.5 w-3.5" />
                  </IconBtn>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        title="Delete"
                        className="grid h-7 w-7 place-items-center rounded-[9px] border border-border/80 bg-card text-destructive hover:bg-danger-soft"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete asset?</AlertDialogTitle>
                        <AlertDialogDescription>
                          “{a.name}” will be permanently removed from the shared assets library.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction disabled={!a.backendId} onClick={() => void deleteAsset(a)}>
                          Delete
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Dialog
        open={!!preview}
        onOpenChange={(o) => {
          if (!o) setPreview(null);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          {preview && <AssetPreview a={preview} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function AssetPreview({ a }: { a: Asset }) {
  const Icon = TYPE_META[a.type].icon;
  const [previewUrl, setPreviewUrl] = useState("");
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    if (a.backendId) void api.blob(`/uploads/${a.backendId}`).then((blob) => { if (active) { objectUrl = URL.createObjectURL(blob); setPreviewUrl(objectUrl); } }).catch((error: unknown) => toast.error(errorMessage(error)));
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [a.backendId]);
  return (
    <>
      <DialogHeader>
        <DialogTitle>{a.name}</DialogTitle>
      </DialogHeader>
      <div className="grid min-h-64 place-items-center overflow-hidden rounded-xl border bg-gradient-to-br from-accent to-muted">
        {previewUrl && a.type === "Image" ? <img className="max-h-[60vh] w-auto object-contain" src={previewUrl} alt={a.name} /> : previewUrl && a.type === "Video" ? <video className="max-h-[60vh] w-full" src={previewUrl} controls /> : previewUrl && a.type === "PDF" ? <iframe className="h-[60vh] w-full" src={previewUrl} title={a.name} /> : <div className="text-center"><Icon className="mx-auto h-12 w-12 text-primary" /><p className="mt-2 text-sm font-medium">{a.backendId ? `Loading ${a.type} preview…` : "Demo preview only"}</p><p className="text-xs text-muted-foreground">{a.size} · uploaded {a.date}</p></div>}
      </div>
      <div className="flex flex-wrap gap-1">
        {a.tags.map((t) => (
          <Pill key={t} tone="blue">
            {t}
          </Pill>
        ))}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={!a.backendId} onClick={() => { if (a.backendId) void api.download(`/uploads/${a.backendId}`, a.name).catch((error: unknown) => toast.error(errorMessage(error))); }}>
          <Download className="h-4 w-4" />
          Download
        </Button>
        <Button onClick={() => { window.location.assign("/whatsapp/chats"); }}>
          <MessageCircle className="h-4 w-4" />
          Send on WhatsApp
        </Button>
      </div>
    </>
  );
}
