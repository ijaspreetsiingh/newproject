/**
 * The public landing page renderer.
 *
 * The same component powers the published page (`/w/:orgSlug/:pageSlug`) and
 * the builder's live preview, so a draft always looks exactly like the page a
 * visitor will see.
 */
import { useEffect, useState, type CSSProperties } from "react";
import {
  CalendarDays,
  Check,
  MapPin,
  Phone,
  Send,
  Star,
  Users,
  X,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatInr, type PageFormRef, type PagePackageView, type WebsitePage } from "@/lib/website";

type Props = {
  page: WebsitePage;
  packages: PagePackageView[];
  forms: PageFormRef[];
  companyName: string;
};

export function LandingPageView({ page, packages, forms, companyName }: Props) {
  const [origin, setOrigin] = useState("");
  const [selected, setSelected] = useState<PagePackageView | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const accent = page.accent || "#0f766e";
  const popupForm = forms.find((form) => form.slug === page.packageFormSlug) ?? null;
  const contactForms = page.contactFormSlugs
    .map((slug) => forms.find((form) => form.slug === slug))
    .filter((form): form is PageFormRef => Boolean(form));

  const style = { "--site-accent": accent } as CSSProperties;
  const formSrc = (slug: string) => `${origin}/f/${page.orgSlug}/${slug}`;

  return (
    <div className="min-h-screen bg-white text-slate-900" style={style}>
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/85 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="grid h-8 w-8 place-items-center rounded-full text-[13px] font-bold text-white"
              style={{ backgroundColor: accent }}
            >
              {(companyName || "T").trim().charAt(0).toUpperCase()}
            </span>
            <p className="truncate text-[15px] font-semibold tracking-tight">{companyName}</p>
          </div>
          <nav className="hidden items-center gap-5 text-[13px] font-medium text-slate-600 sm:flex">
            {packages.length > 0 && <a href="#packages" className="hover:text-slate-900">Packages</a>}
            {page.about.trim() && <a href="#about" className="hover:text-slate-900">About</a>}
            {contactForms.length > 0 && <a href="#contact" className="hover:text-slate-900">Contact</a>}
          </nav>
          <a
            href="#packages"
            className="rounded-full px-4 py-2 text-[12.5px] font-semibold text-white shadow-sm transition-opacity hover:opacity-90"
            style={{ backgroundColor: accent }}
          >
            Plan my trip
          </a>
        </div>
      </header>

      <section className="relative isolate overflow-hidden">
        {page.heroImage ? (
          <img
            src={page.heroImage}
            alt=""
            className="absolute inset-0 -z-10 h-full w-full object-cover"
            loading="eager"
          />
        ) : (
          <div
            className="absolute inset-0 -z-10"
            style={{ background: `linear-gradient(135deg, ${accent} 0%, #0f172a 100%)` }}
          />
        )}
        <div className="absolute inset-0 -z-10 bg-slate-950/55" />
        <div className="mx-auto max-w-6xl px-5 py-24 text-white sm:py-32">
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/75">
            {companyName}
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold leading-[1.1] tracking-[-0.03em] sm:text-5xl">
            {page.headline}
          </h1>
          {page.subheadline && (
            <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-white/85">
              {page.subheadline}
            </p>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <a
              href="#packages"
              className="rounded-full bg-white px-5 py-2.5 text-[13px] font-semibold text-slate-900 shadow-sm hover:bg-white/90"
            >
              Browse packages
            </a>
            {contactForms.length > 0 && (
              <a
                href="#contact"
                className="rounded-full border border-white/40 px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-white/10"
              >
                Talk to us
              </a>
            )}
          </div>
        </div>
      </section>

      <section id="packages" className="mx-auto max-w-6xl px-5 py-16">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">Our packages</h2>
            <p className="mt-1 text-[13.5px] text-slate-500">
              Handpicked itineraries with stay, transfers and sightseeing included.
            </p>
          </div>
          <p className="text-[12.5px] font-medium text-slate-500">{packages.length} packages</p>
        </div>

        {packages.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center text-[13.5px] text-slate-500">
            Packages are being updated. Send us an enquiry and we will share the options.
          </div>
        ) : (
          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {packages.map((pkg) => (
              <article
                key={pkg.slug}
                className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.06)] transition-shadow hover:shadow-[0_12px_30px_rgba(15,23,42,0.10)]"
              >
                <div
                  className="relative flex h-36 items-end p-4 text-white"
                  style={{ background: `linear-gradient(135deg, ${accent} 0%, #0f172a 100%)` }}
                >
                  <div className="absolute right-3 top-3 flex gap-1.5">
                    {pkg.featured && (
                      <span className="rounded-full bg-white/95 px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-slate-900">
                        Featured
                      </span>
                    )}
                  </div>
                  <p className="flex items-center gap-1.5 text-[13px] font-medium text-white/90">
                    <MapPin className="h-3.5 w-3.5" /> {pkg.destination}
                  </p>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="text-[15.5px] font-semibold leading-snug tracking-[-0.01em]">{pkg.name}</h3>
                  <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-slate-500">
                    {pkg.summary || "Curated itinerary with hotels, transfers and sightseeing."}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[12px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3.5 w-3.5" /> {pkg.duration || "Custom"}
                    </span>
                    {pkg.rating > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {pkg.rating}
                      </span>
                    )}
                  </div>
                  <div className="mt-auto flex items-end justify-between gap-3 pt-4">
                    <div>
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                        Starting from
                      </p>
                      <p className="text-[17px] font-semibold tracking-[-0.02em]">{formatInr(pkg.price)}</p>
                      <p className="text-[11px] text-slate-400">per person</p>
                    </div>
                    <button
                      onClick={() => setSelected(pkg)}
                      className="rounded-full px-3.5 py-2 text-[12.5px] font-semibold text-white transition-opacity hover:opacity-90"
                      style={{ backgroundColor: accent }}
                    >
                      View details
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {page.about.trim() && (
        <section id="about" className="border-y border-slate-200 bg-slate-50/70">
          <div className="mx-auto max-w-6xl px-5 py-14">
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">About us</h2>
            <p className="mt-3 max-w-3xl whitespace-pre-line text-[14px] leading-relaxed text-slate-600">
              {page.about}
            </p>
          </div>
        </section>
      )}

      {contactForms.length > 0 && (
        <section id="contact" className="mx-auto max-w-6xl px-5 py-16">
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4" style={{ color: accent }} />
            <h2 className="text-2xl font-semibold tracking-[-0.02em]">Talk to our travel desk</h2>
          </div>
          <p className="mt-1 text-[13.5px] text-slate-500">
            Share your dates and preferences — a consultant replies within one working day.
          </p>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {contactForms.map((form) => (
              <div key={form.slug} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 px-4 py-3">
                  <p className="text-[13.5px] font-semibold">{form.title}</p>
                  {form.description && (
                    <p className="mt-0.5 text-[12px] text-slate-500">{form.description}</p>
                  )}
                </div>
                <iframe
                  src={formSrc(form.slug)}
                  title={form.title}
                  className="h-[680px] w-full border-0"
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-[12px] text-slate-500">
          <p>© {new Date().getFullYear()} {companyName}. All rights reserved.</p>
          <p>Packages and prices are indicative; final quote is shared by our travel desk.</p>
        </div>
      </footer>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto p-0">
          {selected && (
            <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
              <div className="p-6">
                <DialogTitle className="text-xl font-semibold tracking-[-0.02em]">
                  {selected.name}
                </DialogTitle>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {selected.destination}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" /> {selected.duration || "Custom duration"}
                  </span>
                  {selected.rating > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {selected.rating}
                    </span>
                  )}
                </div>

                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Starting price
                  </p>
                  <p className="text-lg font-semibold">{formatInr(selected.price)}</p>
                  <p className="text-[11.5px] text-slate-500">per person, taxes extra</p>
                </div>

                {selected.summary && (
                  <p className="mt-4 text-[13.5px] leading-relaxed text-slate-600">{selected.summary}</p>
                )}

                {(selected.highlights ?? []).length > 0 && (
                  <div className="mt-5">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                      Package highlights
                    </p>
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {(selected.highlights ?? []).map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[13px] text-slate-600">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(selected.itinerary ?? []).length > 0 && (
                  <div className="mt-5">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                      Day-wise itinerary
                    </p>
                    <ol className="mt-2 space-y-2.5">
                      {(selected.itinerary ?? []).map((day, index) => (
                        <li key={`${day.day ?? index}-${day.title ?? ""}`} className="flex gap-3">
                          <span
                            className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10.5px] font-bold text-white"
                            style={{ backgroundColor: accent }}
                          >
                            {day.day ?? index + 1}
                          </span>
                          <div>
                            <p className="text-[13px] font-medium">
                              {day.title || day.city || `Day ${index + 1}`}
                            </p>
                            {day.description && (
                              <p className="text-[12.5px] leading-relaxed text-slate-500">
                                {day.description}
                              </p>
                            )}
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {(selected.inclusions ?? []).length > 0 && (
                  <div className="mt-5">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                      Inclusions
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {(selected.inclusions ?? []).map((item) => (
                        <li
                          key={item}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11.5px] text-slate-600"
                        >
                          <Check className="h-3 w-3" /> {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div className="border-t border-slate-200 bg-slate-50 p-4 md:border-l md:border-t-0">
                {popupForm ? (
                  <>
                    <p className="mb-2 flex items-center gap-1.5 px-1 text-[12.5px] font-semibold">
                      <Send className="h-3.5 w-3.5" style={{ color: accent }} />
                      Enquire about {selected.name}
                    </p>
                    <iframe
                      src={formSrc(popupForm.slug)}
                      title={popupForm.title}
                      className="h-[620px] w-full rounded-lg border border-slate-200 bg-white"
                      loading="lazy"
                    />
                    <p className="mt-2 px-1 text-[11px] leading-relaxed text-slate-500">
                      Our travel desk replies within one working day.
                    </p>
                  </>
                ) : (
                  <div className="grid h-full place-items-center px-4 py-10 text-center">
                    <div>
                      <Users className="mx-auto h-7 w-7" style={{ color: accent }} />
                      <p className="mt-3 text-[13px] font-medium">Enquiry form not configured</p>
                      <p className="mt-1 text-[12px] text-slate-500">
                        Scroll to the contact section to send your requirement.
                      </p>
                      <button
                        onClick={() => setSelected(null)}
                        className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[12.5px] font-semibold text-white"
                        style={{ backgroundColor: accent }}
                      >
                        <X className="h-3.5 w-3.5" /> Close
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
