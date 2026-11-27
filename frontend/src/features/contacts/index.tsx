/**
 * Contacts & Companies module — top-level orchestrator.
 *
 * Contacts and companies are deeply linked (a contact belongs to a company,
 * a company lists its contacts), so they live in a single module with a tab
 * bar. The module accepts an initial tab so the /companies route can land
 * directly on the Companies view while sharing the same state and data.
 */
import { useState, type ReactElement } from "react";
import { Users, Building2, Tag } from "lucide-react";
import { cn } from "@/lib/utils";
import { ContactsTab } from "./contacts";
import { CompaniesTab } from "./companies";
import { TagsTab } from "./tags";

type ModuleTab = "Contacts" | "Companies" | "Tags";

const TABS: { label: ModuleTab; icon: typeof Users; component: () => ReactElement }[] = [
  { label: "Contacts", icon: Users, component: ContactsTab },
  { label: "Companies", icon: Building2, component: CompaniesTab },
  { label: "Tags", icon: Tag, component: TagsTab },
];

export function ContactsModule({ initialTab = "Contacts" }: { initialTab?: ModuleTab }) {
  const [tab, setTab] = useState<ModuleTab>(initialTab);
  const active = TABS.find((t) => t.label === tab) ?? TABS[0]!;
  const ActiveComponent = active.component;

  return (
    <div>
      <div className="mb-5 inline-flex max-w-full flex-wrap gap-0.5 rounded-full bg-muted/70 p-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.label}
              onClick={() => setTab(t.label)}
              className={cn(
                "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all",
                tab === t.label
                  ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.10)]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>
      <ActiveComponent />
    </div>
  );
}

export { ContactsTab, CompaniesTab, TagsTab };
