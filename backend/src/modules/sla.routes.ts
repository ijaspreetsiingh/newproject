import { Router } from "express";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission, requireRole } from "../middlewares/rbac";
import { checkSlaBreaches } from "../services/sla";

const router = Router();
router.use(requireAuth);

router.post(
  "/check",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const breached = await checkSlaBreaches(req.auth!.organizationId);
    return ok(res, { breached, message: `SLA check complete — ${breached} ticket(s) marked breached.` });
  }),
);

export default router;