/**
 * Appearance state for the whole product.
 *
 * Three modes live here: `light`, `dark` and `liquid` (liquid glass). The
 * choice is stored in localStorage and mirrored onto <html> as
 * `data-appearance="…"` plus the `dark` class, so one attribute family drives
 * the design tokens in styles.css for every screen — CRM shell, dialogs,
 * public pages and the super admin console alike.
 *
 * The inline bootstrap in routes/__root.tsx applies the stored value before
 * the first paint. This module never owns the DOM on the server; it only keeps
 * React in sync with what the bootstrap already painted, which is why the
 * server snapshot is always `light` (and gets corrected after mount).
 */
import { useCallback, useEffect, useSyncExternalStore } from "react";

export type Appearance = "light" | "dark" | "liquid";
export type GlassStrength = "soft" | "standard" | "vivid";

export const APPEARANCE_STORAGE_KEY = "trevion-theme";
export const GLASS_STORAGE_KEY = "travl.glass.strength";

export const APPEARANCE_OPTIONS: {
  id: Appearance;
  label: string;
  hint: string;
}[] = [
  { id: "light", label: "Light", hint: "Bright, quiet and paper-white." },
  { id: "dark", label: "Dark", hint: "Low-glare ink for long sessions." },
   {
    id: "liquid",
    label: "Liquid glass",
    hint: "Real SVG refraction, chromatic rim and frosted depth — Apple iOS 26 style.",
  },
];

export const GLASS_OPTIONS: { id: GlassStrength; label: string; hint: string }[] = [
  { id: "soft", label: "Soft", hint: "Gentlest blur, milkiest pane — easiest to read." },
  { id: "standard", label: "Standard", hint: "Balanced frost and colour-through." },
  { id: "vivid", label: "Vivid", hint: "Deepest blur, most wallpaper colour bleeding through." },
];

/** The retired `liquid-dark` value still resolves so old devices do not lose their theme. */
function migrate(value: string | null): string | null {
  return value === "liquid-dark" ? "dark" : value;
}

function isAppearance(value: unknown): value is Appearance {
  return value === "light" || value === "dark" || value === "liquid";
}

function isGlass(value: unknown): value is GlassStrength {
  return value === "soft" || value === "standard" || value === "vivid";
}

/* ------------------------------------------------------------------ */
/* The store                                                           */
/* ------------------------------------------------------------------ */

const listeners = new Set<() => void>();

let appearance: Appearance = "light";
let glass: GlassStrength = "standard";
let storageWired = false;

function emit() {
  for (const listener of listeners) listener();
}

const THEME_COLORS: Record<Appearance, string> = {
  light: "#f5f5f7",
  dark: "#16161a",
  liquid: "#e7ecfa",
};

function writeDom(mode: Appearance, strength: GlassStrength) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const dark = mode === "dark";

  root.dataset["appearance"] = mode;
  // `data-tone` belonged to the removed dark glass variant; clear it so a
  // stale value from an older build can never tint the light glass.
  delete root.dataset["tone"];
  root.dataset["glass"] = strength;

  root.classList.toggle("dark", dark);
  root.style.colorScheme = dark ? "dark" : "light";

  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.setAttribute("content", THEME_COLORS[mode]);
}

function readStored(): Appearance | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(APPEARANCE_STORAGE_KEY);
    const stored = migrate(raw);
    // Persist the migration so the retired value does not live on forever.
    if (stored !== raw && stored) window.localStorage.setItem(APPEARANCE_STORAGE_KEY, stored);
    return isAppearance(stored) ? stored : null;
  } catch {
    return null;
  }
}

function readStoredGlass(): GlassStrength | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(GLASS_STORAGE_KEY);
    return isGlass(stored) ? stored : null;
  } catch {
    return null;
  }
}

function systemAppearance(): Appearance {
  if (typeof window === "undefined") return "light";
  try {
    return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

function wireStorage() {
  if (storageWired || typeof window === "undefined") return;
  storageWired = true;
  window.addEventListener("storage", (event) => {
    if (event.key !== APPEARANCE_STORAGE_KEY && event.key !== GLASS_STORAGE_KEY) return;
    const nextMode = readStored() ?? appearance;
    const nextGlass = readStoredGlass() ?? glass;
    if (nextMode === appearance && nextGlass === glass) return;
    appearance = nextMode;
    glass = nextGlass;
    writeDom(appearance, glass);
    emit();
  });
}

/**
 * Read the DOM/bootstrap state once and hand React the truth. Safe to call on
 * every mount: it only notifies when something actually changed.
 */
export function syncAppearance() {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  const stored = readStored();
  const storedGlass = readStoredGlass();
  const painted = root.dataset["appearance"];
  const nextMode: Appearance =
    stored ?? (isAppearance(painted) ? painted : systemAppearance());
  const nextGlass: GlassStrength =
    storedGlass ?? (isGlass(root.dataset["glass"]) ? root.dataset["glass"] : "standard");

  const changed = nextMode !== appearance || nextGlass !== glass;
  appearance = nextMode;
  glass = nextGlass;
  writeDom(appearance, glass);
  if (changed) emit();
}

export function setAppearance(mode: Appearance) {
  appearance = mode;
  writeDom(appearance, glass);
  try {
    window.localStorage.setItem(APPEARANCE_STORAGE_KEY, mode);
  } catch {
    /* Private mode without storage still keeps the in-memory choice. */
  }
  emit();
}

export function setGlassStrength(strength: GlassStrength) {
  glass = strength;
  writeDom(appearance, glass);
  try {
    window.localStorage.setItem(GLASS_STORAGE_KEY, strength);
  } catch {
    /* Same as above. */
  }
  emit();
}

export function getAppearance(): Appearance {
  return appearance;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  wireStorage();
  return () => {
    listeners.delete(listener);
  };
}

function getAppearanceSnapshot(): Appearance {
  return appearance;
}

function getGlassSnapshot(): GlassStrength {
  return glass;
}

function getServerAppearance(): Appearance {
  return "light";
}

function getServerGlass(): GlassStrength {
  return "standard";
}

/** React binding used by the top-bar switch, Settings → Appearance and previews. */
export function useAppearance() {
  const mode = useSyncExternalStore(subscribe, getAppearanceSnapshot, getServerAppearance);
  const strength = useSyncExternalStore(subscribe, getGlassSnapshot, getServerGlass);

  useEffect(() => {
    syncAppearance();
  }, []);

  const choose = useCallback((next: Appearance) => setAppearance(next), []);
  const chooseGlass = useCallback((next: GlassStrength) => setGlassStrength(next), []);

  return { appearance: mode, glass: strength, setAppearance: choose, setGlassStrength: chooseGlass };
}
