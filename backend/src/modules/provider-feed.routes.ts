import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { fetchItineraries, fetchSightseeing } from "../services/provider-feed";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("integrations", "view"));

const syncSchema = z.object({
  provider: z.enum(["viator", "getyourguide", "wikivoyage"]).default("viator"),
  city: z.string().optional(),
});

router.post(
  "/sync",
  requireRole("company_admin"),
  validate(syncSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof syncSchema>;
    const itineraries = await fetchItineraries(body.provider);
    const sightseeing = body.city ? await fetchSightseeing(body.provider, body.city) : null;
    return ok(res, {
      imported: 0,
      provider: body.provider,
      itineraries: itineraries.results.length,
      sightseeing: sightseeing?.results.length ?? 0,
      configured: itineraries.configured,
      message:
        itineraries.message ||
        "Sync complete — provider adapters are scaffolding; no records imported yet.",
    });
  }),
);

export default router;