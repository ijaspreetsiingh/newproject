import { Router, type NextFunction, type Request, type Response } from "express";
import { asyncHandler, created, ok } from "../lib/http";
import { BadRequestError, ConflictError } from "../lib/errors";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import {
  mutateValue,
  purgeItem,
  readDataset,
  readTrash,
  readValue,
  readVersion,
  restoreItem,
  writeDataset,
  writeValue,
} from "../services/org-dataset";

const NAME = /^[a-zA-Z0-9_-]{1,64}$/;

function nameFrom(value: string): string {
  if (!NAME.test(value)) throw new BadRequestError("Invalid dataset name");
  return value;
}

function objectBody(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new BadRequestError("Request body must be an object");
  }
  return body as Record<string, unknown>;
}

function parseVersion(value: unknown): number | null {
  if (value === undefined || value === null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function sendVersion(res: { setHeader: (k: string, v: string) => void }, version: number): void {
  res.setHeader("X-Dataset-Version", String(version));
}

/**
 * Builds a REST router for one organisation dataset (one `settings` key).
 *
 *   GET    /            whole dataset object
 *   GET    /:name       one collection / singleton (null when never written)
 *   GET    /:name/trash deleted items for that collection
 *   PUT    /            replace the whole dataset
 *   PUT    /:name       replace one collection / singleton
 *   POST   /:name       append an item to a collection (server assigns id)
 *   POST   /:name/:id/restore  restore a soft-deleted item
 *   PATCH  /:name/:id   merge fields into one collection item
 *   DELETE /:name/:id   soft-delete one collection item
 *   DELETE /:name/:id/purge  permanently remove from trash
 *   GET    /audit       recent activity for this module dataset
 *
 * `setup` runs before the generic routes so module-specific actions such as
 * `/send` or `/pdf/:id` are matched first.
 *
 * Optimistic concurrency: clients may send `If-Match: <version>` on writes;
 * a stale version yields 409 Conflict. Responses carry `X-Dataset-Version`.
 */
export function createDatasetRouter(options: {
  settingsKey: string;
  setup?: (router: Router) => void;
}): Router {
  const router = Router();
  router.use(requireAuth);
  options.setup?.(router);

  router.get(
    "/",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      return ok(res, await readDataset(req.auth!.organizationId, options.settingsKey));
    }),
  );

  router.get(
    "/audit",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      const dataset = await readDataset(req.auth!.organizationId, options.settingsKey);
      const audit = Array.isArray(dataset["_audit"]) ? dataset["_audit"] : [];
      return ok(res, audit);
    }),
  );

  router.get(
    "/:name/trash",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      return ok(res, await readTrash(req.auth!.organizationId, options.settingsKey, name));
    }),
  );

  router.get(
    "/:name",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      const version = await readVersion(req.auth!.organizationId, options.settingsKey, name);
      sendVersion(res, version);
      return ok(res, await readValue(req.auth!.organizationId, options.settingsKey, name));
    }),
  );

  router.put(
    "/",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const dataset = objectBody(req.body);
      await writeDataset(req.auth!.organizationId, options.settingsKey, dataset, req.auth!.userId);
      return ok(res, dataset);
    }),
  );

  router.put(
    "/:name",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      const body = objectBody(req.body);
      if (!("value" in body)) throw new BadRequestError("A value is required");
      const expected = parseVersion(req.headers["if-match"]);
      const version = await writeValue(
        req.auth!.organizationId,
        options.settingsKey,
        name,
        body.value,
        req.auth!.userId,
        expected,
      );
      sendVersion(res, version);
      return ok(res, { name, value: body.value, version });
    }),
  );

  router.post(
    "/:name",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      const body = objectBody(req.body);
      const item = objectBody("item" in body ? body.item : body);
      const expected = parseVersion(req.headers["if-match"]);
      const { result: row, version } = await mutateValue(
        req.auth!.organizationId,
        options.settingsKey,
        name,
        (current) => {
          const list = Array.isArray(current) ? [...current] : [];
          const numericIds = list
            .map((entry) => Number((entry as { id?: unknown })?.id))
            .filter((id) => Number.isFinite(id));
          const nextId = Math.max(0, ...numericIds) + 1;
          const created = { ...item, id: item.id ?? nextId };
          return { value: [...list, created], result: created };
        },
        req.auth!.userId,
        expected,
      );
      sendVersion(res, version);
      return created(res, row);
    }),
  );

  router.post(
    "/:name/:id/restore",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      const restored = await restoreItem(
        req.auth!.organizationId,
        options.settingsKey,
        name,
        req.params.id,
        req.auth!.userId,
      );
      if (!restored) throw new BadRequestError("Record not found in trash");
      const version = await readVersion(req.auth!.organizationId, options.settingsKey, name);
      sendVersion(res, version);
      return ok(res, { restored: true });
    }),
  );

  router.patch(
    "/:name/:id",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      const body = objectBody(req.body);
      const patch = objectBody("patch" in body ? body.patch : body);
      const expected = parseVersion(req.headers["if-match"]);
      const { result: updated, version } = await mutateValue(
        req.auth!.organizationId,
        options.settingsKey,
        name,
        (current) => {
          const list = Array.isArray(current) ? current : [];
          const index = list.findIndex(
            (entry) => String((entry as { id?: unknown })?.id) === req.params.id,
          );
          if (index === -1) throw new BadRequestError("Record not found");
          const next = { ...(list[index] as Record<string, unknown>), ...patch };
          return {
            value: list.map((entry, position) => (position === index ? next : entry)),
            result: next,
          };
        },
        req.auth!.userId,
        expected,
      );
      sendVersion(res, version);
      return ok(res, updated);
    }),
  );

  router.delete(
    "/:name/:id/purge",
    requirePermission("delete"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      const purged = await purgeItem(
        req.auth!.organizationId,
        options.settingsKey,
        name,
        req.params.id,
        req.auth!.userId,
      );
      return ok(res, { purged });
    }),
  );

  router.delete(
    "/:name/:id",
    requirePermission("delete"),
    asyncHandler(async (req, res) => {
      const name = nameFrom(req.params.name);
      const expected = parseVersion(req.headers["if-match"]);
      const { result: deleted, version } = await mutateValue(
        req.auth!.organizationId,
        options.settingsKey,
        name,
        (current) => {
          const list = Array.isArray(current) ? current : [];
          const exists = list.some((entry) => String((entry as { id?: unknown })?.id) === req.params.id);
          if (!exists) throw new BadRequestError("Record not found");
          const next = list.filter(
            (entry) => String((entry as { id?: unknown })?.id) !== req.params.id,
          );
          return { value: next, result: true };
        },
        req.auth!.userId,
        expected,
      );
      sendVersion(res, version);
      return ok(res, { deleted });
    }),
  );

  /* Tell the client which version won a stale write, so its next save can
     resync instead of conflicting forever. */
  router.use(
    async (err: unknown, req: Request, res: Response, next: NextFunction): Promise<void> => {
      /*
       * Express clears `req.params` before it runs an error-handling layer, so
       * the collection name has to be read from the path instead — reading
       * `req.params.name` here is always undefined, which silently dropped the
       * version header and left the client stuck on the same conflict.
       */
      const name = req.path.split("/").filter(Boolean)[0] ?? "";
      if (err instanceof ConflictError && req.auth && NAME.test(name)) {
        try {
          const version = await readVersion(req.auth.organizationId, options.settingsKey, name);
          sendVersion(res, version);
        } catch {
          // Keep the original conflict even if the version lookup fails.
        }
      }
      next(err);
    },
  );

  return router;
}
