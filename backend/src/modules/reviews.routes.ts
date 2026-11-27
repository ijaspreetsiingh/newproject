import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { requestReview } from "../services/reviews";

const router = Router();
router.use(requireAuth);

const requestSchema = z.object({
  bookingId: z.string().min(1),
});

router.post(
  "/request",
  requireModulePermission("bookings", "edit"),
  validate(requestSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof requestSchema>;
    const result = await requestReview(req.auth!.organizationId, body.bookingId);
    return ok(res, { ...result, message: "Review request created." });
  }),
);

export default router;