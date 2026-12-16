/**
 * Pointer-tracked specular highlight for the liquid glass appearance.
 *
 * A real glass pane reflects light relative to the viewer's eye position.
 * This module writes three CSS custom properties onto whichever pane is
 * under the pointer:
 *
 *   --glass-x / --glass-y   pointer position as % of that pane's box
 *   --glass-sheen            0 → 1, faded in/out by a CSS transition
 *
 * styles.css uses them in a radial-gradient on every glass surface so the
 * bright spot tracks the cursor.
 *
 * Cost: one document-level pointermove + one rAF-gated scroll listener.
 * Both are no-ops unless `html[data-appearance="liquid"]` is active.
 */

const PANE_SELECTOR =
  '.bg-card, .bg-popover, .bg-sidebar, header.sticky, [role="dialog"], [data-sonner-toast]';

let teardown: (() => void) | null = null;

export function installGlassSheen(): () => void {
  if (typeof window === "undefined") return () => {};
  if (teardown) return teardown;

  // Reduced-motion means no animated highlight, but we still wire up the
  // listener so an appearance change mid-session works.  The guard inside
  // onMove will short-circuit before any style writes.
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

  // Touch / coarse devices have no hover; skip entirely.
  const fine = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
  if (!fine) {
    teardown = () => { teardown = null; };
    return teardown;
  }

  let current: HTMLElement | null = null;
  let cursorX = 0;
  let cursorY = 0;
  let rafPending = false;

  const isLiquid = () =>
    document.documentElement.dataset["appearance"] === "liquid";

  /** Write the highlight position onto the active pane. */
  const paint = () => {
    rafPending = false;
    if (!current || !isLiquid()) return;
    const rect = current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = (((cursorX - rect.left) / rect.width) * 100).toFixed(2);
    const py = (((cursorY - rect.top) / rect.height) * 100).toFixed(2);
    current.style.setProperty("--glass-x", `${px}%`);
    current.style.setProperty("--glass-y", `${py}%`);
  };

  /** Schedule a paint on the next animation frame; skip if one is queued. */
  const schedulePaint = () => {
    if (rafPending) return;
    rafPending = true;
    requestAnimationFrame(paint);
  };

  const activate = (el: HTMLElement) => {
    el.style.setProperty("--glass-sheen", "1");
  };

  const deactivate = (el: HTMLElement) => {
    // Let the CSS transition fade the highlight out before clearing position.
    el.style.setProperty("--glass-sheen", "0");
    // Position props are removed after the transition (380 ms) so the
    // gradient reverts to its CSS-defined default (50% 0%) cleanly.
    setTimeout(() => {
      el.style.removeProperty("--glass-x");
      el.style.removeProperty("--glass-y");
    }, 420);
  };

  const clear = () => {
    if (current) deactivate(current);
    current = null;
  };

  const onMove = (event: PointerEvent) => {
    if (!isLiquid() || still) return;

    cursorX = event.clientX;
    cursorY = event.clientY;

    const target = event.target instanceof Element ? event.target : null;
    const pane = (target?.closest(PANE_SELECTOR) as HTMLElement | null) ?? null;

    if (pane !== current) {
      if (current) deactivate(current);
      current = pane;
      if (current) activate(current);
    }

    // Inline write for pointermove — no rAF overhead, already on the
    // repaint path, keeps the highlight perfectly in sync with the cursor.
    paint();
    rafPending = false; // cancel any rAF queued by scroll
  };

  // Scroll shifts every pane's bounding rect under a stationary cursor.
  // Use rAF here because scroll events fire faster than paints.
  const onScroll = () => {
    if (!isLiquid() || still) return;
    schedulePaint();
  };

  // Window lose-focus → cursor has left; fade highlight out.
  const onBlur = () => clear();

  // Visibility change (tab switch, etc.) — same treatment.
  const onHide = () => {
    if (document.visibilityState === "hidden") clear();
  };

  document.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("scroll", onScroll, { passive: true, capture: true });
  window.addEventListener("blur", onBlur);
  document.addEventListener("visibilitychange", onHide);

  teardown = () => {
    document.removeEventListener("pointermove", onMove);
    window.removeEventListener("scroll", onScroll, { capture: true });
    window.removeEventListener("blur", onBlur);
    document.removeEventListener("visibilitychange", onHide);
    clear();
    teardown = null;
  };

  return teardown;
}
