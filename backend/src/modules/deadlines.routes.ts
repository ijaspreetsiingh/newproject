import { createDatasetRouter } from "./dataset.routes";

/**
 * Deadline management: deadlines and the reusable reason dictionary.
 * Collections: `deadlines`, `reasons`.
 */
export default createDatasetRouter({ settingsKey: "crmDeadlines" });
