import { useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { imageFileToDataUrl } from "@/lib/image-upload";

/**
 * Picks a PDF photo from the device (resized and stored as a data URL) or
 * accepts a public image link. Used for quotation covers and itinerary
 * cover/day photos.
 */
export function PdfImageField({
  value,
  onChange,
  placeholder = "https://…/photo.jpg (or upload from device)",
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const uploaded = value.startsWith("data:");

  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await imageFileToDataUrl(file);
      onChange(dataUrl);
      toast.success("Photo added — it will print in the PDF");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not read this image");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,image/bmp"
          className="sr-only"
          onChange={(event) => void pick(event.target.files?.[0])}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <ImagePlus className="h-3.5 w-3.5" />
          {busy ? "Preparing photo…" : value ? "Change photo" : "Upload from device"}
        </Button>
        {value && (
          <Button type="button" size="sm" variant="ghost" onClick={() => onChange("")}>
            <X className="h-3.5 w-3.5" />
            Remove
          </Button>
        )}
        {uploaded && <span className="text-[11px] text-success">Photo uploaded from device</span>}
      </div>
      {value && (
        <img
          src={value}
          alt=""
          className="h-16 w-28 rounded-md border border-border object-cover"
        />
      )}
      <input
        className="h-9 w-full rounded-[10px] border border-input bg-card px-3 text-sm text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3.5px] focus:ring-primary/15 dark:bg-white/[0.04]"
        value={uploaded ? "" : value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={uploaded ? "Uploaded from device — paste a link to replace it" : placeholder}
      />
    </div>
  );
}
