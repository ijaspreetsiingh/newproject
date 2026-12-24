import { createDatasetRouter } from "./dataset.routes";

/**
 * Reusable master inventory shown on the Master Listings screen.
 * Canonical collections: `items` (MasterListing[]) and `types` (ListingTypeDef[]).
 * Legacy `hotels`, `transports`, `activities` collections are read once for
 * migration into `items`.
 */
export default createDatasetRouter({ settingsKey: "crmMasterListings" });
