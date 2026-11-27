import { createDatasetRouter } from "./dataset.routes";

/**
 * Website builder landing pages.
 *
 * Pages are authored in the CRM (`crmWebsite.pages`) and read by the public
 * route in `public.routes.ts` at `/public/pages/:orgSlug/:slug`. Keeping them in
 * the organisation dataset means no migration, per-organisation isolation, and
 * the dataset version/audit trail that the other frontend datasets already get.
 */
export default createDatasetRouter({ settingsKey: "crmWebsite" });
