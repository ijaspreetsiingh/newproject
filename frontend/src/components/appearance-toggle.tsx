/**
 * The one appearance switch: light → dark → liquid glass → light.
 *
 * Rendered by the CRM top bar and the platform console so all three themes are
 * reachable from every authenticated screen, not just Settings.
 */
import { Droplets, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAppearance, type Appearance } from "@/lib/theme";

const NEXT: Record<Appearance, Appearance> = {
  light: "dark",
  dark: "liquid",
  liquid: "light",
};

const LABELS: Record<Appearance, string> = {
  light: "Light",
  dark: "Dark",
  liquid: "Liquid glass",
};

export function AppearanceToggle({ className }: { className?: string }) {
  // The store syncs from the DOM after mount (see lib/theme), so the first
  // render stays deterministic for the SSR pass.
  const { appearance, setAppearance } = useAppearance();
  const next = NEXT[appearance];

  return (
    <button
      type="button"
      onClick={() => {
        setAppearance(next);
        toast(`Appearance: ${LABELS[next]}`);
      }}
      title={`Appearance: ${LABELS[appearance]} — switch to ${LABELS[next]}`}
      aria-label={`Appearance: ${LABELS[appearance]}. Switch to ${LABELS[next]}`}
      className={cn(
        "grid h-9 w-9 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        appearance === "liquid" && "text-primary",
        className,
      )}
    >
      {appearance === "dark" ? (
        <Moon className="h-4 w-4" />
      ) : appearance === "liquid" ? (
        <Droplets className="h-4 w-4" />
      ) : (
        <Sun className="h-4 w-4" />
      )}
    </button>
  );
}
