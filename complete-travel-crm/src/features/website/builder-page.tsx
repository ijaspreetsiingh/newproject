/**
 * Public renderer for drag & drop pages.
 *
 * The page is rendered inside an iframe (srcDoc) so the CSS and markup built in
 * GrapesJS can never leak into the CRM shell, and so the package popup + hosted
 * enquiry form behave exactly like a standalone site.
 */
import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import type { PageFormRef, PagePackageView, WebsitePage } from "@/lib/website";
import { buildBuilderDocument } from "./render";

type Props = {
  page: WebsitePage;
  packages: PagePackageView[];
  forms: PageFormRef[];
  companyName: string;
};

export function BuilderPageView({ page, packages, forms, companyName }: Props) {
  const [height, setHeight] = useState(1800);

  const doc = useMemo(() => {
    if (typeof window === "undefined") return "";
    return buildBuilderDocument({
      page,
      packages,
      forms,
      companyName,
      origin: window.location.origin,
    });
  }, [page, packages, forms, companyName]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      const payload = event.data as { type?: string; height?: number } | null;
      if (!payload || payload.type !== "tw-height" || typeof payload.height !== "number") return;
      setHeight(Math.min(30000, Math.max(700, Math.ceil(payload.height))));
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  if (!doc) {
    return (
      <div className="grid min-h-screen place-items-center bg-white">
        <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <iframe
      title={page.name}
      srcDoc={doc}
      className="block w-full border-0 bg-white"
      style={{ height }}
    />
  );
}
