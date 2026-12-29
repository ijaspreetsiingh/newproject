import type { ComponentType } from "react";
import { Navigate, createFileRoute } from "@tanstack/react-router";

import { ModuleRecordsWorkspace } from "@/features/modules/module-records";
import { GroupsWorkspace } from "@/features/groups/groups-workspace";
import { AgentsWorkspace } from "@/features/agents/agents-workspace";
import { TransfersWorkspace } from "@/features/transfers/transfers-workspace";
import { SupportWorkspace } from "@/features/support/support-workspace";
import { PageHeader, meta } from "@/components/crm/kit";

export const Route = createFileRoute("/m/$moduleId")({
  head: () => meta("Module workspace", "Workspace for a CRM module."),
  component: ModuleWorkspace,
});

/**
 * Modules whose generic CRUD screen has been replaced by a real workspace.
 * Keep old /m/:id links working by sending them to the canonical page.
 */
const MODULE_REDIRECTS = {
  customers: "/contacts",
  flights: "/flights",
  hotels: "/hotels",
  operations: "/live-operations",
  suppliers: "/suppliers",
  distribution: "/builder",
} as const;

type RedirectedModule = keyof typeof MODULE_REDIRECTS;

function isRedirectedModule(id: string): id is RedirectedModule {
  return id in MODULE_REDIRECTS;
}

/**
 * Modules with rich backend-backed workspaces. The generic CRUD records stay
 * available as their own tab inside each workspace, so old /m/:id links now
 * land on real functionality instead of a shallow record table.
 */
const RICH_MODULES: Record<string, { title: string; subtitle: string; Component: ComponentType }> = {
  groups: {
    title: "Groups",
    subtitle: "Group bookings, delegates, rooming lists, manifests and hotel room blocks",
    Component: GroupsWorkspace,
  },
  agents: {
    title: "Agents",
    subtitle: "B2B agent accounts, credit lines, commissions, KYC and sub-agents",
    Component: AgentsWorkspace,
  },
  transfers: {
    title: "Transfers",
    subtitle: "Fleet, drivers, rail/bus/cruise transport and transfer assignments",
    Component: TransfersWorkspace,
  },
  support: {
    title: "Support",
    subtitle: "Refund requests, approval workflow, knowledge base and customer feedback",
    Component: SupportWorkspace,
  },
};

function ModuleWorkspace() {
  const { moduleId } = Route.useParams();
  if (isRedirectedModule(moduleId)) {
    return <Navigate to={MODULE_REDIRECTS[moduleId]} replace />;
  }
  const rich = RICH_MODULES[moduleId];
  if (rich) {
    const RichComponent = rich.Component;
    return (
      <div className="space-y-5">
        <PageHeader title={rich.title} subtitle={rich.subtitle} />
        <RichComponent />
      </div>
    );
  }
  return <ModuleRecordsWorkspace moduleId={moduleId} />;
}
