/**
 * Reactively reads the current appearance from html[data-appearance].
 *
 * Returns 'liquid' | 'light' | 'dark'. Updates whenever the attribute changes
 * (e.g. from the AppearanceToggle) without needing a React context, using a
 * MutationObserver on the document element.
 */
import { useState, useEffect } from "react";

export type Appearance = "light" | "dark" | "liquid";

function readAppearance(): Appearance {
  if (typeof document === "undefined") return "light";
  const v = document.documentElement.dataset["appearance"];
  if (v === "liquid" || v === "dark" || v === "light") return v;
  return "light";
}

export function useAppearance(): Appearance {
  const [appearance, setAppearance] = useState<Appearance>(readAppearance);

  useEffect(() => {
    const el = document.documentElement;
    const obs = new MutationObserver(() => setAppearance(readAppearance()));
    obs.observe(el, { attributes: true, attributeFilter: ["data-appearance"] });
    // Sync once in case it changed between render and effect.
    setAppearance(readAppearance());
    return () => obs.disconnect();
  }, []);

  return appearance;
}
