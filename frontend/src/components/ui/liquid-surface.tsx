/**
 * LiquidSurface — injects real SVG-displacement glass into a layout element.
 *
 * Usage: replace `<aside className="...">` with
 *   <LiquidSurface as="aside" className="..." backdropRef={mainRef}>
 *
 * In liquid mode the element keeps its own className (positioning, sizing) and
 * LiquidGlass is mounted as a full-bleed absolute layer inside it. The nav
 * content sits on top via relative positioning.
 *
 * In light/dark mode it's a pure passthrough — no overhead, no extra DOM.
 */
import { forwardRef, type ReactNode, type RefObject, type CSSProperties, type HTMLAttributes } from "react";
import { LiquidGlass } from "simple-liquid-glass";
import { useAppearance } from "@/lib/theme";
import { cn } from "@/lib/utils";

type ValidTag = "aside" | "div" | "header" | "nav" | "section";

export interface LiquidSurfaceProps extends HTMLAttributes<HTMLElement> {
  as?: ValidTag;
  backdropRef?: RefObject<HTMLElement | null>;
  className?: string;
  innerClassName?: string;
  children?: ReactNode;
  style?: CSSProperties;
  /** blur behind the pane in px. Default 16. */
  blur?: number;
  /** white-veil fraction 0–1. Default 0.12 */
  frost?: number;
  /** backdrop colour amplification %. Default 130 */
  saturation?: number;
  /** chromatic rim aberration. Default 0.14 */
  aberrationIntensity?: number;
  /** corner radius of the glass shape. Default 0 */
  radius?: number;
  /** semi-transparent glass tint. Default rgba(255,255,255,0.10) */
  glassColor?: string;
  /** lit rim border. Default rgba(255,255,255,0.46) */
  borderColor?: string;
}

export const LiquidSurface = forwardRef<HTMLElement, LiquidSurfaceProps>(
  function LiquidSurface(
    {
      as: Tag = "div",
      backdropRef,
      className,
      innerClassName,
      children,
      style,
      blur = 16,
      frost = 0.12,
      saturation = 130,
      aberrationIntensity = 0.14,
      radius = 0,
      glassColor = "rgba(255,255,255,0.10)",
      borderColor = "rgba(255,255,255,0.46)",
      ...rest
    },
    ref,
  ) {
    const { appearance } = useAppearance();

    if (appearance !== "liquid") {
      // Pure passthrough — no overhead.
      const El = Tag as React.ElementType;
      return (
        <El ref={ref} className={className} style={style} {...rest}>
          {children}
        </El>
      );
    }

    // In liquid mode:
    // - The outer Tag keeps its full className so layout/positioning is unaffected.
    //   It MUST already be positioned (fixed/sticky/relative) by the caller: adding
    //   `relative` here would override `fixed`/`sticky` and break the shell layout.
    //   We also deliberately do not add `overflow-hidden`, because that would clip
    //   dropdowns rendered inside the header.
    // - We clear background from it so the CSS token doesn't paint over the glass.
    // - LiquidGlass fills the outer element 100% with position:absolute.
    // - Children go into a relative-positioned div on top of the glass layer.
    return (
      <Tag
        ref={ref as React.Ref<HTMLDivElement>}
        className={className}
        style={{ background: "none", ...style }}
        {...(rest as HTMLAttributes<HTMLDivElement>)}
      >
        {/* Glass layer — fills parent completely */}
        <LiquidGlass
          refraction="lens"
          lensProfile="material"
          blur={blur}
          frost={frost}
          saturation={saturation}
          aberrationIntensity={aberrationIntensity}
          radius={radius}
          glassColor={glassColor}
          borderColor={borderColor}
          backdropRef={backdropRef as RefObject<HTMLDivElement>}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
            zIndex: 0,
          }}
          // LiquidGlass renders its own <div>; we don't want it to capture clicks.
          effectMode="auto"
        />
        {/* Content layer — sits above the glass */}
        <div
          className={cn("relative z-[1] flex h-full flex-col", innerClassName)}
          style={{ background: "none" }}
        >
          {children}
        </div>
      </Tag>
    );
  },
) as (props: LiquidSurfaceProps & { ref?: React.Ref<HTMLElement> }) => React.ReactElement;
