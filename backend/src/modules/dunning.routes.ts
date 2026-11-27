import { Router } from "express";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireRole } from "../middlewares/rbac";
import { runDunning } from "../services/dunning";
import { smtpConfigured } from "../services/email";

const router = Router();
router.use(requireAuth);

router.post(
  "/run",
  requireRole("company_admin"),
  asyncHandler(async (req, res) => {
    const processed = await runDunning(req.auth!.organizationId);
    return ok(res, { processed, message: `Dunning run complete — ${processed} reminder(s) sent.` });
  }),
);

router.get(
  "/settings",
  requireRole("company_admin", "branch_manager"),
  asyncHandler(async (req, res) => {
    const configured = await smtpConfigured(req.auth!.organizationId);
    return ok(res, { smtpConfigured: configured, autoScheduler: "hourly" });
  }),
);

export default router;