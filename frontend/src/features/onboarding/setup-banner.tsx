import { Link } from "@tanstack/react-router";
import { ArrowRight, Rocket } from "lucide-react";

import { useAuth } from "@/lib/api/auth";
import { useWorkspaceSetup } from "@/features/onboarding/use-setup";

/**
 * Shown on the dashboard until the workspace has a profile, a published
 * package, a published form and a live page. Settings-module members only,
 * matching the setup wizard's nav visibility.
 */
export function SetupBanner() {
  const { canView } = useAuth();
  const setup = useWorkspaceSetup();

  if (!canView("settings") || setup.loading || setup.error || setup.allDone) return null;

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-[16px] border border-primary/25 bg-primary/5 px-4 py-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
        <Rocket className="h-4 w-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">Finish setting up your workspace</p>
        <p className="text-xs text-muted-foreground">
          {setup.completed} of {setup.total} steps done — agency profile, first package, first
          enquiry form and a published landing page.
        </p>
      </div>
      <div className="h-1.5 w-28 shrink-0 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-primary transition-all"
          style={{ width: `${(setup.completed / setup.total) * 100}%` }}
        />
      </div>
      <Link
        to="/onboarding"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-primary px-3.5 text-[12.5px] font-semibold text-primary-foreground hover:bg-primary/90"
      >
        Continue setup <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
