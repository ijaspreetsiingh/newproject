import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { ContactsModule } from "@/features/contacts";

export const Route = createFileRoute("/companies")({
  head: () =>
    meta(
      "Companies",
      "Manage corporate clients, contacts, travel policy, cost centres and consolidated billing.",
    ),
  component: () => <ContactsModule initialTab="Companies" />,
});
