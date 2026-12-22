import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { PackagesModule } from "@/features/packages";

export const Route = createFileRoute("/packages")({
  head: () =>
    meta(
      "Packages & Inventory",
      "Set up tour packages, hotels, flights, transport, services and sightseeing in one place, then reuse them in quotations, bookings and invoices.",
    ),
  component: PackagesModule,
});
