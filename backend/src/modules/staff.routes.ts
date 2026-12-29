import { prisma } from "../lib/prisma";
import { asyncHandler, ok } from "../lib/http";
import { NotFoundError } from "../lib/errors";
import { generateTemporaryPassword, hashPassword } from "../lib/password";
import { requirePermission } from "../middlewares/rbac";
import { readDataset, readValue, writeValue } from "../services/org-dataset";
import { createDatasetRouter } from "./dataset.routes";

type StaffProfile = {
  id: string;
  name: string;
  email: string;
  [key: string]: unknown;
};

const staffRouter = createDatasetRouter({
  settingsKey: "crmStaff",
  setup: (router) => {
    /**
     * Resets a sales executive's password. When the executive's email belongs
     * to a real workspace membership the login is actually reset and every
     * existing session is revoked; otherwise a one-time temporary password is
     * returned for the admin to share after creating the login.
     */
    router.post(
      "/executives/:id/reset-password",
      requirePermission("edit"),
      asyncHandler(async (req, res) => {
        const organizationId = req.auth!.organizationId;
        const executives = await readValue<StaffProfile[]>(organizationId, "crmStaff", "executives");
        const profile = (executives ?? []).find((row) => String(row.id) === req.params.id);
        if (!profile) throw new NotFoundError("Sales executive");

        // Cryptographically random temporary password (mixed classes) — the
        // old Math.random() suffix was predictable and guessable offline.
        const temporaryPassword = generateTemporaryPassword();
        const membership = profile.email
          ? await prisma.membership.findFirst({
              where: { organizationId, user: { email: profile.email } },
              include: { user: { select: { id: true } } },
            })
          : null;

        if (membership) {
          await prisma.user.update({
            where: { id: membership.userId },
            data: {
              passwordHash: await hashPassword(temporaryPassword),
              tokenVersion: { increment: 1 },
              loginAttempts: 0,
              lockedUntil: null,
            },
          });
        }

        const resetAt = new Date().toISOString();
        const next = (executives ?? []).map((row) =>
          String(row.id) === profile.id ? { ...row, lastPasswordResetAt: resetAt } : row,
        );
        await writeValue(organizationId, "crmStaff", "executives", next);

        return ok(res, {
          id: profile.id,
          email: profile.email,
          temporaryPassword,
          applied: Boolean(membership),
          sessionsRevoked: Boolean(membership),
        });
      }),
    );

    /** A compact view of the reporting hierarchy for the flow-chart screen. */
    router.get(
      "/hierarchy",
      requirePermission("view"),
      asyncHandler(async (req, res) => {
        const dataset = await readDataset(req.auth!.organizationId, "crmStaff");
        return ok(res, {
          admin: dataset["adminName"] ?? null,
          teams: dataset["teams"] ?? null,
          executives: dataset["executives"] ?? null,
        });
      }),
    );
  },
});

export default staffRouter;
