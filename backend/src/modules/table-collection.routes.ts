import { Router, type NextFunction, type Request, type Response } from "express";
import { asyncHandler, created, ok } from "../lib/http";
import { BadRequestError, ConflictError } from "../lib/errors";
import { prisma } from "../lib/prisma";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";

export type TableCollectionStore = {
  read: (organizationId: string, collection: string) => Promise<unknown[] | null>;
  version: (organizationId: string, collection: string) => Promise<number>;
  write: (
    organizationId: string,
    collection: string,
    value: unknown,
    actorId?: string | null,
    expectedVersion?: number | null,
  ) => Promise<number>;
  readTrash: (organizationId: string, collection: string) => Promise<unknown[]>;
  restore: (
    organizationId: string,
    collection: string,
    id: string,
    actorId?: string | null,
    expectedVersion?: number | null,
  ) => Promise<boolean>;
  purge: (
    organizationId: string,
    collection: string,
    id: string,
    expectedVersion?: number | null,
  ) => Promise<boolean>;
  append: (
    organizationId: string,
    collection: string,
    item: unknown,
    actorId?: string | null,
    expectedVersion?: number | null,
  ) => Promise<{ item: Record<string, unknown>; version: number }>;
  patch: (
    organizationId: string,
    collection: string,
    id: string,
    patch: unknown,
    actorId?: string | null,
    expectedVersion?: number | null,
  ) => Promise<{ item: Record<string, unknown>; version: number }>;
  remove: (
    organizationId: string,
    collection: string,
    id: string,
    actorId?: string | null,
    expectedVersion?: number | null,
  ) => Promise<number>;
};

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
 * REST router for a table-backed collection family.
 *
 * The URL shape is deliberately identical to the old JSON dataset router
 * (`GET /:name`, `PUT /:name`) so existing screens keep working, but reads and
 * writes now touch one row per item instead of rewriting an 8 MB document.
 */
export function createTableCollectionRouter(options: {
  collections: readonly string[];
  store: TableCollectionStore;
  /** Module id used by the audit endpoint (`forms`, `inventory`, …). */
  auditModuleId: string;
  /**
   * Collections retired in favour of normalized rate tables. Reads stay
   * available (read-only, with a Deprecation header) and every write is
   * refused with 410 Gone so no new legacy rows can be created.
   */
  retiredCollections?: readonly string[];
  retiredMessage?: string;
  setup?: (router: Router) => void;
}): Router {
  const router = Router();
  router.use(requireAuth);
  options.setup?.(router);

  const nameFrom = (value: string): string => {
    if (!options.collections.includes(value)) throw new BadRequestError("Unknown collection");
    return value;
  };

  router.get(
    "/",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      const organizationId = req.auth!.organizationId;
      const entries = await Promise.all(
        options.collections.map(async (collection) => [
          collection,
          await options.store.read(organizationId, collection),
          await options.store.version(organizationId, collection),
        ] as const),
      );
      // One read still tells the client every collection's version, so a save
      // from a list screen can send If-Match instead of silently winning.
      res.setHeader(
        "X-Dataset-Versions",
        JSON.stringify(
          Object.fromEntries(entries.map(([collection, , version]) => [collection, version])),
        ),
      );
      return ok(
        res,
        Object.fromEntries(entries.filter(([, value]) => value !== null).map(([c, value]) => [c, value])),
      );
    }),
  );

  router.get(
    "/audit",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      const rows = await prisma.auditLog.findMany({
        where: { organizationId: req.auth!.organizationId, moduleId: options.auditModuleId },
        orderBy: { createdAt: "desc" },
        take: 200,
      });
      return ok(res, rows);
    }),
  );

  router.get(
    "/:name/trash",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      const collection = nameFrom(req.params.name);
      return ok(res, await options.store.readTrash(req.auth!.organizationId, collection));
    }),
  );

  router.get(
    "/:name",
    requirePermission("view"),
    asyncHandler(async (req, res) => {
      const collection = nameFrom(req.params.name);
      const version = await options.store.version(req.auth!.organizationId, collection);
      sendVersion(res, version);
      if (options.retiredCollections?.includes(collection)) {
        res.setHeader("Deprecation", "true");
        res.setHeader(
          "Warning",
          '299 - "Legacy inventory collection is read-only; use the normalized rate APIs"',
        );
        res.setHeader("X-Legacy-Collection", collection);
      }
      return ok(res, await options.store.read(req.auth!.organizationId, collection));
    }),
  );

  if (options.retiredCollections && options.retiredCollections.length > 0) {
    router.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method === "GET" || req.method === "HEAD" || req.method === "OPTIONS") {
        return next();
      }
      const collection = req.path.split("/").filter(Boolean)[0] ?? "";
      if (options.retiredCollections!.includes(collection)) {
        const message =
          options.retiredMessage ??
          `The "${collection}" legacy collection is retired. Use the normalized rate APIs instead.`;
        res.status(410).json({
          error: {
            code: "gone",
            message,
            replacement: {
              packageHotelRates: "/api/v1/hotel-rates",
              roomCategories: "/api/v1/hotel-rates",
              sightseeing: "/api/v1/activity-rates",
              cityTransport: "/api/v1/transport-rates",
              vehicleTypes: "/api/v1/transport-rates",
            }[collection] ?? null,
          },
        });
        return;
      }
      next();
    });
  }

  router.put(
    "/:name",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const collection = nameFrom(req.params.name);
      const body = objectBody(req.body);
      if (!("value" in body)) throw new BadRequestError("A value is required");
      const expected = parseVersion(req.headers["if-match"]);
      const version = await options.store.write(
        req.auth!.organizationId,
        collection,
        body.value,
        req.auth!.userId,
        expected,
      );
      sendVersion(res, version);
      return ok(res, { name: collection, value: body.value, version });
    }),
  );

  router.post(
    "/:name",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const collection = nameFrom(req.params.name);
      const body = objectBody(req.body);
      const item = objectBody("item" in body ? body.item : body);
      const expected = parseVersion(req.headers["if-match"]);
      const { item: row, version } = await options.store.append(
        req.auth!.organizationId,
        collection,
        item,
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
      const collection = nameFrom(req.params.name);
      const restored = await options.store.restore(
        req.auth!.organizationId,
        collection,
        req.params.id,
        req.auth!.userId,
        parseVersion(req.headers["if-match"]),
      );
      if (!restored) throw new BadRequestError("Record not found in trash");
      const version = await options.store.version(req.auth!.organizationId, collection);
      sendVersion(res, version);
      return ok(res, { restored: true });
    }),
  );

  router.patch(
    "/:name/:id",
    requirePermission("edit"),
    asyncHandler(async (req, res) => {
      const collection = nameFrom(req.params.name);
      const body = objectBody(req.body);
      const patch = objectBody("patch" in body ? body.patch : body);
      const expected = parseVersion(req.headers["if-match"]);
      const { item, version } = await options.store.patch(
        req.auth!.organizationId,
        collection,
        req.params.id,
        patch,
        req.auth!.userId,
        expected,
      );
      sendVersion(res, version);
      return ok(res, item);
    }),
  );

  router.delete(
    "/:name/:id/purge",
    requirePermission("delete"),
    asyncHandler(async (req, res) => {
      const collection = nameFrom(req.params.name);
      const purged = await options.store.purge(
        req.auth!.organizationId,
        collection,
        req.params.id,
        parseVersion(req.headers["if-match"]),
      );
      return ok(res, { purged });
    }),
  );

  router.delete(
    "/:name/:id",
    requirePermission("delete"),
    asyncHandler(async (req, res) => {
      const collection = nameFrom(req.params.name);
      const expected = parseVersion(req.headers["if-match"]);
      const version = await options.store.remove(
        req.auth!.organizationId,
        collection,
        req.params.id,
        req.auth!.userId,
        expected,
      );
      sendVersion(res, version);
      return ok(res, { deleted: true });
    }),
  );

  /* A stale If-Match must tell the client which version won, otherwise its
     next save conflicts again with no way to resync. One error handler covers
     every write above. */
  router.use(
    async (err: unknown, req: Request, res: Response, next: NextFunction): Promise<void> => {
      /*
       * Express clears `req.params` before it runs an error-handling layer, so
       * the collection name has to be read from the path instead — reading
       * `req.params.name` here is always undefined, which silently dropped the
       * version header and left the client stuck on the same conflict.
       */
      const collection = req.path.split("/").filter(Boolean)[0] ?? "";
      if (err instanceof ConflictError && req.auth && options.collections.includes(collection)) {
        try {
          const version = await options.store.version(req.auth.organizationId, collection);
          res.setHeader("X-Dataset-Version", String(version));
        } catch {
          // Never mask the original conflict if the version lookup fails.
        }
      }
      next(err);
    },
  );

  return router;
}
