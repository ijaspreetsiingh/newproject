import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, landingHead } from "@/components/marketing/landing-page";

/** Alias of `/` kept for old links and campaigns. */
export const Route = createFileRoute("/landing")({
  head: landingHead,
  component: LandingPage,
});
