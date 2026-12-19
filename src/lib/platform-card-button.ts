import type { ProfileConfig } from "./types";

type WidgetsConfig = NonNullable<ProfileConfig["widgets"]>;
type PlatformCardsConfig = NonNullable<WidgetsConfig["platformCards"]>;
export type PlatformCardButtonConfig = NonNullable<PlatformCardsConfig[keyof PlatformCardsConfig]>;

export type PlatformCardButtonSurface = "solid" | "card";

export type ResolvedPlatformCardButton = {
  surface: PlatformCardButtonSurface;
  /** Base color (opaque). Blend with `opacity` for the actual background. */
  color: string;
  opacity: number;
  blur: number;
  border: boolean;
  borderColor: string;
  borderOpacity: number;
  borderWidth: number;
};

export const PLATFORM_BUTTON_DEFAULTS = {
  solid: { opacity: 1, blur: 0, border: false, borderOpacity: 0.35 },
  card: { opacity: 0.35, blur: 12, border: true, borderOpacity: 0.25 },
} as const;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function normalizeHex(input: string | undefined, fallback: string): string {
  const clean = (input || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean
        .split("")
        .map((c) => c + c)
        .join("")
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) return "#" + clean.toUpperCase();
  if (/^[0-9a-fA-F]{8}$/.test(clean)) return "#" + clean.slice(0, 6).toUpperCase();
  return fallback;
}

export function colorWithAlpha(hex: string | undefined, alpha: number): string {
  const norm = normalizeHex(hex, "#FFFFFF").slice(1);
  const r = parseInt(norm.slice(0, 2), 16);
  const g = parseInt(norm.slice(2, 4), 16);
  const b = parseInt(norm.slice(4, 6), 16);
  const a = Math.round(clamp(alpha, 0, 1) * 1000) / 1000;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

/** Alpha-composites `foreground` over `background` and returns an opaque #RRGGBB. */
export function blendHexColors(
  foreground: string | undefined,
  background: string | undefined,
  alpha: number
): string {
  const fg = normalizeHex(foreground, "#FFFFFF").slice(1);
  const bg = normalizeHex(background, "#000000").slice(1);
  const a = clamp(alpha, 0, 1);
  const channel = (i: number) =>
    Math.round(parseInt(fg.slice(i, i + 2), 16) * a + parseInt(bg.slice(i, i + 2), 16) * (1 - a))
      .toString(16)
      .padStart(2, "0");
  return `#${channel(0)}${channel(2)}${channel(4)}`.toUpperCase();
}

export function readableButtonTextColor(hex: string | undefined): string {
  const norm = normalizeHex(hex, "#FFFFFF").slice(1);
  const r = parseInt(norm.slice(0, 2), 16);
  const g = parseInt(norm.slice(2, 4), 16);
  const b = parseInt(norm.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.58 ? "#000000" : "#FFFFFF";
}

/**
 * Resolves the effective look of a platform card's text action button.
 * - "solid": flat fill using accent color by default (legacy look).
 * - "card": translucent frosted surface tinted like the card, with a subtle border.
 * Any explicit button field overrides the surface defaults.
 */
export function resolvePlatformCardButton(
  card: PlatformCardButtonConfig
): ResolvedPlatformCardButton {
  const surface: PlatformCardButtonSurface = card.buttonSurface === "card" ? "card" : "solid";
  const defaults = PLATFORM_BUTTON_DEFAULTS[surface];
  const color = normalizeHex(
    card.buttonColor?.trim() || (surface === "card" ? card.bgColor : card.accentColor),
    surface === "card" ? "#0A0A0D" : "#FFFFFF"
  );
  const opacity = clamp(card.buttonOpacity ?? defaults.opacity, 0, 1);
  const blur = clamp(card.buttonBlur ?? defaults.blur, 0, 40);
  const borderWidth = clamp(card.buttonBorderWidth ?? 1, 0, 4);
  const border = (card.buttonBorder ?? defaults.border) && borderWidth > 0;
  const borderColor = normalizeHex(card.buttonBorderColor, "#FFFFFF");
  const borderOpacity = clamp(card.buttonBorderOpacity ?? defaults.borderOpacity, 0, 1);
  return { surface, color, opacity, blur, border, borderColor, borderOpacity, borderWidth };
}
