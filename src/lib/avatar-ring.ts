import type { ProfileConfig } from "@/lib/types";

export type ProfileLayoutId = ProfileConfig["appearance"]["layout"];

export const AVATAR_RING_MAX = 100;

// Each layout exposes only the ring thickness its container can hold.
// Compact is a tight capsule, so it is capped low; full cards allow the full range.
export const AVATAR_RING_MAX_BY_LAYOUT: Record<ProfileLayoutId, number> = {
  "classic-glass": AVATAR_RING_MAX,
  centered: AVATAR_RING_MAX,
  "wide-split": AVATAR_RING_MAX,
  minimal: AVATAR_RING_MAX,
  compact: 15,
  mosaic: AVATAR_RING_MAX,
  "lyrics-card": AVATAR_RING_MAX,
};

export function avatarRingMaxForLayout(layout: ProfileLayoutId | undefined): number {
  return AVATAR_RING_MAX_BY_LAYOUT[layout ?? "classic-glass"] ?? AVATAR_RING_MAX;
}

// Slider index mapping: 0 = Off, 1..9 = 0.1..0.9, 10..(max+9) = 1..max.
// This gives fine control below 1px without squeezing 1..100 into a few pixels.
const SUB_PX_STEPS = 9;

export function ringIndexToThickness(index: number): number {
  const k = Math.max(0, Math.round(index));
  if (k === 0) return 0;
  if (k <= SUB_PX_STEPS) return Number((k / 10).toFixed(1));
  return k - SUB_PX_STEPS;
}

export function ringThicknessToIndex(thickness: number, max: number): number {
  const capped = Math.min(Math.max(0, thickness), max);
  if (capped <= 0) return 0;
  if (capped < 1) {
    return Math.min(SUB_PX_STEPS, Math.max(1, Math.round(capped * 10)));
  }
  return Math.min(max + SUB_PX_STEPS, Math.round(capped) + SUB_PX_STEPS);
}

export function ringSliderMax(max: number): number {
  return max + SUB_PX_STEPS;
}

export function formatRingThickness(thickness: number): string {
  if (thickness <= 0) return "Off";
  if (Number.isInteger(thickness)) return `${thickness}`;
  return thickness.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}
