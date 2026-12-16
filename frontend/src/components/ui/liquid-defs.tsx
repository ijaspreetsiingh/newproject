/**
 * SVG filter primitives for the liquid-glass CSS surfaces.
 *
 * `#lg-lens` is a size-independent refraction field. It is a neutral grey
 * plane with a diagonal gradient: the red channel runs left → right and the
 * green channel runs top → bottom, so `feDisplacementMap` shifts the sampled
 * backdrop by a little more the further a pixel is from the centre. The image
 * is stretched to each element with `preserveAspectRatio="none"`, which means
 * one filter definition works for a menu, a dialog or a toast of any size.
 *
 * Applied from styles.css as:
 *   backdrop-filter: blur(...) saturate(...) url(#lg-lens);
 *
 * Browsers that do not accept `url()` filters in `backdrop-filter` fall back
 * to the plain blur declaration listed before it.
 */
const LENS_MAP =
  "data:image/svg+xml," +
  encodeURIComponent(
    "<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'>" +
      "<defs>" +
      "<linearGradient id='d' x1='0' y1='0' x2='1' y2='1'>" +
      "<stop offset='0' stop-color='#000000'/>" +
      "<stop offset='0.5' stop-color='#808080'/>" +
      "<stop offset='1' stop-color='#ffffff'/>" +
      "</linearGradient>" +
      "</defs>" +
      "<rect width='200' height='200' fill='url(#d)'/>" +
      "</svg>",
  );

export function LiquidFilterDefs() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="0"
      height="0"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}
    >
      <defs>
        <filter
          id="lg-lens"
          filterUnits="objectBoundingBox"
          x="-15%"
          y="-15%"
          width="130%"
          height="130%"
          colorInterpolationFilters="sRGB"
        >
          <feImage
            href={LENS_MAP}
            x="0"
            y="0"
            width="100%"
            height="100%"
            preserveAspectRatio="none"
            result="lensMap"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="lensMap"
            scale="18"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}
