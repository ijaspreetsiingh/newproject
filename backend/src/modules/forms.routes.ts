import {
  appendForm,
  deleteForm,
  patchForm,
  purgeForm,
  readCollectionVersion,
  readFormsCollection,
  readFormsTrash,
  restoreForm,
  writeFormsCollection,
} from "../services/table-datasets";
import { createTableCollectionRouter } from "./table-collection.routes";

/**
 * Form Builder definitions.
 *
 * Forms used to live in `Organization.settings` (`crmForms.forms`). They now
 * have a real `FormDefinition` row per form, so the hosted page, the builder
 * and the AI assistant all read one indexed source of truth. The URL contract
 * (`GET/PUT /forms/forms`) is unchanged for the existing screens.
 */
export default createTableCollectionRouter({
  collections: ["forms"] as const,
  auditModuleId: "forms",
  store: {
    read: (organizationId) => readFormsCollection(organizationId),
    version: (organizationId) => readCollectionVersion(organizationId, "forms", "forms"),
    write: (organizationId, _collection, value, actorId, expected) =>
      writeFormsCollection(organizationId, value, actorId, expected),
    readTrash: (organizationId) => readFormsTrash(organizationId),
    restore: (organizationId, _collection, id, actorId, expected) =>
      restoreForm(organizationId, id, actorId, expected),
    purge: (organizationId, _collection, id, expected) => purgeForm(organizationId, id, expected),
    append: (organizationId, _collection, item, actorId, expected) =>
      appendForm(organizationId, item, actorId, expected),
    patch: (organizationId, _collection, id, patch, actorId, expected) =>
      patchForm(organizationId, id, patch, actorId, expected),
    remove: (organizationId, _collection, id, actorId, expected) =>
      deleteForm(organizationId, id, actorId, expected),
  },
});
