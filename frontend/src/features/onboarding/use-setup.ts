/**
 * One source of truth for workspace setup progress.
 *
 * A step counts as done only when the workspace really holds the record — a
 * saved profile, a published package, a published form, a published page — so
 * the wizard and the dashboard banner can never disagree, and a step finished
 * from another screen is reflected in both.
 */
import { useMemo } from "react";

import { useCurrentOrganization, usePersistentValue } from "@/lib/api/hooks";
import type { LeadForm } from "@/lib/forms";
import type { WebPackageRecord, WebsitePage } from "@/lib/website";
import { WEB_PACKAGES } from "@/features/packages/data";

export type SetupStepKey = "profile" | "package" | "form" | "page";

export const SETUP_STEP_KEYS: SetupStepKey[] = ["profile", "package", "form", "page"];

export function useWorkspaceSetup() {
  const orgQuery = useCurrentOrganization();
  const [packages, setPackages] = usePersistentValue<WebPackageRecord[]>(
    "/inventory",
    "webPackages",
    WEB_PACKAGES,
  );
  const [forms, setForms] = usePersistentValue<LeadForm[]>("/forms", "forms", []);
  const [pages, setPages] = usePersistentValue<WebsitePage[]>("/website", "pages", []);

  const org = orgQuery.data ?? {};
  const livePackages = useMemo(() => packages.filter((pkg) => pkg.published), [packages]);
  const liveForms = useMemo(() => forms.filter((form) => form.published), [forms]);
  const livePages = useMemo(() => pages.filter((page) => page.published), [pages]);

  const done: Record<SetupStepKey, boolean> = {
    profile: Boolean(String(org["name"] ?? "").trim() && String(org["supportEmail"] ?? "").trim()),
    package: livePackages.length > 0,
    form: liveForms.length > 0,
    page: livePages.length > 0,
  };
  const completed = SETUP_STEP_KEYS.filter((key) => done[key]).length;

  return {
    org,
    orgSlug: String(org["slug"] ?? ""),
    companyName: String(org["name"] ?? "Your travel company"),
    packages,
    setPackages,
    forms,
    setForms,
    pages,
    setPages,
    livePackages,
    liveForms,
    livePages,
    done,
    completed,
    total: SETUP_STEP_KEYS.length,
    allDone: completed === SETUP_STEP_KEYS.length,
    loading: orgQuery.isLoading,
    error: orgQuery.error,
  };
}
