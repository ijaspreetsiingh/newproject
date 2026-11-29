import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { OnboardingWizard } from "@/features/onboarding/wizard";

export const Route = createFileRoute("/onboarding")({
  head: () =>
    meta(
      "Setup wizard",
      "Guided workspace setup: agency profile, first package, first enquiry form and a published landing page.",
    ),
  component: OnboardingWizard,
});
