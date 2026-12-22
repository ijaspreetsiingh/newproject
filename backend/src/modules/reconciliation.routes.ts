/**
 * Payment Reconciliation API.
 *
 * GET    /reconciliation/summary             Dashboard summary of matched/unmatched payments
 * POST   /reconciliation/run                 Trigger a manual batch reconciliation run
 * GET    /reconciliation/statement           Imported bank statement lines with match suggestions
 * POST   /reconciliation/statement/import    Import rows parsed from a bank statement CSV
 * POST   /reconciliation/statement/:id/match Match one bank line to a recorded payment
 * POST   /reconciliation/statement/:id/unmatch Unmatch a bank line
 * DELETE /reconciliation/statement/:id       Delete a bank line (releases its payment first)
 */

import { Router } from "express";
import { z } from "zod";
import { asyncHandler, ok } from "../lib/http";
import { requireAuth } from "../middlewares/auth";
import { requirePermission } from "../middlewares/rbac";
import { validate } from "../middlewares/validate";
import {
  deleteBankLine,
  getBankStatement,
  getReconciliationSummary,
  importBankStatementLines,
  matchBankLine,
  runBatchReconciliation,
  unmatchBankLine,
} from "../services/reconciliation";

const router = Router();
router.use(requireAuth);
router.use(requirePermission("view"));

const importSchema = z.object({
  rows: z
    .array(
      z.object({
        date: z.string().min(4).max(40),
        description: z.string().max(300).optional(),
        reference: z.string().max(120).optional(),
        amount: z.coerce.number().finite(),
        direction: z.enum(["credit", "debit"]).optional(),
        balance: z.coerce.number().finite().nullable().optional(),
      }),
    )
    .min(1)
    .max(2000),
});

const matchSchema = z.object({
  paymentId: z.string().min(1),
});

function rangeFromQuery(query: Record<string, unknown>): { from?: Date; to?: Date } {
  const parse = (value: unknown): Date | undefined => {
    if (typeof value !== "string" || !value.trim()) return undefined;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
  };
  return { from: parse(query.from), to: parse(query.to) };
}

router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const { from, to } = req.query as { from?: string; to?: string };
    const summary = await getReconciliationSummary(
      req.auth!.organizationId,
      from ? new Date(from) : undefined,
      to ? new Date(to) : undefined,
    );
    return ok(res, summary);
  }),
);

router.post(
  "/run",
  requirePermission("edit"),
  asyncHandler(async (req, res) => {
    const result = await runBatchReconciliation(req.auth!.organizationId);
    return ok(res, result);
  }),
);

router.get(
  "/statement",
  asyncHandler(async (req, res) => {
    const { from, to } = rangeFromQuery(req.query as Record<string, unknown>);
    const statement = await getBankStatement(req.auth!.organizationId, from, to);
    return ok(res, statement);
  }),
);

router.post(
  "/statement/import",
  requirePermission("edit"),
  validate(importSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof importSchema>;
    const result = await importBankStatementLines(
      req.auth!.organizationId,
      req.auth!.userId,
      body.rows,
    );
    return ok(res, result);
  }),
);

router.post(
  "/statement/:id/match",
  requirePermission("edit"),
  validate(matchSchema),
  asyncHandler(async (req, res) => {
    const body = req.body as z.infer<typeof matchSchema>;
    const result = await matchBankLine(
      req.auth!.organizationId,
      req.params.id,
      body.paymentId,
      req.auth!.userId,
    );
    return ok(res, result);
  }),
);

router.post(
  "/statement/:id/unmatch",
  requirePermission("edit"),
  asyncHandler(async (req, res) => {
    const result = await unmatchBankLine(
      req.auth!.organizationId,
      req.params.id,
      req.auth!.userId,
    );
    return ok(res, result);
  }),
);

router.delete(
  "/statement/:id",
  requirePermission("edit"),
  asyncHandler(async (req, res) => {
    const result = await deleteBankLine(
      req.auth!.organizationId,
      req.params.id,
      req.auth!.userId,
    );
    return ok(res, result);
  }),
);

export default router;
