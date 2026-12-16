import { createFileRoute } from "@tanstack/react-router";
import { LandingPage, landingHead } from "@/components/marketing/landing-page";

/**
 * The public marketing site. It stays at `/` for everyone, signed in or not,
 * so the SaaS landing page is always the first thing a visitor sees.
 */
export const Route = createFileRoute("/")({
  head: landingHead,
  component: LandingPage,
});
