import type { ProfileConfig } from "@/lib/types";
import { hexToRgbTriplet } from "@/lib/container-style";

/** An inset surface behind freely positioned canvas elements. */
export function CanvasInnerSurface({ surface }: { surface?: ProfileConfig["appearance"]["cardSurface"] }) {
  if (!surface?.innerEnabled) return null;
  const rgb = hexToRgbTriplet(surface.innerColor, "255, 255, 255");
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-4 z-0"
      style={{
        background: `rgba(${rgb}, ${surface.innerOpacity})`,
        border: `1px solid rgba(${rgb}, ${surface.innerBorderOpacity})`,
        borderRadius: `${surface.innerRadius}px`,
        backdropFilter: surface.innerBlur > 0 ? `blur(${surface.innerBlur}px)` : undefined,
        WebkitBackdropFilter: surface.innerBlur > 0 ? `blur(${surface.innerBlur}px)` : undefined,
      }}
    />
  );
}
