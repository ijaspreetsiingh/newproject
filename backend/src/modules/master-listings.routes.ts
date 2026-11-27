import { createDatasetRouter } from "./dataset.routes";

/**
 * Reusable master inventory shown on the Master Listings screen.
 * Collections: `hotels`, `transports`, `activities` and the per-tab
 * `types-hotels`, `types-transports`, `types-activities` dictionaries.
 */
export default createDatasetRouter({ settingsKey: "crmMasterListings" });
