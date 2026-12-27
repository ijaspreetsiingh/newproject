import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { searchFlights, searchHotels, gdsStatus } from "../services/gds";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("integrations", "view"));

const flightSchema = z.object({
  from: z.string().min(2).max(10),
  to: z.string().min(2).max(10),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  adults: z.coerce.number().int().positive().default(1),
});

const hotelSchema = z.object({
  city: z.string().min(2).max(10),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  adults: z.coerce.number().int().positive().default(1),
});

/**
 * Which GDS providers are currently active.
 * The integrations page uses this to show a "connected" badge without
 * running a live search.
 */
router.get(
  "/status",
  asyncHandler(async (_req, res) => ok(res, gdsStatus())),
);

router.get(
  "/flights/search",
  validate(flightSchema, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as z.infer<typeof flightSchema>;
    const result = await searchFlights(q);
    return ok(res, result);
  }),
);

router.get(
  "/hotels/search",
  validate(hotelSchema, "query"),
  asyncHandler(async (req, res) => {
    const q = req.query as unknown as z.infer<typeof hotelSchema>;
    const result = await searchHotels(q);
    return ok(res, result);
  }),
);

export default router;