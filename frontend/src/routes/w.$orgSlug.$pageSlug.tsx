import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

import { api } from "@/lib/api/client";
import { BuilderPageView } from "@/features/website/builder-page";
import { LandingPageView } from "@/features/website/landing";
import type { PublicPagePayload } from "@/lib/website";

export const Route = createFileRoute("/w/$orgSlug/$pageSlug")({
  head: () => ({
    meta: [
      { title: "Travel packages" },
      {
        name: "description",
        content: "Browse curated travel packages and send an enquiry to the travel desk.",
      },
    ],
  }),
  component: PublicLandingPage,
});

function PublicLandingPage() {
  const { orgSlug, pageSlug } = Route.useParams();

  const query = useQuery({
    queryKey: ["public-page", orgSlug, pageSlug],
    queryFn: () =>
      api.get<PublicPagePayload>(`/public/pages/${orgSlug}/${pageSlug}`, { auth: false }),
    retry: false,
  });

  useEffect(() => {
    if (!query.data) return;
    const { page, organization } = query.data;
    document.title = `${page.headline || page.name} · ${organization.name}`;
  }, [query.data]);

  if (query.isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  if (query.isError || !query.data) {
    return (
      <div className="grid min-h-screen place-items-center bg-white px-6">
        <div className="max-w-sm text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-400">
            404
          </p>
          <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-slate-900">
            This page is not live
          </h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500">
            The link may be unpublished or mistyped. Please contact the travel desk for the
            current packages.
          </p>
          <Link
            to="/dashboard"
            className="mt-5 inline-flex rounded-full bg-slate-900 px-4 py-2 text-[12.5px] font-semibold text-white"
          >
            Go to workspace
          </Link>
        </div>
      </div>
    );
  }

  const page = query.data.page;
  if (page.mode === "builder" && page.html?.trim()) {
    return (
      <BuilderPageView
        page={page}
        packages={query.data.packages}
        forms={query.data.forms}
        companyName={query.data.organization.name}
      />
    );
  }

  return (
    <LandingPageView
      page={page}
      packages={query.data.packages}
      forms={query.data.forms}
      companyName={query.data.organization.name}
    />
  );
}
