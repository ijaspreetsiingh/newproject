/**
 * Call analytics, kept as a pure function so the numbers can be tested
 * without a database.
 *
 * The rule is the same one the screen shows: count only what was logged. A
 * call with no outcome is not invented, and an empty log produces zeroes
 * rather than a friendly-looking placeholder.
 */

export type CallRow = {
  outcome: string;
  direction: string;
  durationMinutes: number;
  ownerName: string;
  calledAt: Date;
};

export type CallSummary = {
  days: number;
  total: number;
  answered: number;
  converted: number;
  noAnswer: number;
  connectRate: number;
  conversionRate: number;
  totalMinutes: number;
  averageMinutes: number;
  byOutcome: Array<{ outcome: string; count: number }>;
  byDirection: { Inbound: number; Outbound: number };
  byOwner: Array<{ owner: string; calls: number; converted: number; minutes: number }>;
  byHour: Array<{ hour: number; count: number }>;
  peakHour: { hour: number; count: number } | null;
};

/** "Answered" means a human picked up — no answer and busy are not answers. */
const NO_CONNECTION_OUTCOMES = new Set(["No answer", "Busy", "Switch Off"]);
const isAnswered = (outcome: string) => !NO_CONNECTION_OUTCOMES.has(outcome);

export function summariseCalls(rows: readonly CallRow[], days = 90): CallSummary {
  const answered = rows.filter((row) => isAnswered(row.outcome));
  const converted = rows.filter((row) => row.outcome === "Converted").length;
  const totalMinutes = rows.reduce((sum, row) => sum + (Number(row.durationMinutes) || 0), 0);

  const outcomes = new Map<string, number>();
  const owners = new Map<string, { calls: number; converted: number; minutes: number }>();
  const hours = Array.from({ length: 24 }, () => 0);

  for (const row of rows) {
    outcomes.set(row.outcome, (outcomes.get(row.outcome) ?? 0) + 1);

    const key = row.ownerName?.trim() || "Unassigned";
    const owner = owners.get(key) ?? { calls: 0, converted: 0, minutes: 0 };
    owner.calls += 1;
    owner.minutes += Number(row.durationMinutes) || 0;
    if (row.outcome === "Converted") owner.converted += 1;
    owners.set(key, owner);

    hours[row.calledAt.getHours()] += 1;
  }

  const peakHour = hours.reduce(
    (best, count, hour) => (count > best.count ? { hour, count } : best),
    { hour: 0, count: 0 },
  );

  return {
    days,
    total: rows.length,
    answered: answered.length,
    converted,
    noAnswer: rows.filter((row) => !isAnswered(row.outcome)).length,
    connectRate: rows.length > 0 ? Math.round((answered.length / rows.length) * 100) : 0,
    conversionRate: answered.length > 0 ? Math.round((converted / answered.length) * 100) : 0,
    totalMinutes,
    averageMinutes:
      answered.length > 0 ? Math.round((totalMinutes / answered.length) * 10) / 10 : 0,
    byOutcome: [...outcomes.entries()]
      .map(([outcome, count]) => ({ outcome, count }))
      .sort((a, b) => b.count - a.count),
    byDirection: {
      Inbound: rows.filter((row) => row.direction === "Inbound").length,
      Outbound: rows.filter((row) => row.direction === "Outbound").length,
    },
    byOwner: [...owners.entries()]
      .map(([owner, value]) => ({ owner, ...value }))
      .sort((a, b) => b.calls - a.calls)
      .slice(0, 12),
    byHour: hours.map((count, hour) => ({ hour, count })),
    peakHour: peakHour.count > 0 ? peakHour : null,
  };
}
