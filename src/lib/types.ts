import { z } from "zod";
import { PROFILE_FONT_IDS } from "./fonts";

const SAFE_RELATIVE_MEDIA = /^\/(?:media|api\/media|badges)\/[a-zA-Z0-9._\-\/]+$/;

export function isSafeMediaUrl(value: string): boolean {
  const v = value.trim();
  if (v === "") return true;
  if (v.length > 500) return false;
  if (/[\s"'()\\<>`]/.test(v) || v.includes("..")) return false;
  if (v === "/favicon.svg" || SAFE_RELATIVE_MEDIA.test(v)) return true;
  try {
    const parsed = new URL(v);
    if (parsed.protocol === "https:") return true;
    if (
      process.env.NODE_ENV !== "production" &&
      parsed.protocol === "http:" &&
      (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

const safeMediaUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeMediaUrl, {
    message: "Media URL must be a safe relative /media/ path or https:// URL without quotes or parentheses",
  })
  .default("");

export const socialLinkSchema = z.object({
  id: z.string().min(1).max(64),
  platform: z.string().min(1).max(40),
  label: z.string().min(1).max(60),
  url: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\//i.test(v) || /^mailto:/i.test(v), {
      message: "URL must start with https://, http://, or mailto:",
    }),
  iconUrl: safeMediaUrlSchema,
  color: z.string().max(32).default("#8B5CF6"),
  subtitle: z.string().max(80).default(""),
  visible: z.boolean().default(true),
  order: z.number().int().min(0).default(0),
});

export const badgeSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(48),
  description: z.string().max(160).default(""),
  iconUrl: safeMediaUrlSchema,
  iconName: z.string().max(32).default("sparkles"),
  color: z.string().max(32).default("#8B5CF6"),
  glow: z.boolean().default(true),
  visible: z.boolean().default(true),
  order: z.number().int().min(0).default(0),
});

export const trackSchema = z.object({
  id: z.string().min(1).max(64),
  title: z.string().min(1).max(200),
  artist: z.string().max(200).default(""),
  audioUrl: safeMediaUrlSchema,
  coverUrl: safeMediaUrlSchema,
  order: z.number().int().min(0).default(0),
});

export const playlistSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().min(1).max(60),
  enabled: z.boolean().default(true),
  defaultVolume: z.number().min(0).max(1).default(0.65),
  shuffle: z.boolean().default(false),
  repeat: z.enum(["off", "all", "one"]).default("all"),
  tracks: z.array(trackSchema).max(50).default([]),
});

export const containerStyleSchema = z.object({
  matchMain: z.boolean().optional(),
  bgColor: z.string().max(32).optional(),
  textColor: z.string().max(32).optional(),
  accentColor: z.string().max(32).optional(),
  borderColor: z.string().max(32).optional(),
  borderStyle: z.enum(["subtle", "glow", "gradient", "beam", "none"]).optional(),
  opacity: z.number().min(0).max(1).optional(),
  blur: z.number().min(0).max(40).optional(),
  borderOpacity: z.number().min(0).max(0.6).optional(),
  borderWidth: z.number().min(0).max(6).optional(),
  shadowColor: z.string().max(32).optional(),
  shadowBlur: z.number().min(0).max(80).optional(),
  shadowOpacity: z.number().min(0).max(0.8).optional(),
  radius: z.number().min(0).max(40).optional(),
  glow: z.boolean().optional(),
  glowOverride: z.boolean().optional(),
  glowColor: z.string().max(32).optional(),
  entryAnimation: z.enum(["fade", "scale", "slide-up", "blur-in"]).optional(),
  playButtonColor: z.string().max(32).optional(),
  progressBarColor: z.string().max(32).optional(),
  fontFamily: z.enum(PROFILE_FONT_IDS).optional(),
  tilt: z.boolean().optional(),
  tiltStrength: z.number().min(0).max(16).optional(),
  backgroundType: z.enum(["solid", "image", "video"]).optional(),
  mediaUrl: safeMediaUrlSchema.optional(),
  mediaOpacity: z.number().min(0).max(1).optional(),
  mediaBlur: z.number().min(0).max(24).optional(),
  mediaDim: z.number().min(0).max(0.9).optional(),
  surfaceFx: z
    .enum(["none", "stars", "shooting", "rain", "lightning", "glitch", "retro"])
    .optional(),
  surfaceFxOpacity: z.number().min(0.08).max(1).optional(),
  surfaceFxSparkles: z.boolean().optional(),
});
export type ContainerStyle = z.infer<typeof containerStyleSchema>;

const cardSeparatorLineSchema = z.object({
  visible: z.boolean().optional(),
  color: z.string().max(32).optional(),
  opacity: z.number().min(0).max(100).optional(),
  thickness: z.number().min(1).max(16).optional(),
  length: z.number().min(5).max(100).optional(),
});

const canvasItemStyleSchema = z
  .object({
    textColor: z
      .string()
      .max(32)
      .refine(
        (v) => v === "" || v === "original" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v)
      )
      .optional(),
    bgColor: z
      .string()
      .max(32)
      .refine((v) => v === "" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v))
      .optional(),
    bgOpacity: z.number().min(0).max(1).optional(),
    borderOpacity: z.number().min(0).max(1).optional(),
    blur: z.number().min(0).max(40).optional(),
    radius: z.number().min(0).max(64).optional(),
    scale: z.number().min(0.5).max(2.2).optional(),
    fontFamily: z.string().max(40).optional(),
    glow: z.boolean().optional(),
    glowColor: z
      .string()
      .max(32)
      .refine((v) => v === "" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v))
      .optional(),
    /** Grid/column count per item (bio text columns, badges grid). */
    columns: z.number().int().min(0).max(8).optional(),
    /** Visual rotation in degrees around the item center. */
    rotation: z.number().min(-180).max(180).optional(),
    /** Explicit badge selection for this badge variant. */
    badgeIds: z.array(z.string().max(80)).max(40).optional(),
    badgeOverflow: z.enum(["wrap", "marquee"]).optional(),
    badgeVisibleCount: z.number().int().min(0).max(20).optional(),
    badgeShimmer: z.boolean().optional(),
    /** Explicit link selection for this links group/variant. */
    linkIds: z.array(z.string().max(80)).max(40).optional(),
    /** Use the exact saved width for a resized links group instead of auto-fitting chips. */
    linksFixedWidth: z.boolean().optional(),
    socialStyle: z.enum(["glass-icon", "glass-pill", "minimal"]).optional(),
    socialButtonFinish: z.enum(["glass", "shimmer", "themed"]).optional(),
    socialIconTheme: z.enum(["theme", "platform", "custom"]).optional(),
    /** Independent link label colour for custom-canvas link items. */
    socialTextColor: z
      .string()
      .max(32)
      .refine((v) => v === "" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v))
      .optional(),
    socialSize: z.number().int().min(20).max(64).optional(),
    socialRadius: z.number().int().min(6).max(64).optional(),
    socialGap: z.number().int().min(2).max(24).optional(),
    socialAlign: z.enum(["left", "center", "right"]).optional(),
    buttonHoverEffect: z.enum(["lift", "scale", "glow", "magnetic"]).optional(),
    bioFontSize: z.number().min(11).max(24).optional(),
    bioAlign: z.enum(["auto", "left", "center", "right"]).optional(),
    bioAnimation: z.enum(["static", "typewriter", "fade", "slide"]).optional(),
    bioSpeedMs: z.number().int().min(1200).max(8000).optional(),
    nameFontSize: z.number().min(16).max(56).optional(),
    usernameEffect: z.enum(["none", "glow", "shimmer", "typewriter"]).optional(),
    viewCounterStyle: z.enum(["themed", "glass", "pill", "minimal", "solid"]).optional(),
    viewCounterShowIcon: z.boolean().optional(),
    viewCounterCompact: z.boolean().optional(),
    viewCounterLabel: z.string().max(24).optional(),
    viewCounterIconColor: z
      .string()
      .max(32)
      .refine((v) => v === "" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v))
      .optional(),
    viewCounterTextColor: z
      .string()
      .max(32)
      .refine((v) => v === "" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v))
      .optional(),
  })
  .optional();

const presetGeometryEntrySchema = z.object({
  x: z.number().min(-2000).max(2000),
  y: z.number().min(-2000).max(2000),
  width: z.number().min(24).max(960).optional(),
  height: z.number().min(24).max(900).optional(),
  widgetScale: z.number().positive().optional(),
  style: canvasItemStyleSchema,
  hidden: z.boolean().optional(),
  footprint: z.object({
    width: z.number().nonnegative(),
    height: z.number().nonnegative(),
  }).optional(),
});

export type PresetGeometry = z.infer<typeof presetGeometryEntrySchema>;

const presetGeometrySchema = z.record(
  z.string().max(40),
  z.record(z.string().max(80), presetGeometryEntrySchema)
);

const profileConfigBaseSchema = z.object({
  profile: z.object({
    username: z
      .string()
      .trim()
      .min(1)
      .max(32)
      .regex(/^[a-zA-Z0-9._-]+$/, "Username may only contain letters, numbers, ., _, -"),
    displayName: z.string().min(1).max(60),
    bio: z.string().max(360).default(""),
    bioAnimation: z.enum(["static", "typewriter", "fade", "slide"]).default("static"),
    bioSpeedMs: z.number().int().min(1200).max(8000).default(2800),
    statusText: z.string().max(80).default(""),
    statusDot: z.enum(["online", "idle", "dnd", "offline", "none"]).default("online"),
    pronouns: z.string().max(32).default(""),
    uidLabel: z.string().max(24).default(""),
    avatarUrl: safeMediaUrlSchema,
    bannerUrl: safeMediaUrlSchema,
    bannerHeight: z.number().int().min(70).max(220).default(120),
    bannerFade: z.boolean().default(true),
    bannerFadeStrength: z.number().int().min(0).max(100).default(92),
    bannerOpacity: z.number().int().min(20).max(100).default(100),
    bannerBlur: z.number().int().min(0).max(16).default(0),
    location: z.string().max(60).default(""),
    timezone: z.string().max(60).default("UTC"),
    showClock: z.boolean().default(true),
    clockFormat: z.enum(["24h", "12h"]).default("24h"),
    clockShowSeconds: z.boolean().default(false),
    clockShowDate: z.boolean().default(false),
    clockCountry: z.string().max(8).optional(),
    clockState: z.string().max(64).optional(),
    clockShowCountry: z.boolean().optional(),
    clockShowFlag: z.boolean().optional(),
    clockShowState: z.boolean().optional(),
    clockShowTime: z.boolean().optional(),
    clockAnalogMode: z.enum(["none", "left", "right", "only"]).optional(),
    metaChipStyle: z.enum(["glass", "minimal", "pill"]).default("glass"),
    tags: z.array(z.string().max(32)).max(8).default([]),
    ctaLabel: z.string().max(48).default(""),
    ctaUrl: z
      .string()
      .trim()
      .max(400)
      .refine((v) => v === "" || /^https?:\/\//i.test(v) || /^mailto:/i.test(v), {
        message: "CTA URL must start with https://, http://, or mailto:",
      })
      .default(""),
    footerText: z.string().max(120).default(""),
    showViewCounter: z.boolean().default(true),
    baseViews: z.number().int().min(0).max(10_000_000).default(236),
    viewCountMode: z.enum(["per-ip", "per-ip-daily"]).default("per-ip"),
    viewCounterPosition: z.enum(["footer", "top-right", "bottom-right"]).default("footer"),
    viewCounterStyle: z.enum(["themed", "glass", "pill", "minimal", "solid"]).default("glass"),
    viewCounterShowIcon: z.boolean().default(true),
    viewCounterCompact: z.boolean().default(false),
    viewCounterLabel: z.string().max(24).default(""),
    viewCounterIconColor: z
      .string()
      .max(32)
      .refine((v) => v === "" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v))
      .optional(),
    viewCounterTextColor: z
      .string()
      .max(32)
      .refine((v) => v === "" || /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v))
      .optional(),
  }),
  intro: z.object({
    enabled: z.boolean().default(true),
    title: z.string().max(80).default("click to enter"),
    subtitle: z.string().max(120).default("deathlog.lol"),
    blur: z.number().min(0).max(40).default(18),
    opacity: z.number().min(0.2).max(1).default(0.86),
    fontSize: z.number().min(12).max(34).default(18),
  }),
  background: z.object({
    type: z.enum(["color", "gradient", "image", "video"]).default("gradient"),
    color: z.string().max(32).default("#050508"),
    gradientEnd: z.string().max(32).default("#110D20"),
    mediaUrl: safeMediaUrlSchema,
    blur: z.number().min(0).max(32).default(4),
    dim: z.number().min(0).max(0.92).default(0.48),
    scale: z.number().min(100).max(130).default(105),
    saturation: z.number().min(0).max(160).default(100),
    brightness: z.number().min(20).max(160).default(100),
    effectColor: z.string().max(32).optional(),
    effectSecondaryColor: z.string().max(32).optional(),
    effectOpacity: z.number().min(0).max(1).optional(),
    effect: z
      .enum(["none", "particles", "stars", "snow", "rain", "sparkles", "embers", "matrix"])
      .default("particles"),
    videoAudio: z.boolean().default(true),
    videoVolume: z.number().min(0).max(1).default(0.7),
  }),
  appearance: z.object({
    layout: z
      .enum(["classic-glass", "minimal", "centered", "wide-split", "compact", "mosaic", "lyrics-card"])
      .catch("classic-glass")
      .default("classic-glass"),
    minimalSurfaceEnabled: z.boolean().optional(),
    avatarShape: z.enum(["circle", "rounded", "square"]).default("circle"),
    avatarSize: z.enum(["sm", "md", "lg"]).default("md"),
    avatarSizePx: z.number().min(36).max(160).optional(),
    nameFontSize: z.number().min(16).max(56).optional(),
    bioFontSize: z.number().min(11).max(24).optional(),
    avatarRing: z.enum(["solid", "pulse", "spin-gradient", "spin-aura", "none"]).default("solid"),
    avatarRingColor: z.string().max(32).optional(),
    avatarRingThickness: z.number().min(0).max(100).optional(),
    avatarRingColorB: z.string().max(32).optional(),
    /** Legacy background toggle, kept so older saved configs resolve to glass/none. */
    shareButtonBackground: z.boolean().optional(),
    shareButtonBgMode: z.enum(["theme", "glass", "custom", "none"]).optional(),
    shareButtonBgColor: z.string().max(32).optional(),
    shareButtonBgOpacity: z.number().min(0).max(100).optional(),
    shareButtonBgBlur: z.number().min(0).max(40).optional(),
    shareButtonBorderStyle: z.enum(["subtle", "glow", "gradient", "beam", "none"]).optional(),
    shareButtonBorderOpacity: z.number().min(0).max(50).optional(),
    shareButtonGlow: z.boolean().optional(),
    shareButtonRadius: z.number().min(0).max(36).optional(),
    shareButtonBorder: z.boolean().optional(),
    shareButtonPosition: z
      .enum(["top-right", "top-left", "bottom-right", "bottom-left"])
      .optional(),
    shareButtonOffset: z.number().min(4).max(32).optional(),
    shareButtonIconColor: z.string().regex(/^#[0-9a-f]{6}$/i).optional(),
    shareButtonIconSize: z.number().min(10).max(20).optional(),
    contentAlign: z.enum(["auto", "left", "center", "right"]).optional(),
    bioAlign: z.enum(["auto", "left", "center", "right"]).optional(),
    cardMaxWidth: z.number().min(0).max(900).default(0),
    cardPadding: z.number().min(14).max(44).default(26),
    cardSeparators: z
      .object({
        enabled: z.boolean().optional(),
        lines: z
          .object({
            footer: cardSeparatorLineSchema.optional(),
            minimalRule: cardSeparatorLineSchema.optional(),
            mosaicHeader: cardSeparatorLineSchema.optional(),
            splitColumn: cardSeparatorLineSchema.optional(),
            splitSocials: cardSeparatorLineSchema.optional(),
          })
          .optional(),
      })
      .optional(),
    entryAnimation: z.enum(["fade", "scale", "slide-up", "blur-in"]).default("slide-up"),
    borderStyle: z.enum(["subtle", "glow", "gradient", "beam", "none"]).default("subtle"),
    cardSurface: z
      .object({
        backgroundType: z.enum(["solid", "image", "video"]).default("solid"),
        mediaUrl: safeMediaUrlSchema,
        mediaOpacity: z.number().min(0).max(1).default(1),
        mediaBlur: z.number().min(0).max(24).default(0),
        mediaDim: z.number().min(0).max(0.9).default(0.2),
        innerEnabled: z.boolean().default(false),
        innerColor: z.string().max(32).default("#FFFFFF"),
        innerOpacity: z.number().min(0).max(1).default(0.06),
        innerBlur: z.number().min(0).max(40).default(12),
        innerBorderOpacity: z.number().min(0).max(0.6).default(0.08),
        innerRadius: z.number().min(0).max(36).default(14),
        borderWidth: z.number().min(0).max(6).default(1),
        shadowBlur: z.number().min(0).max(80).default(48),
        shadowOpacity: z.number().min(0).max(0.8).default(0.45),
        shadowColor: z.string().max(32).default("#000000"),
        surfaceFx: z
          .enum(["none", "stars", "shooting", "rain", "lightning", "glitch", "retro"])
          .optional(),
        surfaceFxOpacity: z.number().min(0.08).max(1).optional(),
        surfaceFxSparkles: z.boolean().optional(),
      })
      .optional(),
    accentColor: z.string().max(32).default("#8B5CF6"),
    secondaryAccent: z.string().max(32).default("#22D3EE"),
    cardColor: z.string().max(32).default("#0C0D16"),
    textColor: z.string().max(32).default("#F4F4F8"),
    iconColor: z.string().max(32).default("#E4E4F0"),
    glassOpacity: z.number().min(0).max(1).default(0.62),
    glassBlur: z.number().min(0).max(40).default(22),
    borderOpacity: z.number().min(0).max(0.5).default(0.11),
    borderRadius: z.number().min(0).max(36).default(20),
    fontFamily: z.enum(PROFILE_FONT_IDS).default("outfit"),
    nameFontFamily: z.enum(PROFILE_FONT_IDS).optional(),
    usernameEffect: z.enum(["none", "glow", "shimmer", "typewriter"]).default("glow"),
    cardGlow: z.boolean().default(true),
    hideContainerShadows: z.boolean().optional(),
    cardGlowColor: z.string().max(32).optional(),
    showCopyHandle: z.boolean().default(true),
    showShareButton: z.boolean().default(false),
    monochromeSocials: z.boolean().default(false),
    socialIconTheme: z.enum(["theme", "platform", "custom"]).optional(),
    socialIconColor: z.string().max(32).optional(),
    /** Optional link label colour; Theme/Platform icons default to black. */
    socialTextColor: z.string().max(32).optional(),
    socialStyle: z.enum(["glass-icon", "glass-pill", "minimal"]).default("glass-icon"),
    socialButtonFinish: z.enum(["glass", "shimmer", "themed"]).default("glass"),
    socialGap: z.number().int().min(2).max(24).default(6),
    socialSize: z.number().int().min(30).max(54).default(38),
    socialRadius: z.number().int().min(6).max(999).default(12),
    socialAlign: z.enum(["left", "center", "right"]).default("left"),
    buttonHoverEffect: z.enum(["lift", "scale", "glow", "magnetic"]).default("lift"),
    hoverTilt: z.boolean().default(true),
    tiltStrength: z.number().min(0).max(16).default(5),
    mouseEffect: z
      .enum(["none", "spotlight", "trail", "ring", "crosshair", "ribbon", "snow-trail", "aura", "lens", "comet", "grid"])
      .default("none"),
    mouseEffectColor: z.string().max(32).default(""),
    mouseEffectSecondaryColor: z.string().max(32).optional(),
    mouseEffectSize: z.number().int().min(12).max(96).default(36),
    mouseEffectOpacity: z.number().min(0.15).max(1).default(0.75),
    mouseClickRipple: z.boolean().default(false),
    hideNativeCursor: z.boolean().default(false),
    animatedTabTitle: z.boolean().default(false),
    overlayEffect: z
      .enum(["none", "shooting-stars", "aurora", "fireflies", "bokeh", "grid", "grain"])
      .default("none"),
    overlayColor: z.string().max(32).optional(),
    overlaySecondaryColor: z.string().max(32).optional(),
    overlayGridSpacing: z.number().min(16).max(120).optional(),
    overlayOpacity: z.number().min(0.1).max(1).default(0.7),
    cardMotion: z.enum(["none", "float", "breathe", "sway"]).default("none"),
    cardMotionStrength: z.number().min(0.2).max(1.5).optional(),
    customCursorEnabled: z.boolean().default(false),
    customCursorUrl: safeMediaUrlSchema,
    audioReactive: z.boolean().default(false),
    audioReactiveStrength: z.number().min(0.2).max(2).default(1),
    profileShader: z
      .enum(["none", "obsidian-smoke", "crt", "chromatic-glitch"])
      .catch("none")
      .default("none"),
    badgeOrder: z.array(z.string().max(32)).max(16).optional(),
    badgeOverflow: z.enum(["wrap", "marquee"]).optional(),
    badgeVisibleCount: z.number().int().min(0).max(20).optional(),
    badgeShowDescriptions: z.boolean().optional(),
    badgeShimmer: z.boolean().optional(),
    verifiedPosition: z.enum(["badges", "left", "right"]).optional(),
    verifiedColor: z.string().max(32).optional(),
    verifiedGlow: z.boolean().optional(),
    donatorAnimated: z.boolean().optional(),
  }),
  music: z.object({
    showPlayer: z.boolean().default(false),
    sourceMode: z.enum(["upload", "embed"]).default("upload"),
    embedUrl: z
      .string()
      .trim()
      .max(400)
      .refine((v) => v === "" || /^https?:\/\//i.test(v), {
        message: "Music link must start with https://",
      })
      .default(""),
    embedTracks: z
      .array(
        z.object({
          id: z.string().min(1).max(64),
          title: z.string().trim().max(200).default(""),
          artist: z.string().trim().max(200).optional(),
          coverUrl: z.string().trim().max(1000).optional(),
          url: z
            .string()
            .trim()
            .max(1000)
            .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must start with https://"),
        })
      )
      .max(50)
      .optional(),
    embedBgColor: z.string().max(32).optional(),
    embedAccentColor: z.string().max(32).optional(),
    embedOpacity: z.number().min(0.15).max(1).optional(),
    playerStyle: z
      .enum([
        "dock",
        "mini",
        "volume-only",
        "controls-only",
        "invisible",
        "vinyl",
        "lyrics",
        "waveform",
        "marquee",
      ])
      .default("invisible"),
    playerPosition: z
      .enum([
        "inline",
        "above-container",
        "below-container",
        "bottom-left",
        "bottom-right",
        "bottom-center",
        "top-left",
        "top-center",
        "top-right",
      ])
      .default("bottom-left"),
    playerGap: z.number().min(0).max(120).default(16),
    playerOpacity: z.number().min(0).max(1).default(0.78),
    startingVolumeMode: z.enum(["auto", "custom"]).optional(),
    style: containerStyleSchema.optional(),
    styleSettings: z
      .record(
        z.string().max(32),
        z.object({
          radius: z.number().min(0).max(40).optional(),
          playerGap: z.number().min(0).max(120).optional(),
          showScrubber: z.boolean().optional(),
          showVisualizer: z.boolean().optional(),
          showPlaylistHeader: z.boolean().optional(),
          startCollapsed: z.boolean().optional(),
          // Lyrics player (bare Lyrics Card bottom area)
          showLyricsBar: z.boolean().optional(),
          showLyricsBottom: z.boolean().optional(),
          hideLyricsPlay: z.boolean().optional(),
          hideLyricsNav: z.boolean().optional(),
          lyricsBarHeight: z.number().min(40).max(96).optional(),
          hideLyricsCover: z.boolean().optional(),
          hideLyricsInfo: z.boolean().optional(),
          lyricsBarMode: z.enum(["card", "custom", "none"]).optional(),
          lyricsBarColor: z.string().max(32).optional(),
          lyricsBarOpacity: z.number().min(0).max(1).optional(),
          lyricsBarBlur: z.number().min(0).max(40).optional(),
          lyricsBottomMode: z.enum(["card", "custom", "none"]).optional(),
          lyricsBottomColor: z.string().max(32).optional(),
          lyricsBottomOpacity: z.number().min(0).max(1).optional(),
          lyricsBottomBlur: z.number().min(0).max(40).optional(),
          lyricsBottomHeight: z.number().min(0).max(48).optional(),
          lyricsVisibleLines: z.number().int().min(0).max(1000).optional(),
          lyricsFontFamily: z.enum(PROFILE_FONT_IDS).optional(),
          lyricsTitleFontFamily: z.enum(PROFILE_FONT_IDS).optional(),
          lyricsArtistFontFamily: z.enum(PROFILE_FONT_IDS).optional(),
          hideLyricsTime: z.boolean().optional(),
          lyricsTopProgress: z.boolean().optional(),
          lyricsTopProgressColor: z.string().max(32).optional(),
          lyricsBarBorder: z.boolean().optional(),
          lyricsBarBorderColor: z.string().max(32).optional(),
          lyricsBarBorderOpacity: z.number().min(0).max(1).optional(),
          lyricsBarBorderWidth: z.number().min(0).max(6).optional(),
          lyricsAnimation: z.enum(["none", "smooth", "blur", "slide", "karaoke"]).optional(),
          lyricsGlow: z.boolean().optional(),
          lyricsGlowColor: z.string().max(32).optional(),
          lyricsGlowIntensity: z.number().min(0.2).max(2).optional(),
        })
      )
      .optional(),
    repeatMode: z.enum(["all", "one", "off"]).optional(),
    coverArtBg: z.boolean().optional(),
    accentSource: z.enum(["theme", "cover"]).optional(),
    hideVolumeButton: z.boolean().optional(),
    showVisualizer: z.boolean().default(true),
    showPlaylistHeader: z.boolean().default(true),
    showScrubber: z.boolean().default(true),
    startCollapsed: z.boolean().default(false),
    activePlaylistId: z.string().default("pl-main"),
    playlists: z.array(playlistSchema).max(10).default([]),
    clipStartSec: z.number().min(0).max(3600).optional(),
    clipLengthSec: z.number().min(1).max(3600).optional(),
  }),
  socials: z.array(socialLinkSchema).max(30).default([]),
  badges: z.array(badgeSchema).max(20).default([]),
  seo: z.object({
    title: z.string().max(90).default("DEATHLOG"),
    description: z.string().max(220).default("Personal profile on deathlog.lol"),
    faviconUrl: safeMediaUrlSchema,
    awayTitle: z.string().max(90).default(""),
    siteName: z.string().max(60).default("deathlog.lol"),
    ogImageUrl: safeMediaUrlSchema,
    ogImageSize: z.enum(["compact", "large"]).default("large"),
  }),
  discord: z
    .object({
      enabled: z.boolean().default(false),
      userId: z
        .string()
        .trim()
        .max(32)
        .refine((v) => v === "" || /^\d{17,20}$/.test(v), {
          message: "Discord User ID must be 17-20 digits",
        })
        .default(""),
      showCard: z.boolean().default(true),
      useDiscordAvatar: z.boolean().default(true),
      showAvatarDecoration: z.boolean().default(true),
      syncStatusDot: z.boolean().default(true),
      showSpotify: z.boolean().default(true),
      showActivities: z.boolean().default(true),
      spotifyStyle: z.enum(["glass", "minimal", "vinyl", "banner"]).default("glass"),
      spotifyColor: z.string().max(32).default("#1DB954"),
      spotifyLabel: z.string().max(40).default("Listening to Spotify"),
      spotifyShowCover: z.boolean().default(true),
      spotifyShowProgress: z.boolean().default(true),
      spotifyShowEqualizer: z.boolean().default(true),
      spotifyClickable: z.boolean().default(true),
      spotifyColorSync: z.boolean().default(false),
      serverInvite: z.string().trim().max(120).default(""),
    })
    .default({
      enabled: false,
      userId: "",
      showCard: true,
      useDiscordAvatar: true,
      showAvatarDecoration: true,
      syncStatusDot: true,
      showSpotify: true,
      showActivities: true,
      spotifyStyle: "glass",
      spotifyColor: "#1DB954",
      spotifyLabel: "Listening to Spotify",
      spotifyShowCover: true,
      spotifyShowProgress: true,
      spotifyShowEqualizer: true,
      spotifyClickable: true,
      spotifyColorSync: false,
      serverInvite: "",
    }),
  widgets: z
    .object({
      discordServerEnabled: z.boolean().default(false),
      discordServerLayout: z.enum(["compact", "card"]).optional(),
      discordServerShowDescription: z.boolean().optional(),
      discordServerShowBanner: z.boolean().optional(),
      discordServerButtonPosition: z.number().min(0).max(100).optional(),
      discordServerActionDisplay: z.enum(["button", "icon"]).optional(),
      discordServerShowOnline: z.boolean().optional(),
      discordServerShowMembers: z.boolean().optional(),
      discordServerShowIcon: z.boolean().optional(),
      discordServerShowName: z.boolean().optional(),
      placement: z.record(z.string(), z.enum(["top", "bottom", "bottom-split", "above"])).optional(),
      order: z.array(z.string().max(40)).max(24).optional(),
      styles: z.record(z.string(), containerStyleSchema).optional(),
      discordServerButtonLabel: z.string().trim().max(24).default("Join"),
      discordServerShowStats: z.boolean().default(true),
      discordServerBgColor: z.string().max(32).default("#0A0A0D"),
      discordServerTextColor: z.string().max(32).default("#FFFFFF"),
      discordServerButtonColor: z.string().max(32).default("#FFFFFF"),
      discordServerButtonTextColor: z.string().max(32).default("#000000"),
      discordServerOpacity: z.number().min(0.15).max(1).default(0.6),
      discordServerContrast: z.number().min(70).max(150).default(100),
      discordServerBorderOpacity: z.number().min(0).max(0.5).default(0.12),
      quote: z
        .object({
          enabled: z.boolean().default(false),
          label: z.string().trim().max(32).default("Currently"),
          text: z.string().trim().max(180).default(""),
          author: z.string().trim().max(48).default(""),
          style: z.enum(["glass", "minimal", "pill"]).default("glass"),
          showLabel: z.boolean().optional(),
          showAuthor: z.boolean().optional(),
          iconSize: z.number().min(20).max(64).optional(),
          iconOffsetY: z.number().min(-24).max(24).optional(),
        })
        .default({
          enabled: false,
          label: "Currently",
          text: "",
          author: "",
          style: "glass",
        }),
      countdown: z
        .object({
          enabled: z.boolean().default(false),
          title: z.string().trim().max(48).default("Countdown"),
          targetDate: z.string().trim().max(40).default(""),
          completedText: z.string().trim().max(48).default("LIVE NOW"),
          style: z.enum(["glass", "compact"]).default("glass"),
          showTitle: z.boolean().optional(),
          showTargetDate: z.boolean().optional(),
        })
        .default({
          enabled: false,
          title: "Countdown",
          targetDate: "",
          completedText: "LIVE NOW",
          style: "glass",
        }),
      visualizer: z
        .object({
          enabled: z.boolean().default(false),
          title: z.string().trim().max(40).default("Now Vibing"),
          color: z.string().max(32).default("#FFFFFF"),
          barsStyle: z.enum(["bars", "wave", "pulse"]).default("bars"),
        })
        .optional(),
      milestone: z
        .object({
          enabled: z.boolean().default(false),
          label: z.string().trim().max(48).default("Goal Tracker"),
          platform: z
            .enum(["views", "youtube", "tiktok", "instagram", "twitch", "github", "x", "discord"])
            .optional(),
          handle: z.string().trim().max(120).optional(),
          autoSync: z.boolean().optional(),
          currentCount: z.number().int().min(0).max(100_000_000).optional(),
          goalViews: z.number().int().min(10).max(100_000_000).default(1000),
          color: z.string().max(32).default("#FFFFFF"),
          cardStyle: z.enum(["default", "minimal", "anchor"]).optional(),
          showLabel: z.boolean().optional(),
          showCounts: z.boolean().optional(),
          showProgress: z.boolean().optional(),
        })
        .optional(),
      platformCards: z
        .record(
          z.enum(["github", "youtube", "twitch", "steam", "roblox", "valorant", "minecraft", "lastfm"]),
          z.object({
            enabled: z.boolean().default(false),
            handle: z.string().trim().max(100).default(""),
            displayName: z.string().trim().max(64).default(""),
            subtitle: z.string().trim().max(80).default(""),
            statsText: z.string().trim().max(80).default(""),
            buttonLabel: z.string().trim().max(24).default("View Profile"),
            buttonSurface: z.enum(["solid", "card"]).optional(),
            buttonColor: z.string().max(32).optional(),
            buttonOpacity: z.number().min(0).max(1).optional(),
            buttonBlur: z.number().min(0).max(40).optional(),
            buttonBorder: z.boolean().optional(),
            buttonBorderColor: z.string().max(32).optional(),
            buttonBorderOpacity: z.number().min(0).max(1).optional(),
            buttonBorderWidth: z.number().min(0).max(4).optional(),
            url: z
              .string()
              .trim()
              .max(300)
              .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must start with https://")
              .default(""),
            cardStyle: z.enum(["default", "minimal", "anchor"]).default("default"),
            showIdentity: z.boolean().default(true),
            showStats: z.boolean().default(true),
            autoSyncStats: z.boolean().optional(),
            showRobloxDetails: z.boolean().optional(),
            showButton: z.boolean().default(true),
            showBranding: z.boolean().default(true),
            actionDisplay: z.enum(["icon", "button"]).optional(),
            showAvatar: z.boolean().optional(),
            showName: z.boolean().optional(),
            showSubtitle: z.boolean().optional(),
            showFollowers: z.boolean().optional(),
            showFriends: z.boolean().optional(),
            showDescription: z.boolean().optional(),
            showJoined: z.boolean().optional(),
            showFollowing: z.boolean().optional(),
            showVerified: z.boolean().optional(),
            bgColor: z.string().max(32).default("#0A0A0D"),
            accentColor: z.string().max(32).default("#FFFFFF"),
            opacity: z.number().min(0.2).max(1).default(0.75),
            avatarUrl: safeMediaUrlSchema.optional(),
            avatarIconStyle: z.enum(["face", "head", "body", "logo"]).optional(),
            avatarSide: z.enum(["left", "right"]).optional(),
            avatarSize: z.number().min(20).max(48).optional(),
            avatarFrame: z.boolean().optional(),
            characterSide: z.enum(["left", "right"]).optional(),
            showCharacter: z.boolean().optional(),
            characterYaw: z.number().min(-180).max(180).optional(),
            characterInteractive3D: z.boolean().optional(),
            characterSize: z.number().min(80).max(420).optional(),
          })
        )
        .optional(),
      showcase: z
        .object({
          enabled: z.boolean().default(false),
          title: z.string().trim().max(48).default("Featured Drop"),
          subtitle: z.string().trim().max(90).default(""),
          imageUrl: safeMediaUrlSchema,
          linkUrl: z
            .string()
            .trim()
            .max(400)
            .refine((v) => v === "" || /^https?:\/\//i.test(v), "Must start with https://")
            .default(""),
          buttonLabel: z.string().trim().max(24).default("Open"),
        })
        .optional(),
    })
    .default({
      discordServerEnabled: false,
      discordServerButtonLabel: "Join",
      discordServerShowStats: true,
      discordServerBgColor: "#0A0A0D",
      discordServerTextColor: "#FFFFFF",
      discordServerButtonColor: "#FFFFFF",
      discordServerButtonTextColor: "#000000",
      discordServerOpacity: 0.6,
      discordServerContrast: 100,
      discordServerBorderOpacity: 0.12,
      quote: {
        enabled: false,
        label: "Currently",
        text: "",
        author: "",
        style: "glass",
      },
      countdown: {
        enabled: false,
        title: "Countdown",
        targetDate: "",
        completedText: "LIVE NOW",
        style: "glass",
      },
    }),
  customCanvas: z
    .object({
      enabled: z.boolean().default(false),
      /** Active /Custom card design: "custom" keeps the freeform canvas, a layout id previews that named design. */
      designId: z
        .enum([
          "custom",
          "classic-glass",
          "centered",
          "wide-split",
          "minimal",
          "compact",
          "mosaic",
          "lyrics-card",
        ])
        .optional(),
      /** Last personalized state saved when leaving Custom for a named card design. */
      customSnapshot: z
        .object({
          appearance: z.record(z.string(), z.unknown()).optional(),
          customCanvasEnabled: z.boolean().optional(),
        })
        .optional(),
      cardAnchor: z
        .enum([
          "free",
          "center",
          "top-left",
          "top-center",
          "top-right",
          "bottom-left",
          "bottom-center",
          "bottom-right",
        ])
        .default("center"),
      cardX: z.number().min(-600).max(2400).default(0),
      cardY: z.number().min(-450).max(1400).default(0),
      cardW: z.number().min(260).max(960).default(500),
      cardH: z.number().min(200).max(700).default(340),
      mobileCardH: z.number().min(200).max(700).optional(),
      containerTransforms: z.record(z.string().max(64), z.object({
        scale: z.number().min(0.5).max(2.2).optional(),
        rotation: z.number().min(-180).max(180).optional(),
      })).optional(),
      linksGrouped: z.boolean().default(true),
      /** Visible social ids detached from the flexible group and moved individually. */
      separatedLinkIds: z.array(z.string().max(80)).max(60).optional(),
      mobileWidths: z.record(z.string().max(80), z.object({
        width: z.number().min(24).max(960),
        widgetScale: z.number().positive().optional(),
      })).optional(),
      mobileOrder: z.array(z.string().max(80)).max(100).optional(),
      mobilePositions: z.record(z.string().max(80), z.object({
        x: z.number().min(-5000).max(5000),
        y: z.number().min(-5000).max(5000),
      })).optional(),
      /** Per-design and per-device geometry for preset elements. */
      presetMobileOffsets: presetGeometrySchema.optional(),
      presetLinksSeparated: z.record(z.string().max(40), z.boolean()).optional(),
      presetOffsets: presetGeometrySchema.optional(),
      musicAnchor: z
        .enum([
          "free",
          "center",
          "above-container",
          "below-container",
          "top-left",
          "top-center",
          "top-right",
          "bottom-left",
          "bottom-center",
          "bottom-right",
        ])
        .default("bottom-left"),
      musicWidth: z.number().min(24).max(820).optional(),
      musicHeight: z.number().min(120).max(700).optional(),
      musicX: z.number().min(-600).max(2400).default(24),
      musicY: z.number().min(-450).max(1400).default(960),
      widgetLayouts: z
        .record(
          z.string().max(40),
          z.object({
            anchor: z
              .enum([
                "free",
                "above-container",
                "below-container",
                "left-of-card",
                "right-of-card",
                "top-left",
                "top-center",
                "top-right",
                "bottom-left",
                "bottom-center",
                "bottom-right",
              ])
              .default("below-container"),
            x: z.number().min(-600).max(2400).default(0),
            y: z.number().min(-450).max(1400).default(0),
            w: z.number().min(48).max(1400).optional(),
            scale: z.number().positive().optional(),
          })
        )
        .optional(),
      items: z
        .record(
          z.string().max(64),
          z.object({
            x: z.number().min(-1600).max(2400),
            y: z.number().min(-1200).max(1600),
            w: z.number().min(24).max(960).optional(),
            h: z.number().min(20).max(700).optional(),
            z: z.number().int().min(1).max(50).optional(),
            hidden: z.boolean().optional(),
            style: canvasItemStyleSchema,
          })
        )
        .refine((rec) => Object.keys(rec).length <= 60, "Too many canvas items")
        .default({}),
    })
    .optional()
    .catch(undefined),
});

const profileDesignFields = profileConfigBaseSchema.shape.profile.omit({
  username: true, pronouns: true,
  location: true, timezone: true, tags: true, ctaLabel: true, ctaUrl: true,
  footerText: true, uidLabel: true, baseViews: true, viewCountMode: true,
});
const musicDesignFields = profileConfigBaseSchema.shape.music.omit({
  sourceMode: true, embedUrl: true, embedTracks: true, activePlaylistId: true, playlists: true,
});
const discordDesignFields = profileConfigBaseSchema.shape.discord.removeDefault().omit({
  userId: true, enabled: true, serverInvite: true,
});

export const designPresentationSchema = z.object({
  appearance: profileConfigBaseSchema.shape.appearance,
  background: profileConfigBaseSchema.shape.background,
  intro: profileConfigBaseSchema.shape.intro,
  profile: profileDesignFields,
  music: musicDesignFields,
  discord: discordDesignFields,
  widgets: profileConfigBaseSchema.shape.widgets,
});

export const profileConfigSchema = profileConfigBaseSchema.extend({
  designBaseline: designPresentationSchema.optional().catch(undefined),
  designPresentations: z.record(z.string().max(40), designPresentationSchema).optional().catch(undefined),
});

export type DesignPresentation = z.infer<typeof designPresentationSchema>;
export type ProfileConfig = z.infer<typeof profileConfigSchema>;
export type CustomCanvasConfig = NonNullable<ProfileConfig["customCanvas"]>;
export type CustomCanvasItem = CustomCanvasConfig["items"][string];
export type CustomCanvasAnchor = CustomCanvasConfig["cardAnchor"];
export type SocialLink = z.infer<typeof socialLinkSchema>;
export type CustomBadge = z.infer<typeof badgeSchema>;
export type MusicTrack = z.infer<typeof trackSchema>;
export type MusicPlaylist = z.infer<typeof playlistSchema>;

export interface MediaAsset {
  id: string;
  category: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
  storageProvider: string;
  createdAt: string;
}

export interface ProfileVersion {
  id: string;
  versionNumber: number;
  note: string;
  createdAt: string;
}

export interface VisitorLogEntry {
  id: string;
  ip: string;
  country: string;
  region: string;
  city: string;
  latitude?: number | null;
  longitude?: number | null;
  device: string;
  browser: string;
  referrer: string;
  visitedAt: string;
}

export interface CountryMapPoint {
  country: string;
  count: number;
  todayCount?: number;
  latitude: number | null;
  longitude: number | null;
  cities: string[];
}

export interface AnalyticsSummary {
  totalViews: number;
  todayViews: number;
  last7DaysViews: number;
  last30DaysViews: number;
  uniqueVisitors30d: number;
  daily: { date: string; label: string; views: number; unique: number }[];
  devices: { label: string; count: number; pct: number }[];
  referrers: { label: string; count: number; pct: number }[];
  countries: { label: string; count: number; pct: number }[];
  topLinks: { linkId: string; label: string; platform: string; clicks: number }[];
  recentVisitors?: VisitorLogEntry[];
  countryMap?: CountryMapPoint[];
}

/**
 * Rich Presence activity from Discord.
 * `imageUrl` is the primary (large, falling back to small for legacy payloads) resolved asset.
 * `smallImageUrl` is only populated when a distinct small asset accompanies a large one.
 */
export interface DiscordActivityData {
  type: number;
  name: string;
  details?: string;
  state?: string;
  /** Primary activity image (large asset, or small asset when no large one exists). */
  imageUrl?: string;
  /** Optional small overlay asset, only when it differs from the large asset. */
  smallImageUrl?: string;
  startedAt?: number;
  /** Activity end timestamp in ms (Discord `timestamps.end`), when provided. */
  endedAt?: number;
  /** External activity link; only accepted by the parser when it is an http(s) URL. */
  url?: string;
  /** Discord application id owning the activity assets. */
  applicationId?: string;
}

export interface DiscordPresenceData {
  ok: boolean;
  needsLanyardJoin?: boolean;
  error?: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  avatarDecorationUrl?: string;
  status: "online" | "idle" | "dnd" | "offline";
  customStatus?: string;
  spotify?: {
    trackId?: string;
    song: string;
    artist: string;
    album: string;
    albumArtUrl: string;
    start?: number;
    end?: number;
  } | null;
  activity?: DiscordActivityData | null;
}

export const DEFAULT_PROFILE_CONFIG: ProfileConfig = {
  profile: {
    username: "user",
    displayName: "user",
    bio: "",
    bioAnimation: "static",
    bioSpeedMs: 2800,
    statusText: "",
    statusDot: "none",
    pronouns: "",
    uidLabel: "",
    avatarUrl: "",
    bannerUrl: "",
    bannerHeight: 120,
    bannerFade: true,
    bannerFadeStrength: 92,
    bannerOpacity: 100,
    bannerBlur: 0,
    location: "",
    timezone: "UTC",
    showClock: false,
    clockFormat: "24h",
    clockShowSeconds: false,
    clockShowDate: false,
    metaChipStyle: "glass",
    tags: [],
    ctaLabel: "",
    ctaUrl: "",
    footerText: "",
    showViewCounter: true,
    baseViews: 0,
    viewCountMode: "per-ip",
    viewCounterPosition: "footer",
    viewCounterStyle: "glass",
    viewCounterShowIcon: true,
    viewCounterCompact: false,
    viewCounterLabel: "",
  },
  intro: {
    enabled: true,
    title: "click to enter",
    subtitle: "deathlog.lol",
    blur: 18,
    opacity: 0.86,
    fontSize: 18,
  },
  background: {
    type: "gradient",
    color: "#050508",
    gradientEnd: "#101015",
    mediaUrl: "",
    blur: 4,
    dim: 0.45,
    scale: 105,
    saturation: 100,
    brightness: 100,
    effect: "particles",
    videoAudio: true,
    videoVolume: 0.7,
  },
  appearance: {
    layout: "centered",
    avatarShape: "circle",
    avatarSize: "md",
    avatarRing: "none",
    cardMaxWidth: 0,
    cardPadding: 26,
    entryAnimation: "fade",
    borderStyle: "subtle",
    accentColor: "#FFFFFF",
    secondaryAccent: "#A1A1AA",
    cardColor: "#0A0A0C",
    textColor: "#FFFFFF",
    iconColor: "#E4E4E7",
    glassOpacity: 0.58,
    glassBlur: 20,
    borderOpacity: 0.1,
    borderRadius: 20,
    fontFamily: "outfit",
    usernameEffect: "none",
    cardGlow: false,
    showCopyHandle: true,
    showShareButton: false,
    monochromeSocials: false,
    socialStyle: "glass-icon",
    socialButtonFinish: "glass",
    socialGap: 6,
    socialSize: 38,
    socialRadius: 12,
    socialAlign: "left",
    buttonHoverEffect: "lift",
    hoverTilt: true,
    tiltStrength: 5,
    mouseEffect: "none",
    mouseEffectColor: "",
    mouseEffectSize: 36,
    mouseEffectOpacity: 0.75,
    mouseClickRipple: false,
    hideNativeCursor: false,
    animatedTabTitle: false,
    overlayEffect: "none",
    overlayOpacity: 0.7,
    cardMotion: "none",
    customCursorEnabled: false,
    customCursorUrl: "",
    audioReactive: false,
    audioReactiveStrength: 1,
    profileShader: "none",
  },
  music: {
    showPlayer: false,
    sourceMode: "upload",
    embedUrl: "",
    playerStyle: "invisible",
    playerPosition: "bottom-left",
    playerGap: 16,
    playerOpacity: 0.78,
    showVisualizer: true,
    showPlaylistHeader: true,
    showScrubber: true,
    startCollapsed: false,
    activePlaylistId: "pl-main",
    playlists: [
      {
        id: "pl-main",
        name: "Night Rotation",
        enabled: true,
        defaultVolume: 0.65,
        shuffle: false,
        repeat: "all",
        tracks: [],
      },
    ],
  },
  socials: [
    {
      id: "soc-discord",
      platform: "discord",
      label: "Discord",
      url: "https://discord.com/",
      iconUrl: "",
      color: "#5865F2",
      subtitle: "@deathlog",
      visible: true,
      order: 0,
    },
    {
      id: "soc-github",
      platform: "github",
      label: "GitHub",
      url: "https://github.com/",
      iconUrl: "",
      color: "#E4E4E7",
      subtitle: "projects",
      visible: true,
      order: 1,
    },
    {
      id: "soc-x",
      platform: "x",
      label: "X",
      url: "https://x.com/",
      iconUrl: "",
      color: "#E4E4E7",
      subtitle: "@deathlog",
      visible: true,
      order: 2,
    },
    {
      id: "soc-spotify",
      platform: "spotify",
      label: "Spotify",
      url: "https://open.spotify.com/",
      iconUrl: "",
      color: "#1DB954",
      subtitle: "playlists",
      visible: true,
      order: 3,
    },
  ],
  badges: [
    {
      id: "bdg-founder",
      name: "Founder",
      description: "Owner of deathlog.lol",
      iconUrl: "",
      iconName: "crown",
      color: "#A78BFA",
      glow: true,
      visible: true,
      order: 0,
    },
    {
      id: "bdg-verified",
      name: "Verified",
      description: "Authentic identity",
      iconUrl: "",
      iconName: "shield",
      color: "#22D3EE",
      glow: true,
      visible: true,
      order: 1,
    },
  ],
  seo: {
    title: "DEATHLOG",
    description: "Minimalist personal profile on deathlog.lol",
    faviconUrl: "",
    awayTitle: "",
    siteName: "deathlog.lol",
    ogImageUrl: "",
    ogImageSize: "large",
  },
  discord: {
    enabled: false,
    userId: "",
    showCard: true,
    useDiscordAvatar: true,
    showAvatarDecoration: true,
    syncStatusDot: true,
    showSpotify: true,
    showActivities: true,
    spotifyStyle: "glass",
    spotifyColor: "#1DB954",
    spotifyLabel: "Listening to Spotify",
    spotifyShowCover: true,
    spotifyShowProgress: true,
    spotifyShowEqualizer: true,
    spotifyClickable: true,
    spotifyColorSync: false,
    serverInvite: "",
  },
  widgets: {
    discordServerEnabled: false,
    discordServerButtonLabel: "Join",
    discordServerShowStats: true,
    discordServerBgColor: "#0A0A0D",
    discordServerTextColor: "#FFFFFF",
    discordServerButtonColor: "#FFFFFF",
    discordServerButtonTextColor: "#000000",
    discordServerOpacity: 0.6,
    discordServerContrast: 100,
    discordServerBorderOpacity: 0.12,
    quote: {
      enabled: false,
      label: "Currently",
      text: "",
      author: "",
      style: "glass",
    },
    countdown: {
      enabled: false,
      title: "Countdown",
      targetDate: "",
      completedText: "LIVE NOW",
      style: "glass",
    },
  },
};

export interface ThemePreset {
  id: string;
  name: string;
  accentColor: string;
  secondaryAccent: string;
  cardColor: string;
  bgColor: string;
  bgGradientEnd: string;
  textColor: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "monochrome-noir",
    name: "Pure Noir",
    accentColor: "#E4E4E7",
    secondaryAccent: "#A1A1AA",
    cardColor: "#09090B",
    bgColor: "#030305",
    bgGradientEnd: "#111115",
    textColor: "#FAFAFA",
  },
  {
    id: "crimson-blood",
    name: "Crimson Dark",
    accentColor: "#DC2626",
    secondaryAccent: "#F87171",
    cardColor: "#11080A",
    bgColor: "#060304",
    bgGradientEnd: "#1B090C",
    textColor: "#FAFAFA",
  },
  {
    id: "silver-frost",
    name: "Ice Silver",
    accentColor: "#94A3B8",
    secondaryAccent: "#E2E8F0",
    cardColor: "#0A0D12",
    bgColor: "#040608",
    bgGradientEnd: "#11161F",
    textColor: "#F8FAFC",
  },
  {
    id: "midnight-cyan",
    name: "Midnight Cyan",
    accentColor: "#22D3EE",
    secondaryAccent: "#3B82F6",
    cardColor: "#080E15",
    bgColor: "#04070B",
    bgGradientEnd: "#0B1B2B",
    textColor: "#F0F9FF",
  },
  {
    id: "emerald-ghost",
    name: "Emerald Ghost",
    accentColor: "#10B981",
    secondaryAccent: "#34D399",
    cardColor: "#07100D",
    bgColor: "#030705",
    bgGradientEnd: "#091B14",
    textColor: "#ECFDF5",
  },
  {
    id: "obsidian-violet",
    name: "Obsidian Violet",
    accentColor: "#8B5CF6",
    secondaryAccent: "#22D3EE",
    cardColor: "#0B0C14",
    bgColor: "#050508",
    bgGradientEnd: "#130D24",
    textColor: "#F4F4F8",
  },
];
