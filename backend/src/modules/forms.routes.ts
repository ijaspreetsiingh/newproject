import { createDatasetRouter } from "./dataset.routes";

/**
 * Form Builder definitions.
 *
 * A form is a small JSON document (fields, copy, slug, publish flag) kept in the
 * organisation dataset under `crmForms.forms`, next to the other frontend
 * datasets. It needs no migration, is versioned by the dataset layer, and the
 * public hosted page reads the same document through `/public/forms`.
 */
export default createDatasetRouter({ settingsKey: "crmForms" });
