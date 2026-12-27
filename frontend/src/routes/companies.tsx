import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { CustomersWorkspace } from "@/features/contacts";

export const Route = createFileRoute("/companies")({
  head: () =>
    meta(
      "Customers · Companies",
      "Corporate travel accounts with GSTIN, credit terms, travel policy, outstanding dues and linked contacts.",
    ),
  component: () => <CustomersWorkspace initialView="companies" />,
});
