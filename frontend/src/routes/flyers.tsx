import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Download, FolderPlus, Loader2, Palette, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, Empty, PageHeader, Skeleton, meta } from "@/components/crm/kit";
import { api } from "@/lib/api/client";
import { useFlyerTemplates, useSaveFlyer, useShareFlyer } from "@/lib/api/hooks";
import { errorMessage } from "@/lib/api/auth";
import { cn } from "@/lib/utils";
import type { FlyerInputDto } from "@/lib/api/types";

export const Route = createFileRoute("/flyers")({
  head: () =>
    meta(
      "Flyer Studio",
      "Turn a trip into a branded poster — pick a design, fill the offer, and download it or send it to a customer on WhatsApp.",
    ),
  component: FlyerStudio,
});

const inp =
  "h-9 w-full rounded-[10px] border border-input bg-card px-3 text-[13px] text-foreground outline-none transition-shadow placeholder:text-muted-foreground focus:border-primary focus:ring-[3px] focus:ring-primary/15 dark:bg-white/[0.04]";

const CURRENCIES = ["INR", "USD", "EUR", "GBP", "AED", "SGD", "THB", "JPY"];

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "promo"
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <span className="mb-1 block text-[11.5px] font-medium text-muted-foreground">{children}</span>;
}

function FlyerStudio() {
  const templatesQuery = useFlyerTemplates();
  const save = useSaveFlyer();
  const share = useShareFlyer();
  const templates = templatesQuery.data?.templates ?? [];

  const [template, setTemplate] = useState("");
  const [headline, setHeadline] = useState("");
  const [subheadline, setSubheadline] = useState("");
  const [destination, setDestination] = useState("");
  const [nights, setNights] = useState("");
  const [price, setPrice] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [priceNote, setPriceNote] = useState("");
  const [highlights, setHighlights] = useState("");
  const [validTill, setValidTill] = useState("");
  const [offerNote, setOfferNote] = useState("");
  const [ctaText, setCtaText] = useState("Book now");
  const [phone, setPhone] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [website, setWebsite] = useState("");
  const [useBrand, setUseBrand] = useState(true);
  const [accent, setAccent] = useState("#1f4d44");

  const [to, setTo] = useState("");
  const [caption, setCaption] = useState("");

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const blobRef = useRef<Blob | null>(null);
  const urlRef = useRef<string | null>(null);

  // Pick the first design as soon as the list arrives.
  useEffect(() => {
    if (!template && templates.length > 0) setTemplate(templates[0]!.key);
  }, [templates, template]);

  const payload = useMemo<FlyerInputDto>(() => {
    // Optional fields are only set when they hold a value: the API treats an
    // absent key as "not on the poster", and explicit `undefined` is rejected.
    const build: FlyerInputDto = { headline: headline.trim(), currency };
    const sub = subheadline.trim();
    if (sub) build.subheadline = sub;
    const dest = destination.trim();
    if (dest) build.destination = dest;
    const note = priceNote.trim();
    if (note) build.priceNote = note;
    const valid = validTill.trim();
    if (valid) build.validTill = valid;
    const offer = offerNote.trim();
    if (offer) build.offerNote = offer;
    const cta = ctaText.trim();
    if (cta) build.ctaText = cta;
    const ph = phone.trim();
    if (ph) build.phone = ph;
    const wa = whatsapp.trim();
    if (wa) build.whatsapp = wa;
    const web = website.trim();
    if (web) build.website = web;
    if (template) build.template = template;
    const n = Number(nights);
    if (nights.trim() && Number.isFinite(n) && n >= 0) build.nights = Math.round(n);
    const p = Number(price);
    if (price.trim() && Number.isFinite(p) && p >= 0) build.price = p;
    const hl = highlights
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 10);
    if (hl.length > 0) build.highlights = hl;
    if (!useBrand) build.accent = accent;
    return build;
  }, [
    headline, subheadline, destination, nights, price, currency, priceNote, highlights,
    validTill, offerNote, ctaText, phone, whatsapp, website, useBrand, accent, template,
  ]);

  /**
   * Renders the poster server-side on every change (debounced) and shows the
   * real PDF back in an iframe. The preview is not a mock-up: it is the same
   * bytes the download and the WhatsApp send use, so what you see is what the
   * customer gets.
   */
  useEffect(() => {
    const controller = new AbortController();
    if (payload.headline.trim().length < 2) {
      setRendering(false);
      return () => controller.abort();
    }
    const timer = setTimeout(async () => {
      setRendering(true);
      try {
        const blob = await api.postBlob("/flyers/render", payload, controller.signal);
        blobRef.current = blob;
        const url = URL.createObjectURL(blob);
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = url;
        setPreviewUrl(url);
        setPreviewError(null);
      } catch (error) {
        if (!controller.signal.aborted) setPreviewError(errorMessage(error));
      } finally {
        if (!controller.signal.aborted) setRendering(false);
      }
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [payload]);

  // Release the last object URL when the screen closes.
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const ready = payload.headline.trim().length >= 2;

  const onDownload = async () => {
    if (!ready) {
      toast.error("Add a headline first");
      return;
    }
    try {
      const blob = blobRef.current ?? (await api.postBlob("/flyers/render", payload));
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `flyer-${slugify(payload.headline)}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success("Flyer downloaded");
    } catch (error) {
      toast.error(errorMessage(error));
    }
  };

  const onSave = () => {
    if (!ready) {
      toast.error("Add a headline first");
      return;
    }
    save.mutate(payload, {
      onSuccess: (result) => toast.success(`Saved to Assets Library — ${result.filename}`),
      onError: (error) => toast.error(errorMessage(error)),
    });
  };

  const onShare = () => {
    if (!ready) {
      toast.error("Add a headline first");
      return;
    }
    if (to.replace(/[^\d]/g, "").length < 8) {
      toast.error("Enter the customer's WhatsApp number with country code");
      return;
    }
    const input: FlyerInputDto & { to: string; caption?: string } = { ...payload, to: to.trim() };
    const cap = caption.trim();
    if (cap) input.caption = cap;
    share.mutate(
      input,
      {
        onSuccess: (result) => {
          if (result.status === "sent") toast.success(`Flyer sent on WhatsApp to ${result.to}`);
          else if (result.status === "queued")
            toast.warning("Queued — connect WhatsApp in Settings → Channels to deliver it for real");
          else toast.error(result.error ?? "WhatsApp delivery failed. Check the channel settings.");
        },
        onError: (error) => toast.error(errorMessage(error)),
      },
    );
  };

  return (
    <div>
      <PageHeader
        title="Flyer Studio"
        subtitle="Design a branded promo poster for a trip and share it with customers."
        help="Pick a design, fill the offer on the left, and the preview on the right updates live. Then download the A4 PDF, file it in Assets, or send it straight to a customer on WhatsApp."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        {/* ── Offer form ─────────────────────────────────────────── */}
        <div className="space-y-4">
          <Card title="Design">
            {templatesQuery.isLoading ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="h-[74px] rounded-[12px]" />
                ))}
              </div>
            ) : templates.length === 0 ? (
              <Empty text="No flyer designs are available right now. Try reloading the page." />
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {templates.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setTemplate(item.key)}
                    title={item.description}
                    className={cn(
                      "rounded-[12px] border px-3 py-2.5 text-left transition-colors",
                      template === item.key
                        ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                        : "border-border/70 bg-card hover:bg-accent",
                    )}
                  >
                    <span className="flex items-center gap-1.5 text-[12.5px] font-semibold text-foreground">
                      <Sparkles className="h-3.5 w-3.5 text-primary" />
                      {item.label}
                    </span>
                    <span className="mt-1 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                      {item.description}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>

          <Card title="The offer">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <Label>Headline *</Label>
                <input
                  className={inp}
                  value={headline}
                  onChange={(e) => setHeadline(e.target.value)}
                  placeholder="Goa Monsoon Sale"
                  maxLength={90}
                />
              </label>
              <label className="block sm:col-span-2">
                <Label>Sub-headline</Label>
                <input
                  className={inp}
                  value={subheadline}
                  onChange={(e) => setSubheadline(e.target.value)}
                  placeholder="3 nights on the north coast, breakfast included"
                  maxLength={160}
                />
              </label>
              <label className="block">
                <Label>Destination</Label>
                <input
                  className={inp}
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="North Goa"
                  maxLength={80}
                />
              </label>
              <label className="block">
                <Label>Nights</Label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  className={inp}
                  value={nights}
                  onChange={(e) => setNights(e.target.value)}
                  placeholder="3"
                />
              </label>
              <label className="block">
                <Label>Price from (per person)</Label>
                <input
                  type="number"
                  min={0}
                  className={inp}
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="18500"
                />
              </label>
              <label className="block">
                <Label>Currency</Label>
                <select className={inp} value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block sm:col-span-2">
                <Label>Price note</Label>
                <input
                  className={inp}
                  value={priceNote}
                  onChange={(e) => setPriceNote(e.target.value)}
                  placeholder="per person on twin sharing"
                  maxLength={100}
                />
              </label>
              <label className="block sm:col-span-2">
                <Label>Highlights (one per line)</Label>
                <textarea
                  className={cn(inp, "h-auto min-h-[84px] py-2")}
                  value={highlights}
                  onChange={(e) => setHighlights(e.target.value)}
                  placeholder={"Beachfront resort\nAirport transfers\nFree cancellation"}
                />
              </label>
              <label className="block">
                <Label>Valid till</Label>
                <input
                  className={inp}
                  value={validTill}
                  onChange={(e) => setValidTill(e.target.value)}
                  placeholder="30 Jun 2026"
                  maxLength={40}
                />
              </label>
              <label className="block">
                <Label>Call to action</Label>
                <input
                  className={inp}
                  value={ctaText}
                  onChange={(e) => setCtaText(e.target.value)}
                  placeholder="Book now"
                  maxLength={60}
                />
              </label>
              <label className="block sm:col-span-2">
                <Label>Offer note</Label>
                <input
                  className={inp}
                  value={offerNote}
                  onChange={(e) => setOfferNote(e.target.value)}
                  placeholder="Save ₹4,000 on bookings made this week"
                  maxLength={140}
                />
              </label>
            </div>
          </Card>

          <Card title="Contact on the flyer">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block">
                <Label>Phone</Label>
                <input className={inp} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" maxLength={40} />
              </label>
              <label className="block">
                <Label>WhatsApp</Label>
                <input className={inp} value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+91 98765 43210" maxLength={40} />
              </label>
              <label className="block">
                <Label>Website</Label>
                <input className={inp} value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="www.agency.com" maxLength={100} />
              </label>
            </div>
            <label className="mt-3 flex items-center gap-2 text-[12.5px] text-muted-foreground">
              <input
                type="checkbox"
                checked={useBrand}
                onChange={(e) => setUseBrand(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              Use the company brand colour
            </label>
            {!useBrand && (
              <div className="mt-2 flex items-center gap-2">
                <Palette className="h-4 w-4 text-muted-foreground" />
                <input
                  type="color"
                  value={accent}
                  onChange={(e) => setAccent(e.target.value)}
                  className="h-8 w-12 cursor-pointer rounded border border-input bg-card"
                />
                <span className="font-mono text-xs text-muted-foreground">{accent}</span>
              </div>
            )}
          </Card>
        </div>

        {/* ── Live preview + actions ──────────────────────────────── */}
        <div className="space-y-4">
          <Card
            title="Live preview"
            actions={
              <span className="text-[11px] font-medium text-muted-foreground">
                {rendering ? (
                  <span className="inline-flex items-center gap-1.5">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Rendering…
                  </span>
                ) : (
                  "A4 · exact PDF"
                )}
              </span>
            }
          >
            <div className="relative overflow-hidden rounded-[12px] border border-border/70 bg-muted/25">
              {previewUrl ? (
                <iframe src={previewUrl} title="Flyer preview" className="h-[560px] w-full bg-white" />
              ) : (
                <div className="grid h-[560px] place-items-center px-6 text-center">
                  <div>
                    <Sparkles className="mx-auto h-7 w-7 text-muted-foreground/60" />
                    <p className="mt-2 text-sm text-muted-foreground">
                      {previewError
                        ? previewError
                        : "Add a headline and your poster appears here."}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => void onDownload()} disabled={!ready}>
                <Download className="h-4 w-4" />
                Download PDF
              </Button>
              <Button variant="outline" onClick={onSave} disabled={!ready || save.isPending}>
                <FolderPlus className="h-4 w-4" />
                Save to Assets
              </Button>
            </div>
          </Card>

          <Card title="Send on WhatsApp">
            <div className="grid grid-cols-1 gap-3">
              <label className="block">
                <Label>Customer number</Label>
                <input
                  className={inp}
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  placeholder="+91 98765 43210"
                  maxLength={40}
                />
              </label>
              <label className="block">
                <Label>Message (optional)</Label>
                <input
                  className={inp}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder={`${headline || "Your trip"} — limited-time offer`}
                  maxLength={600}
                />
              </label>
              <Button onClick={onShare} disabled={!ready || share.isPending}>
                {share.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send flyer
              </Button>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                The poster goes out as a real WhatsApp document. If a channel is not connected yet, it is queued and
                you are told so — never marked delivered when it was not.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
