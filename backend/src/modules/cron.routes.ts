import { Router } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { asyncHandler } from "../lib/http";
import { env } from "../config/env";
import { NotFoundError, UnauthorizedError } from "../lib/errors";
import { runSchedulerTick } from "../services/scheduler-tick";
import { logger } from "../lib/logger";

/**
 * External scheduler endpoint.
 *
 * Disabled (404) unless CRON_SECRET is configured; callers must present the
 * secret in `x-cron-secret` or `Authorization: Bearer <secret>`. It runs the
 * same jobs as the in-process schedulers and is idempotent, so an external
 * cron / Netlify scheduled function can drive a serverless deployment.
 */
const router = Router();

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

router.post(
  "/tick",
  asyncHandler(async (req, res) => {
    const configured = env.CRON_SECRET;
    if (!configured) throw new NotFoundError("Endpoint");
    const header = req.header("authorization") ?? "";
    const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
    const supplied = req.header("x-cron-secret") || bearer;
    if (
      !supplied ||
      digest(supplied).length !== digest(configured).length ||
      !timingSafeEqual(digest(supplied), digest(configured))
    ) {
      throw new UnauthorizedError("Invalid cron secret");
    }
    const requested = String((req.body as { jobs?: unknown } | undefined)?.jobs ?? "")
      .split(",")
      .map((name) => name.trim())
      .filter(Boolean);
    const outcome = await runSchedulerTick(requested.length ? requested : undefined);
    if (outcome.failed > 0) {
      logger.warn({ failed: outcome.failed, results: outcome.results }, "Cron tick completed with failures");
    }
    res.status(outcome.failed > 0 ? 500 : 200).json({
      success: outcome.failed === 0,
      data: {
        ok: outcome.ok,
        failed: outcome.failed,
        results: outcome.results,
      },
    });
  }),
);

export default router;
