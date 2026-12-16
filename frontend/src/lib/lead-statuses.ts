import { useModuleStatuses } from "@/lib/api/hooks";

/**
 * The workspace pipeline for leads.
 *
 * Settings used to expose a status list that no leads screen ever read, which
 * meant a saved pipeline was invisible in daily work. Everything that offers a
 * lead status (Kanban, tabs, filters, status dialogs) now reads this hook, and
 * the API stores exactly the labels configured here.
 *
 * While the catalogue is loading — or if it cannot be read — the shipped
 * defaults keep the board usable instead of showing an empty pipeline.
 */
export const DEFAULT_LEAD_STATUSES = [
  "New",
  "Contacted",
  "Qualified",
  "Quoted",
  "Won",
  "Lost",
];

export function useLeadStatuses() {
  const query = useModuleStatuses();
  const leadModule = query.data?.modules.find((module) => module.id === "leads");
  const statuses =
    leadModule && leadModule.statuses.length > 0 ? leadModule.statuses : DEFAULT_LEAD_STATUSES;

  return {
    statuses,
    customised: leadModule?.customised ?? false,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
  };
}

/** True when a lead status means the deal is won, whatever the agency calls it. */
export function isWonStatus(status: string): boolean {
  return /(won|converted|booked|confirmed|closed)/i.test(status);
}

/** True when a lead status means the deal is lost, whatever the agency calls it. */
export function isLostStatus(status: string): boolean {
  return /(lost|not interested|dropped|junk|invalid)/i.test(status);
}
