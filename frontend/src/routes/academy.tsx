import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PlayCircle, Play, Pause, Volume2, Maximize, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, PageHeader, Pill, meta } from "@/components/crm/kit";
import { useAcademyCourses, useUpdateAcademyProgress } from "@/lib/api/hooks";
import type { AcademyCourseDto } from "@/lib/api/hooks";

export const Route = createFileRoute("/academy")({
  head: () =>
    meta("Trevion Academy", "Video tutorials and product training for the Trevion Travel CRM."),
  component: Academy,
});

const CATEGORIES = ["Leads", "WhatsApp", "Bookings", "Invoices", "Settings", "Reports"];

type Video = {
  id: string;
  title: string;
  desc: string;
  duration: string;
  category: string;
  chapters: string[];
  videoUrl?: string;
  progress?: number;
};

const VIDEOS: Video[] = [
  {
    id: "v1",
    title: "Lead Capture & Auto-Assign",
    desc: "Learn how leads flow from Meta, WhatsApp and website forms into the CRM and get auto-assigned to your team.",
    duration: "06:24",
    category: "Leads",
    chapters: [
      "Overview of lead sources",
      "Setting up auto-assign rules",
      "Round-robin vs manual assignment",
      "Verifying the assignment log",
    ],
  },
  {
    id: "v2",
    title: "Lead Status & Pipeline Management",
    desc: "Configure lead statuses and move leads through your sales pipeline with confidence.",
    duration: "08:10",
    category: "Leads",
    chapters: [
      "Default statuses",
      "Custom status colours",
      "Bulk status updates",
      "Pipeline reporting",
    ],
  },
  {
    id: "v3",
    title: "WhatsApp Templates & Automation",
    desc: "Create approved template messages and trigger them automatically on status changes.",
    duration: "09:42",
    category: "WhatsApp",
    chapters: [
      "Connecting WhatsApp Business",
      "Creating a template",
      "Automation triggers",
      "Reading delivery reports",
    ],
  },
  {
    id: "v4",
    title: "WhatsApp Inbox & Quick Replies",
    desc: "Manage client conversations, use quick replies and never miss a WhatsApp enquiry.",
    duration: "05:58",
    category: "WhatsApp",
    chapters: [
      "The shared inbox",
      "Quick reply library",
      "Assigning chats",
      "Closing conversations",
    ],
  },
  {
    id: "v5",
    title: "Creating a Tour Booking",
    desc: "Convert a qualified lead into a confirmed tour booking with passengers and itinerary.",
    duration: "11:05",
    category: "Bookings",
    chapters: [
      "Booking form walkthrough",
      "Adding passengers",
      "Attaching itineraries",
      "Confirming a booking",
    ],
  },
  {
    id: "v6",
    title: "Vouchers & Travel Documents",
    desc: "Generate hotel, cab and activity vouchers from a confirmed booking in a few clicks.",
    duration: "07:16",
    category: "Bookings",
    chapters: [
      "Voucher types",
      "Generating a hotel voucher",
      "Sharing with the client",
      "Downloading as PDF",
    ],
  },
  {
    id: "v7",
    title: "Raising Invoices & Payments",
    desc: "Create GST invoices, record part payments and track outstanding balances.",
    duration: "10:30",
    category: "Invoices",
    chapters: [
      "Invoice settings",
      "Creating an invoice",
      "Recording a payment",
      "Outstanding report",
    ],
  },
  {
    id: "v8",
    title: "Quotations & Approvals",
    desc: "Build branded quotations, send for approval and convert into bookings.",
    duration: "08:47",
    category: "Invoices",
    chapters: [
      "Quotation builder",
      "Applying discounts",
      "Approval workflow",
      "Converting to booking",
    ],
  },
  {
    id: "v9",
    title: "Notification & Tone Setup",
    desc: "Configure popup, app and sound notifications with the right tone for every CRM event.",
    duration: "04:52",
    category: "Settings",
    chapters: [
      "Notification channels",
      "Choosing tones",
      "Select all behaviour",
      "Global test notification",
    ],
  },
  {
    id: "v10",
    title: "Roles, Permissions & Attendance",
    desc: "Set up role labels, working hours, week-offs and geo-fence attendance rules.",
    duration: "09:20",
    category: "Settings",
    chapters: ["Role labels", "Working hours", "Week-off days", "Geo-fence attendance"],
  },
  {
    id: "v11",
    title: "Admin Insights Dashboard",
    desc: "Read the dashboards to understand lead sources, conversion and team performance.",
    duration: "12:08",
    category: "Reports",
    chapters: ["My Insights", "Company Insights", "Source breakdown", "Call analytics"],
  },
  {
    id: "v12",
    title: "Exporting Reports",
    desc: "Export lead, booking and invoice reports to Excel and schedule recurring emails.",
    duration: "06:36",
    category: "Reports",
    chapters: [
      "Report builder",
      "Applying filters",
      "Exporting to Excel",
      "Scheduling email reports",
    ],
  },
];

const GRADIENTS: Record<string, { from: string; to: string }> = {
  Leads: { from: "#2563EB", to: "#7C3AED" },
  WhatsApp: { from: "#16A34A", to: "#059669" },
  Bookings: { from: "#F59E0B", to: "#EA580C" },
  Invoices: { from: "#0EA5E9", to: "#2563EB" },
  Settings: { from: "#64748B", to: "#334155" },
  Reports: { from: "#7C3AED", to: "#DB2777" },
};

const FALLBACK = { from: "#2563EB", to: "#1E40AF" };

function Academy() {
  const [category, setCategory] = useState("All");
  const [selected, setSelected] = useState<Video | null>(null);
  const coursesQuery = useAcademyCourses();
  const updateProgress = useUpdateAcademyProgress();
  const demoSeeds = import.meta.env["VITE_DEMO_SEED_DATA"] === "true";
  const videos: Video[] = coursesQuery.isSuccess
    ? coursesQuery.data.items.map((course: AcademyCourseDto) => ({
        id: course.id,
        title: course.title,
        desc: course.description,
        duration: course.duration,
        category: course.category,
        chapters: course.chapters,
        ...(course.videoUrl ? { videoUrl: course.videoUrl } : {}),
        progress: course.progress,
      }))
    : demoSeeds && !coursesQuery.isError
      ? VIDEOS
      : [];

  const total = videos.length;
  const done = videos.filter((video) => (video.progress ?? 0) >= 100).length;
  const pct = total ? Math.round((done / total) * 100) : 0;

  const list = videos.filter((v) => category === "All" || v.category === category);

  const markComplete = async (v: Video) => {
    if (!v.videoUrl) {
      toast.error("This course has no video uploaded yet, so it cannot be marked complete.");
      return;
    }
    try {
      await updateProgress.mutateAsync({ courseId: v.id, percent: 100 });
      toast.success(`"${v.title}" marked as completed`);
      setSelected((current) => current?.id === v.id ? { ...current, progress: 100 } : current);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save course progress");
    }
  };

  return (
    <div>
      <PageHeader
        title="Trevion Academy"
        subtitle="Learn the CRM at your own pace with short video tutorials."
      />

      {coursesQuery.isLoading && <p className="mb-3 text-sm text-muted-foreground">Loading courses and your saved progress…</p>}
      {coursesQuery.isError && <p role="alert" className="mb-3 text-sm text-destructive">Could not load academy courses: {coursesQuery.error instanceof Error ? coursesQuery.error.message : "Please try again."}</p>}

      <Card title="Your Progress" className="mb-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-3xl font-bold text-foreground">{pct}%</p>
            <p className="text-xs text-muted-foreground">Overall completion</p>
          </div>
          <div className="flex gap-6">
            <div>
              <p className="text-xl font-bold text-foreground">{done}</p>
              <p className="text-xs text-muted-foreground">Videos completed</p>
            </div>
            <div>
              <p className="text-xl font-bold text-foreground">{total}</p>
              <p className="text-xs text-muted-foreground">Total videos</p>
            </div>
          </div>
        </div>
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className="h-2 rounded-full bg-primary transition-all"
            style={{ width: `${pct}%` }}
          />
        </div>
      </Card>

      <div className="mb-4 flex flex-wrap gap-2">
        {["All", ...CATEGORIES].map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              category === c
                ? "border-primary bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((v) => {
          const g = GRADIENTS[v.category] ?? FALLBACK;
          const isDone = (v.progress ?? 0) >= 100;
          return (
            <div
              key={v.id}
              role="button"
              tabIndex={0}
              onClick={() => setSelected(v)}
              className="group cursor-pointer overflow-hidden rounded-[18px] border border-border/80 bg-card text-left shadow-card transition-shadow hover:shadow-md"
            >
              <div
                className="relative grid aspect-video w-full place-items-center"
                style={{ backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})` }}
              >
                <PlayCircle className="h-12 w-12 text-white/90 transition-transform group-hover:scale-110" />
                <span className="absolute bottom-2 right-2 rounded bg-black/50 px-1.5 py-0.5 text-[11px] font-medium text-white">
                  {v.duration}
                </span>
                {isDone && (
                  <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-black/50 px-2 py-0.5 text-[11px] font-medium text-white">
                    <CheckCircle2 className="h-3 w-3" />
                    Completed
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="line-clamp-2 text-sm font-semibold text-foreground">{v.title}</p>
                <div
                  className="mt-2 flex items-center justify-between"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Pill tone="blue">{v.category}</Pill>
                  <label className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
                    Completed
                    <Switch disabled={!v.videoUrl || updateProgress.isPending} checked={isDone} onCheckedChange={() => void markComplete(v)} />
                  </label>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {!coursesQuery.isLoading && !coursesQuery.isError && list.length === 0 && (
        <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
          No courses are available in this category yet. A company administrator can publish training courses from the Academy API.
        </div>
      )}

      {selected && (
        <PlayerModal
          video={selected}
          done={(selected.progress ?? 0) >= 100}
          onClose={() => setSelected(null)}
          onComplete={() => void markComplete(selected)}
        />
      )}
    </div>
  );
}

function PlayerModal({
  video,
  done,
  onClose,
  onComplete,
}: {
  video: Video;
  done: boolean;
  onClose: () => void;
  onComplete: () => void;
}) {
  const [chapter, setChapter] = useState(0);
  const g = GRADIENTS[video.category] ?? FALLBACK;
  return (
    <Dialog
      open
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{video.title}</DialogTitle>
        </DialogHeader>
        {video.videoUrl ? (
          <video
            key={video.videoUrl}
            src={video.videoUrl}
            controls
            playsInline
            onEnded={onComplete}
            className="aspect-video w-full rounded-lg bg-black"
            aria-label={video.title}
          />
        ) : (
          <div className="relative grid aspect-video w-full place-items-center overflow-hidden rounded-lg p-8 text-center text-white" style={{ backgroundImage: `linear-gradient(135deg, ${g.from}, ${g.to})` }}>
            <PlayCircle className="h-12 w-12" />
            <p className="mt-3 max-w-sm text-sm">Training content is not uploaded yet. Ask your company administrator to add the course video.</p>
          </div>
        )}
        <p className="text-sm text-muted-foreground">{video.desc}</p>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Chapters
          </p>
          <div className="space-y-1">
            {video.chapters.map((c, i) => (
              <button
                key={c}
                onClick={() => {
                  setChapter(i);
                  toast(video.videoUrl ? `Selected chapter: ${c}` : "A video must be uploaded before chapters can be played.");
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  chapter === i ? "border-primary bg-info-soft text-primary" : "hover:bg-accent",
                )}
              >
                <Play className="h-3.5 w-3.5 shrink-0" />
                {c}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button disabled={done || !video.videoUrl} onClick={onComplete}>
            {done ? "Completed" : "Mark as Completed"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
