/**
 * Packages & Inventory module — top-level orchestrator.
 * Renders the tab bar and the active sub-module. Each tab is a self-contained
 * component with its own CRUD; this file just switches between them.
 */
import { useState, type ReactElement } from "react";
import {
  Box,
  MapPin,
  BedDouble,
  Camera,
  Car,
  Bus,
  Plane,
  PlaneTakeoff,
  ShieldCheck,
  Globe,
  CalendarDays,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

import { TourPackagesTab } from "./tour-packages";
import { PackageHotelsTab, RoomCategoriesTab, HotelAvailabilityTab } from "./package-hotels";
import { SightseeingTab } from "./sightseeing";
import { CityTransportTab, VehicleTypesTab } from "./transport";
import { FlightInventoryTab, FlightDatesTab } from "./flights";
import {
  AdditionalServicesTab,
  WebPackagesTab,
  OneDayPackagesTab,
  GroupDeparturesTab,
} from "./services";

type TabDef = { label: string; icon: typeof Box; component: () => ReactElement };

const TABS: TabDef[] = [
  { label: "Tour Packages", icon: MapPin, component: TourPackagesTab },
  { label: "Package Hotels", icon: BedDouble, component: PackageHotelsTab },
  { label: "Room Categories", icon: BedDouble, component: RoomCategoriesTab },
  { label: "Hotel Availability", icon: CalendarDays, component: HotelAvailabilityTab },
  { label: "Sightseeing", icon: Camera, component: SightseeingTab },
  { label: "City Transport", icon: Car, component: CityTransportTab },
  { label: "Vehicle Types", icon: Bus, component: VehicleTypesTab },
  { label: "Flight Inventory", icon: Plane, component: FlightInventoryTab },
  { label: "Flight Dates", icon: PlaneTakeoff, component: FlightDatesTab },
  { label: "Additional Services", icon: ShieldCheck, component: AdditionalServicesTab },
  { label: "Web Packages", icon: Globe, component: WebPackagesTab },
  { label: "One-Day Packages", icon: CalendarDays, component: OneDayPackagesTab },
  { label: "Group Departures", icon: Users, component: GroupDeparturesTab },
];

export function PackagesModule() {
  const [tab, setTab] = useState("Tour Packages");
  const active = TABS.find((t) => t.label === tab) ?? TABS[0]!;
  const ActiveComponent = active.component;

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[204px_minmax(0,1fr)] xl:grid-cols-[232px_minmax(0,1fr)] lg:gap-6">
      <aside className="min-w-0 lg:sticky lg:top-[72px] lg:self-start">
        <p className="mb-2 px-2 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">
          Inventory
        </p>
        <div className="flex gap-1 overflow-x-auto rounded-[16px] border border-border/70 bg-card p-1.5 lg:flex-col lg:overflow-visible">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                onClick={() => setTab(t.label)}
                className={cn(
                  "flex shrink-0 items-center gap-2 whitespace-nowrap rounded-[11px] px-3 py-2 text-left text-[12.5px] font-medium transition-colors lg:w-full",
                  tab === t.label
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {t.label}
              </button>
            );
          })}
        </div>
      </aside>
      <div className="min-w-0">
        <ActiveComponent />
      </div>
    </div>
  );
}

export {
  TourPackagesTab,
  PackageHotelsTab,
  RoomCategoriesTab,
  HotelAvailabilityTab,
  SightseeingTab,
  CityTransportTab,
  VehicleTypesTab,
  FlightInventoryTab,
  FlightDatesTab,
  AdditionalServicesTab,
  WebPackagesTab,
  OneDayPackagesTab,
  GroupDeparturesTab,
};
