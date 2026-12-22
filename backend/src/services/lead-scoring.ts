/**
 * Lead scoring.
 *
 * Scores a lead (0–100) based on observable attributes so sales teams can
 * prioritise. The score is stored on the record's `extra.score` field and
 * recomputed on demand via POST /lead-scoring/:id.
 *
 * Scoring factors:
 *   Stage        Hot=25, Warm=15, Cold=0
 *   Status       Qualified=20, Contacted=15, New=10, other=0
 *   Source       Referral=15, Website=10, Phone=8, Walk-in=5, other=0
 *   Amount       >₹1L=20, >₹50k=15, >₹25k=10, >₹10k=5, else=0
 *   Freshness    <7 days=10, <30 days=5, else=0
 *   Pax          >4=10, >2=5, else=0
 *
 * Total possible: 100.
 */

import { prisma } from "../lib/prisma";
import { parseJson } from "../lib/utils";

type ScoreFactors = {
  stage: number;
  status: number;
  source: number;
  amount: number;
  freshness: number;
  pax: number;
};

const STAGE_POINTS: Record<string, number> = { Hot: 25, Warm: 15, Cold: 0 };
const STATUS_POINTS: Record<string, number> = {
  Qualified: 20,
  Contacted: 15,
  New: 10,
};
const SOURCE_POINTS: Record<string, number> = {
  Referral: 15,
  Website: 10,
  Phone: 8,
  "Walk-in": 5,
};

const DAY_MS = 86_400_000;

function scoreStage(stage?: string | null): number {
  return STAGE_POINTS[stage ?? ""] ?? 0;
}

function scoreStatus(status: string): number {
  return STATUS_POINTS[status] ?? 0;
}

function scoreSource(source: string): number {
  return SOURCE_POINTS[source] ?? 0;
}

function scoreAmount(amount: number): number {
  if (amount > 100_000) return 20;
  if (amount > 50_000) return 15;
  if (amount > 25_000) return 10;
  if (amount > 10_000) return 5;
  return 0;
}

function scoreFreshness(createdAt: Date): number {
  const days = (Date.now() - createdAt.getTime()) / DAY_MS;
  if (days < 7) return 10;
  if (days < 30) return 5;
  return 0;
}

function scorePax(pax?: number | null): number {
  if (!pax) return 0;
  if (pax > 4) return 10;
  if (pax > 2) return 5;
  return 0;
}

export function computeLeadScore(record: {
  stage?: string | null;
  status: string;
  source: string;
  amount: number;
  createdAt: Date;
  pax?: number | null;
}): { score: number; factors: ScoreFactors } {
  const factors: ScoreFactors = {
    stage: scoreStage(record.stage),
    status: scoreStatus(record.status),
    source: scoreSource(record.source),
    amount: scoreAmount(record.amount),
    freshness: scoreFreshness(record.createdAt),
    pax: scorePax(record.pax),
  };
  const score = Math.min(
    100,
    factors.stage + factors.status + factors.source + factors.amount + factors.freshness + factors.pax,
  );
  return { score, factors };
}

export async function scoreLead(recordId: string): Promise<{ score: number; factors: ScoreFactors }> {
  const record = await prisma.record.findUnique({
    where: { id: recordId },
    select: {
      id: true,
      moduleId: true,
      stage: true,
      status: true,
      source: true,
      amount: true,
      pax: true,
      createdAt: true,
      extra: true,
    },
  });
  if (!record) throw new Error(`Record ${recordId} not found`);
  if (record.moduleId !== "leads") {
    throw new Error(`Record ${recordId} is not a lead (module=${record.moduleId})`);
  }

  const { score, factors } = computeLeadScore({
    stage: (record.stage ?? undefined) as string | undefined,
    status: record.status,
    source: record.source,
    amount: Number(record.amount),
    createdAt: record.createdAt,
    pax: (record.pax ?? undefined) as number | undefined,
  });

  const extra = parseJson<Record<string, unknown>>(record.extra, {});
  await prisma.record.update({
    where: { id: recordId },
    data: { extra: JSON.stringify({ ...extra, score, factors, scoredAt: new Date().toISOString() }) },
  });

  return { score, factors };
}

export async function scoreAllLeads(organizationId: string): Promise<{ scored: number }> {
  const leads = await prisma.record.findMany({
    where: { organizationId, moduleId: "leads", deletedAt: null },
    select: { id: true, moduleId: true, stage: true, status: true, source: true, amount: true, pax: true, createdAt: true, extra: true },
  });

  let scored = 0;
  for (const lead of leads) {
    const { score, factors } = computeLeadScore({
      stage: (lead.stage ?? undefined) as string | undefined,
      status: lead.status,
      source: lead.source,
      amount: Number(lead.amount),
      createdAt: lead.createdAt,
      pax: (lead.pax ?? undefined) as number | undefined,
    });
    const extra = parseJson<Record<string, unknown>>(lead.extra, {});
    await prisma.record.update({
      where: { id: lead.id },
      data: { extra: JSON.stringify({ ...extra, score, factors, scoredAt: new Date().toISOString() }) },
    });
    scored++;
  }

  return { scored };
}

export async function getLeadScore(recordId: string): Promise<{ score: number; factors: ScoreFactors } | null> {
  const record = await prisma.record.findUnique({
    where: { id: recordId },
    select: { extra: true },
  });
  if (!record) return null;
  const extra = parseJson<Record<string, unknown>>(record.extra, {});
  const score = typeof extra.score === "number" ? extra.score : null;
  const factors = extra.factors as ScoreFactors | undefined;
  if (score === null || !factors) return null;
  return { score, factors };
}
