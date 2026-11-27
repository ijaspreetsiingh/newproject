/**
 * Landing-page definitions for the Website Builder.
 *
 * A page is a plain JSON object stored per organisation (`crmWebsite.pages`),
 * exactly like the Form Builder. It references web packages by slug (so the
 * package catalogue stays the single source of truth for price/duration) and
 * published forms by slug. One page renders at `/w/<orgSlug>/<pageSlug>`.
 */

import { slugify } from "./forms";

/** Shape of a saved web package as the builder needs to see it. */
export type WebPackageRecord = {
  id: number;
  name: string;
  destination: string;
  duration: string;
  price: number;
  slug: string;
  summary: string;
  rating: number;
  featured: boolean;
  published: boolean;
  /** Short selling points shown inside the package popup. */
  highlights?: string[];
  /** Optional tour-package id whose itinerary/inclusions the popup shows. */
  tourPackageId?: number | null;
};

export type LandingItineraryDay = {
  day?: number;
  title?: string;
  city?: string;
  description?: string;
  hotel?: string;
  transport?: string;
  sightseeing?: string;
  meals?: string[];
};

/** What the public landing page actually receives for each selected package. */
export type PagePackageView = WebPackageRecord & {
  tourName?: string;
  itinerary?: LandingItineraryDay[];
  inclusions?: string[];
  exclusions?: string[];
};

export type PageFormRef = {
  slug: string;
  title: string;
  description?: string;
};

/** "simple" = guided form editor, "builder" = drag & drop canvas. */
export type PageMode = "simple" | "builder";

export type WebsitePage = {
  id: string;
  name: string;
  slug: string;
  orgSlug: string;
  companyName: string;
  headline: string;
  subheadline: string;
  about: string;
  heroImage: string;
  accent: string;
  /** Which editor built this page. Older pages default to "simple". */
  mode?: PageMode;
  /** Template installed when the page was created, if any. */
  templateId?: string;
  /** Drag & drop canvas output (builder mode only). */
  html?: string;
  css?: string;
  /** Ordered list of web-package slugs; drag & drop sets the display order. */
  packageSlugs: string[];
  /** ONE form for the package details popup — enforced on this page. */
  packageFormSlug: string | null;
  /** Contact section may carry as many forms as the user wants. */
  contactFormSlugs: string[];
  published: boolean;
  createdAt: string;
  updatedAt: string;
};

export type PublicPagePayload = {
  page: WebsitePage;
  packages: PagePackageView[];
  forms: PageFormRef[];
  organization: { name: string; slug: string; supportEmail?: string | null };
};

export function newWebsitePage(orgSlug: string, companyName: string): WebsitePage {
  const now = new Date().toISOString();
  return {
    id: `page_${Date.now()}`,
    name: "New landing page",
    slug: "home",
    orgSlug,
    companyName,
    headline: "Holidays planned by people who travel",
    subheadline:
      "Pick a package, tell us your dates and our travel desk will send a personalised plan with flights, hotels and transfers included.",
    about: "",
    heroImage: "",
    accent: "#0f766e",
    mode: "simple",
    templateId: "blank",
    html: "",
    css: "",
    packageSlugs: [],
    packageFormSlug: null,
    contactFormSlugs: [],
    published: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function pagePublicPath(page: Pick<WebsitePage, "orgSlug" | "slug">): string {
  return `/w/${page.orgSlug}/${page.slug}`;
}

export function uniqueSlug(base: string, taken: Set<string>): string {
  const clean = slugify(base || "page");
  if (!taken.has(clean)) return clean;
  let index = 2;
  while (taken.has(`${clean}-${index}`)) index += 1;
  return `${clean}-${index}`;
}

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export function formatInr(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "On request";
  return inrFormatter.format(value);
}
