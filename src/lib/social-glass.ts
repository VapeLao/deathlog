import type { CSSProperties } from "react";
import { normalizeGlowColor } from "./glow-color";

/**
 * Visual glass tokens derived from the parent profile card so social link
 * surfaces (Glass Icons / Glass Pills) share the same material as the card
 * they live in instead of using flat neutral fills.
 */
export type SocialGlassAppearance = {
  cardColor?: string;
  accentColor?: string;
  glassOpacity?: number;
  glassBlur?: number;
  borderOpacity?: number;
  borderStyle?: "none" | "subtle" | "glow" | "gradient" | "beam";
  cardGlow?: boolean;
  cardGlowColor?: string;
};

/** Button colour treatment for social links. */
export type SocialButtonFinish = "glass" | "shimmer" | "themed";

/** Icon theme values shared by the regular profile and custom canvas renderers. */
export type SocialIconTheme = "theme" | "platform" | "custom";

/**
 * Resolve the label colour for social link chips/pills. Theme and Platform
 * icons default to black text; any explicit text colour wins. The Custom icon
 * theme falls back to the profile's normal text colour.
 */
export function resolveSocialTextColor(
  theme: SocialIconTheme,
  override: string | undefined,
  fallback = "#F4F4F8"
): string {
  const picked = override?.trim();
  if (picked) return picked;
  return theme === "theme" || theme === "platform" ? "#000000" : fallback;
}

export type SocialGlassOptions = {
  variant?: "icon" | "pill";
  finish?: SocialButtonFinish;
  glow?: boolean;
  glowColor?: string;
  inheritGlow?: boolean;
  themedSurface?: CSSProperties;
};

export type SocialGlassResult = {
  /** Surface styles (background, border color, blur, composed shadows). */
  style: CSSProperties;
  /** Overlay gradient that adds the glossy top-left specular sheen. */
  sheenStyle: CSSProperties;
  /** Glow without the depth shadow, for profiles that hide container shadows. */
  glowShadow?: string;
  /** True when the animated highlight sweep + icon pulse should run. */
  shimmer: boolean;
};

type Rgb = [number, number, number];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function parseHexRgb(hex: string | undefined, fallback: Rgb): Rgb {
  const clean = (hex || "").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function mixWithWhite(rgb: Rgb, amount: number): Rgb {
  return [
    Math.round(rgb[0] + (255 - rgb[0]) * amount),
    Math.round(rgb[1] + (255 - rgb[1]) * amount),
    Math.round(rgb[2] + (255 - rgb[2]) * amount),
  ];
}

function rgba(rgb: Rgb, alpha: number): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${Number(alpha.toFixed(3))})`;
}

export function buildSocialGlass(
  appearance: SocialGlassAppearance,
  options: SocialGlassOptions = {}
): SocialGlassResult {
  const isPill = options.variant === "pill";
  const finish: SocialButtonFinish = options.finish ?? "glass";
  const base = parseHexRgb(appearance.cardColor, [12, 13, 22]);

  const blur = Math.round(clamp(appearance.glassBlur ?? 18, 10, 26));

  const hasGlow = Boolean(options.glowColor && /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(options.glowColor.trim()));
  const glowColor = normalizeGlowColor(options.glowColor);

  if (finish === "themed" && options.themedSurface) {
    // Transparent button that lets the card surface show through: it keeps the
    // card's real border (and inherited glow) without duplicating its glass,
    // blur or radius. The caller owns the pill/icon radius.
    const { border } = options.themedSurface;
    const inheritedGlow = (options.themedSurface as CSSProperties & { "--dl-glow-only"?: string })["--dl-glow-only"];
    const glowShadow = options.inheritGlow === false ? undefined : inheritedGlow;
    return {
      style: {
        background: "transparent",
        ...(border ? { border } : {}),
        boxShadow: glowShadow ?? "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
        ...(glowShadow ? { "--dl-glow-only": glowShadow } : {}),
      },
      glowShadow,
      sheenStyle: {},
      shimmer: false,
    };
  }

  if (finish === "themed") {
    // Same material as the parent container: the cardColor itself, with only
    // a hairline edge and a soft inner top light so it reads as a button.
    const top = mixWithWhite(base, 0.035);
    const bottom = base;
    const shadows = [
      "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
      isPill ? "0 10px 22px -16px rgba(0, 0, 0, 0.8)" : "0 8px 18px -14px rgba(0, 0, 0, 0.75)",
    ];
    const themeGlow = options.inheritGlow !== false && (appearance.cardGlow || appearance.borderStyle === "glow" || appearance.borderStyle === "beam");
    const themeColor = normalizeGlowColor(appearance.cardGlowColor || appearance.accentColor);
    const glowShadow = themeGlow ? `0 0 20px 2px ${themeColor}88, 0 0 55px 6px ${themeColor}55` : undefined;
    if (glowShadow) shadows.push(glowShadow);
    return {
      style: {
        background: `linear-gradient(180deg, ${rgba(top, 0.96)} 0%, ${rgba(bottom, 0.93)} 100%)`,
        borderColor: "rgba(255, 255, 255, 0.09)",
        boxShadow: shadows.join(", "),
        ...(glowShadow ? { "--dl-glow-only": glowShadow } : {}),
        backdropFilter: `blur(${blur}px) saturate(120%)`,
        WebkitBackdropFilter: `blur(${blur}px) saturate(120%)`,
      },
      sheenStyle: {
        background:
          "radial-gradient(120% 90% at 22% 0%, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0) 58%)",
      },
      glowShadow,
      shimmer: false,
    };
  }

  const isShimmer = finish === "shimmer";

  // Raised glass born from the parent card color: lighter at the top edge,
  // denser at the base so it feels like a thicker slice of the same material.
  const top = mixWithWhite(base, isShimmer ? (isPill ? 0.38 : 0.45) : isPill ? 0.24 : 0.29);
  const mid = mixWithWhite(base, isShimmer ? (isPill ? 0.21 : 0.26) : isPill ? 0.14 : 0.17);
  const bottom = mixWithWhite(base, isShimmer ? 0.09 : isPill ? 0.06 : 0.07);

  const cardGlass = clamp(appearance.glassOpacity ?? 0.62, 0.08, 1);
  const topAlpha = clamp((isShimmer ? 0.66 : 0.58) + cardGlass * 0.26, 0.6, 0.9);
  const midAlpha = Math.max(0.5, topAlpha - 0.09);
  const bottomAlpha = Math.max(0.44, topAlpha - 0.17);

  const borderAlpha = clamp((isShimmer ? 0.2 : 0.13) + (appearance.borderOpacity ?? 0) * 0.9, 0.13, 0.32);

  const shadows = [
    `inset 0 1px 0 rgba(255, 255, 255, ${isShimmer ? 0.34 : isPill ? 0.22 : 0.26})`,
    "inset 0 -1px 0 rgba(255, 255, 255, 0.05)",
    "inset 0 0 0 1px rgba(255, 255, 255, 0.025)",
    isPill ? "0 12px 26px -16px rgba(0, 0, 0, 0.9)" : "0 10px 22px -12px rgba(0, 0, 0, 0.85)",
  ];

  if (hasGlow && options.glow) {
    shadows.push(`0 0 24px -6px ${glowColor}99`);
  } else if (hasGlow && !isPill) {
    shadows.push(`0 10px 24px -12px ${glowColor}55`);
  }

  const glowShadow = options.glow && hasGlow ? `0 0 16px 2px ${glowColor}99` : undefined;
  const sheenTop = isShimmer ? (isPill ? 0.38 : 0.44) : isPill ? 0.26 : 0.32;

  return {
    style: {
      background: `linear-gradient(155deg, ${rgba(top, topAlpha)} 0%, ${rgba(mid, midAlpha)} 52%, ${rgba(bottom, bottomAlpha)} 100%)`,
      borderColor: `rgba(255, 255, 255, ${borderAlpha.toFixed(3)})`,
      boxShadow: shadows.join(", "),
      ...(glowShadow ? { "--dl-glow-only": glowShadow } : {}),
      backdropFilter: `blur(${blur}px) saturate(${isShimmer ? 185 : 165}%)`,
      WebkitBackdropFilter: `blur(${blur}px) saturate(${isShimmer ? 185 : 165}%)`,
    },
    sheenStyle: {
      background: `radial-gradient(120% 90% at 22% 0%, rgba(255, 255, 255, ${sheenTop}) 0%, rgba(255, 255, 255, 0.07) 38%, rgba(255, 255, 255, 0) 64%), linear-gradient(180deg, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0) 46%, rgba(0, 0, 0, 0.16) 100%)`,
    },
    glowShadow,
    shimmer: isShimmer,
  };
}
