import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { PackagesModule } from "@/features/packages";

export const Route = createFileRoute("/packages")({
  head: () =>
    meta(
      "Packages & Inventory",
      "Manage tour packages, hotel rates, sightseeing, transport, vehicle types, flight inventory and web packages.",
    ),
  component: PackagesModule,
});
