import { Navigate, createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { PackagesWorkspace, type InventorySection } from "@/features/packages";

/**
 * Old bookmarks such as /inventory/hotels open the same unified Packages &
 * Inventory workspace on the matching tab, so no link breaks.
 */
const SECTION_MAP: Record<string, InventorySection> = {
  hotels: "hotels",
  flights: "flights",
  transport: "transport",
  services: "services",
  sightseeing: "sightseeing",
};

export const Route = createFileRoute("/inventory/$section")({
  head: () =>
    meta(
      "Packages & Inventory",
      "Manage tour packages, hotels, flights, transport, services and sightseeing inventory in one place.",
    ),
  component: InventoryScreen,
});

function InventoryScreen() {
  const { section } = Route.useParams();
  const mapped = SECTION_MAP[section];
  if (!mapped) return <Navigate to="/packages" replace />;
  return <PackagesWorkspace key={mapped} initialSection={mapped} />;
}
