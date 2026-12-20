"use client";

import {
  CARD_SURFACE_FX_OPTIONS,
  type CardSurfaceFxId,
} from "@/components/profile/CardSurfaceFx";

import { useEffect, useState } from "react";
import {
  Eye,
  SlidersHorizontal,
  Palette,
  Image as ImageIcon,
  Layers,
  MousePointer2,
  Sparkles,
  Play,
} from "lucide-react";
import {
  BentoCardHeader,
  ToggleRow,
  SliderRow,
  ColorField,
} from "@/components/studio/StudioControls";
import {
  Card3DToggle,
  InterfaceSection,
  InterfaceField,
  InterfaceSubCard,
  SEGMENT_TABS,
  SEGMENT_TAB_BASE,
  SEGMENT_TAB_ACTIVE,
  SEGMENT_TAB_IDLE,
} from "@/components/studio/InterfaceControls";
import { StyleStudioPreview } from "@/components/studio/CustomizePreviews";
import { FontPicker } from "@/components/studio/FontPicker";
import { StudioSelect } from "@/components/studio/StudioSelect";
import { FileUploadSlot } from "@/components/admin/FileUploadSlot";
import { THEME_PRESETS, type ProfileConfig, type MediaAsset } from "@/lib/types";

interface Props {
  config: ProfileConfig;
  patch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  isOwner: boolean;
  hasPremium: boolean;
  apiBase: string;
  totalViews: number;
  profileSlug: string;
  onUploaded: (asset: MediaAsset) => void;
  notify: (msg: string, kind?: "ok" | "err") => void;
  discordVerified: boolean;
  discordAvatarUrl: string;
}

const TILE_IDLE =
  "border border-white/[0.07] bg-transparent text-zinc-300 hover:border-white/20 hover:bg-white/[0.04] hover:text-white";
const SEGMENT_ITEM = `${SEGMENT_TAB_BASE} px-2! text-[11px]!`;
const TAB_ITEM = `${SEGMENT_TAB_BASE} gap-1! px-2! py-1.5! text-[11px]! whitespace-nowrap`;

const AMBIENT_FX_OPTIONS = [
  { id: "none", label: "None" },
  { id: "particles", label: "Particles" },
  { id: "stars", label: "Stars" },
  { id: "snow", label: "Snow" },
  { id: "rain", label: "Rain" },
  { id: "sparkles", label: "Sparkles" },
  { id: "embers", label: "Embers" },
  { id: "matrix", label: "Matrix rain" },
] as const;

const SHADER_OPTIONS = [
  { id: "none", label: "None" },
  { id: "obsidian-smoke", label: "Obsidian smoke" },
  { id: "crt", label: "CRT scanlines" },
  { id: "chromatic-glitch", label: "Chromatic" },
] as const;

const MOUSE_EFFECT_OPTIONS = [
  { id: "none", label: "Off" },
  { id: "spotlight", label: "Spotlight" },
  { id: "trail", label: "Sparkle trail" },
  { id: "ring", label: "Glass ring" },
  { id: "crosshair", label: "Crosshair HUD" },
  { id: "ribbon", label: "Silk ribbon" },
  { id: "snow-trail", label: "Snow trail" },
  { id: "aura", label: "Soft aura" },
  { id: "lens", label: "Glass lens" },
  { id: "comet", label: "Comet trail" },
] as const;

const OVERLAY_FX_OPTIONS = [
  { id: "none", label: "Off" },
  { id: "shooting-stars", label: "Shooting stars" },
  { id: "aurora", label: "Aurora" },
  { id: "fireflies", label: "Fireflies" },
  { id: "bokeh", label: "Bokeh" },
  { id: "grid", label: "Tech grid" },
  { id: "grain", label: "Film grain" },
] as const;

const CARD_MOTION_OPTIONS = [
  { id: "none", label: "None" },
  { id: "float", label: "Float" },
  { id: "breathe", label: "Breathe" },
  { id: "sway", label: "Sway" },
] as const;

const CARD_SURFACE_DEFAULTS: NonNullable<ProfileConfig["appearance"]["cardSurface"]> = {
  backgroundType: "solid",
  mediaUrl: "",
  mediaOpacity: 1,
  mediaBlur: 0,
  mediaDim: 0.2,
  innerEnabled: false,
  innerColor: "#FFFFFF",
  innerOpacity: 0.06,
  innerBlur: 12,
  innerBorderOpacity: 0.08,
  innerRadius: 14,
  borderWidth: 1,
  shadowBlur: 48,
  shadowOpacity: 0.45,
  shadowColor: "#000000",
};

type MusicStyleCfg = NonNullable<ProfileConfig["music"]["styleSettings"]>[string];

export function InterfaceVisualPanel({
  config,
  patch,
  isOwner,
  hasPremium,
  apiBase,
  totalViews,
  profileSlug,
  onUploaded,
  notify,
  discordVerified,
  discordAvatarUrl,
}: Props) {
  const [styleSettingsTab, setStyleSettingsTab] = useState<
    "palette" | "backdrop" | "glass" | "motion" | "intro"
  >("palette");
  const [fontTarget, setFontTarget] = useState<"name" | "body">("name");
  const [lyricsFontTarget, setLyricsFontTarget] = useState<"lyrics" | "artist" | "title">("lyrics");
  const [introDismissed, setIntroDismissed] = useState(false);
  const introReplayKey = `${config.intro.enabled}|${config.intro.title}|${config.intro.subtitle}|${config.intro.blur}|${config.intro.opacity}|${config.intro.fontSize ?? 18}`;
  useEffect(() => {
    setIntroDismissed(false);
  }, [config.intro.enabled, introReplayKey]);

  const lyricsStyle: MusicStyleCfg = config.music.styleSettings?.lyrics ?? {};
  const updateLyricsStyle = (partial: Partial<MusicStyleCfg>) =>
    patch((p) => ({
      ...p,
      music: {
        ...p.music,
        styleSettings: {
          ...(p.music.styleSettings ?? {}),
          lyrics: {
            ...(p.music.styleSettings?.lyrics ?? {}),
            ...partial,
          },
        },
      },
    }));
  const lyricsPreviewTrack = (() => {
    const embed = (config.music.embedTracks ?? []).find((t) => t.url.trim().length > 0);
    if (embed) return embed;
    const activePl =
      (config.music.playlists ?? []).find((pl) => pl.id === config.music.activePlaylistId) ??
      (config.music.playlists ?? [])[0];
    return activePl?.tracks?.[0] ?? null;
  })();
  const lyricsTrackCount = (() => {
    const embedCount = (config.music.embedTracks ?? []).filter(
      (t) => t.url.trim().length > 0
    ).length;
    const activePl =
      (config.music.playlists ?? []).find((pl) => pl.id === config.music.activePlaylistId) ??
      (config.music.playlists ?? [])[0];
    const uploadCount = activePl?.tracks?.length ?? 0;
    return embedCount > 0 ? embedCount + uploadCount : uploadCount;
  })();
  const lyricsShowBar = lyricsStyle.showLyricsBar ?? true;
  const lyricsShowBottom = lyricsStyle.showLyricsBottom ?? false;
  const lyricsBarMode = lyricsStyle.lyricsBarMode ?? "custom";
  const lyricsBottomMode = lyricsStyle.lyricsBottomMode ?? "custom";
  const lyricsFontValue =
    lyricsFontTarget === "title"
      ? (lyricsStyle.lyricsTitleFontFamily ?? config.appearance.fontFamily)
      : lyricsFontTarget === "artist"
        ? (lyricsStyle.lyricsArtistFontFamily ?? config.appearance.fontFamily)
        : (lyricsStyle.lyricsFontFamily ?? config.appearance.fontFamily);
  const lyricsFontExplicit =
    lyricsFontTarget === "title"
      ? lyricsStyle.lyricsTitleFontFamily
      : lyricsFontTarget === "artist"
        ? lyricsStyle.lyricsArtistFontFamily
        : lyricsStyle.lyricsFontFamily;
  const clearLyricsFont = () => {
    if (lyricsFontTarget === "title") updateLyricsStyle({ lyricsTitleFontFamily: undefined });
    else if (lyricsFontTarget === "artist") updateLyricsStyle({ lyricsArtistFontFamily: undefined });
    else updateLyricsStyle({ lyricsFontFamily: undefined });
  };
  const lyricsFontPreviewText =
    lyricsFontTarget === "title"
      ? lyricsPreviewTrack?.title?.trim() || "Song title"
      : lyricsFontTarget === "artist"
        ? lyricsPreviewTrack?.artist?.trim() || "Artist name"
        : "Every word, right on time";

  const activeAmbientFx =
    AMBIENT_FX_OPTIONS.find((fx) => config.background.effect === fx.id)?.label ?? "None";
  const activeShader =
    SHADER_OPTIONS.find(
      (sh) => (config.appearance.profileShader ?? "none") === sh.id
    )?.label ?? "None";
  const activeOverlay =
    OVERLAY_FX_OPTIONS.find((fx) => (config.appearance.overlayEffect ?? "none") === fx.id)?.label ??
    "Off";
  const cardSurface = config.appearance.cardSurface;
  const updateCardSurface = (
    partial: Partial<NonNullable<ProfileConfig["appearance"]["cardSurface"]>>
  ) =>
    patch((p) => ({
      ...p,
      appearance: {
        ...p.appearance,
        cardSurface: {
          ...CARD_SURFACE_DEFAULTS,
          ...(p.appearance.cardSurface ?? {}),
          ...partial,
        },
      },
    }));

  return (
    <>
      {/* Live preview */}
      <section className="ios-card dl-iface-preview p-4 space-y-3 shrink-0">
        <BentoCardHeader
          compact
          icon={Eye}
          title="Live preview"
          subtitle="Your real profile updates live as you edit."
          aside={
            config.intro.enabled && introDismissed ? (
              <button
                type="button"
                onClick={() => setIntroDismissed(false)}
                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.04] px-2.5 text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.07] hover:text-white cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                Replay intro
              </button>
            ) : undefined
          }
        />
        <StyleStudioPreview
          config={config}
          totalViews={totalViews}
          profileSlug={profileSlug}
          previewApiBase={apiBase}
          introReplayKey={introReplayKey}
          introDismissed={introDismissed}
          onIntroDismissedChange={setIntroDismissed}
          discordVerified={discordVerified}
          discordAvatarUrl={discordAvatarUrl}
          allowManualStatusDot={isOwner}
        />
      </section>

      {/* Settings */}
      <section className="@container ios-card dl-iface-settings p-4 flex flex-col flex-1 min-h-0 overflow-hidden gap-3">
        <BentoCardHeader
          compact
          icon={SlidersHorizontal}
          title="Settings"
          subtitle="Palette, backdrop, surfaces, motion and intro."
        />

        {/* Segmented tabs + 3D Card toggle (visible on every tab) */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="grid grid-cols-2 @xl:grid-cols-5 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1 flex-1 min-w-[260px]">
            {(
              [
                { id: "palette", label: "Palette", icon: Palette },
                { id: "backdrop", label: "Background", icon: ImageIcon },
                { id: "glass", label: "Glass & fonts", icon: Layers },
                { id: "motion", label: "Cursor & motion", icon: MousePointer2 },
                { id: "intro", label: "Intro screen", icon: Sparkles },
              ] as const
            ).map((styleTab) => {
              const Icon = styleTab.icon;
              const active = styleSettingsTab === styleTab.id;
              return (
                <button
                  key={styleTab.id}
                  type="button"
                  onClick={() => setStyleSettingsTab(styleTab.id)}
                  className={`${TAB_ITEM} ${
                    active ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{styleTab.label}</span>
                </button>
              );
            })}
          </div>
          <Card3DToggle
            checked={config.appearance.hoverTilt}
            onChange={(v) =>
              patch((p) => ({
                ...p,
                appearance: { ...p.appearance, hoverTilt: v },
              }))
            }
          />
        </div>

        {/* Scrollable settings content */}
        <div className="dl-iface-scroll flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
          {styleSettingsTab === "palette" && (
            <>
              {isOwner && (
                <InterfaceSection
                  title="Quick theme presets"
                  hint="One click applies a coordinated look across backdrop, glass and accents."
                >
                  <div className="grid grid-cols-1 @sm:grid-cols-2 gap-3">
                    {THEME_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          patch((p) => ({
                            ...p,
                            background: {
                              ...p.background,
                              color: preset.bgColor,
                              gradientEnd: preset.bgGradientEnd,
                            },
                            appearance: {
                              ...p.appearance,
                              accentColor: preset.accentColor,
                              secondaryAccent: preset.secondaryAccent,
                              cardColor: preset.cardColor,
                              textColor: preset.textColor,
                            },
                          }))
                        }
                        className="flex items-center justify-between gap-3 p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.07] hover:border-white/20 transition cursor-pointer text-left"
                      >
                        <span className="min-w-0 truncate text-xs font-medium text-zinc-100">
                          {preset.name}
                        </span>
                        <span className="flex items-center gap-1 shrink-0">
                          {[preset.bgColor, preset.cardColor, preset.accentColor, preset.secondaryAccent].map(
                            (c, idx) => (
                              <span
                                key={idx}
                                className="w-3 h-3 rounded-full border border-white/20"
                                style={{ backgroundColor: c }}
                              />
                            )
                          )}
                        </span>
                      </button>
                    ))}
                  </div>
                </InterfaceSection>
              )}

              <InterfaceSection
                title="Color palette"
                hint="Accent, glass tint, typography and backdrop tones."
              >
                <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                  <ColorField
                    label="Accent color"
                    value={config.appearance.accentColor}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, accentColor: v } }))
                    }
                  />
                  <ColorField
                    label="Secondary accent"
                    value={config.appearance.secondaryAccent}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, secondaryAccent: v },
                      }))
                    }
                  />
                  <ColorField
                    label="Glass card tint"
                    value={config.appearance.cardColor}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, cardColor: v } }))
                    }
                  />
                  <ColorField
                    label="Text color"
                    value={config.appearance.textColor}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, textColor: v } }))
                    }
                  />
                  <ColorField
                    label="Background start"
                    value={config.background.color}
                    onChange={(v) =>
                      patch((p) => ({ ...p, background: { ...p.background, color: v } }))
                    }
                  />
                  <ColorField
                    label="Background end"
                    value={config.background.gradientEnd}
                    onChange={(v) =>
                      patch((p) => ({ ...p, background: { ...p.background, gradientEnd: v } }))
                    }
                  />
                </div>
              </InterfaceSection>
            </>
          )}

          {styleSettingsTab === "backdrop" && (
            <>
              <InterfaceSection
                title="Background media"
                hint="Pick the backdrop source and upload your own media."
              >
                <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
                  {(["gradient", "color", "image", "video"] as const).map((bgType) => {
                    const active = config.background.type === bgType;
                    return (
                      <button
                        key={bgType}
                        type="button"
                        onClick={() =>
                          patch((p) => ({ ...p, background: { ...p.background, type: bgType } }))
                        }
                        className={`${SEGMENT_ITEM} capitalize ${
                          active ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                        }`}
                      >
                        {bgType}
                      </button>
                    );
                  })}
                </div>

                {(config.background.type === "image" || config.background.type === "video") && (
                  <FileUploadSlot
                    apiBase={apiBase}
                    compact
                    label={
                      config.background.type === "video"
                        ? "Background video (MP4 / WebM / MOV · up to 100MB)"
                        : "Background image (PNG / JPG / WebP / GIF)"
                    }
                    category="background"
                    accept={
                      config.background.type === "video"
                        ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.ogv"
                        : "image/*"
                    }
                    value={config.background.mediaUrl}
                    onChange={(url, asset) =>
                      patch((p) => ({
                        ...p,
                        background: {
                          ...p.background,
                          mediaUrl: url,
                          type: asset?.mimeType.startsWith("video/")
                            ? "video"
                            : asset?.mimeType.startsWith("image/")
                              ? "image"
                              : p.background.type,
                        },
                      }))
                    }
                    onUploaded={onUploaded}
                  />
                )}

                {config.background.type === "video" && (
                  <InterfaceSubCard>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-xs font-medium text-white">
                          Background video sound
                        </div>
                        <p className="text-xs leading-snug text-zinc-400">
                          Unmutes automatically when visitors click to enter your profile (with a
                          floating volume control).
                        </p>
                      </div>
                      <ToggleRow
                        compact
                        label="Play video audio"
                        checked={config.background.videoAudio ?? true}
                        onChange={(v) =>
                          patch((p) => ({ ...p, background: { ...p.background, videoAudio: v } }))
                        }
                      />
                    </div>
                    {(config.background.videoAudio ?? true) && (
                      <SliderRow
                        compact
                        label="Default video volume"
                        value={Math.round((config.background.videoVolume ?? 0.7) * 100)}
                        min={0}
                        max={100}
                        step={1}
                        display={`${Math.round((config.background.videoVolume ?? 0.7) * 100)}%`}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            background: { ...p.background, videoVolume: v / 100 },
                          }))
                        }
                      />
                    )}
                  </InterfaceSubCard>
                )}

                <p className="text-xs leading-snug text-zinc-500">
                  Gradient and solid backdrops use the palette colors; media layers motion behind
                  your glass cards.
                </p>
              </InterfaceSection>

              <InterfaceSection
                title="Atmosphere"
                hint="Depth and dimming for the backdrop."
              >
                <div className="grid grid-cols-1 @md:grid-cols-2 gap-x-4 gap-y-3">
                  <SliderRow
                    compact
                    label="Background blur"
                    value={config.background.blur}
                    min={0}
                    max={28}
                    step={1}
                    display={`${config.background.blur}px`}
                    onChange={(v) =>
                      patch((p) => ({ ...p, background: { ...p.background, blur: v } }))
                    }
                  />
                  <SliderRow
                    compact
                    label="Backdrop dimming"
                    value={Math.round(config.background.dim * 100)}
                    min={0}
                    max={90}
                    step={1}
                    display={`${Math.round(config.background.dim * 100)}%`}
                    onChange={(v) =>
                      patch((p) => ({ ...p, background: { ...p.background, dim: v / 100 } }))
                    }
                  />
                  <SliderRow
                    compact
                    label="Media zoom"
                    value={config.background.scale ?? 105}
                    min={100}
                    max={130}
                    step={1}
                    display={`${config.background.scale ?? 105}%`}
                    onChange={(v) =>
                      patch((p) => ({ ...p, background: { ...p.background, scale: v } }))
                    }
                  />
                  <SliderRow
                    compact
                    label="Color saturation"
                    value={config.background.saturation ?? 100}
                    min={0}
                    max={160}
                    step={5}
                    display={
                      (config.background.saturation ?? 100) === 0
                        ? "B&W"
                        : `${config.background.saturation ?? 100}%`
                    }
                    onChange={(v) =>
                      patch((p) => ({ ...p, background: { ...p.background, saturation: v } }))
                    }
                  />
                  <SliderRow
                    compact
                    label="Color brightness"
                    value={config.background.brightness ?? 100}
                    min={20}
                    max={160}
                    step={5}
                    display={`${config.background.brightness ?? 100}%`}
                    onChange={(v) =>
                      patch((p) => ({ ...p, background: { ...p.background, brightness: v } }))
                    }
                  />
                </div>
              </InterfaceSection>

              <InterfaceSection
                title="Ambient effects"
                hint="Overlay motion behind the profile."
                aside={`Active: ${activeAmbientFx}`}
              >
                <div className="grid grid-cols-2 @sm:grid-cols-4 gap-2">
                  {AMBIENT_FX_OPTIONS.map((fx) => {
                    const active = config.background.effect === fx.id;
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() =>
                          patch((p) => ({ ...p, background: { ...p.background, effect: fx.id } }))
                        }
                        className={`${SEGMENT_TAB_BASE} ${
                          active ? SEGMENT_TAB_ACTIVE : TILE_IDLE
                        }`}
                      >
                        <span className="truncate">{fx.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-end gap-2">
                  <div className="min-w-0 flex-1">
                    <ColorField
                      compact
                      label="Ambient effect color"
                      value={config.background.effectColor || config.appearance.accentColor}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          background: { ...p.background, effectColor: v },
                        }))
                      }
                    />
                  </div>
                  {config.background.effectColor ? (
                    <button
                      type="button"
                      onClick={() =>
                        patch((p) => ({
                          ...p,
                          background: { ...p.background, effectColor: undefined },
                        }))
                      }
                      className="shrink-0 rounded-lg border border-white/[0.08] px-2.5 py-1.5 text-[11px] text-zinc-300 transition cursor-pointer hover:border-white/20 hover:text-white"
                    >
                      Match accent
                    </button>
                  ) : null}
                </div>
              </InterfaceSection>

              <InterfaceSection
                title="Overlay effects"
                hint="Ambient full-screen layer above the backdrop and behind the card."
                aside={`Active: ${activeOverlay}`}
              >
                <div className="grid grid-cols-2 @sm:grid-cols-4 gap-2">
                  {OVERLAY_FX_OPTIONS.map((fx) => {
                    const active = (config.appearance.overlayEffect ?? "none") === fx.id;
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        onClick={() =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, overlayEffect: fx.id },
                          }))
                        }
                        className={`${SEGMENT_TAB_BASE} ${
                          active ? SEGMENT_TAB_ACTIVE : TILE_IDLE
                        }`}
                      >
                        <span className="truncate">{fx.label}</span>
                      </button>
                    );
                  })}
                </div>
                {(config.appearance.overlayEffect ?? "none") !== "none" && (
                  <SliderRow
                    compact
                    label="Overlay strength"
                    value={Math.round((config.appearance.overlayOpacity ?? 0.7) * 100)}
                    min={10}
                    max={100}
                    step={5}
                    display={`${Math.round((config.appearance.overlayOpacity ?? 0.7) * 100)}%`}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, overlayOpacity: v / 100 },
                      }))
                    }
                  />
                )}
              </InterfaceSection>

              <InterfaceSection
                title="Shaders"
                hint="Visual overlay texture on top of the backdrop."
                aside={`Active: ${activeShader}`}
              >
                <div className="grid grid-cols-2 @sm:grid-cols-3 gap-2">
                  {SHADER_OPTIONS.map((sh) => {
                    const active = (config.appearance.profileShader ?? "none") === sh.id;
                    return (
                      <button
                        key={sh.id}
                        type="button"
                        onClick={() =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, profileShader: sh.id },
                          }))
                        }
                        className={`${SEGMENT_TAB_BASE} ${
                          active ? SEGMENT_TAB_ACTIVE : TILE_IDLE
                        }`}
                      >
                        {sh.label}
                      </button>
                    );
                  })}
                </div>
              </InterfaceSection>
            </>
          )}

          {styleSettingsTab === "glass" && (
            <>
              <InterfaceSection
                title="Typography"
                hint={
                  fontTarget === "name"
                    ? "Applies only to your display name"
                    : "Applies to bio, widgets & labels"
                }
              >
                <div className={SEGMENT_TABS}>
                  <button
                    type="button"
                    onClick={() => setFontTarget("name")}
                    className={`${SEGMENT_TAB_BASE} flex-1 min-w-0 ${
                      fontTarget === "name" ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                    }`}
                  >
                    Profile name font
                  </button>
                  <button
                    type="button"
                    onClick={() => setFontTarget("body")}
                    className={`${SEGMENT_TAB_BASE} flex-1 min-w-0 ${
                      fontTarget === "body" ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                    }`}
                  >
                    Bio &amp; profile text font
                  </button>
                </div>
                <div className="dl-iface-fontpicker">
                  <FontPicker
                    value={
                      fontTarget === "name"
                        ? (config.appearance.nameFontFamily ?? config.appearance.fontFamily)
                        : config.appearance.fontFamily
                    }
                    previewText={
                      fontTarget === "name"
                        ? config.profile.displayName || config.profile.username || "deathlog"
                        : "welcome to my profile"
                    }
                    onChange={(nextFont) =>
                      patch((p) => ({
                        ...p,
                        appearance: {
                          ...p.appearance,
                          ...(fontTarget === "name"
                            ? { nameFontFamily: nextFont }
                            : { fontFamily: nextFont }),
                        },
                      }))
                    }
                  />
                </div>
                <InterfaceField label="Username style">
                  <StudioSelect
                    value={config.appearance.usernameEffect}
                    onChange={(val) =>
                      patch((p) => ({
                        ...p,
                        appearance: {
                          ...p.appearance,
                          usernameEffect: val as ProfileConfig["appearance"]["usernameEffect"],
                        },
                      }))
                    }
                    options={[
                      { value: "glow", label: "Soft glow" },
                      { value: "shimmer", label: "Light shimmer" },
                      { value: "typewriter", label: "Typewriter" },
                      { value: "none", label: "Clean static" },
                    ]}
                  />
                </InterfaceField>
              </InterfaceSection>

              <InterfaceSection
                title="Card surface"
                aside={`Blur ${config.appearance.glassBlur}px`}
              >
                {config.appearance.layout === "minimal" && !config.customCanvas?.enabled && <div className="space-y-2">
                  <ToggleRow compact label="Enable Classic card surface" checked={Boolean(config.appearance.minimalSurfaceEnabled)} onChange={(v) => patch((p) => ({ ...p, appearance: { ...p.appearance, minimalSurfaceEnabled:v } }))} />
                  {!config.appearance.minimalSurfaceEnabled && <p className="text-xs text-zinc-500">Enable the surface to show its background and border. Glow remains independent.</p>}
                </div>}
                <InterfaceField label="Card style presets">
                  <div className="grid grid-cols-2 @sm:grid-cols-4 gap-2">
                    {[
                      {
                        label: "Glass",
                        apply: {
                          glassOpacity: 0.58,
                          glassBlur: 20,
                          borderStyle: "subtle" as const,
                          borderOpacity: 0.12,
                          cardGlow: true,
                        },
                      },
                      {
                        label: "Transparent",
                        apply: {
                          glassOpacity: 0,
                          glassBlur: 0,
                          borderStyle: "none" as const,
                          borderOpacity: 0,
                          cardGlow: false,
                        },
                      },
                      {
                        label: "Borderless",
                        apply: {
                          glassOpacity: 0.42,
                          glassBlur: 18,
                          borderStyle: "none" as const,
                          borderOpacity: 0,
                          cardGlow: false,
                        },
                      },
                      {
                        label: "Solid",
                        apply: {
                          glassOpacity: 0.96,
                          glassBlur: 0,
                          borderStyle: "subtle" as const,
                          borderOpacity: 0.14,
                          cardGlow: false,
                        },
                      },
                    ].map((preset) => {
                      const isActive =
                        Math.abs(config.appearance.glassOpacity - preset.apply.glassOpacity) < 0.04 &&
                        config.appearance.glassBlur === preset.apply.glassBlur &&
                        config.appearance.borderStyle === preset.apply.borderStyle;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            patch((p) => ({
                              ...p,
                              appearance: { ...p.appearance, ...preset.apply },
                            }))
                          }
                          className={`${SEGMENT_TAB_BASE} ${
                            isActive ? SEGMENT_TAB_ACTIVE : TILE_IDLE
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </InterfaceField>

                <div className="grid grid-cols-1 @md:grid-cols-2 gap-x-4 gap-y-3">
                  <SliderRow
                    compact
                    label="Card opacity"
                    value={Math.round(config.appearance.glassOpacity * 100)}
                    min={0}
                    max={100}
                    step={1}
                    display={`${Math.round(config.appearance.glassOpacity * 100)}%`}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, glassOpacity: v / 100 },
                      }))
                    }
                  />
                  <SliderRow
                    compact
                    label="Backdrop blur"
                    value={config.appearance.glassBlur}
                    min={0}
                    max={40}
                    step={1}
                    display={`${config.appearance.glassBlur}px`}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, glassBlur: v } }))
                    }
                  />
                  <SliderRow
                    compact
                    label="Border opacity"
                    value={Math.round(config.appearance.borderOpacity * 100)}
                    min={0}
                    max={40}
                    step={1}
                    display={`${Math.round(config.appearance.borderOpacity * 100)}%`}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, borderOpacity: v / 100 },
                      }))
                    }
                  />
                  <SliderRow
                    compact
                    label="Corner radius"
                    value={config.appearance.borderRadius}
                    min={0}
                    max={36}
                    step={1}
                    display={`${config.appearance.borderRadius}px`}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, borderRadius: v } }))
                    }
                  />
                </div>

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div>
                    <div className="text-xs font-medium text-white">Surface media</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                      Solid keeps the glass tint. Image or video renders inside the card behind
                      your content.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
                    {(["solid", "image", "video"] as const).map((st) => {
                      const active = (cardSurface?.backgroundType ?? "solid") === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateCardSurface({ backgroundType: st })}
                          className={`${SEGMENT_ITEM} capitalize ${
                            active ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                  {(cardSurface?.backgroundType === "image" ||
                    cardSurface?.backgroundType === "video") && (
                    <>
                      <FileUploadSlot
                        apiBase={apiBase}
                        compact
                        label={
                          cardSurface.backgroundType === "video"
                            ? "Card surface video (MP4 / WebM / MOV)"
                            : "Card surface image (PNG / JPG / WebP / GIF)"
                        }
                        category="background"
                        accept={
                          cardSurface.backgroundType === "video"
                            ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov,.ogv"
                            : "image/*"
                        }
                        value={cardSurface.mediaUrl}
                        onChange={(url, asset) =>
                          updateCardSurface({
                            mediaUrl: url,
                            backgroundType: asset?.mimeType.startsWith("video/")
                              ? "video"
                              : asset?.mimeType.startsWith("image/")
                                ? "image"
                                : cardSurface.backgroundType,
                          })
                        }
                        onUploaded={onUploaded}
                      />
                      <div className="grid grid-cols-1 @sm:grid-cols-3 gap-x-4 gap-y-3">
                        <SliderRow
                          compact
                          label="Media opacity"
                          value={Math.round((cardSurface.mediaOpacity ?? 1) * 100)}
                          min={0}
                          max={100}
                          step={5}
                          display={`${Math.round((cardSurface.mediaOpacity ?? 1) * 100)}%`}
                          onChange={(v) => updateCardSurface({ mediaOpacity: v / 100 })}
                        />
                        <SliderRow
                          compact
                          label="Media blur"
                          value={cardSurface.mediaBlur ?? 0}
                          min={0}
                          max={24}
                          step={1}
                          display={`${cardSurface.mediaBlur ?? 0}px`}
                          onChange={(v) => updateCardSurface({ mediaBlur: v })}
                        />
                        <SliderRow
                          compact
                          label="Media dimming"
                          value={Math.round((cardSurface.mediaDim ?? 0.2) * 100)}
                          min={0}
                          max={90}
                          step={5}
                          display={`${Math.round((cardSurface.mediaDim ?? 0.2) * 100)}%`}
                          onChange={(v) => updateCardSurface({ mediaDim: v / 100 })}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div>
                    <div className="text-xs font-medium text-white">Card effect</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                      Animated overlay rendered inside the card behind your content.
                    </p>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {CARD_SURFACE_FX_OPTIONS.map((fx) => {
                      const active = ((cardSurface?.surfaceFx ?? "none") as CardSurfaceFxId) === fx.id;
                      return (
                        <button
                          key={fx.id}
                          type="button"
                          onClick={() => updateCardSurface({ surfaceFx: fx.id })}
                          className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                            active
                              ? "border-white bg-white text-black font-semibold"
                              : "border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:text-white hover:border-white/20"
                          }`}
                        >
                          {fx.label}
                        </button>
                      );
                    })}
                  </div>
                  <ToggleRow
                    compact
                    label="Sparkles overlay"
                    checked={Boolean(cardSurface?.surfaceFxSparkles)}
                    onChange={(v) => updateCardSurface({ surfaceFxSparkles: v })}
                  />
                  {((cardSurface?.surfaceFx && cardSurface.surfaceFx !== "none") ||
                    cardSurface?.surfaceFxSparkles) && (
                    <SliderRow
                      compact
                      label="Effect opacity"
                      value={Math.round((cardSurface?.surfaceFxOpacity ?? 0.45) * 100)}
                      min={10}
                      max={100}
                      step={5}
                      display={`${Math.round((cardSurface?.surfaceFxOpacity ?? 0.45) * 100)}%`}
                      onChange={(v) => updateCardSurface({ surfaceFxOpacity: v / 100 })}
                    />
                  )}
                </div>

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <ToggleRow
                    compact
                    label="Inner glass surface"
                    checked={cardSurface?.innerEnabled ?? false}
                    onChange={(v) => updateCardSurface({ innerEnabled: v })}
                  />
                  {cardSurface?.innerEnabled && (
                    <>
                      <ColorField
                        compact
                        label="Inner surface color"
                        value={cardSurface.innerColor ?? "#FFFFFF"}
                        onChange={(v) => updateCardSurface({ innerColor: v })}
                      />
                      <div className="grid grid-cols-1 @sm:grid-cols-2 gap-x-4 gap-y-3">
                        <SliderRow
                          compact
                          label="Inner opacity"
                          value={Math.round((cardSurface.innerOpacity ?? 0.06) * 100)}
                          min={0}
                          max={100}
                          step={1}
                          display={`${Math.round((cardSurface.innerOpacity ?? 0.06) * 100)}%`}
                          onChange={(v) => updateCardSurface({ innerOpacity: v / 100 })}
                        />
                        <SliderRow
                          compact
                          label="Inner blur"
                          value={cardSurface.innerBlur ?? 12}
                          min={0}
                          max={40}
                          step={1}
                          display={`${cardSurface.innerBlur ?? 12}px`}
                          onChange={(v) => updateCardSurface({ innerBlur: v })}
                        />
                        <SliderRow
                          compact
                          label="Inner border opacity"
                          value={Math.round((cardSurface.innerBorderOpacity ?? 0.08) * 100)}
                          min={0}
                          max={60}
                          step={1}
                          display={`${Math.round((cardSurface.innerBorderOpacity ?? 0.08) * 100)}%`}
                          onChange={(v) => updateCardSurface({ innerBorderOpacity: v / 100 })}
                        />
                        <SliderRow
                          compact
                          label="Inner radius"
                          value={cardSurface.innerRadius ?? 14}
                          min={0}
                          max={36}
                          step={1}
                          display={`${cardSurface.innerRadius ?? 14}px`}
                          onChange={(v) => updateCardSurface({ innerRadius: v })}
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 @md:grid-cols-2 gap-x-4 gap-y-3">
                  <SliderRow
                    compact
                    label="Surface border width"
                    value={cardSurface?.borderWidth ?? 1}
                    min={0}
                    max={6}
                    step={0.5}
                    display={`${cardSurface?.borderWidth ?? 1}px`}
                    onChange={(v) => updateCardSurface({ borderWidth: v })}
                  />
                  <ColorField
                    compact
                    label="Surface shadow color"
                    value={cardSurface?.shadowColor ?? "#000000"}
                    onChange={(v) => updateCardSurface({ shadowColor: v })}
                  />
                  <SliderRow
                    compact
                    label="Surface shadow blur"
                    value={cardSurface?.shadowBlur ?? 48}
                    min={0}
                    max={80}
                    step={2}
                    display={`${cardSurface?.shadowBlur ?? 48}px`}
                    onChange={(v) => updateCardSurface({ shadowBlur: v })}
                  />
                  <SliderRow
                    compact
                    label="Surface shadow opacity"
                    value={Math.round((cardSurface?.shadowOpacity ?? 0.45) * 100)}
                    min={0}
                    max={80}
                    step={5}
                    display={`${Math.round((cardSurface?.shadowOpacity ?? 0.45) * 100)}%`}
                    onChange={(v) => updateCardSurface({ shadowOpacity: v / 100 })}
                  />
                </div>

                <div className="space-y-3">
                  <ToggleRow
                    compact
                    label="Ambient card glow"
                    checked={config.appearance.cardGlow}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, cardGlow: v } }))
                    }
                  />
                  {config.appearance.cardGlow && (
                    <ColorField
                      compact
                      label="Card glow color"
                      value={config.appearance.cardGlowColor || config.appearance.accentColor}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          appearance: { ...p.appearance, cardGlowColor: v },
                        }))
                      }
                    />
                  )}
                </div>
              </InterfaceSection>

              <InterfaceSection
                title="Lyrics player"
                hint="Bottom bar, lower strip, controls and fonts for the Lyrics Card player."
              >
                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div>
                    <div className="text-xs font-medium text-white">Player bar</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                      Surface behind the cover, track info and controls.
                    </p>
                  </div>
                  <ToggleRow
                    compact
                    label="Show player bar"
                    checked={lyricsShowBar}
                    onChange={(v) => updateLyricsStyle({ showLyricsBar: v })}
                  />
                  {lyricsShowBar && (
                    <>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
                        {(
                          [
                            { id: "card", label: "Card surface" },
                            { id: "custom", label: "Custom" },
                            { id: "none", label: "None" },
                          ] as const
                        ).map((m) => {
                          const active = lyricsBarMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => updateLyricsStyle({ lyricsBarMode: m.id })}
                              className={`${SEGMENT_ITEM} ${
                                active ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                              }`}
                            >
                              {m.label}
                            </button>
                          );
                        })}
                      </div>
                      {lyricsBarMode === "card" && (
                        <p className="text-[10.5px] leading-snug text-zinc-500">
                          Matches the main card background and blur.
                        </p>
                      )}
                      {lyricsBarMode === "custom" && (
                        <>
                          <ColorField
                            compact
                            label="Bar color"
                            value={lyricsStyle.lyricsBarColor ?? "#000000"}
                            onChange={(v) => updateLyricsStyle({ lyricsBarColor: v })}
                          />
                          <div className="grid grid-cols-1 @sm:grid-cols-2 gap-x-4 gap-y-3">
                            <SliderRow
                              compact
                              label="Bar opacity"
                              value={Math.round((lyricsStyle.lyricsBarOpacity ?? 0.25) * 100)}
                              min={0}
                              max={100}
                              step={1}
                              display={`${Math.round((lyricsStyle.lyricsBarOpacity ?? 0.25) * 100)}%`}
                              onChange={(v) => updateLyricsStyle({ lyricsBarOpacity: v / 100 })}
                            />
                            <SliderRow
                              compact
                              label="Bar blur"
                              value={lyricsStyle.lyricsBarBlur ?? 0}
                              min={0}
                              max={40}
                              step={1}
                              display={`${lyricsStyle.lyricsBarBlur ?? 0}px`}
                              onChange={(v) => updateLyricsStyle({ lyricsBarBlur: v })}
                            />
                          </div>
                        </>
                      )}
                      <SliderRow
                        compact
                        label="Bar height"
                        value={lyricsStyle.lyricsBarHeight ?? 56}
                        min={40}
                        max={96}
                        step={1}
                        display={`${lyricsStyle.lyricsBarHeight ?? 56}px`}
                        onChange={(v) => updateLyricsStyle({ lyricsBarHeight: v })}
                      />
                      <ToggleRow
                        compact
                        label="Bar border"
                        checked={lyricsStyle.lyricsBarBorder ?? false}
                        onChange={(v) => updateLyricsStyle({ lyricsBarBorder: v })}
                      />
                      {lyricsStyle.lyricsBarBorder && (
                        <>
                          <ColorField
                            compact
                            label="Border color"
                            value={lyricsStyle.lyricsBarBorderColor ?? "#FFFFFF"}
                            onChange={(v) => updateLyricsStyle({ lyricsBarBorderColor: v })}
                          />
                          <div className="grid grid-cols-1 @sm:grid-cols-2 gap-x-4 gap-y-3">
                            <SliderRow
                              compact
                              label="Border opacity"
                              value={Math.round((lyricsStyle.lyricsBarBorderOpacity ?? 0.16) * 100)}
                              min={0}
                              max={100}
                              step={1}
                              display={`${Math.round((lyricsStyle.lyricsBarBorderOpacity ?? 0.16) * 100)}%`}
                              onChange={(v) => updateLyricsStyle({ lyricsBarBorderOpacity: v / 100 })}
                            />
                            <SliderRow
                              compact
                              label="Border width"
                              value={lyricsStyle.lyricsBarBorderWidth ?? 1}
                              min={1}
                              max={4}
                              step={1}
                              display={`${lyricsStyle.lyricsBarBorderWidth ?? 1}px`}
                              onChange={(v) => updateLyricsStyle({ lyricsBarBorderWidth: v })}
                            />
                          </div>
                        </>
                      )}
                    </>
                  )}
                  <ToggleRow
                    compact
                    label="Playback bar"
                    checked={lyricsStyle.lyricsTopProgress ?? false}
                    onChange={(v) => updateLyricsStyle({ lyricsTopProgress: v })}
                  />
                  <p className="text-[10.5px] leading-snug text-zinc-500">
                    Seekable song progress bar with elapsed and total time.
                  </p>
                  {lyricsStyle.lyricsTopProgress && (
                    <ColorField
                      compact
                      label="Progress color"
                      value={lyricsStyle.lyricsTopProgressColor ?? "#FFFFFF"}
                      onChange={(v) => updateLyricsStyle({ lyricsTopProgressColor: v })}
                    />
                  )}
                </div>

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div>
                    <div className="text-xs font-medium text-white">Bottom strip</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                      Lower tone under the player bar, flush with the card edge.
                    </p>
                  </div>
                  <ToggleRow
                    compact
                    label="Show bottom strip"
                    checked={lyricsShowBottom}
                    onChange={(v) => updateLyricsStyle({ showLyricsBottom: v })}
                  />
                  {!lyricsShowBottom && (
                    <p className="text-[10.5px] leading-snug text-zinc-500">
                      No strip: the player bar sits flush with the bottom of the card.
                    </p>
                  )}
                  {lyricsShowBottom && (
                    <>
                      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1">
                        {(
                          [
                            { id: "card", label: "Card surface" },
                            { id: "custom", label: "Custom" },
                            { id: "none", label: "None" },
                          ] as const
                        ).map((m) => {
                          const active = lyricsBottomMode === m.id;
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => updateLyricsStyle({ lyricsBottomMode: m.id })}
                              className={`${SEGMENT_ITEM} ${
                                active ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                              }`}
                            >
                              {m.label}
                            </button>
                          );
                        })}
                      </div>
                      {lyricsBottomMode === "card" && (
                        <p className="text-[10.5px] leading-snug text-zinc-500">
                          Matches the main card background and blur.
                        </p>
                      )}
                      {lyricsBottomMode === "custom" && (
                        <>
                          <ColorField
                            compact
                            label="Strip color"
                            value={lyricsStyle.lyricsBottomColor ?? "#000000"}
                            onChange={(v) => updateLyricsStyle({ lyricsBottomColor: v })}
                          />
                          <div className="grid grid-cols-1 @sm:grid-cols-2 gap-x-4 gap-y-3">
                            <SliderRow
                              compact
                              label="Strip opacity"
                              value={Math.round((lyricsStyle.lyricsBottomOpacity ?? 0.12) * 100)}
                              min={0}
                              max={100}
                              step={1}
                              display={`${Math.round((lyricsStyle.lyricsBottomOpacity ?? 0.12) * 100)}%`}
                              onChange={(v) => updateLyricsStyle({ lyricsBottomOpacity: v / 100 })}
                            />
                            <SliderRow
                              compact
                              label="Strip blur"
                              value={lyricsStyle.lyricsBottomBlur ?? 0}
                              min={0}
                              max={40}
                              step={1}
                              display={`${lyricsStyle.lyricsBottomBlur ?? 0}px`}
                              onChange={(v) => updateLyricsStyle({ lyricsBottomBlur: v })}
                            />
                          </div>
                        </>
                      )}
                      <SliderRow
                        compact
                        label="Strip height"
                        value={lyricsStyle.lyricsBottomHeight ?? 14}
                        min={0}
                        max={32}
                        step={1}
                        display={`${lyricsStyle.lyricsBottomHeight ?? 14}px`}
                        onChange={(v) => updateLyricsStyle({ lyricsBottomHeight: v })}
                      />
                    </>
                  )}
                </div>

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div className="text-xs font-medium text-white">Controls</div>
                  <ToggleRow
                    compact
                    label="Play / pause button"
                    checked={!(lyricsStyle.hideLyricsPlay ?? false)}
                    onChange={(v) => updateLyricsStyle({ hideLyricsPlay: !v })}
                  />
                  <p className="text-[10.5px] leading-snug text-zinc-500">
                    Hiding the play button only hides it visually; playback keeps working.
                  </p>
                  <ToggleRow
                    compact
                    label="Show cover"
                    checked={!(lyricsStyle.hideLyricsCover ?? false)}
                    onChange={(v) => updateLyricsStyle({ hideLyricsCover: !v })}
                  />
                  <ToggleRow
                    compact
                    label="Show title & artist"
                    checked={!(lyricsStyle.hideLyricsInfo ?? false)}
                    onChange={(v) => updateLyricsStyle({ hideLyricsInfo: !v })}
                  />
                  <ToggleRow
                    compact
                    label="Show time"
                    checked={!(lyricsStyle.hideLyricsTime ?? false)}
                    onChange={(v) => updateLyricsStyle({ hideLyricsTime: !v })}
                  />
                  <div>
                    <ToggleRow
                      compact
                      label="Track change buttons"
                      checked={!(lyricsStyle.hideLyricsNav ?? false)}
                      disabled={lyricsTrackCount <= 1}
                      onChange={(v) => updateLyricsStyle({ hideLyricsNav: !v })}
                    />
                    <p className="mt-1 text-[10.5px] leading-snug text-zinc-500">
                      Prev / next. Only applies to playlists with 2 or more tracks.
                    </p>
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <div>
                    <div className="text-xs font-medium text-white">Fonts</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                      Lyrics lines, artist name and song title. Unset layers follow the profile font.
                    </p>
                  </div>
                  <div className={SEGMENT_TABS}>
                    {(
                      [
                        { id: "lyrics", label: "Lyrics" },
                        { id: "artist", label: "Artist" },
                        { id: "title", label: "Song title" },
                      ] as const
                    ).map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => setLyricsFontTarget(target.id)}
                        className={`${SEGMENT_TAB_BASE} flex-1 min-w-0 ${
                          lyricsFontTarget === target.id ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                        }`}
                      >
                        {target.label}
                      </button>
                    ))}
                  </div>
                  <div className="dl-iface-fontpicker">
                    <FontPicker
                      value={lyricsFontValue}
                      previewText={lyricsFontPreviewText}
                      onChange={(nextFont) => {
                        if (lyricsFontTarget === "title") {
                          updateLyricsStyle({ lyricsTitleFontFamily: nextFont });
                        } else if (lyricsFontTarget === "artist") {
                          updateLyricsStyle({ lyricsArtistFontFamily: nextFont });
                        } else {
                          updateLyricsStyle({ lyricsFontFamily: nextFont });
                        }
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-zinc-500">
                      {lyricsFontExplicit
                        ? "Custom font for this layer."
                        : "Following the profile font."}
                    </span>
                    {lyricsFontExplicit && (
                      <button
                        type="button"
                        onClick={clearLyricsFont}
                        className="text-zinc-300 hover:text-white transition cursor-pointer"
                      >
                        Use profile font
                      </button>
                    )}
                  </div>
                </div>
              </InterfaceSection>
            </>
          )}

          {styleSettingsTab === "motion" && (
            <>
              <InterfaceSection
                title="Mouse effect"
                hint="Cursor physics rendered over your profile."
              >
                <InterfaceField label="Mouse movement effect on screen">
                  <div className="grid grid-cols-2 @sm:grid-cols-4 gap-2">
                    {MOUSE_EFFECT_OPTIONS.map((me) => (
                      <button
                        key={me.id}
                        type="button"
                        onClick={() =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, mouseEffect: me.id },
                          }))
                        }
                        className={`${SEGMENT_TAB_BASE} ${
                          (config.appearance.mouseEffect ?? "none") === me.id
                            ? SEGMENT_TAB_ACTIVE
                            : TILE_IDLE
                        }`}
                      >
                        {me.label}
                      </button>
                    ))}
                  </div>
                </InterfaceField>

                <InterfaceSubCard>
                  <div
                    className={
                      isOwner
                        ? "grid grid-cols-1 @sm:grid-cols-2 gap-3 items-center"
                        : ""
                    }
                  >
                    <ColorField
                      label="Mouse FX color"
                      value={config.appearance.mouseEffectColor || config.appearance.accentColor}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          appearance: { ...p.appearance, mouseEffectColor: v },
                        }))
                      }
                    />
                    {isOwner && (
                      <div className="flex min-w-0 flex-wrap items-center gap-2">
                        <span className="text-xs text-zinc-400">Quick color</span>
                        {[
                          { name: "Match accent", hex: "" },
                          { name: "Pure white", hex: "#FFFFFF" },
                          { name: "Sky blue", hex: "#00AFF0" },
                          { name: "Crimson", hex: "#FF375F" },
                          { name: "Emerald", hex: "#30D158" },
                          { name: "Gold", hex: "#FFD60A" },
                        ].map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() =>
                              patch((p) => ({
                                ...p,
                                appearance: { ...p.appearance, mouseEffectColor: c.hex },
                              }))
                            }
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-xs text-zinc-200 transition cursor-pointer hover:border-white/20 hover:bg-white/[0.06]"
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-white/20"
                              style={{ backgroundColor: c.hex || config.appearance.accentColor }}
                            />
                            <span>{c.name}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 @sm:grid-cols-2 gap-x-4 gap-y-3">
                    <SliderRow
                      compact
                      label="Effect size"
                      value={config.appearance.mouseEffectSize ?? 36}
                      min={12}
                      max={96}
                      step={2}
                      display={`${config.appearance.mouseEffectSize ?? 36}px`}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          appearance: { ...p.appearance, mouseEffectSize: v },
                        }))
                      }
                    />
                    <SliderRow
                      compact
                      label="Effect opacity"
                      value={Math.round((config.appearance.mouseEffectOpacity ?? 0.75) * 100)}
                      min={15}
                      max={100}
                      step={5}
                      display={`${Math.round((config.appearance.mouseEffectOpacity ?? 0.75) * 100)}%`}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          appearance: { ...p.appearance, mouseEffectOpacity: v / 100 },
                        }))
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                    {hasPremium && (
                      <ToggleRow
                        compact
                        label="Click ripple shockwave"
                        checked={config.appearance.mouseClickRipple ?? false}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, mouseClickRipple: v },
                          }))
                        }
                      />
                    )}
                    <ToggleRow
                      compact
                      label="Hide system cursor (ring / crosshair)"
                      checked={config.appearance.hideNativeCursor ?? false}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          appearance: { ...p.appearance, hideNativeCursor: v },
                        }))
                      }
                    />
                  </div>
                </InterfaceSubCard>
              </InterfaceSection>

              <InterfaceSection title="3D Card" hint="Cards lean toward the cursor.">
                <div className="space-y-3">
                  <ToggleRow
                    compact
                    label="3D Card"
                    checked={config.appearance.hoverTilt}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, hoverTilt: v },
                      }))
                    }
                  />
                  {config.appearance.hoverTilt && (
                    <SliderRow
                      compact
                      label="3D Card strength"
                      value={config.appearance.tiltStrength ?? 5}
                      min={1}
                      max={16}
                      step={1}
                      display={`${config.appearance.tiltStrength ?? 5}°`}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          appearance: { ...p.appearance, tiltStrength: v },
                        }))
                      }
                    />
                  )}
                </div>
              </InterfaceSection>

              <InterfaceSection
                title="Card motion"
                hint="Idle animation for the main card. Composes with 3D Card tilt."
              >
                <div className="grid grid-cols-2 @sm:grid-cols-4 gap-2">
                  {CARD_MOTION_OPTIONS.map((cm) => {
                    const active = (config.appearance.cardMotion ?? "none") === cm.id;
                    return (
                      <button
                        key={cm.id}
                        type="button"
                        onClick={() =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, cardMotion: cm.id },
                          }))
                        }
                        className={`${SEGMENT_TAB_BASE} ${
                          active ? SEGMENT_TAB_ACTIVE : TILE_IDLE
                        }`}
                      >
                        {cm.label}
                      </button>
                    );
                  })}
                </div>
              </InterfaceSection>

              <InterfaceSection
                title="Custom cursor"
                hint="Upload your own .CUR, .PNG, .ICO or .WEBP cursor image."
              >
                <div className="space-y-3">
                  <ToggleRow
                    compact
                    label="Enabled"
                    checked={config.appearance.customCursorEnabled}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, customCursorEnabled: v },
                      }))
                    }
                  />
                  <FileUploadSlot
                    apiBase={apiBase}
                    compact
                    label="Cursor image (.CUR / .PNG / .ICO / .WEBP)"
                    category="cursor"
                    accept="image/png,image/x-icon,image/webp,.cur,.ico"
                    value={config.appearance.customCursorUrl}
                    onChange={(url) =>
                      patch((p) => ({
                        ...p,
                        appearance: {
                          ...p.appearance,
                          customCursorUrl: url,
                          customCursorEnabled: url ? true : p.appearance.customCursorEnabled,
                        },
                      }))
                    }
                    onUploaded={onUploaded}
                  />
                </div>
              </InterfaceSection>
            </>
          )}

          {styleSettingsTab === "intro" && (
            <InterfaceSection
              title="Intro screen"
              hint="Entrance overlay shown before visitors enter your profile."
              aside={config.intro.enabled ? "On" : "Off"}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs leading-snug text-zinc-400">
                  Customize the title, subtitle, backdrop blur, and opacity.
                </p>
                <ToggleRow
                  compact
                  label="Enabled"
                  checked={config.intro.enabled}
                  onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, enabled: v } }))}
                />
              </div>
              <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                <InterfaceField label="Entrance text">
                  <input
                    className="dl-input"
                    value={config.intro.title}
                    onChange={(e) =>
                      patch((p) => ({ ...p, intro: { ...p.intro, title: e.target.value } }))
                    }
                  />
                </InterfaceField>
                <InterfaceField label="Subtitle">
                  <input
                    className="dl-input font-mono"
                    value={config.intro.subtitle}
                    onChange={(e) =>
                      patch((p) => ({ ...p, intro: { ...p.intro, subtitle: e.target.value } }))
                    }
                  />
                </InterfaceField>
              </div>
              <div className="grid grid-cols-1 @md:grid-cols-2 gap-x-4 gap-y-3">
                <SliderRow
                  compact
                  label="Intro blur"
                  value={config.intro.blur}
                  min={0}
                  max={36}
                  step={1}
                  display={`${config.intro.blur}px`}
                  onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, blur: v } }))}
                />
                <SliderRow
                  compact
                  label="Intro opacity"
                  value={Math.round(config.intro.opacity * 100)}
                  min={25}
                  max={100}
                  step={1}
                  display={`${Math.round(config.intro.opacity * 100)}%`}
                  onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, opacity: v / 100 } }))}
                />
                <SliderRow
                  compact
                  label="Title size"
                  value={config.intro.fontSize ?? 18}
                  min={12}
                  max={34}
                  step={1}
                  display={`${config.intro.fontSize ?? 18}px`}
                  onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, fontSize: v } }))}
                />
              </div>
              <p className="text-xs leading-snug text-zinc-500">
                When enabled, the intro plays over the Live Preview — click it to enter.
              </p>
            </InterfaceSection>
          )}
        </div>
      </section>
    </>
  );
}
