/**
 * Server-side enforcement of the limits that are sold on a plan.
 *
 * The Billing screen used to *display* branch and booking limits without ever
 * checking them, so a Starter workspace could keep adding inventory forever.
 * Seats were already enforced in members.routes; this helper gives every other
 * meter the same behaviour.
 */
import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";
import { ForbiddenError } from "../lib/errors";

export type PlanMetric = "seats" | "branches" | "bookings";

const LABELS: Record<PlanMetric, string> = {
  seats: "team members",
  branches: "branches",
  bookings: "bookings",
};

/**
 * Throws before a create when the workspace has already reached its cap.
 *
 * `current` is passed in by the caller because each caller already knows how to
 * count the right rows (active branches, live bookings, ...), avoiding a second
 * query with a subtly different definition.
 */
export async function assertWithinPlanLimit(
  organizationId: string,
  metric: PlanMetric,
  current: number,
): Promise<void> {
  const subscription = await prisma.subscription.findUnique({
    where: { organizationId },
    select: { planKey: true },
  });
  if (!subscription) return; // grandfathered workspace with no subscription row

  const plan = await prisma.plan.findUnique({
    where: { key: subscription.planKey },
    select: { name: true, limits: true },
  });
  if (!plan) return;

  const limits = parseJson<Record<string, number>>(plan.limits, {});
  const limit = limits[metric];
  if (typeof limit !== "number" || limit < 1) return; // 0/absent means unlimited

  if (current >= limit) {
    throw new ForbiddenError(
      `Your ${plan.name} plan includes ${limit} ${LABELS[metric]}. Upgrade your plan to add more.`,
    );
  }
}
