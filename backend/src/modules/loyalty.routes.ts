import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import { awardPointsManual } from "../services/loyalty-points";

const router = Router();
router.use(requireAuth);

const awardSchema = z.object({
  amount: z.coerce.number().nonnegative(),
  recordReference: z.string().optional(),
});

router.post(
  "/award",
  requireRole("company_admin", "branch_manager"),
  validate(awardSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof awardSchema>;
    const result = await awardPointsManual(req.auth!.organizationId, body.amount, body.recordReference);
    return ok(res, { ...result, message: `${result.points} loyalty point(s) awarded.` });
  }),
);

export default router;