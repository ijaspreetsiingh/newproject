/**
 * Customers & Companies — single unified real-world workspace.
 *
 * Most travel agencies work with people (travellers / B2C clients) every day
 * and corporate accounts (B2B / GSTIN / credit terms) when needed. Both share
 * one sidebar entry ("Customers") with a crisp view switcher, while keeping
 * `/contacts` and `/companies` deep-links fully functional.
 */
import { useState } from "react";
import { Building2, Users } from "lucide-react";
import { SegmentedControl } from "@/components/crm/kit";
import { ContactsTab } from "./contacts";
import { CompaniesTab } from "./companies";
import { TagsTab } from "./tags";

export type CustomersView = "contacts" | "companies";

export function ContactsModule({
  initialTab = "Contacts",
}: {
  initialTab?: "Contacts" | "Companies" | "Tags";
}) {
  const initialView: CustomersView = initialTab === "Companies" ? "companies" : "contacts";
  return <CustomersWorkspace initialView={initialView} />;
}

export function CustomersWorkspace({
  initialView = "contacts",
}: {
  initialView?: CustomersView;
}) {
  const [view, setView] = useState<CustomersView>(initialView);

  const switcher = (
    <SegmentedControl
      options={[
        {
          value: "contacts" as const,
          label: "Contacts",
          icon: <Users className="h-3.5 w-3.5" />,
        },
        {
          value: "companies" as const,
          label: "Companies",
          icon: <Building2 className="h-3.5 w-3.5" />,
        },
      ]}
      value={view}
      onChange={setView}
    />
  );

  return view === "companies" ? (
    <CompaniesTab switcher={switcher} />
  ) : (
    <ContactsTab switcher={switcher} />
  );
}

export { ContactsTab, CompaniesTab, TagsTab };
