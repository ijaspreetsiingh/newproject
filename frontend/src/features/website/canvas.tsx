/**
 * Drag & drop page builder powered by GrapesJS (free, BSD-3).
 *
 * Left panel  : sections, package block, form block, basic elements
 * Canvas      : real HTML/CSS you can drag, drop, resize and restyle
 * Right panel : styles + element settings (GrapesJS managers)
 *
 * Dropping the "Packages" block opens a picker: which active web packages to
 * show and which published form must open inside the package popup.
 */
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Boxes,
  Eye,
  Globe,
  Layers,
  Loader2,
  Monitor,
  Redo2,
  Save,
  Smartphone,
  Sparkles,
  Tablet,
  Undo2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import type { LeadForm } from "@/lib/forms";
import { formatInr, type WebPackageRecord, type WebsitePage } from "@/lib/website";
import { buildBuilderDocument, packagesSectionHtml, SITE_BASE_CSS } from "./render";

const ICON = {
  hero: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="7" rx="1.5"/><path d="M3 15h10M3 19h7"/></svg>`,
  packages: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="8" height="8" rx="1.5"/><rect x="13" y="4" width="8" height="8" rx="1.5"/><rect x="3" y="14" width="8" height="7" rx="1.5"/><rect x="13" y="14" width="8" height="7" rx="1.5"/></svg>`,
  form: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 8h10M7 12h10M7 16h5"/></svg>`,
  text: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 6h16M4 11h16M4 16h11"/></svg>`,
  image: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 18 5-5 4 4 3-3 4 4"/></svg>`,
  button: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="8" width="18" height="8" rx="4"/><path d="M9 12h6"/></svg>`,
  columns: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="4" width="8" height="16" rx="1.5"/><rect x="13" y="4" width="8" height="16" rx="1.5"/></svg>`,
  quote: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M7 7h4v5a4 4 0 0 1-4 4M15 7h4v5a4 4 0 0 1-4 4"/></svg>`,
};

/* Sections are inline-styled so they look right on any template. */
const BUILDER_BLOCKS = [
  {
    id: "section-hero",
    label: "Hero banner",
    category: "Sections",
    media: ICON.hero,
    content: `<section style="padding:92px 24px;background:linear-gradient(135deg,#0f766e 0%,#0f172a 100%);color:#fff">
  <div style="max-width:760px;margin:0 auto">
    <p style="font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:rgba(255,255,255,.7)">Your travel company</p>
    <h1 style="margin-top:14px;font-size:48px;line-height:1.08;letter-spacing:-.03em;font-weight:700">Holidays planned by people who travel</h1>
    <p style="margin-top:18px;font-size:16px;line-height:1.7;color:rgba(255,255,255,.85)">Tell us your dates and budget — our travel desk sends a personalised plan with flights, hotels and transfers included.</p>
    <a href="#packages" style="display:inline-flex;margin-top:30px;padding:12px 22px;border-radius:999px;background:#fff;color:#0f172a;font-size:14px;font-weight:600;text-decoration:none">Browse packages</a>
  </div>
</section>`,
  },
  {
    id: "section-packages",
    label: "Packages",
    category: "Dynamic blocks",
    media: ICON.packages,
    content: `<div data-trevion="packages"></div>`,
  },
  {
    id: "section-form",
    label: "Enquiry form",
    category: "Dynamic blocks",
    media: ICON.form,
    content: `<div data-trevion="form"></div>`,
  },
  {
    id: "section-features",
    label: "Why choose us",
    category: "Sections",
    media: ICON.columns,
    content: `<section style="padding:72px 24px;border-bottom:1px solid #e6eaf0">
  <div style="max-width:1160px;margin:0 auto">
    <h2 style="font-size:30px;letter-spacing:-.02em;font-weight:700">Why book with us</h2>
    <div style="display:grid;gap:24px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:28px">
      <div style="padding:22px;border:1px solid #e6eaf0;border-radius:16px;background:#f8fafc"><strong style="display:block;font-size:15px">Handpicked stays</strong><p style="margin-top:8px;font-size:13.5px;line-height:1.7;color:#5c6b7a">Every hotel is inspected by our team before it goes into a package.</p></div>
      <div style="padding:22px;border:1px solid #e6eaf0;border-radius:16px;background:#f8fafc"><strong style="display:block;font-size:15px">Transparent pricing</strong><p style="margin-top:8px;font-size:13.5px;line-height:1.7;color:#5c6b7a">Flights, stays, transfers and taxes quoted together — no surprises.</p></div>
      <div style="padding:22px;border:1px solid #e6eaf0;border-radius:16px;background:#f8fafc"><strong style="display:block;font-size:15px">On-trip support</strong><p style="margin-top:8px;font-size:13.5px;line-height:1.7;color:#5c6b7a">One consultant on WhatsApp from booking to your last transfer.</p></div>
    </div>
  </div>
</section>`,
  },
  {
    id: "section-about",
    label: "Text + image",
    category: "Sections",
    media: ICON.image,
    content: `<section style="padding:80px 24px">
  <div style="max-width:1160px;margin:0 auto;display:grid;gap:40px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));align-items:center">
    <div>
      <p style="font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:#0f766e">About us</p>
      <h2 style="margin-top:10px;font-size:32px;line-height:1.15;letter-spacing:-.02em;font-weight:700">One consultant. One plan. Zero guesswork.</h2>
      <p style="margin-top:14px;font-size:14.5px;line-height:1.75;color:#5c6b7a">Add your story here — how long you have been planning holidays, the destinations you specialise in and what makes your itineraries different.</p>
    </div>
    <img src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1200&q=70" alt="Travel" style="width:100%;height:320px;object-fit:cover;border-radius:20px" />
  </div>
</section>`,
  },
  {
    id: "section-testimonials",
    label: "Testimonials",
    category: "Sections",
    media: ICON.quote,
    content: `<section style="padding:72px 24px;background:#f8fafc;border-top:1px solid #e6eaf0;border-bottom:1px solid #e6eaf0">
  <div style="max-width:1160px;margin:0 auto">
    <h2 style="font-size:30px;letter-spacing:-.02em;font-weight:700">What travellers say</h2>
    <div style="display:grid;gap:20px;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:26px">
      <blockquote style="margin:0;padding:24px;border-radius:16px;background:#fff;border:1px solid #e6eaf0;font-size:14px;line-height:1.7;color:#475569">“Everything was arranged exactly as promised. The transfers were on time and the hotel upgrade was a lovely surprise.”<footer style="margin-top:14px;font-size:12px;font-weight:600;color:#0f172a">— Riya &amp; Karan, Pune</footer></blockquote>
      <blockquote style="margin:0;padding:24px;border-radius:16px;background:#fff;border:1px solid #e6eaf0;font-size:14px;line-height:1.7;color:#475569">“We changed our dates twice. Nobody made us feel like a nuisance and the new plan came back the same day.”<footer style="margin-top:14px;font-size:12px;font-weight:600;color:#0f172a">— The Menon family, Kochi</footer></blockquote>
      <blockquote style="margin:0;padding:24px;border-radius:16px;background:#fff;border:1px solid #e6eaf0;font-size:14px;line-height:1.7;color:#475569">“Clear pricing, no last-minute extras, and someone always answered on WhatsApp. Booking again next year.”<footer style="margin-top:14px;font-size:12px;font-weight:600;color:#0f172a">— Aditya S., Delhi</footer></blockquote>
    </div>
  </div>
</section>`,
  },
  {
    id: "section-cta",
    label: "Call to action",
    category: "Sections",
    media: ICON.button,
    content: `<section style="padding:64px 24px">
  <div style="max-width:1000px;margin:0 auto;padding:44px;border-radius:24px;background:linear-gradient(135deg,#0f766e,#0f172a);color:#fff;display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between">
    <div>
      <h2 style="font-size:28px;letter-spacing:-.02em;font-weight:700">Ready to plan your next trip?</h2>
      <p style="margin-top:8px;font-size:14px;color:rgba(255,255,255,.82)">Share your dates — we reply with options within one working day.</p>
    </div>
    <a href="#contact" style="display:inline-flex;padding:12px 22px;border-radius:999px;background:#fff;color:#0f172a;font-size:14px;font-weight:600;text-decoration:none">Start planning</a>
  </div>
</section>`,
  },
  {
    id: "section-footer",
    label: "Footer",
    category: "Sections",
    media: ICON.text,
    content: `<footer style="padding:30px 24px;border-top:1px solid #e6eaf0">
  <div style="max-width:1160px;margin:0 auto;display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;font-size:12.5px;color:#5c6b7a">
    <p>© 2026 Your travel company. All rights reserved.</p>
    <p>Prices are indicative; final quote is shared by our travel desk.</p>
  </div>
</footer>`,
  },
  {
    id: "basic-heading",
    label: "Heading",
    category: "Basic",
    media: ICON.text,
    content: `<h2 style="padding:16px 24px;font-size:30px;letter-spacing:-.02em;font-weight:700">Section heading</h2>`,
  },
  {
    id: "basic-text",
    label: "Text",
    category: "Basic",
    media: ICON.text,
    content: `<p style="padding:8px 24px;max-width:760px;font-size:15px;line-height:1.75;color:#5c6b7a">Write anything here. Double-click the text on the canvas to edit it, or use the Styles panel on the right.</p>`,
  },
  {
    id: "basic-button",
    label: "Button",
    category: "Basic",
    media: ICON.button,
    content: `<div style="padding:12px 24px"><a href="#contact" style="display:inline-flex;padding:12px 22px;border-radius:999px;background:#0f766e;color:#fff;font-size:14px;font-weight:600;text-decoration:none">Enquire now</a></div>`,
  },
  {
    id: "basic-image",
    label: "Image",
    category: "Basic",
    media: ICON.image,
    content: `<img src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1200&q=70" alt="Travel" style="width:100%;height:300px;object-fit:cover" />`,
  },
];

type PickerState = {
  kind: "packages" | "form";
  comp: any;
  slugs: string[];
  form: string;
  title: string;
  subtitle: string;
};

type Props = {
  page: WebsitePage;
  packages: WebPackageRecord[];
  forms: LeadForm[];
  companyName: string;
  onSave: (patch: { html: string; css: string }) => void;
  onPublish: (patch: { html: string; css: string }, published: boolean) => void;
  onBack: () => void;
};

export function BuilderCanvas({
  page,
  packages,
  forms,
  companyName,
  onSave,
  onPublish,
  onBack,
}: Props) {
  const holderRef = useRef<HTMLDivElement>(null);
  const blocksRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<HTMLDivElement>(null);
  const stylesRef = useRef<HTMLDivElement>(null);
  const traitsRef = useRef<HTMLDivElement>(null);
  const editorRef = useRef<any>(null);

  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [device, setDevice] = useState("desktop");
  const [leftTab, setLeftTab] = useState<"blocks" | "layers">("blocks");
  const [rightTab, setRightTab] = useState<"styles" | "settings">("styles");
  const [picker, setPicker] = useState<PickerState | null>(null);
  const [previewDoc, setPreviewDoc] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    let editor: any = null;

    const boot = async () => {
      await import("grapesjs/dist/css/grapes.min.css");
      const mod: any = await import("grapesjs");
      if (disposed || !holderRef.current) return;
      const grapesjs = mod.default ?? mod;

      editor = grapesjs.init({
        container: holderRef.current,
        height: "100%",
        width: "auto",
        fromElement: false,
        storageManager: false,
        noticeOnUnload: false,
        assetManager: { assets: [], upload: false },
        canvas: { styles: [], scripts: [] },
        deviceManager: {
          devices: [
            { id: "desktop", name: "Desktop", width: "" },
            { id: "tablet", name: "Tablet", width: "820px", widthMedia: "992px" },
            { id: "mobile", name: "Mobile", width: "390px", widthMedia: "600px" },
          ],
        },
        blockManager: { appendTo: blocksRef.current, blocks: BUILDER_BLOCKS },
        layerManager: { appendTo: layersRef.current },
        traitManager: { appendTo: traitsRef.current },
        styleManager: { appendTo: stylesRef.current },
        selectorManager: { appendTo: stylesRef.current },
        panels: { defaults: [] },
      });
      editorRef.current = editor;

      const openPickerFor = (comp: any) => {
        if (!comp) return;
        const attrs = comp.getAttributes() ?? {};
        setPicker({
          kind: comp.get("type") === "trevion-form" ? "form" : "packages",
          comp,
          slugs: String(attrs["data-slugs"] ?? "")
            .split(",")
            .map((entry: string) => entry.trim())
            .filter(Boolean),
          form: String(attrs["data-form"] ?? ""),
          title: String(attrs["data-title"] ?? ""),
          subtitle: String(attrs["data-subtitle"] ?? ""),
        });
      };

      editor.DomComponents.addType("trevion-packages", {
        isComponent: (el: HTMLElement) =>
          Boolean(el?.getAttribute && el.getAttribute("data-trevion") === "packages"),
        model: {
          defaults: {
            tagName: "div",
            attributes: { "data-trevion": "packages" },
            droppable: false,
            toolbar: [
              {
                attributes: { title: "Choose packages & popup form" },
                label: "⚙",
                command: (ed: any) => openPickerFor(ed.getSelected()),
              },
            ],
          },
        },
      });

      editor.DomComponents.addType("trevion-form", {
        isComponent: (el: HTMLElement) =>
          Boolean(el?.getAttribute && el.getAttribute("data-trevion") === "form"),
        model: {
          defaults: {
            tagName: "div",
            attributes: { "data-trevion": "form" },
            droppable: false,
            toolbar: [
              {
                attributes: { title: "Choose the enquiry form" },
                label: "⚙",
                command: (ed: any) => openPickerFor(ed.getSelected()),
              },
            ],
          },
        },
      });

      const injectBaseCss = () => {
        try {
          const doc = editor.Canvas.getDocument();
          if (!doc || doc.getElementById("tw-base-css")) return;
          const style = doc.createElement("style");
          style.id = "tw-base-css";
          style.textContent = `${SITE_BASE_CSS}\n:root{--tw-accent:${page.accent || "#0f766e"}}`;
          doc.head.appendChild(style);
          const frameDoc = editor.Canvas.getFrameEl()?.contentDocument;
          if (frameDoc && frameDoc.head && !frameDoc.head.querySelector("link[data-tw-font]")) {
            const link = frameDoc.createElement("link");
            link.rel = "stylesheet";
            link.dataset.twFont = "1";
            link.href =
              "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap";
            frameDoc.head.appendChild(link);
          }
        } catch {
          /* frame not ready yet */
        }
      };

      editor.on("canvas:frame:load", injectBaseCss);
      injectBaseCss();

      if (page.html?.trim()) editor.setComponents(page.html);
      if (page.css?.trim()) editor.setStyle(page.css);

      let booting = true;
      window.setTimeout(() => {
        booting = false;
        injectBaseCss();
      }, 60);

      editor.on("component:add", (comp: any) => {
        if (booting) return;
        const type = comp?.get?.("type");
        if (type === "trevion-packages" || type === "trevion-form") {
          const attrs = comp.getAttributes() ?? {};
          const filled =
            type === "trevion-form" ? Boolean(attrs["data-form"]) : Boolean(attrs["data-slugs"]);
          if (!filled) window.setTimeout(() => openPickerFor(comp), 30);
        }
      });

      editor.on("update", () => setDirty(true));
      setLoading(false);
    };

    void boot();

    return () => {
      disposed = true;
      try {
        editor?.destroy?.();
      } catch {
        /* noop */
      }
      editorRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function changeDevice(next: string) {
    setDevice(next);
    editorRef.current?.setDevice(next);
  }

  function handleSave() {
    const editor = editorRef.current;
    if (!editor) return;
    onSave({ html: editor.getHtml(), css: editor.getCss() });
    setDirty(false);
  }

  function handlePublish() {
    const editor = editorRef.current;
    if (!editor) return;
    setDirty(false);
    onPublish({ html: editor.getHtml(), css: editor.getCss() }, !page.published);
  }

  function handleBack() {
    if (dirty) {
      toast("Unsaved changes will be lost.", {
        action: { label: "Leave anyway", onClick: () => { setDirty(false); onBack(); } },
        cancel: { label: "Stay", onClick: () => undefined },
        duration: 6000,
      });
      return;
    }
    onBack();
  }

  function openPackagePicker() {
    const editor = editorRef.current;
    if (!editor) return;
    const existing = editor.getWrapper().find('[data-trevion="packages"]')[0];
    if (!existing) {
      toast.error("Pehle left panel se \"Packages\" block canvas me drag karein.");
      return;
    }
    const attrs = existing.getAttributes() ?? {};
    setPicker({
      kind: "packages",
      comp: existing,
      slugs: String(attrs["data-slugs"] ?? "")
        .split(",")
        .map((entry: string) => entry.trim())
        .filter(Boolean),
      form: String(attrs["data-form"] ?? ""),
      title: String(attrs["data-title"] ?? ""),
      subtitle: String(attrs["data-subtitle"] ?? ""),
    });
  }

  function applyPicker() {
    const current = picker;
    const editor = editorRef.current;
    if (!current || !editor) return;

    const attributes: Record<string, string> = {
      "data-trevion": current.kind,
      "data-form": current.form,
      "data-title": current.title,
      "data-subtitle": current.subtitle,
    };

    if (current.kind === "packages") {
      attributes["data-slugs"] = current.slugs.join(",");
      const selected = current.slugs
        .map((slug) => packages.find((pkg) => pkg.slug === slug))
        .filter((pkg): pkg is WebPackageRecord => Boolean(pkg));
      current.comp.addAttributes(attributes);
      current.comp.components(
        packagesSectionHtml({
          packages: selected,
          formSlug: current.form,
          title: current.title,
          subtitle: current.subtitle,
        }),
      );
    } else {
      current.comp.addAttributes(attributes);
      const form = forms.find((entry) => entry.slug === current.form);
      current.comp.components(
        `<div class="tw-wrap" style="padding:32px 24px"><p class="tw-empty">${
          form ? `Enquiry form: ${form.title}` : "No form selected"
        } — visitors see the live form here.</p></div>`,
      );
    }

    editor.select(current.comp);
    setPicker(null);
    setDirty(true);
  }

  function openPreview() {
    const editor = editorRef.current;
    if (!editor) return;
    // The preview runs in its own document: the page CSS stays out of the CRM
    // editor, and the hosted form app is not nested inside this window.
    setPreviewDoc(
      buildBuilderDocument({
        page: {
          ...page,
          html: editor.getHtml(),
          css: editor.getCss(),
        },
        packages: packages.map((pkg) => ({
          ...pkg,
          itinerary: [],
          inclusions: [],
          exclusions: [],
        })),
        forms: forms.map((form) => ({
          slug: form.slug,
          title: form.title,
          description: form.description,
        })),
        origin: window.location.origin,
        embedForms: false,
        companyName,
      }),
    );
  }

  function togglePickerSlug(slug: string) {
    setPicker((prev) => {
      if (!prev) return prev;
      const exists = prev.slugs.includes(slug);
      return {
        ...prev,
        slugs: exists ? prev.slugs.filter((entry) => entry !== slug) : [...prev.slugs, slug],
      };
    });
  }

  return (
    <div className="grid h-[calc(100vh-150px)] min-h-[620px] grid-rows-[auto_minmax(0,1fr)] overflow-hidden rounded-[18px] border border-border bg-card">
      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2">
        <button
          onClick={handleBack}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Pages
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-semibold">{page.name}</p>
          <p className="truncate text-[11px] text-muted-foreground">
            /w/{page.orgSlug}/{page.slug} · drag &amp; drop builder
            {dirty ? " · unsaved" : ""}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-border p-0.5">
          <button
            onClick={() => editorRef.current?.UndoManager.undo()}
            title="Undo"
            className="grid h-7 w-7 place-items-center rounded-full hover:bg-muted"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            onClick={() => editorRef.current?.UndoManager.redo()}
            title="Redo"
            className="grid h-7 w-7 place-items-center rounded-full hover:bg-muted"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1 rounded-full border border-border p-0.5">
          {[
            { id: "desktop", icon: Monitor },
            { id: "tablet", icon: Tablet },
            { id: "mobile", icon: Smartphone },
          ].map((entry) => {
            const Icon = entry.icon;
            return (
              <button
                key={entry.id}
                onClick={() => changeDevice(entry.id)}
                title={entry.id}
                className={`grid h-7 w-7 place-items-center rounded-full ${
                  device === entry.id ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>

        <button
          onClick={openPackagePicker}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted"
        >
          <Boxes className="h-3.5 w-3.5" /> Packages block
        </button>
        <button
          onClick={openPreview}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted"
        >
          <Eye className="h-3.5 w-3.5" /> Preview
        </button>
        <button
          onClick={handleSave}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border px-3 text-[12.5px] font-medium hover:bg-muted"
        >
          <Save className="h-3.5 w-3.5" /> Save
        </button>
        <button
          onClick={handlePublish}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-4 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
        >
          <Globe className="h-3.5 w-3.5" /> {page.published ? "Unpublish" : "Publish"}
        </button>
      </div>

      <div className="grid min-h-0 grid-cols-[224px_minmax(0,1fr)_264px]">
        <aside className="flex min-h-0 flex-col border-r border-border">
          <div className="flex shrink-0 gap-1 border-b border-border p-2">
            <button
              onClick={() => setLeftTab("blocks")}
              className={`flex-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${
                leftTab === "blocks" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              }`}
            >
              Blocks
            </button>
            <button
              onClick={() => setLeftTab("layers")}
              className={`inline-flex flex-1 items-center justify-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${
                leftTab === "layers" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              }`}
            >
              <Layers className="h-3 w-3" /> Layers
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <div ref={blocksRef} className={leftTab === "blocks" ? "" : "hidden"} />
            <div ref={layersRef} className={leftTab === "layers" ? "" : "hidden"} />
          </div>
          <p className="shrink-0 border-t border-border p-2 text-[10.5px] leading-relaxed text-muted-foreground">
            Tip: drop "Packages" and choose which active packages show; the popup form is picked in the same step.
          </p>
        </aside>

        <div className="relative min-h-0 bg-slate-100">
          <div ref={holderRef} className="h-full w-full" />
          {loading && (
            <div className="absolute inset-0 grid place-items-center bg-slate-100 text-slate-500">
              <div className="flex items-center gap-2 text-[12.5px]">
                <Loader2 className="h-4 w-4 animate-spin" /> Builder load ho raha hai…
              </div>
            </div>
          )}
        </div>

        <aside className="flex min-h-0 flex-col border-l border-border">
          <div className="flex shrink-0 gap-1 border-b border-border p-2">
            <button
              onClick={() => setRightTab("styles")}
              className={`flex-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${
                rightTab === "styles" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              }`}
            >
              Styles
            </button>
            <button
              onClick={() => setRightTab("settings")}
              className={`flex-1 rounded-full px-2 py-1 text-[11.5px] font-semibold ${
                rightTab === "settings" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
              }`}
            >
              Settings
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-2">
            <div ref={stylesRef} className={rightTab === "styles" ? "" : "hidden"} />
            <div ref={traitsRef} className={rightTab === "settings" ? "" : "hidden"} />
          </div>
        </aside>
      </div>

      {picker && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/60 p-4">
          <div className="max-h-[86vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-card shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-3.5">
              <div>
                <p className="text-[13.5px] font-semibold">
                  {picker.kind === "packages" ? "Packages block" : "Enquiry form block"}
                </p>
                <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                  {picker.kind === "packages"
                    ? "Kaunse active packages dikhein aur popup me kaunsa form khule."
                    : "Is section me kaunsa published form dikhe."}
                </p>
              </div>
              <button
                onClick={() => setPicker(null)}
                className="rounded-full p-1.5 text-muted-foreground hover:bg-muted"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="px-5 py-4">
              {picker.kind === "packages" ? (
                <>
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                    Active packages ({packages.length})
                  </p>
                  {packages.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-border bg-muted/30 p-4 text-[12.5px] text-muted-foreground">
                      Koi active web package nahi hai. Pehle Packages → Web Packages me package
                      publish karein.
                    </p>
                  ) : (
                    <ul className="max-h-[220px] space-y-1.5 overflow-y-auto">
                      {packages.map((pkg) => {
                        const index = picker.slugs.indexOf(pkg.slug);
                        const selected = index >= 0;
                        return (
                          <li key={pkg.slug}>
                            <button
                              onClick={() => togglePickerSlug(pkg.slug)}
                              className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left ${
                                selected
                                  ? "border-primary/50 bg-primary/5"
                                  : "border-border hover:border-primary/30"
                              }`}
                            >
                              <span
                                className={`grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[10px] font-bold ${
                                  selected
                                    ? "border-primary bg-primary text-primary-foreground"
                                    : "border-border text-transparent"
                                }`}
                              >
                                {index + 1}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[12.5px] font-medium">
                                  {pkg.name}
                                </span>
                                <span className="block truncate text-[11px] text-muted-foreground">
                                  {pkg.destination} · {pkg.duration} · {formatInr(pkg.price)}
                                </span>
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}

                  <div className="mt-4">
                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                      Popup form (package click par)
                    </p>
                    <select
                      value={picker.form}
                      onChange={(event) =>
                        setPicker((prev) => (prev ? { ...prev, form: event.target.value } : prev))
                      }
                      className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60"
                    >
                      <option value="">No form</option>
                      {forms.map((form) => (
                        <option key={form.id} value={form.slug}>
                          {form.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                    Published form
                  </p>
                  <select
                    value={picker.form}
                    onChange={(event) =>
                      setPicker((prev) => (prev ? { ...prev, form: event.target.value } : prev))
                    }
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60"
                  >
                    <option value="">No form</option>
                    {forms.map((form) => (
                      <option key={form.id} value={form.slug}>
                        {form.title} — /{form.slug}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                    Section heading
                  </p>
                  <input
                    value={picker.title}
                    onChange={(event) =>
                      setPicker((prev) => (prev ? { ...prev, title: event.target.value } : prev))
                    }
                    placeholder={picker.kind === "packages" ? "Our travel packages" : "Enquire now"}
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60"
                  />
                </div>
                <div>
                  <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.05em] text-muted-foreground">
                    Sub text
                  </p>
                  <input
                    value={picker.subtitle}
                    onChange={(event) =>
                      setPicker((prev) => (prev ? { ...prev, subtitle: event.target.value } : prev))
                    }
                    placeholder="Optional one-line intro"
                    className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary/60"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
              <button
                onClick={() => setPicker(null)}
                className="rounded-full border border-border px-4 py-2 text-[12.5px] font-medium hover:bg-muted"
              >
                Cancel
              </button>
              <button
                onClick={applyPicker}
                className="rounded-full bg-primary px-4 py-2 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Apply to block
              </button>
            </div>
          </div>
        </div>
      )}

      {previewDoc !== null && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-slate-900/70 p-4">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 rounded-t-xl bg-white px-4 py-2">
            <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-slate-600">
              <Sparkles className="h-3.5 w-3.5" /> Preview — live packages, prices &amp; layout
            </p>
            <button
              onClick={() => setPreviewDoc(null)}
              className="rounded-full border border-slate-300 px-3 py-1.5 text-[12px] font-medium text-slate-700 hover:bg-slate-100"
            >
              Close preview
            </button>
          </div>
          <iframe
            title="Builder preview"
            srcDoc={previewDoc}
            className="mx-auto h-full w-full max-w-6xl flex-1 rounded-b-xl border-0 bg-white"
          />
        </div>
      )}
    </div>
  );
}
