/**
 * Packages & Inventory workspace.
 *
 * Everything an agency sells is set up here, in one place: tour packages,
 * hotels, flights, transport, services and sightseeing. The six main tabs stay
 * on one page, so an agent does not jump between separate pages to finish one
 * setup. Related setup screens (hotel master, room categories, rates,
 * availability) sit as sub-tabs under their main tab.
 */
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, SegmentedControl, TabBar } from "@/components/crm/kit";
import { TourPackagesTab } from "./tour-packages";
import {
  HotelAvailabilityTab,
  PackageHotelsTab,
  RoomCategoriesTab,
} from "./package-hotels";
import { FlightDatesTab, FlightInventoryTab } from "./flights";
import { CityTransportTab } from "./transport";
import {
  AdditionalServicesTab,
  GroupDeparturesTab,
  OneDayPackagesTab,
  WebPackagesTab,
} from "./services";
import { SightseeingTab } from "./sightseeing";

export type InventorySection =
  | "packages"
  | "hotels"
  | "flights"
  | "transport"
  | "services"
  | "sightseeing";

const SECTIONS: { key: InventorySection; label: string; hint: string }[] = [
  {
    key: "packages",
    label: "Tour Packages",
    hint: "Ready-made trips you sell. Build a package once, then reuse it in quotations, bookings and invoices.",
  },
  {
    key: "hotels",
    label: "Hotels",
    hint: "Hotel properties live in Master Listings. Configure room categories, seasonal SGL/DBL/TRPL rates and date-wise room availability here.",
  },
  {
    key: "flights",
    label: "Flights",
    hint: "Seat blocks you hold with airlines, and flight dates linked to your packages.",
  },
  {
    key: "transport",
    label: "Transport",
    hint: "Vehicles live in Master Listings. Configure city-wise per-km cab rates, driver allowance and night halt charges here.",
  },
  {
    key: "services",
    label: "Services",
    hint: "Extra products you sell: add-on services, web packages, one-day tours and group departures.",
  },
  {
    key: "sightseeing",
    label: "Sightseeing",
    hint: "Attractions with per-person, per-vehicle or fixed rates and guide charges.",
  },
];

const SUB_TABS: Partial<Record<InventorySection, { key: string; label: string }[]>> = {
  hotels: [
    { key: "rates", label: "Room Rates" },
    { key: "rooms", label: "Room Categories" },
    { key: "availability", label: "Availability" },
  ],
  flights: [
    { key: "inventory", label: "Seat Blocks" },
    { key: "dates", label: "Flight Dates" },
  ],
  transport: [{ key: "rates", label: "City Rates" }],
  services: [
    { key: "services", label: "Add-on Services" },
    { key: "web", label: "Web Packages" },
    { key: "day", label: "One-Day Tours" },
    { key: "groups", label: "Group Departures" },
  ],
};

function sectionBody(section: InventorySection, sub: string) {
  if (section === "packages") return <TourPackagesTab />;
  if (section === "sightseeing") return <SightseeingTab />;
  if (section === "hotels") {
    if (sub === "rooms") return <RoomCategoriesTab />;
    if (sub === "availability") return <HotelAvailabilityTab />;
    return <PackageHotelsTab />;
  }
  if (section === "flights") {
    return sub === "dates" ? <FlightDatesTab /> : <FlightInventoryTab />;
  }
  if (section === "transport") {
    return <CityTransportTab />;
  }
  if (sub === "web") return <WebPackagesTab />;
  if (sub === "day") return <OneDayPackagesTab />;
  if (sub === "groups") return <GroupDeparturesTab />;
  return <AdditionalServicesTab />;
}

export function PackagesWorkspace({
  initialSection = "packages",
}: {
  initialSection?: InventorySection;
}) {
  const [section, setSection] = useState<InventorySection>(initialSection);
  const [sub, setSub] = useState(() => SUB_TABS[initialSection]?.[0]?.key ?? "");

  const active = SECTIONS.find((item) => item.key === section) ?? SECTIONS[0]!;
  const subs = SUB_TABS[section];
  const activeSub = sub || subs?.[0]?.key || "";

  const changeSection = (label: string) => {
    const next = SECTIONS.find((item) => item.label === label);
    if (!next) return;
    setSection(next.key);
    setSub(SUB_TABS[next.key]?.[0]?.key ?? "");
  };

  return (
    <div>
      <PageHeader
        title="Packages & Inventory"
        subtitle="Seasonal rate cards, room/seat inventory and tour packages. Base hotels, transports, activities and flights come from Master Listings."
        actions={
          <Button variant="outline" size="sm" asChild>
            <Link to="/master-listings">
              Base Catalog (Master Listings)
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </Button>
        }
      />

      <TabBar
        tabs={SECTIONS.map((item) => item.label)}
        value={active.label}
        onChange={changeSection}
        className="mb-3"
      />

      <div className="mb-4 flex flex-col gap-2 rounded-[14px] border border-border/70 bg-muted/25 px-3.5 py-2.5 sm:flex-row sm:items-center">
        <p className="text-[12.5px] leading-relaxed text-muted-foreground">
          <span className="font-semibold text-foreground">{active.label}:</span> {active.hint}
        </p>
        {subs && subs.length > 1 && (
          <div className="sm:ml-auto">
            <SegmentedControl
              value={activeSub}
              onChange={setSub}
              options={subs.map((item) => ({ value: item.key, label: item.label }))}
            />
          </div>
        )}
      </div>

      {sectionBody(section, activeSub)}
    </div>
  );
}

export function PackagesModule() {
  return <PackagesWorkspace />;
}

export { TourPackagesTab };
