/**
 * Transition API.
 *
 * GET    /transitions/rules/:moduleId   – valid next statuses for a module
 * POST   /transitions/validate          – check if a transition is allowed
 * POST   /transitions/apply             – apply a validated transition
 *
 * The apply endpoint validates the transition, updates the record status inside
 * a transaction, records an audit event, and optionally creates a follow-up
 * task. Callers that need cross-module preconditions (e.g. "booking needs
 * supplier confirmation") should validate those first via GET /transitions/rules,
 * then call apply with confidence.
 */

import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { BadRequestError, NotFoundError } from "../lib/errors";
import { validate } from "../middlewares/validate";
import { prisma } from "../lib/prisma";
import { applyBranchScope } from "../services/records";
import {
  assertTransition,
  canTransition,
  validTransitions,
  type TransitionRule,
} from "../services/transitions";
import { recordAudit } from "../services/audit";
import { parseJson, stringifyJson } from "../lib/utils";

const router = Router();
router.use(requireAuth);

const validateSchema = z.object({
  moduleId: z.string().min(1),
  fromStatus: z.string().min(1),
  toStatus: z.string().min(1),
  recordExtra: z.record(z.string(), z.unknown()).optional().default({}),
  preconditions: z
    .array(
      z.object({
        satisfied: z.boolean(),
        description: z.string().min(1),
      }),
    )
    .optional()
    .default([]),
});

const applySchema = z.object({
  moduleId: z.string().min(1),
  recordId: z.string().min(1),
  toStatus: z.string().min(1),
  notes: z.string().optional(),
});

/** List valid next statuses for a module + current status. */
router.get(
  "/rules/:moduleId",
  asyncHandler(async (req, res) => {
    const { moduleId } = req.params;
    const { currentStatus } = req.query as Record<string, string | undefined>;
    if (!currentStatus) {
      throw new BadRequestError("currentStatus query param is required");
    }
    const rules = validTransitions(moduleId, currentStatus);
    return ok(res, { moduleId, currentStatus, transitions: rules });
  }),
);

/** Check whether a transition is allowed (dry run, no write). */
router.post(
  "/validate",
  validate(validateSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof validateSchema>;
    const auth = req.auth!;
    const check = canTransition({
      moduleId: body.moduleId,
      fromStatus: body.fromStatus,
      toStatus: body.toStatus,
      roleKey: auth.roleKey,
      recordExtra: body.recordExtra,
      preconditions: body.preconditions,
    });
    return ok(res, check);
  }),
);

/** Apply a validated transition to a record. */
router.post(
  "/apply",
  validate(applySchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof applySchema>;
    const auth = req.auth!;
    const organizationId = auth.organizationId;

    const existing = await prisma.record.findFirst({
      where: applyBranchScope(
        {
          id: body.recordId,
          organizationId,
          deletedAt: null,
        },
        auth,
      ),
    });
    if (!existing) throw new NotFoundError("Record");

    const rule = assertTransition({
      moduleId: existing.moduleId,
      fromStatus: existing.status,
      toStatus: body.toStatus,
      roleKey: auth.roleKey,
      recordExtra: parseJson<Record<string, unknown>>(existing.extra, {}),
    });

    const extra = parseJson<Record<string, unknown>>(existing.extra, {});
    const nextExtra = {
      ...extra,
      ...(body.notes ? { lastTransitionNote: body.notes } : {}),
      lastTransitionedAt: new Date().toISOString(),
      lastTransitionedBy: auth.userId,
    };

    const dueAt = rule.taskDueDays
      ? new Date(Date.now() + rule.taskDueDays * 86_400_000).toISOString().slice(0, 10)
      : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.record.update({
        where: { id: existing.id },
        data: {
          status: body.toStatus,
          extra: stringifyJson(nextExtra),
          updatedById: auth.userId,
        },
      });

      await recordAudit({
        organizationId,
        action: "Status changed",
        moduleId: existing.moduleId,
        recordId: existing.id,
        label: `${existing.moduleId} ${existing.reference || existing.id}: ${existing.status} → ${body.toStatus}`,
        req,
        tx,
      });

      // Auto-create a follow-up task when the rule says so.
      if (rule.createsTask && rule.taskTitle) {
        await tx.task.create({
          data: {
            organizationId,
            title: rule.taskTitle,
            type: "Workflow transition",
            ownerId: auth.userId,
            ownerName: auth.name ?? "System",
            date: dueAt ?? new Date().toISOString().slice(0, 10),
            priority: "Medium",
            done: false,
            notes: `Auto-created on status transition: ${existing.status} → ${body.toStatus}`,
            relatedModule: existing.moduleId,
            relatedRecordId: existing.id,
            createdById: auth.userId,
          },
        });
      }

      return record;
    });

    return ok(res, { record: updated, rule });
  }),
);

export default router;
