/**
 * Lead scoring API.
 *
 * POST /lead-scoring/:id   – score a single lead
 * POST /lead-scoring       – score all leads in the organisation
 * GET  /lead-scoring/:id   – read the stored score
 */

import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requireModulePermission } from "../middlewares/rbac";
import { NotFoundError } from "../lib/errors";
import { scoreLead, scoreAllLeads, getLeadScore } from "../services/lead-scoring";

const router = Router();
router.use(requireAuth);
router.use(requireModulePermission("leads", "view"));

router.post(
  "/:id",
  asyncHandler(async (req, res) => {
    const result = await scoreLead(req.params.id);
    return ok(res, result);
  }),
);

router.post(
  "/",
  asyncHandler(async (req, res) => {
    const organizationId = req.auth!.organizationId;
    const result = await scoreAllLeads(organizationId);
    return ok(res, result);
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const result = await getLeadScore(req.params.id);
    if (!result) throw new NotFoundError("Lead score");
    return ok(res, result);
  }),
);

export default router;
