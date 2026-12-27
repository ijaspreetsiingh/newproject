import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { CustomersWorkspace } from "@/features/contacts";

export const Route = createFileRoute("/contacts")({
  head: () =>
    meta(
      "Customers",
      "Unified traveller contacts and corporate accounts — phone, WhatsApp, passport validity, GSTIN and history.",
    ),
  component: () => <CustomersWorkspace initialView="contacts" />,
});
