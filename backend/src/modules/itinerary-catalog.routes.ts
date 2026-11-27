import { Router } from "express";
import { z } from "zod";
import { asyncHandler, created as createdResponse, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { BadRequestError, NotFoundError } from "../lib/errors";
import {
  catalogFacets,
  createItineraryTemplate,
  createSightseeingEntry,
  deleteItineraryTemplate,
  deleteSightseeingEntry,
  getItineraryTemplate,
  importItineraryTemplates,
  importSightseeingEntries,
  listItineraryTemplates,
  listSightseeingEntries,
  planFromTemplate,
  updateItineraryTemplate,
} from "../services/itinerary-catalog";
import {
  normalizeSightseeingImport,
  normalizeTemplateImport,
} from "../services/itinerary-plan";

/**
 * Itinerary catalog.
 *
 *   GET    /itinerary-catalog/templates           browse the catalogue
 *   GET    /itinerary-catalog/templates/:id       one trip, day by day
 *   POST   /itinerary-catalog/templates           save this agency's own trip
 *   PATCH  /itinerary-catalog/templates/:id       rename / reprice it
 *   DELETE /itinerary-catalog/templates/:id       retire it
 *   POST   /itinerary-catalog/templates/:id/plan  the plan a quote starts from
 *   GET    /itinerary-catalog/sightseeing         places to add to a day
 *   GET    /itinerary-catalog/facets              filter values that exist
 *   POST   /itinerary-catalog/import              bulk load templates
 *   POST   /itinerary-catalog/import/sightseeing  bulk load places
 */

const asString = (value: unknown): string | undefined =>
  Array.isArray(value) ? String(value[0]) : typeof value === "string" ? value : undefined;

const router = Router();
router.use(requireAuth);

const pagingSchema = z.object({
  q: z.string().max(120).optional(),
  limit: z.coerce.number().int().min(1).max(200).optional(),
  offset: z.coerce.number().int().min(0).optional(),
});

/* ------------------------------------------------------------------ *
 * Templates
 * ------------------------------------------------------------------ */

const templateQuerySchema = pagingSchema.extend({
  destination: z.string().max(120).optional(),
  category: z.string().max(60).optional(),
  nights: z.enum(["short", "medium", "long"]).optional(),
  mineOnly: z.enum(["true", "false"]).optional(),
});

router.get(
  "/templates",
  requirePermission("view"),
  validate(templateQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const page = await listItineraryTemplates(req.auth!.organizationId, {
      q: asString(req.query.q),
      destination: asString(req.query.destination),
      category: asString(req.query.category),
      nights: asString(req.query.nights),
      mineOnly: req.query.mineOnly === "true",
      limit: req.query.limit === undefined ? undefined : Number(req.query.limit),
      offset: req.query.offset === undefined ? undefined : Number(req.query.offset),
    });
    return ok(res, page);
  }),
);

router.get(
  "/facets",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const facets = await catalogFacets(req.auth!.organizationId);
    return ok(res, facets);
  }),
);

router.get(
  "/templates/:id",
  requirePermission("view"),
  asyncHandler(async (req, res) => {
    const template = await getItineraryTemplate(req.params.id, req.auth!.organizationId);
    if (!template) throw new NotFoundError("Itinerary");
    return ok(res, { template });
  }),
);

const daySchema = z.object({
  dayNumber: z.coerce.number().int().min(1).max(365).optional(),
  title: z.string().min(1).max(120),
  description: z.string().max(2000).optional(),
  activities: z.array(z.string().max(120)).max(30).optional(),
  meals: z.string().max(60).optional(),
});

const templateBodySchema = z.object({
  name: z.string().min(2).max(120),
  destination: z.string().min(2).max(120),
  state: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  category: z.string().min(1).max(60),
  summary: z.string().max(400).optional(),
  nights: z.coerce.number().int().min(0).max(365).optional(),
  travellers: z.coerce.number().int().min(1).max(100).optional(),
  pricePerPerson: z.coerce.number().min(0).optional(),
  currency: z.string().max(3).optional(),
  durationType: z.enum(["Fixed", "Customizable"]).optional(),
  days: z.array(daySchema).min(1).max(60),
});

router.post(
  "/templates",
  requirePermission("create"),
  validate(templateBodySchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof templateBodySchema>;
    const normalized = normalizeTemplateImport([
      {
        ...body,
        nights: body.nights ?? Math.max(body.days.length - 1, 1),
        travellers: body.travellers ?? 2,
      },
    ]);
    if (!normalized.ok) throw new BadRequestError(normalized.error);
    const template = await createItineraryTemplate(
      req.auth!.organizationId,
      normalized.templates[0]!,
    );
    return createdResponse(res, { template });
  }),
);

const templatePatchSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  destination: z.string().min(2).max(120).optional(),
  state: z.string().max(80).nullable().optional(),
  category: z.string().min(1).max(60).optional(),
  summary: z.string().max(400).nullable().optional(),
  travellers: z.coerce.number().int().min(1).max(100).optional(),
  pricePerPerson: z.coerce.number().min(0).optional(),
  currency: z.string().max(3).optional(),
  durationType: z.enum(["Fixed", "Customizable"]).optional(),
  isActive: z.boolean().optional(),
});

router.patch(
  "/templates/:id",
  requirePermission("edit"),
  validate(templatePatchSchema),
  asyncHandler(async (req, res) => {
    const template = await updateItineraryTemplate(
      req.auth!.organizationId,
      req.params.id,
      req.body as z.infer<typeof templatePatchSchema>,
    );
    if (!template) {
      throw new NotFoundError("Your own itinerary with that id");
    }
    return ok(res, { template });
  }),
);

router.delete(
  "/templates/:id",
  requirePermission("delete"),
  asyncHandler(async (req, res) => {
    const removed = await deleteItineraryTemplate(req.auth!.organizationId, req.params.id);
    if (!removed) throw new NotFoundError("Your own itinerary with that id");
    return ok(res, { deleted: true });
  }),
);

const planQuerySchema = z.object({ markup: z.coerce.number().min(0).max(100).optional() });

router.post(
  "/templates/:id/plan",
  requirePermission("view"),
  validate(planQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const plan = await planFromTemplate(req.params.id, req.auth!.organizationId, {
      markup: req.query.markup === undefined ? undefined : Number(req.query.markup),
    });
    if (!plan) throw new NotFoundError("Itinerary");
    return ok(res, plan);
  }),
);

/* ------------------------------------------------------------------ *
 * Sightseeing
 * ------------------------------------------------------------------ */

const sightseeingQuerySchema = pagingSchema.extend({
  city: z.string().max(80).optional(),
  category: z.string().max(60).optional(),
  mineOnly: z.enum(["true", "false"]).optional(),
});

router.get(
  "/sightseeing",
  requirePermission("view"),
  validate(sightseeingQuerySchema, "query"),
  asyncHandler(async (req, res) => {
    const page = await listSightseeingEntries(req.auth!.organizationId, {
      q: asString(req.query.q),
      city: asString(req.query.city),
      category: asString(req.query.category),
      mineOnly: req.query.mineOnly === "true",
      limit: req.query.limit === undefined ? undefined : Number(req.query.limit),
      offset: req.query.offset === undefined ? undefined : Number(req.query.offset),
    });
    return ok(res, page);
  }),
);

const sightseeingBodySchema = z.object({
  name: z.string().min(1).max(120),
  city: z.string().min(1).max(80),
  state: z.string().max(80).optional(),
  country: z.string().max(80).optional(),
  category: z.string().max(60).optional(),
  durationHours: z.coerce.number().int().min(1).max(24).optional(),
  entryFee: z.coerce.number().min(0).optional(),
  rating: z.coerce.number().min(0).max(5).optional(),
});

router.post(
  "/sightseeing",
  requirePermission("create"),
  validate(sightseeingBodySchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof sightseeingBodySchema>;
    const normalized = normalizeSightseeingImport([{ ...body, name: body.name, city: body.city }]);
    if (!normalized.ok) throw new BadRequestError(normalized.error);
    const entry = await createSightseeingEntry(req.auth!.organizationId, normalized.entries[0]!);
    return createdResponse(res, { sightseeing: entry });
  }),
);

router.delete(
  "/sightseeing/:id",
  requirePermission("delete"),
  asyncHandler(async (req, res) => {
    const removed = await deleteSightseeingEntry(req.auth!.organizationId, req.params.id);
    if (!removed) throw new NotFoundError("Your own place with that id");
    return ok(res, { deleted: true });
  }),
);

/* ------------------------------------------------------------------ *
 * Import — bulk load from a spreadsheet export or a provider feed
 * ------------------------------------------------------------------ */

const importSchema = z.object({}).passthrough();

router.post(
  "/import",
  requirePermission("create"),
  validate(importSchema),
  asyncHandler(async (req, res) => {
    const normalized = normalizeTemplateImport(req.body);
    if (!normalized.ok) throw new BadRequestError(normalized.error);
    const imported = await importItineraryTemplates(
      req.auth!.organizationId,
      normalized.templates,
    );
    return ok(res, { imported });
  }),
);

router.post(
  "/import/sightseeing",
  requirePermission("create"),
  validate(importSchema),
  asyncHandler(async (req, res) => {
    const normalized = normalizeSightseeingImport(req.body);
    if (!normalized.ok) throw new BadRequestError(normalized.error);
    const imported = await importSightseeingEntries(
      req.auth!.organizationId,
      normalized.entries,
    );
    return ok(res, { imported });
  }),
);

export default router;
