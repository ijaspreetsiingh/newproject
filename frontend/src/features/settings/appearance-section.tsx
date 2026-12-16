import { Check, Droplets, Sparkles } from "lucide-react";
import { Card } from "@/components/crm/kit";
import { cn } from "@/lib/utils";
import { APPEARANCE_OPTIONS, GLASS_OPTIONS, useAppearance, type Appearance } from "@/lib/theme";

/**
 * Settings → Appearance.
 *
 * The three appearances are a device preference, so they persist in
 * localStorage through `lib/theme` rather than on the organisation record.
 * Changing one repaints the whole app immediately — no reload, no save button.
 */
export function AppearanceSection() {
  const { appearance, glass, setAppearance, setGlassStrength } = useAppearance();

  return (
    <div className="space-y-4">
      <Card
        title="Appearance"
        actions={
          <span className="flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            <Check className="h-3 w-3" /> Saved on this device
          </span>
        }
      >
        <div className="space-y-4 px-5 py-5">
          <p className="max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
            Pick how the workspace looks. The choice follows every screen — dashboard, tables,
            dialogs, reports and the super admin console. Liquid glass frosts a soft coloured
            backdrop into clear panes: lit rims, a soft depth shadow and a highlight that follows
            your pointer.
          </p>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {APPEARANCE_OPTIONS.map((option) => {
              const active = appearance === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setAppearance(option.id)}
                  aria-pressed={active}
                  className={cn(
                    "group rounded-[16px] border p-2.5 text-left transition-all",
                    active
                      ? "border-primary/60 bg-primary/[0.06] ring-2 ring-primary/20"
                      : "border-border/70 hover:border-border hover:bg-accent/40",
                  )}
                >
                  <ThemePreview mode={option.id} />
                  <div className="mt-2.5 flex items-center gap-2 px-0.5">
                    <span
                      className={cn(
                        "grid h-4 w-4 shrink-0 place-items-center rounded-full border",
                        active ? "border-primary bg-primary text-primary-foreground" : "border-border",
                      )}
                    >
                      {active && <Check className="h-2.5 w-2.5" strokeWidth={3} />}
                    </span>
                    <span className="text-[13px] font-semibold text-foreground">{option.label}</span>
                    {option.id === "liquid" && (
                      <Droplets className="ml-auto h-3.5 w-3.5 text-primary/70" strokeWidth={2} />
                    )}
                  </div>
                  <p className="mt-1 pl-6 text-[11.5px] leading-snug text-muted-foreground">
                    {option.hint}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      <Card title="Glass intensity">
        <div className="space-y-4 px-5 py-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="max-w-xl text-[13px] leading-relaxed text-muted-foreground">
              How much frost the liquid glass panes carry. Lighter glass shows more of the
              backdrop; heavier glass is calmer behind dense tables.
            </p>
            <div className="inline-flex rounded-full border border-border/70 bg-muted/60 p-1">
              {GLASS_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setGlassStrength(option.id)}
                  aria-pressed={glass === option.id}
                  title={option.hint}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-[12px] font-medium transition-colors",
                    glass === option.id
                      ? "bg-card text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {appearance !== "liquid" && (
            <p className="flex items-start gap-2 rounded-[12px] border border-border/70 bg-muted/30 px-3 py-2.5 text-[12px] leading-relaxed text-muted-foreground">
              <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary/70" />
              This setting takes effect when{" "}
              <strong className="font-semibold text-foreground">Liquid glass</strong> is selected.
              Light and dark keep their flat surfaces.
            </p>
          )}
        </div>
      </Card>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Miniature of the real theme, so the choice is visible before use    */
/* ------------------------------------------------------------------ */
function ThemePreview({ mode }: { mode: Appearance }) {
  const isGlass = mode === "liquid";
  const isDark = mode === "dark";

  const canvas =
    mode === "light"
      ? "bg-[#eef0f4]"
      : mode === "dark"
        ? "bg-[#131418]"
        : "bg-[radial-gradient(130%_120%_at_0%_0%,#dfe7f6_0%,#f2f1f7_46%,#e6f2ef_78%,#f6f1e8_100%)]";

  const pane = isGlass
    ? "border-white/85 bg-white/55 bg-[radial-gradient(120%_120%_at_18%_0%,rgba(255,255,255,0.75),transparent_62%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-1px_0_rgba(90,110,160,0.1),0_1px_2px_rgba(30,40,80,0.05),0_10px_18px_-16px_rgba(30,40,80,0.45)] backdrop-blur-[4px]"
    : isDark
      ? "border-white/10 bg-white/[0.07]"
      : "border-black/[0.06] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]";

  const bar = isDark ? "bg-white/25" : "bg-slate-900/15";
  const barStrong = isDark ? "bg-white/60" : "bg-slate-900/35";
  const rail = isDark ? "bg-white/[0.06]" : isGlass ? "bg-white/60" : "bg-white";
  const line = isDark ? "border-white/10" : "border-black/[0.05]";

  return (
    <div className={cn("relative h-[86px] overflow-hidden rounded-[11px] border", canvas, line)}>
      {isGlass && (
        <span className="pointer-events-none absolute -left-6 -top-8 h-20 w-20 rounded-full bg-[#b9cdf5]/35 blur-xl" />
      )}
      {/* sidebar rail */}
      <div className={cn("absolute inset-y-0 left-0 w-[22px] border-r", rail, line)} />
      <span className={cn("absolute left-[7px] top-[8px] h-[4px] w-[8px] rounded-full", barStrong)} />
      <span className={cn("absolute left-[6px] top-[18px] h-[3px] w-[10px] rounded-full", bar)} />
      <span className={cn("absolute left-[6px] top-[25px] h-[3px] w-[7px] rounded-full", bar)} />

      {/* header */}
      <div className={cn("absolute left-[22px] right-0 top-0 h-[16px] border-b", line)} />
      <span className={cn("absolute left-[29px] top-[6px] h-[3px] w-[26px] rounded-full", barStrong)} />

      {/* content panes */}
      <div className={cn("absolute left-[29px] top-[22px] w-[52px] rounded-[6px] border p-1.5", pane)}>
        <span className={cn("block h-[3px] w-full rounded-full", barStrong)} />
        <span className={cn("mt-1 block h-[3px] w-3/4 rounded-full", bar)} />
      </div>
      <div className={cn("absolute left-[87px] top-[22px] w-[44px] rounded-[6px] border p-1.5", pane)}>
        <span className={cn("block h-[3px] w-2/3 rounded-full", bar)} />
        <span className={cn("mt-1 block h-[3px] w-full rounded-full", barStrong)} />
      </div>
      <div className={cn("absolute left-[29px] top-[54px] right-[8px] rounded-[6px] border p-1.5", pane)}>
        <span className={cn("block h-[3px] w-1/2 rounded-full", bar)} />
        <span className={cn("mt-1 block h-[3px] w-4/5 rounded-full", bar)} />
      </div>

      {/* floating pill, the glass mode's signature */}
      {isGlass && (
        <div className="absolute bottom-[7px] right-[7px] flex items-center gap-1 rounded-full border border-white/70 bg-white/65 px-1.5 py-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-sm">
          <span className="h-[3px] w-[3px] rounded-full bg-[#2f6bff]" />
          <span className="h-[3px] w-[9px] rounded-full bg-slate-900/25" />
        </div>
      )}
    </div>
  );
}
