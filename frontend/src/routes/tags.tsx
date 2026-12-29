import { createFileRoute } from "@tanstack/react-router";
import { meta } from "@/components/crm/kit";
import { TagsSection } from "@/features/settings/tags-section";

export const Route = createFileRoute("/tags")({
  head: () => meta("Tags Management", "Manage tags across leads, contacts, companies and packages."),
  component: TagsPage,
});

function TagsPage() {
  return <TagsSection />;
}
