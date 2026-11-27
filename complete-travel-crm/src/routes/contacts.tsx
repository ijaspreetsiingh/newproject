import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { ContactsModule } from "@/features/contacts";

export const Route = createFileRoute("/contacts")({
  head: () =>
    meta(
      "Contacts",
      "Manage customer contacts, companies, tags, birthdays and full communication history.",
    ),
  component: () => <ContactsModule initialTab="Contacts" />,
});
