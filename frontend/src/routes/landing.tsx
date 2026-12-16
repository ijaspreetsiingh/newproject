import { createFileRoute } from "@tanstack/react-router";
import { LandingPage } from "@/components/marketing/landing-page";

export const Route = createFileRoute("/landing")({
  head: () => ({
    title: "travl.js — The operating system for travel agencies",
    meta: [
      {
        name: "description",
        content:
          "Leads, itineraries, GST-ready quotations, invoices and operations in one fast workspace built for travel agencies.",
      },
      { property: "og:title", content: "travl.js — The operating system for travel agencies" },
      { property: "og:description", content:
          "Leads, itineraries, GST-ready quotations, invoices and operations in one fast workspace built for travel agencies.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LandingPage,
});
