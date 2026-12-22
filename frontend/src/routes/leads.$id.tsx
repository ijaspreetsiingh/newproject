import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { Leads } from "./leads.index";

export const Route = createFileRoute("/leads/$id")({
  head: () =>
    meta("Lead Details", "Lead details — contact, trip, activity, follow-ups and meetings."),
  component: LeadDetailsRoute,
});

/**
 * A deep link such as /leads/<record id> opens the Leads list with the same
 * right-side details panel already open. Every screen uses that panel.
 */
function LeadDetailsRoute() {
  const { id } = Route.useParams();
  return <Leads initialLeadId={id} />;
}
