import type { ProfileConfig } from "./types";

type Layout = ProfileConfig["appearance"]["layout"];

/** Preset-only layout effects must not leak into the freeform canvas. */
export function getCardLayoutFlags(layout: Layout, customCanvasActive: boolean) {
  const usesPreset = !customCanvasActive;
  return {
    isCenteredLayout: usesPreset && layout === "centered",
    isMinimal: usesPreset && layout === "minimal",
    isWide: usesPreset && layout === "wide-split",
    isCompact: usesPreset && layout === "compact",
    isMosaicLayout: usesPreset && layout === "mosaic",
    isLyricsCard: usesPreset && layout === "lyrics-card",
  };
}

/** Classic keeps its transparent appearance unless its card surface is enabled. */
export function isTransparentMinimalCard(isMinimal: boolean, minimalSurfaceEnabled: boolean | undefined): boolean {
  return isMinimal && !minimalSurfaceEnabled;
}
