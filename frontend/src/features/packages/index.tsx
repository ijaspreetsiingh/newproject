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
import { PageHeader, SegmentedControl, TabBar } from "@/components/crm/kit";
import { TourPackagesTab } from "./tour-packages";
import {
  HotelAvailabilityTab,
  HotelMasterTab,
  PackageHotelsTab,
  RoomCategoriesTab,
} from "./package-hotels";
import { FlightDatesTab, FlightInventoryTab } from "./flights";
import { CityTransportTab, VehicleTypesTab } from "./transport";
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
    hint: "Add each hotel once. Set its room categories, nightly rates and room availability from the tabs below — no need to visit other pages.",
  },
  {
    key: "flights",
    label: "Flights",
    hint: "Seat blocks you hold with airlines, and flight dates linked to your packages.",
  },
  {
    key: "transport",
    label: "Transport",
    hint: "Add vehicle types once, then set city-wise per-km cab rates for each vehicle.",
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
    { key: "hotels", label: "Hotels" },
    { key: "rooms", label: "Room Categories" },
    { key: "rates", label: "Room Rates" },
    { key: "availability", label: "Availability" },
  ],
  flights: [
    { key: "inventory", label: "Seat Blocks" },
    { key: "dates", label: "Flight Dates" },
  ],
  transport: [
    { key: "rates", label: "City Rates" },
    { key: "vehicles", label: "Vehicle Types" },
  ],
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
    if (sub === "rates") return <PackageHotelsTab />;
    if (sub === "availability") return <HotelAvailabilityTab />;
    return <HotelMasterTab />;
  }
  if (section === "flights") {
    return sub === "dates" ? <FlightDatesTab /> : <FlightInventoryTab />;
  }
  if (section === "transport") {
    return sub === "vehicles" ? <VehicleTypesTab /> : <CityTransportTab />;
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
        subtitle="Set up everything you sell in one place: packages, hotels, flights, transport, services and sightseeing. Each item is set up once and reused in quotations, bookings and invoices."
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
