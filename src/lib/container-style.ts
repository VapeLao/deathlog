import type React from "react";
import { isSafeMediaUrl, type ContainerStyle, type ProfileConfig } from "@/lib/types";
import { getProfileFontCss } from "@/lib/fonts";
import { normalizeGlowColor } from "./glow-color";

type Appearance = ProfileConfig["appearance"];
type ContainerBorderStyle = "subtle" | "glow" | "gradient" | "beam" | "none";
export type ContainerEntryAnimation = NonNullable<ContainerStyle["entryAnimation"]>;

export interface ResolvedContainerMedia {
  backgroundType: "image" | "video";
  mediaUrl: string;
  mediaOpacity: number;
  mediaBlur: number;
  mediaDim: number;
}

export interface ResolvedContainerFx {
  effect: NonNullable<ContainerStyle["surfaceFx"]>;
  opacity: number;
  sparkles: boolean;
}

export function hexToRgbTriplet(hex: string | undefined, fallback = "12, 13, 22"): string {
  const clean = (hex ?? "").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export interface ResolvedContainerStyle {
  surface: React.CSSProperties;
  textColor?: string;
  accentColor?: string;
  playButtonColor?: string;
  progressBarColor?: string;
  fontCss?: string;
  fontId?: string;
  glowColor: string;
  glowShadow?: string;
  borderStyle: ContainerBorderStyle;
  entryAnimation?: ContainerEntryAnimation;
  tiltEnabled: boolean;
  tiltStrength: number;
  radiusPx: number;
  media?: ResolvedContainerMedia;
  surfaceFx?: ResolvedContainerFx;
}

function resolveEntryAnimation(
  style: ContainerStyle,
  appearance: Appearance,
  match: boolean
): ContainerEntryAnimation | undefined {
  return (
    style.entryAnimation ??
    (match ? (appearance.entryAnimation ?? "slide-up") : undefined)
  );
}

/**
 * Resolves a widget / music container style against the main profile card.
 * - `matchMain` mirrors the main card (glass, colors, border, accent, glow, radius, font, tilt) — fonts stay custom when set.
 * - otherwise every custom field falls back to the main card value when unset.
 */
export function resolveContainerStyle(
  style: ContainerStyle,
  appearance: Appearance,
  effectiveAccent: string
): ResolvedContainerStyle {
  const match = Boolean(style.matchMain);

  const bg = match ? appearance.cardColor : style.bgColor || appearance.cardColor;
  const opacity = match ? appearance.glassOpacity : (style.opacity ?? appearance.glassOpacity);
  const blur = match ? appearance.glassBlur : (style.blur ?? appearance.glassBlur);
  const borderOpacity = match ? appearance.borderOpacity : (style.borderOpacity ?? appearance.borderOpacity);
  // Explicit roundness override is always honored, even when matching the main card
  const radius = style.radius ?? (match ? appearance.borderRadius : Math.min(appearance.borderRadius, 28));
  const glow = style.glowOverride ?? (match ? appearance.cardGlow : (style.glow ?? false));
  const accent = match ? effectiveAccent : style.accentColor || effectiveAccent;
  const text = match ? appearance.textColor : style.textColor || appearance.textColor;
  const borderStyle: ContainerBorderStyle = match
    ? (appearance.borderStyle ?? "subtle")
    : (style.borderStyle ?? "subtle");
  const glowColor = normalizeGlowColor(match
    ? (style.glowColor || appearance.cardGlowColor || accent)
    : (style.glowColor || accent));
  const borderRgb =
    !match && style.borderColor
      ? hexToRgbTriplet(style.borderColor, "255, 255, 255")
      : "255, 255, 255";

  const rgb = hexToRgbTriplet(bg);
  const transparent = opacity <= 0.01;
  // Same diagonal glass gradient as the main profile card
  const background = transparent
    ? "transparent"
    : `linear-gradient(165deg, rgba(${rgb}, ${opacity}) 0%, rgba(${rgb}, ${Math.min(0.98, opacity + Math.min(0.14, opacity * 0.35))}) 100%)`;

  let border =
    borderStyle === "none" || (borderStyle === "subtle" && borderOpacity <= 0.005)
      ? "none"
      : borderStyle === "glow"
        ? `1px solid ${accent}77`
        : borderStyle === "gradient"
          ? `1px solid ${accent}55`
          : borderStyle === "beam"
            ? `1px solid ${accent}cc`
            : `1px solid rgba(${borderRgb}, ${borderOpacity})`;
  const borderWidth = match ? appearance.cardSurface?.borderWidth : style.borderWidth;
  if (borderWidth !== undefined) {
    const width = Math.min(6, Math.max(0, borderWidth));
    border = width <= 0 || border === "none" ? "none" : border.replace(/^1px/, `${width}px`);
  }

  const effectiveGlow = style.glowOverride === false
    ? false
    : Boolean(glow || borderStyle === "glow" || borderStyle === "beam");
  const glowShadow = effectiveGlow ? `0 0 20px 2px ${glowColor}88, 0 0 55px 6px ${glowColor}55` : undefined;
  let boxShadow =
    transparent && !effectiveGlow
      ? "none"
      : effectiveGlow
        ? `inset 0 1px 0 rgba(255,255,255,0.09), 0 24px 70px -16px rgba(0,0,0,0.82), 0 0 20px 2px ${glowColor}88, 0 0 55px 6px ${glowColor}55`
        : `inset 0 1px 0 rgba(255,255,255,0.07), 0 24px 70px -16px rgba(0,0,0,0.82)`;

  const shadow = match ? appearance.cardSurface : style;
  if (shadow && shadow.shadowBlur !== undefined && shadow.shadowOpacity !== undefined) {
    const shadowRgb = hexToRgbTriplet(shadow.shadowColor, "0, 0, 0");
    boxShadow = `inset 0 1px 0 rgba(255,255,255,0.08), 0 24px ${shadow.shadowBlur}px -16px rgba(${shadowRgb}, ${shadow.shadowOpacity})${glowShadow ? `, ${glowShadow}` : ""}`;
  }

  // Play button and playback bar colors are always honored, even when matching the main card
  const playButtonColor = style.playButtonColor?.trim() || undefined;
  const progressBarColor = style.progressBarColor?.trim() || undefined;

  const tiltEnabled = style.tilt ?? (match ? Boolean(appearance.hoverTilt) : false);
  const tiltStrength = style.tiltStrength ?? appearance.tiltStrength ?? 5;

  const entryAnimation = resolveEntryAnimation(style, appearance, match);

  const surface: React.CSSProperties = {
    background,
    backdropFilter: blur > 0 ? `blur(${blur}px) saturate(145%)` : "none",
    WebkitBackdropFilter: blur > 0 ? `blur(${blur}px) saturate(145%)` : "none",
    border,
    borderRadius: `${radius}px`,
    boxShadow,
    ...(glowShadow ? { "--dl-glow-only": glowShadow } : {}),
    color: text,
  };

  const fontId = style.fontFamily;
  const fontCss = getProfileFontCss(fontId ?? appearance.fontFamily);
  if (fontCss) surface.fontFamily = fontCss;

  // Container media is strictly per-container: never inherited from appearance.cardSurface.
  const mediaType = style.backgroundType;
  const mediaUrl = style.mediaUrl?.trim();
  const media: ResolvedContainerMedia | undefined =
    (mediaType === "image" || mediaType === "video") && mediaUrl && isSafeMediaUrl(mediaUrl)
      ? {
          backgroundType: mediaType,
          mediaUrl,
          mediaOpacity: style.mediaOpacity ?? 1,
          mediaBlur: style.mediaBlur ?? 0,
          mediaDim: style.mediaDim ?? 0.2,
        }
      : undefined;

  const fxEffect = style.surfaceFx ?? "none";
  const fxSparkles = Boolean(style.surfaceFxSparkles);
  const surfaceFx: ResolvedContainerFx | undefined =
    fxEffect !== "none" || fxSparkles
      ? {
          effect: fxEffect,
          opacity: style.surfaceFxOpacity ?? 0.45,
          sparkles: fxSparkles,
        }
      : undefined;

  return {
    surface,
    textColor: text,
    accentColor: accent,
    playButtonColor,
    progressBarColor,
    fontCss,
    fontId,
    glowColor,
    glowShadow,
    borderStyle,
    entryAnimation,
    tiltEnabled,
    tiltStrength,
    radiusPx: radius,
    media,
    surfaceFx,
  };
}

/**
 * Freezes the currently resolved surface (theme or custom) into explicit custom values.
 * Switching Theme -> Custom keeps the exact same look while detaching from the main card.
 */
export function materializeContainerStyle(
  style: ContainerStyle,
  appearance: Appearance,
  effectiveAccent: string
): ContainerStyle {
  const match = Boolean(style.matchMain);
  const accent = match ? effectiveAccent : style.accentColor || effectiveAccent;
  const out: ContainerStyle = {
    matchMain: false,
    bgColor: match ? appearance.cardColor : style.bgColor || appearance.cardColor,
    textColor: match ? appearance.textColor : style.textColor || appearance.textColor,
    accentColor: accent,
    borderColor: match ? "#FFFFFF" : style.borderColor || "#FFFFFF",
    borderStyle: match
      ? (appearance.borderStyle ?? "subtle")
      : (style.borderStyle ?? "subtle"),
    opacity: match ? appearance.glassOpacity : (style.opacity ?? appearance.glassOpacity),
    blur: match ? appearance.glassBlur : (style.blur ?? appearance.glassBlur),
    borderOpacity: match
      ? appearance.borderOpacity
      : (style.borderOpacity ?? appearance.borderOpacity),
    radius: style.radius ?? (match ? appearance.borderRadius : Math.min(appearance.borderRadius, 28)),
    glow: style.glowOverride ?? (match ? appearance.cardGlow : (style.glow ?? false)),
    tilt: style.tilt ?? (match ? Boolean(appearance.hoverTilt) : false),
    tiltStrength: style.tiltStrength ?? appearance.tiltStrength ?? 5,
  };
  const surface = match ? appearance.cardSurface : style;
  if (surface?.borderWidth !== undefined) out.borderWidth = surface.borderWidth;
  if (surface?.shadowColor !== undefined) out.shadowColor = surface.shadowColor;
  if (surface?.shadowBlur !== undefined) out.shadowBlur = surface.shadowBlur;
  if (surface?.shadowOpacity !== undefined) out.shadowOpacity = surface.shadowOpacity;
  if (style.glowOverride !== undefined) out.glowOverride = style.glowOverride;
  if (style.glowColor) out.glowColor = style.glowColor;
  else if (match && appearance.cardGlowColor) out.glowColor = appearance.cardGlowColor;
  if (style.fontFamily) out.fontFamily = style.fontFamily;
  if (style.playButtonColor) out.playButtonColor = style.playButtonColor;
  if (style.progressBarColor) out.progressBarColor = style.progressBarColor;
  // Media comes only from this container's own style; never copy appearance.cardSurface.
  if (style.backgroundType !== undefined) out.backgroundType = style.backgroundType;
  if (style.mediaUrl !== undefined) out.mediaUrl = style.mediaUrl;
  if (style.mediaOpacity !== undefined) out.mediaOpacity = style.mediaOpacity;
  if (style.mediaBlur !== undefined) out.mediaBlur = style.mediaBlur;
  if (style.mediaDim !== undefined) out.mediaDim = style.mediaDim;
  if (style.surfaceFx !== undefined) out.surfaceFx = style.surfaceFx;
  if (style.surfaceFxOpacity !== undefined) out.surfaceFxOpacity = style.surfaceFxOpacity;
  if (style.surfaceFxSparkles !== undefined) out.surfaceFxSparkles = style.surfaceFxSparkles;
  const entryAnimation = resolveEntryAnimation(style, appearance, match);
  if (entryAnimation) out.entryAnimation = entryAnimation;
  return out;
}
