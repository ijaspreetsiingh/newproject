/* ==========================================================================
   Calendar days, in the organisation's timezone.

   A CRM runs on "today": what is late, what departs, which price expired. The
   server clock is often UTC, which is still yesterday for a Mumbai office until
   5:30am. Every comparison involving a date goes through here.
   ========================================================================== */

/** Today's date in the organisation's own timezone, as `yyyy-mm-dd`. */
export const todayIn = (timeZone: string): string => {
  const read = (tz: string) => {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).formatToParts(new Date());
    const part = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
    return `${part("year")}-${part("month")}-${part("day")}`;
  };
  try {
    return read(timeZone);
  } catch {
    return read("UTC");
  }
};

/** Whole days before an ISO date, as an ISO date. */
export const isoDaysBefore = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);

/** Whole days after an ISO date, as an ISO date. */
export const isoDaysAfter = (iso: string, days: number) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
