import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { ForbiddenError, NotFoundError } from "../lib/errors";
import { validate } from "../middlewares/validate";
import { requireAuth } from "../middlewares/auth";
import { hasPermission } from "../domain/rbac";
import { applyBranchScope } from "../services/records";
import { runConversion, type ConversionType } from "../services/conversions";
import { recordBodySchema } from "./workspace.routes";

/**
 * Single transactional endpoint for every Lead → Quote → Booking → Invoice
 * hand-off.
 *
 * The screens used to orchestrate these as several API calls (create target,
 * link relation, patch source). One slow request in the middle left the
 * workspace half-converted. Now the whole hand-off is one POST plus an
 * idempotency key, so a double-click or a retried fetch returns the first
 * result instead of a duplicate booking/invoice.
 */

const router = Router();
router.use(requireAuth);

const CONVERSION_TYPES = [
  "lead-to-customer",
  "lead-to-quotation",
  "itinerary-to-quotation",
  "quotation-to-booking",
  "booking-to-invoice",
] as const satisfies readonly ConversionType[];

const SOURCE_MODULE: Record<ConversionType, string> = {
  "lead-to-customer": "leads",
  "lead-to-quotation": "leads",
  "itinerary-to-quotation": "itineraries",
  "quotation-to-booking": "quotations",
  "booking-to-invoice": "bookings",
};

const TARGET_MODULE: Record<ConversionType, string> = {
  "lead-to-customer": "customers",
  "lead-to-quotation": "quotations",
  "itinerary-to-quotation": "quotations",
  "quotation-to-booking": "bookings",
  "booking-to-invoice": "finance",
};

const conversionSchema = z.object({
  type: z.enum(CONVERSION_TYPES),
  sourceId: z.string().min(1).max(64),
  /**
   * Client-generated UUID. Scoped per organisation, so two tenants may reuse
   * the same value without colliding.
   */
  idempotencyKey: z.string().min(8).max(120),
  /** Optional overrides for the target record (dates, amount, notes, fields). */
  target: recordBodySchema.partial().optional(),
});

router.post(
  "/",
  validate(conversionSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof conversionSchema>;
    const auth = req.auth!;
    const type = body.type;

    // A conversion both edits the source and creates a target record, so the
    // caller must be allowed to do both. Checked explicitly because this route
    // has no `:module` param for the generic guard to resolve.
    const sourceModule = SOURCE_MODULE[type];
    const targetModule = TARGET_MODULE[type];
    if (
      !hasPermission(auth.permissions, sourceModule, "edit") ||
      !hasPermission(auth.permissions, targetModule, "create")
    ) {
      throw new ForbiddenError(
        `Your role cannot convert ${sourceModule} into ${targetModule} records`,
      );
    }

    // Branch-scoped roles must not convert a record from a sibling branch by
    // guessing its id.
    const source = await prisma.record.findFirst({
      where: applyBranchScope(
        {
          id: body.sourceId,
          organizationId: auth.organizationId,
          deletedAt: null,
        },
        auth,
      ),
      select: { id: true, moduleId: true },
    });
    if (!source) throw new NotFoundError("Source record");
    if (source.moduleId !== sourceModule) {
      throw new NotFoundError("Source record");
    }

    const result = await runConversion({
      organizationId: auth.organizationId,
      userId: auth.userId,
      userName: auth.name ?? "System",
      type,
      sourceId: body.sourceId,
      idempotencyKey: body.idempotencyKey,
      target: body.target,
    });

    // The first call creates records (201); a replayed key returns the stored
    // response with 200 so clients can distinguish a replay from a new write.
    return ok(res, result, result.alreadyProcessed ? 200 : 201);
  }),
);

export default router;
