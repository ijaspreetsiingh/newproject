import { Router } from "express";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { generateDueRecurring } from "../services/recurring";

const router = Router();
router.use(requireAuth);

router.post(
  "/run",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const created = await generateDueRecurring(req.auth!.organizationId);
    return ok(res, { created, message: `Recurring run complete — ${created} booking(s) generated.` });
  }),
);

export default router;