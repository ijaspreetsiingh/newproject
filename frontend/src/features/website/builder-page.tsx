/**
 * Public renderer for drag & drop pages.
 *
 * The saved canvas HTML is rendered as-is, with the package / form blocks
 * swapped for live CRM content. Package details open in a real dialog so the
 * hosted enquiry form can load beside the itinerary.
 */
import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Check, MapPin, Send, Star, Users } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  formatInr,
  type PageFormRef,
  type PagePackageView,
  type WebsitePage,
} from "@/lib/website";
import { renderBuilderBody } from "./render";

type Props = {
  page: WebsitePage;
  packages: PagePackageView[];
  forms: PageFormRef[];
  companyName: string;
};

export function BuilderPageView({ page, packages, forms, companyName }: Props) {
  const [origin, setOrigin] = useState("");
  const [selected, setSelected] = useState<{ pkg: PagePackageView; formSlug: string } | null>(null);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const { html, css } = useMemo(
    () => renderBuilderBody({ page, packages, forms, origin }),
    [page, packages, forms, origin],
  );

  const accent = page.accent || "#0f766e";
  const formSlug = selected ? selected.formSlug || page.packageFormSlug || "" : "";
  const popupForm = selected ? (forms.find((form) => form.slug === formSlug) ?? null) : null;
  const pkg = selected?.pkg ?? null;

  function onPageClick(event: React.MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement | null;
    const button = target?.closest?.("[data-pkg]") as HTMLElement | null;
    if (!button) return;
    const found = packages.find((entry) => entry.slug === button.getAttribute("data-pkg"));
    if (!found) return;
    setSelected({ pkg: found, formSlug: button.getAttribute("data-form") ?? "" });
  }

  return (
    <div className="min-h-screen bg-white">
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <div
        className="tw-page"
        onClick={onPageClick}
        dangerouslySetInnerHTML={{ __html: html }}
      />

      <Dialog open={Boolean(pkg)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[92vh] max-w-4xl overflow-y-auto p-0">
          {pkg && (
            <div className="grid gap-0 md:grid-cols-[minmax(0,1fr)_minmax(0,380px)]">
              <div className="p-6">
                <DialogTitle className="text-xl font-semibold tracking-[-0.02em]">
                  {pkg.name}
                </DialogTitle>
                <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" /> {pkg.destination}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" /> {pkg.duration || "Custom duration"}
                  </span>
                  {pkg.rating > 0 && (
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {pkg.rating}
                    </span>
                  )}
                </div>

                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.08em] text-slate-400">
                    Starting price
                  </p>
                  <p className="text-lg font-semibold">{formatInr(pkg.price)}</p>
                  <p className="text-[11.5px] text-slate-500">per person, taxes extra</p>
                </div>

                {pkg.summary && (
                  <p className="mt-4 text-[13.5px] leading-relaxed text-slate-600">{pkg.summary}</p>
                )}

                {(pkg.highlights ?? []).length > 0 && (
                  <div className="mt-5">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                      Package highlights
                    </p>
                    <ul className="mt-2 grid gap-1.5 sm:grid-cols-2">
                      {(pkg.highlights ?? []).map((item) => (
                        <li key={item} className="flex items-start gap-2 text-[13px] text-slate-600">
                          <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: accent }} />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(pkg.itinerary ?? []).length > 0 && (
                  <div className="mt-5">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                      Day-wise itinerary
                    </p>
                    <ol className="mt-2 space-y-2.5">
                      {(pkg.itinerary ?? []).map((day, index) => (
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

                {(pkg.inclusions ?? []).length > 0 && (
                  <div className="mt-5">
                    <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                      Inclusions
                    </p>
                    <ul className="mt-2 flex flex-wrap gap-1.5">
                      {(pkg.inclusions ?? []).map((item) => (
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
                      Enquire about {pkg.name}
                    </p>
                    <iframe
                      src={`${origin}/f/${page.orgSlug}/${popupForm.slug}`}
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
                        {companyName} can attach a form to these packages from the Website builder.
                      </p>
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
