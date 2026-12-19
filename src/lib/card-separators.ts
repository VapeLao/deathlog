import type { ProfileConfig } from "@/lib/types";

export type SeparatorLineId =
  | "footer"
  | "minimalRule"
  | "mosaicHeader"
  | "splitColumn"
  | "splitSocials";

export interface SeparatorLineStyle {
  visible: boolean;
  color: string;
  opacity: number;
  thickness: number;
  length: number;
}

// Defaults reproduce the original card divider look (1px white at 7-8% opacity, full length).
export const SEPARATOR_LINE_DEFAULTS: Record<SeparatorLineId, SeparatorLineStyle> = {
  footer: { visible: true, color: "#FFFFFF", opacity: 7, thickness: 1, length: 100 },
  minimalRule: { visible: true, color: "#FFFFFF", opacity: 8, thickness: 1, length: 100 },
  mosaicHeader: { visible: true, color: "#FFFFFF", opacity: 7, thickness: 1, length: 100 },
  splitColumn: { visible: true, color: "#FFFFFF", opacity: 8, thickness: 1, length: 100 },
  splitSocials: { visible: true, color: "#FFFFFF", opacity: 7, thickness: 1, length: 100 },
};

export type SeparatorLayoutId = ProfileConfig["appearance"]["layout"];

// Only lines that actually render in each layout are listed, so every edit is visible live.
export const SEPARATOR_LINES_BY_LAYOUT: Record<
  SeparatorLayoutId,
  { id: SeparatorLineId; label: string }[]
> = {
  "classic-glass": [{ id: "footer", label: "Footer line" }],
  centered: [{ id: "footer", label: "Footer line" }],
  minimal: [{ id: "minimalRule", label: "Bottom rule" }],
  "wide-split": [
    { id: "splitColumn", label: "Column line" },
    { id: "splitSocials", label: "Socials line" },
  ],
  mosaic: [{ id: "mosaicHeader", label: "Header line" }],
  "lyrics-card": [],
  compact: [],
};

export function resolveSeparatorLine(
  appearance: ProfileConfig["appearance"],
  id: SeparatorLineId
): SeparatorLineStyle {
  const base = SEPARATOR_LINE_DEFAULTS[id];
  const custom = appearance.cardSeparators?.lines?.[id];
  const enabled = appearance.cardSeparators?.enabled ?? true;
  return {
    visible: enabled && (custom?.visible ?? base.visible),
    color: custom?.color ?? base.color,
    opacity: custom?.opacity ?? base.opacity,
    thickness: custom?.thickness ?? base.thickness,
    length: custom?.length ?? base.length,
  };
}

export function separatorRgba(color: string, opacityPct: number): string {
  const clean = color.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  const match = /^[0-9a-fA-F]{6}$/.exec(full);
  const r = match ? parseInt(full.slice(0, 2), 16) : 255;
  const g = match ? parseInt(full.slice(2, 4), 16) : 255;
  const b = match ? parseInt(full.slice(4, 6), 16) : 255;
  const a = Math.min(1, Math.max(0, opacityPct / 100));
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}
