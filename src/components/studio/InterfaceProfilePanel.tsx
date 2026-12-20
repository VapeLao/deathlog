"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  Eye,
  LayoutGrid,
  Radio,
  Sparkles,
  User,
} from "lucide-react";
import { FileUploadSlot } from "@/components/admin/FileUploadSlot";
import { StudioSelect } from "@/components/studio/StudioSelect";
import {
  ShareButtonControls,
  ViewCounterControls,
  applyShareButtonPatch,
  applyViewCounterProfilePatch,
  shareButtonValuesFromAppearance,
  viewCounterValuesFromProfile,
} from "@/components/studio/ShareViewsControls";
import {
  BentoCardHeader,
  ColorField,
  RingStyleTile,
  SegPick,
  SliderRow,
  ToggleRow,
} from "@/components/studio/StudioControls";
import {
  Card3DToggle,
  InterfaceField,
  InterfaceSection,
  InterfaceSubCard,
  SEGMENT_TAB_ACTIVE,
  SEGMENT_TAB_BASE,
  SEGMENT_TAB_IDLE,
} from "@/components/studio/InterfaceControls";
import { LayoutWireframe } from "@/components/studio/CustomizePreviews";
import {
  avatarRingMaxForLayout,
  formatRingThickness,
  ringIndexToThickness,
  ringSliderMax,
  ringThicknessToIndex,
} from "@/lib/avatar-ring";
import {
  SEPARATOR_LINES_BY_LAYOUT,
  resolveSeparatorLine,
  type SeparatorLineId,
  type SeparatorLineStyle,
} from "@/lib/card-separators";
import { isSafeMediaUrl, type MediaAsset, type ProfileConfig } from "@/lib/types";

interface Props {
  config: ProfileConfig;
  patch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  isOwner: boolean;
  canEditOwnerTracking?: boolean;
  hasPremium: boolean;
  apiBase: string;
  totalViews: number;
  publicUsername: string;
  onUploaded: (asset: MediaAsset) => void;
  notify: (msg: string, kind?: "ok" | "err") => void;
  tagDraft: string;
  setTagDraft: (v: string) => void;
  discordVerified: boolean;
  discordAvatarUrl: string;
  discordUsername?: string;
  discordInGuild?: boolean;
  onConnectDiscord: () => void;
}

const TIMEZONE_PRESETS: { value: string; label: string }[] = [
  { value: "Europe/Madrid", label: "Madrid / España (CET/CEST)" },
  { value: "Atlantic/Canary", label: "Islas Canarias (WET)" },
  { value: "America/Mexico_City", label: "Ciudad de México (CST)" },
  { value: "America/Tijuana", label: "Tijuana / Baja California (PST)" },
  { value: "America/Bogota", label: "Bogotá / Colombia (COT)" },
  { value: "America/Lima", label: "Lima / Perú (PET)" },
  { value: "America/Santiago", label: "Santiago / Chile (CLT)" },
  { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires / Argentina (ART)" },
  { value: "America/Caracas", label: "Caracas / Venezuela (VET)" },
  { value: "America/Guayaquil", label: "Quito / Ecuador (ECT)" },
  { value: "America/Santo_Domingo", label: "Santo Domingo / Rep. Dominicana (AST)" },
  { value: "America/New_York", label: "New York / Miami (EST/EDT)" },
  { value: "America/Chicago", label: "Chicago / Dallas (CST/CDT)" },
  { value: "America/Los_Angeles", label: "Los Angeles / California (PST/PDT)" },
  { value: "America/Sao_Paulo", label: "São Paulo / Brasil (BRT)" },
  { value: "Europe/London", label: "London / UK (GMT/BST)" },
  { value: "Europe/Paris", label: "Paris / Berlin / Rome (CET)" },
  { value: "Asia/Tokyo", label: "Tokyo / Japan (JST)" },
  { value: "UTC", label: "UTC (Universal Time)" },
];

const SOFT_BTN =
  "border border-white/[0.07] bg-white/[0.02] text-zinc-300 hover:border-white/20 hover:bg-white/[0.06] hover:text-white";

export function InterfaceProfilePanel({
  config,
  patch,
  isOwner,
  canEditOwnerTracking,
  hasPremium,
  apiBase,
  totalViews,
  publicUsername,
  onUploaded,
  notify,
  tagDraft,
  setTagDraft,
  discordVerified,
  discordAvatarUrl,
  discordUsername,
  discordInGuild,
  onConnectDiscord,
}: Props) {
  const [tab, setTab] = useState<"profile" | "card" | "extras" | "discord">("profile");
  const [selectedSeparator, setSelectedSeparator] = useState<SeparatorLineId>("footer");
  const discordHandle = discordUsername?.trim().replace(/^@/, "") ?? "";
  const showOwnerTracking = isOwner || Boolean(canEditOwnerTracking);

  // Banner is incompatible with Classic and Compact: hide the whole section there.
  const hideBanner =
    config.appearance.layout === "minimal" || config.appearance.layout === "compact";

  // Same avatar the live preview resolves, so the ring tiles show the real photo.
  const ringAvatarCandidate =
    config.discord.enabled && config.discord.useDiscordAvatar && discordVerified
      ? discordAvatarUrl || config.profile.avatarUrl
      : config.profile.avatarUrl;
  const ringAvatarUrl =
    ringAvatarCandidate && isSafeMediaUrl(ringAvatarCandidate) ? ringAvatarCandidate.trim() : "";

  const updateDiscord = (updates: Partial<ProfileConfig["discord"]>) => {
    patch((p) => ({ ...p, discord: { ...p.discord, ...updates } }));
  };

  const tabs: {
    id: "profile" | "card" | "extras" | "discord";
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "profile", label: "Profile", icon: User },
    { id: "card", label: "Card", icon: LayoutGrid },
    { id: "extras", label: "Extras", icon: Sparkles },
    { id: "discord", label: "Discord", icon: Radio },
  ];

  return (
    <section className="ios-card dl-iface-panel flex flex-col min-h-0 min-w-0 xl:h-full overflow-hidden">
      <div className="px-4 pt-4">
        <BentoCardHeader
          compact
          icon={User}
          title="Profile & card"
          subtitle="Identity, avatar, layout, extras and Discord."
        />
      </div>

      <div className="px-4 mt-3 shrink-0">
        <div className="flex flex-wrap items-center gap-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1 flex-1 min-w-[240px]">
            {tabs.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`${SEGMENT_TAB_BASE} justify-center py-2 text-xs ${
                    tab === t.id ? SEGMENT_TAB_ACTIVE : SEGMENT_TAB_IDLE
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {t.label}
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
      </div>

      <div className="@container dl-iface-scroll flex-1 min-h-0 overflow-y-auto px-4 pb-4 pt-4 space-y-4">
        {tab === "profile" && (
          <>
            <InterfaceSection title="Identity & bio" hint="Names, signature and bio.">
              <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                <InterfaceField label="Display name">
                  <input
                    className="dl-input"
                    value={config.profile.displayName}
                    onChange={(e) =>
                      patch((p) => ({
                        ...p,
                        profile: { ...p.profile, displayName: e.target.value },
                      }))
                    }
                  />
                </InterfaceField>
                <InterfaceField
                  label={`Public username (deathlog.lol/...)${!isOwner ? " · Locked" : ""}`}
                >
                  <input
                    className={`dl-input font-mono ${!isOwner ? "opacity-60 cursor-not-allowed" : ""}`}
                    value={publicUsername}
                    readOnly={!isOwner}
                    onChange={(e) => {
                      if (!isOwner) return;
                      patch((p) => ({
                        ...p,
                        profile: { ...p.profile, username: e.target.value.trim() },
                      }));
                    }}
                  />
                </InterfaceField>
              </div>

              <div className={`grid grid-cols-1 ${isOwner ? "@md:grid-cols-2" : ""} gap-3`}>
                {isOwner && (
                  <InterfaceField label="Member UID badge">
                    <input
                      className="dl-input font-mono"
                      value={config.profile.uidLabel ?? ""}
                      onChange={(e) =>
                        patch((p) => ({
                          ...p,
                          profile: { ...p.profile, uidLabel: e.target.value },
                        }))
                      }
                      placeholder="UID #001"
                    />
                  </InterfaceField>
                )}
                <InterfaceField label="Footer signature">
                  <input
                    className="dl-input"
                    value={config.profile.footerText ?? ""}
                    onChange={(e) =>
                      patch((p) => ({
                        ...p,
                        profile: { ...p.profile, footerText: e.target.value },
                      }))
                    }
                    placeholder="deathlog.lol"
                  />
                </InterfaceField>
              </div>

              <InterfaceField label="Bio / description">
                <textarea
                  rows={3}
                  className="dl-input resize-none"
                  value={config.profile.bio}
                  onChange={(e) =>
                    patch((p) => ({ ...p, profile: { ...p.profile, bio: e.target.value } }))
                  }
                  placeholder={
                    hasPremium
                      ? "First bio line...\nSecond bio line...\nThird bio line..."
                      : "Write a short bio for your profile..."
                  }
                />
              </InterfaceField>

              <div className="space-y-3">
                <InterfaceField label="Bio animation">
                  <div
                    className={`grid grid-cols-2 ${hasPremium ? "@xs:grid-cols-4" : ""} gap-1.5`}
                  >
                    {(
                      [
                        { id: "static", label: "Static", premium: false },
                        { id: "fade", label: "Fade", premium: false },
                        { id: "typewriter", label: "Type", premium: true },
                        { id: "slide", label: "Slide", premium: true },
                      ] as const
                    )
                      .filter((ba) => !ba.premium || hasPremium)
                      .map((ba) => {
                        const active = (config.profile.bioAnimation ?? "static") === ba.id;
                        return (
                          <button
                            key={ba.id}
                            type="button"
                            onClick={() =>
                              patch((p) => ({
                                ...p,
                                profile: { ...p.profile, bioAnimation: ba.id },
                              }))
                            }
                            className={`px-2 py-2 rounded-lg text-xs font-medium transition cursor-pointer inline-flex items-center justify-center gap-1 ${
                              active ? "bg-white text-black shadow-sm" : SOFT_BTN
                            }`}
                          >
                            <span>{ba.label}</span>
                          </button>
                        );
                      })}
                  </div>
                </InterfaceField>
                {(config.profile.bioAnimation ?? "static") !== "static" && (
                  <SliderRow
                    compact
                    label="Bio rotation pause"
                    value={config.profile.bioSpeedMs ?? 2800}
                    min={1200}
                    max={8000}
                    step={200}
                    display={`${((config.profile.bioSpeedMs ?? 2800) / 1000).toFixed(1)}s`}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        profile: { ...p.profile, bioSpeedMs: v },
                      }))
                    }
                  />
                )}
              </div>

              {isOwner && (
                <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                  <InterfaceField label="Status line">
                    <input
                      className="dl-input"
                      value={config.profile.statusText}
                      onChange={(e) =>
                        patch((p) => ({
                          ...p,
                          profile: { ...p.profile, statusText: e.target.value },
                        }))
                      }
                      placeholder="e.g. building deathlog"
                    />
                  </InterfaceField>
                  <InterfaceField label="Status indicator">
                    <StudioSelect
                      value={config.profile.statusDot}
                      onChange={(val) =>
                        patch((p) => ({
                          ...p,
                          profile: {
                            ...p.profile,
                            statusDot: val as ProfileConfig["profile"]["statusDot"],
                          },
                        }))
                      }
                      options={[
                        { value: "online", label: "Online (Emerald)" },
                        { value: "idle", label: "Idle (Amber)" },
                        { value: "dnd", label: "Do Not Disturb (Rose)" },
                        { value: "offline", label: "Offline (Slate)" },
                        { value: "none", label: "Hidden" },
                      ]}
                    />
                  </InterfaceField>
                </div>
              )}
            </InterfaceSection>

            <InterfaceSection title="Avatar" hint="Picture, shape and size of your profile photo.">
              <FileUploadSlot
                apiBase={apiBase}
                compact
                label="Profile avatar"
                category="avatar"
                accept="image/*"
                value={config.profile.avatarUrl}
                onChange={(url) =>
                  patch((p) => ({ ...p, profile: { ...p.profile, avatarUrl: url } }))
                }
                onUploaded={onUploaded}
              />
              <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                <InterfaceField label="Shape">
                  <SegPick
                    compact
                    cols="grid-cols-3"
                    value={config.appearance.avatarShape ?? "circle"}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, avatarShape: v } }))
                    }
                    options={[
                      { id: "circle", label: "Circle" },
                      { id: "rounded", label: "Rounded" },
                      { id: "square", label: "Square" },
                    ]}
                  />
                </InterfaceField>
                <div className="min-w-0">
                  {(() => {
                    const legacyPx =
                      config.appearance.avatarSize === "lg"
                        ? 96
                        : config.appearance.avatarSize === "sm"
                          ? 56
                          : config.appearance.layout === "centered"
                            ? 96
                            : config.appearance.layout === "compact"
                              ? 64
                              : 74;
                    const sizePx = config.appearance.avatarSizePx ?? legacyPx;
                    return (
                      <SliderRow
                        compact
                        label="Size"
                        value={sizePx}
                        min={36}
                        max={160}
                        step={2}
                        display={`${sizePx}px`}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, avatarSizePx: v },
                          }))
                        }
                      />
                    );
                  })()}
                </div>
              </div>
            </InterfaceSection>

            {(() => {
              const ring = config.appearance.avatarRing ?? "solid";
              const isSpin = ring === "spin-gradient" || ring === "spin-aura";
              const colorA =
                config.appearance.avatarRingColor || config.appearance.accentColor || "#FFFFFF";
              const colorB =
                config.appearance.avatarRingColorB ||
                config.appearance.secondaryAccent ||
                "#22D3EE";
              const ringMax = avatarRingMaxForLayout(config.appearance.layout);
              const thick = Math.min(config.appearance.avatarRingThickness ?? 2, ringMax);
              const ringIndex = ringThicknessToIndex(thick, ringMax);
              const tileThickness = Math.max(0.25, Math.min(6, thick || 1));
              return (
                <InterfaceSection title="Avatar ring" hint="The border around your picture.">
                  <div className="grid grid-cols-3 @md:grid-cols-5 gap-2">
                    {(
                      [
                        { id: "solid", label: "Solid" },
                        { id: "pulse", label: "Pulse" },
                        { id: "spin-gradient", label: "Spin glow" },
                        { id: "spin-aura", label: "Spin aura" },
                        { id: "none", label: "None" },
                      ] as const
                    ).map((ar) => (
                      <button
                        key={ar.id}
                        type="button"
                        onClick={() =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, avatarRing: ar.id },
                          }))
                        }
                        className={`min-w-0 rounded-xl border px-2 py-2 flex flex-col items-center gap-1.5 transition cursor-pointer ${
                          ring === ar.id
                            ? "border-white/35 bg-white/[0.06]"
                            : "border-white/[0.07] bg-transparent hover:border-white/20 hover:bg-white/[0.03]"
                        }`}
                      >
                        <RingStyleTile
                          mode={ar.id}
                          colorA={colorA}
                          colorB={colorB}
                          shape={config.appearance.avatarShape ?? "circle"}
                          thickness={tileThickness}
                          imageUrl={ringAvatarUrl}
                        />
                        <span className="text-[11px] font-medium text-zinc-200">{ar.label}</span>
                      </button>
                    ))}
                  </div>

                  {ring !== "none" && (
                    <InterfaceSubCard>
                      <div className="grid grid-cols-1 @xs:grid-cols-2 gap-3">
                        <ColorField
                          compact
                          label={isSpin ? "First color" : "Ring color"}
                          value={colorA}
                          onChange={(v) =>
                            patch((p) => ({
                              ...p,
                              appearance: { ...p.appearance, avatarRingColor: v },
                            }))
                          }
                        />
                        {isSpin && (
                          <ColorField
                            compact
                            label="Second color"
                            value={colorB}
                            onChange={(v) =>
                              patch((p) => ({
                                ...p,
                                appearance: { ...p.appearance, avatarRingColorB: v },
                              }))
                            }
                          />
                        )}
                        <div className="min-w-0 @xs:col-span-2">
                          <SliderRow
                            compact
                            label="Ring width"
                            value={ringIndex}
                            min={0}
                            max={ringSliderMax(ringMax)}
                            step={1}
                            display={formatRingThickness(thick)}
                            onChange={(index) => {
                              const next = ringIndexToThickness(index);
                              const clamped = Math.min(next, ringMax);
                              patch((p) => ({
                                ...p,
                                appearance: { ...p.appearance, avatarRingThickness: clamped },
                              }));
                            }}
                          />
                        </div>
                      </div>
                    </InterfaceSubCard>
                  )}

                </InterfaceSection>
              );
            })()}

            {!hideBanner && (
            <InterfaceSection
              title="Banner"
              hint="Optional header image or GIF."
            >
              <div className="space-y-3.5">
                <FileUploadSlot
                  apiBase={apiBase}
                  compact
                  label="Profile card banner (image / GIF)"
                  category="banner"
                  accept="image/*"
                  value={config.profile.bannerUrl ?? ""}
                  onChange={(url) =>
                    patch((p) => ({ ...p, profile: { ...p.profile, bannerUrl: url } }))
                  }
                  onUploaded={onUploaded}
                />
                {config.profile.bannerUrl && (
                  <InterfaceSubCard>
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] overflow-hidden">
                      <div
                        className="relative w-full overflow-hidden"
                        style={{
                          height: `${Math.min(130, Math.max(64, Math.round((config.profile.bannerHeight ?? 120) * 0.72)))}px`,
                        }}
                      >
                        <img
                          src={config.profile.bannerUrl}
                          alt="Banner preview"
                          className="w-full h-full object-cover"
                          style={{
                            opacity: (config.profile.bannerOpacity ?? 100) / 100,
                            filter:
                              (config.profile.bannerBlur ?? 0) > 0
                                ? `blur(${config.profile.bannerBlur}px)`
                                : undefined,
                            transform:
                              (config.profile.bannerBlur ?? 0) > 0 ? "scale(1.06)" : undefined,
                          }}
                        />
                        {(config.profile.bannerFade ?? true) && (
                          <div
                            className="absolute inset-0"
                            style={{
                              background: `linear-gradient(180deg, transparent 15%, rgba(10, 10, 13, ${((config.profile.bannerFadeStrength ?? 92) / 100).toFixed(2)}) 100%)`,
                            }}
                          />
                        )}
                      </div>
                      <div className="px-3.5 py-2 flex items-center justify-between gap-2 text-[11px] font-mono text-zinc-500">
                        <span>Banner preview</span>
                        <span>
                          {(config.profile.bannerFade ?? true)
                            ? `Fade ${config.profile.bannerFadeStrength ?? 92}%`
                            : "Crisp edge"}
                        </span>
                      </div>
                    </div>

                    <div className="border-t border-white/[0.06] pt-3">
                      <ToggleRow
                        compact
                        label="Fade banner bottom into card"
                        checked={config.profile.bannerFade ?? true}
                        onChange={(v) =>
                          patch((p) => ({ ...p, profile: { ...p.profile, bannerFade: v } }))
                        }
                      />
                    </div>

                    <div className="grid grid-cols-1 @md:grid-cols-2 gap-3 border-t border-white/[0.06] pt-3">
                      <div className="min-w-0">
                        <SliderRow
                          compact
                          label="Banner height"
                          value={config.profile.bannerHeight ?? 120}
                          min={70}
                          max={220}
                          step={5}
                          display={`${config.profile.bannerHeight ?? 120}px`}
                          onChange={(v) =>
                            patch((p) => ({ ...p, profile: { ...p.profile, bannerHeight: v } }))
                          }
                        />
                      </div>
                      {(config.profile.bannerFade ?? true) && (
                        <div className="min-w-0">
                          <SliderRow
                            compact
                            label="Fade strength"
                            value={config.profile.bannerFadeStrength ?? 92}
                            min={0}
                            max={100}
                            step={2}
                            display={`${config.profile.bannerFadeStrength ?? 92}%`}
                            onChange={(v) =>
                              patch((p) => ({
                                ...p,
                                profile: { ...p.profile, bannerFadeStrength: v },
                              }))
                            }
                          />
                        </div>
                      )}
                      <div className="min-w-0">
                        <SliderRow
                          compact
                          label="Banner opacity"
                          value={config.profile.bannerOpacity ?? 100}
                          min={20}
                          max={100}
                          step={5}
                          display={`${config.profile.bannerOpacity ?? 100}%`}
                          onChange={(v) =>
                            patch((p) => ({ ...p, profile: { ...p.profile, bannerOpacity: v } }))
                          }
                        />
                      </div>
                      <div className="min-w-0">
                        <SliderRow
                          compact
                          label="Banner blur"
                          value={config.profile.bannerBlur ?? 0}
                          min={0}
                          max={16}
                          step={1}
                          display={`${config.profile.bannerBlur ?? 0}px`}
                          onChange={(v) =>
                            patch((p) => ({ ...p, profile: { ...p.profile, bannerBlur: v } }))
                          }
                        />
                      </div>
                    </div>
                  </InterfaceSubCard>
                )}
                {!config.profile.bannerUrl && (
                  <p className="text-xs leading-relaxed text-zinc-500">
                    Upload a wide image or GIF (≈ 1200×360) to use as your card header.
                  </p>
                )}
              </div>
            </InterfaceSection>
            )}
          </>
        )}

        {tab === "card" && (
          <>
            <InterfaceSection
              title="Card"
              hint={
                config.appearance.layout === "compact"
                  ? "Pill card. Banner, bio, badges, CTA and widgets are hidden."
                  : config.appearance.layout === "minimal"
                    ? "No card. Banner is hidden."
                    : "How your card is arranged."
              }
            >
              <div className="grid grid-cols-2 @md:grid-cols-3 gap-2">
                {(
                  [
                    { id: "classic-glass", name: "Modern" },
                    { id: "centered", name: "Centered" },
                    { id: "wide-split", name: "Split" },
                    { id: "minimal", name: "Classic" },
                    { id: "compact", name: "Compact" },
                    { id: "mosaic", name: "Mosaic" },
                    { id: "lyrics-card", name: "Lyrics Card" },
                  ] as const
                ).map((lay) => {
                  const active = config.appearance.layout === lay.id;
                  return (
                    <button
                      key={lay.id}
                      type="button"
                      onClick={() =>
                        patch((p) => {
                          const maxRing = avatarRingMaxForLayout(lay.id);
                          const currentRing = p.appearance.avatarRingThickness ?? 2;
                          return {
                            ...p,
                            appearance: {
                              ...p.appearance,
                              layout: lay.id,
                              ...(currentRing > maxRing
                                ? { avatarRingThickness: maxRing }
                                : {}),
                            },
                            ...(p.customCanvas
                              ? {
                                  customCanvas: {
                                    ...p.customCanvas,
                                    enabled: false,
                                    designId: lay.id,
                                  },
                                }
                              : {}),
                          };
                        })
                      }
                      className={`text-left rounded-xl border p-1 transition cursor-pointer ${
                        active
                          ? "border-white/35 bg-white/[0.06]"
                          : "border-white/[0.07] bg-transparent hover:border-white/20 hover:bg-white/[0.03]"
                      }`}
                    >
                      <LayoutWireframe
                        layoutId={lay.id}
                        active={active}
                        align={config.appearance.contentAlign ?? "auto"}
                        bioAlign={config.appearance.bioAlign ?? "auto"}
                        shape={config.appearance.avatarShape ?? "circle"}
                      />
                    </button>
                  );
                })}
              </div>
            </InterfaceSection>

            <InterfaceSection title="Alignment" hint="Identity alignment inside the card.">
              <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                <InterfaceField label="Profile">
                  <SegPick
                    compact
                    cols="grid-cols-4"
                    value={config.appearance.contentAlign ?? "auto"}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, contentAlign: v } }))
                    }
                    options={[
                      { id: "auto", label: "Auto" },
                      { id: "left", label: "Left" },
                      { id: "center", label: "Center" },
                      { id: "right", label: "Right" },
                    ]}
                  />
                </InterfaceField>
                <InterfaceField label="Bio">
                  <SegPick
                    compact
                    cols="grid-cols-4"
                    value={config.appearance.bioAlign ?? "auto"}
                    onChange={(v) =>
                      patch((p) => ({ ...p, appearance: { ...p.appearance, bioAlign: v } }))
                    }
                    options={[
                      { id: "auto", label: "Same" },
                      { id: "left", label: "Left" },
                      { id: "center", label: "Center" },
                      { id: "right", label: "Right" },
                    ]}
                  />
                </InterfaceField>
              </div>
            </InterfaceSection>

            <InterfaceSection title="Text" hint="Display name and bio text size on the card.">
              <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                <div className="min-w-0">
                  <SliderRow
                    compact
                    label="Name size"
                    value={config.appearance.nameFontSize ?? 28}
                    min={16}
                    max={56}
                    step={1}
                    display={`${config.appearance.nameFontSize ?? 28}px`}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, nameFontSize: v },
                      }))
                    }
                  />
                </div>
                <div className="min-w-0">
                  {(() => {
                    const bioSize = config.appearance.bioFontSize ?? 13.5;
                    return (
                      <SliderRow
                        compact
                        label="Bio size"
                        value={bioSize}
                        min={11}
                        max={24}
                        step={0.5}
                        display={`${Number.isInteger(bioSize) ? bioSize : bioSize.toFixed(1)}px`}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, bioFontSize: v },
                          }))
                        }
                      />
                    );
                  })()}
                </div>
              </div>
            </InterfaceSection>

            <InterfaceSection title="Card frame" hint="Border, entrance and card size.">
              <div className="space-y-4">
                <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                  <InterfaceField label="Border">
                    <SegPick
                      compact
                      cols="grid-cols-2"
                      value={config.appearance.borderStyle ?? "subtle"}
                      onChange={(v) =>
                        patch((p) => ({ ...p, appearance: { ...p.appearance, borderStyle: v } }))
                      }
                      options={[
                        { id: "subtle", label: "Subtle" },
                        { id: "glow", label: "Accent glow" },
                        { id: "gradient", label: "Gradient" },
                        { id: "beam", label: "Beam" },
                        { id: "none", label: "None" },
                      ]}
                    />
                  </InterfaceField>
                  <InterfaceField label="Entrance">
                    <SegPick
                      compact
                      cols="grid-cols-2"
                      value={config.appearance.entryAnimation ?? "slide-up"}
                      onChange={(v) =>
                        patch((p) => ({ ...p, appearance: { ...p.appearance, entryAnimation: v } }))
                      }
                      options={[
                        { id: "slide-up", label: "Slide up" },
                        { id: "fade", label: "Fade" },
                        { id: "scale", label: "Pop" },
                        { id: "blur-in", label: "Blur in" },
                      ]}
                    />
                  </InterfaceField>
                </div>
                <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                  <div className="min-w-0">
                    {(() => {
                      const maxWidth = config.appearance.cardMaxWidth ?? 0;
                      const isAutoWidth = maxWidth < 340;
                      return (
                        <SliderRow
                          compact
                          label="Max width"
                          value={isAutoWidth ? 340 : maxWidth}
                          min={340}
                          max={860}
                          step={20}
                          display={isAutoWidth ? undefined : `${maxWidth}`}
                          headerAction={
                            <button
                              type="button"
                              aria-pressed={isAutoWidth}
                              onClick={() =>
                                patch((p) => ({
                                  ...p,
                                  appearance: { ...p.appearance, cardMaxWidth: 0 },
                                }))
                              }
                              className={`rounded-full border px-1.5 py-0 text-[10px] font-medium transition cursor-pointer ${
                                isAutoWidth
                                  ? "border-white bg-white font-semibold text-black shadow-sm"
                                  : "border-white/[0.08] bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-zinc-200"
                              }`}
                            >
                              Auto
                            </button>
                          }
                          onChange={(v) =>
                            patch((p) => ({
                              ...p,
                              appearance: { ...p.appearance, cardMaxWidth: v },
                            }))
                          }
                        />
                      );
                    })()}
                  </div>
                  <div className="min-w-0">
                    <SliderRow
                      compact
                      label="Padding"
                      value={config.appearance.cardPadding ?? 26}
                      min={14}
                      max={44}
                      step={2}
                      display={`${config.appearance.cardPadding ?? 26}`}
                      onChange={(v) =>
                        patch((p) => ({ ...p, appearance: { ...p.appearance, cardPadding: v } }))
                      }
                    />
                  </div>
                </div>
              </div>
            </InterfaceSection>

            <InterfaceSection
              title="Separator lines"
              hint="Remove, resize or recolor the card divider lines."
            >
              {(() => {
                const separatorsOn = config.appearance.cardSeparators?.enabled ?? true;
                const lineOptions = SEPARATOR_LINES_BY_LAYOUT[config.appearance.layout] ?? [];
                const activeLineId = lineOptions.some((o) => o.id === selectedSeparator)
                  ? selectedSeparator
                  : lineOptions[0]?.id;
                const line = activeLineId
                  ? resolveSeparatorLine(config.appearance, activeLineId)
                  : null;
                const updateSeparators = (
                  updater: (
                    prev: NonNullable<ProfileConfig["appearance"]["cardSeparators"]>
                  ) => NonNullable<ProfileConfig["appearance"]["cardSeparators"]>
                ) =>
                  patch((p) => ({
                    ...p,
                    appearance: {
                      ...p.appearance,
                      cardSeparators: updater(p.appearance.cardSeparators ?? {}),
                    },
                  }));
                const updateActiveLine = (updates: Partial<SeparatorLineStyle>) => {
                  if (!activeLineId) return;
                  updateSeparators((prev) => ({
                    ...prev,
                    lines: {
                      ...(prev.lines ?? {}),
                      [activeLineId]: {
                        ...(prev.lines?.[activeLineId] ?? {}),
                        ...updates,
                      },
                    },
                  }));
                };
                return (
                  <InterfaceSubCard>
                    <div className="flex flex-col gap-3">
                      <ToggleRow
                        compact
                        label="Show separator lines"
                        checked={separatorsOn}
                        onChange={(v) => updateSeparators((prev) => ({ ...prev, enabled: v }))}
                      />
                      {lineOptions.length === 0 ? (
                        <p className="border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-zinc-500">
                          This layout has no separator lines to customize.
                        </p>
                      ) : !separatorsOn ? (
                        <p className="border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-zinc-500">
                          All separator lines are hidden. Turn them back on to customize each line.
                        </p>
                      ) : (
                        <div className="space-y-3 border-t border-white/[0.06] pt-3">
                          {lineOptions.length > 1 && (
                            <InterfaceField label="Line to edit">
                              <div className="grid grid-cols-2 gap-1.5">
                                {lineOptions.map((opt) => {
                                  const active = opt.id === activeLineId;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => setSelectedSeparator(opt.id)}
                                      className={`w-full min-w-0 px-2 py-2 rounded-lg text-[11px] font-medium leading-tight transition cursor-pointer ${
                                        active ? "bg-white text-black shadow-sm" : SOFT_BTN
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  );
                                })}
                              </div>
                            </InterfaceField>
                          )}
                          {line && activeLineId && (
                            <>
                              <ToggleRow
                                compact
                                label="Show this line"
                                checked={line.visible}
                                onChange={(v) => updateActiveLine({ visible: v })}
                              />
                              <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                                <div className="min-w-0">
                                  <SliderRow
                                    compact
                                    label="Thickness"
                                    value={line.thickness}
                                    min={1}
                                    max={12}
                                    step={1}
                                    display={`${line.thickness}px`}
                                    onChange={(v) => updateActiveLine({ thickness: v })}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <SliderRow
                                    compact
                                    label="Length"
                                    value={line.length}
                                    min={10}
                                    max={100}
                                    step={1}
                                    display={`${line.length}%`}
                                    onChange={(v) => updateActiveLine({ length: v })}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <SliderRow
                                    compact
                                    label="Opacity"
                                    value={line.opacity}
                                    min={0}
                                    max={100}
                                    step={1}
                                    display={`${line.opacity}%`}
                                    onChange={(v) => updateActiveLine({ opacity: v })}
                                  />
                                </div>
                                <div className="min-w-0 flex items-center">
                                  <ColorField
                                    compact
                                    label="Color"
                                    value={line.color}
                                    onChange={(v) => updateActiveLine({ color: v })}
                                  />
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </InterfaceSubCard>
                );
              })()}
            </InterfaceSection>
          </>
        )}

        {tab === "extras" && (
          <>
            <InterfaceSection
              title="Card buttons"
              hint="Share and handle actions shown on the card."
            >
              <InterfaceSubCard>
                <ShareButtonControls
                  variant="panel"
                  value={shareButtonValuesFromAppearance(config.appearance)}
                  onChange={(values) =>
                    patch((p) => ({
                      ...p,
                      appearance: applyShareButtonPatch(p.appearance, values),
                    }))
                  }
                >
                  <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-3">
                    {config.appearance.layout === "compact" && (
                      <p className="text-[11px] leading-snug text-zinc-500">
                        Compact layout hides the share button.
                      </p>
                    )}
                    <ToggleRow
                      compact
                      label="Copy @handle on click"
                      checked={config.appearance.showCopyHandle ?? true}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          appearance: { ...p.appearance, showCopyHandle: v },
                        }))
                      }
                    />
                  </div>
                </ShareButtonControls>
              </InterfaceSubCard>
            </InterfaceSection>

            <InterfaceSection
              title="Views & visibility"
              hint="View counter visibility and format."
            >
              <InterfaceSubCard>
                <ViewCounterControls
                  variant="panel"
                  value={viewCounterValuesFromProfile(config.profile)}
                  onChange={(values) =>
                    patch((p) => ({
                      ...p,
                      profile: applyViewCounterProfilePatch(p.profile, values),
                    }))
                  }
                  isOwner={showOwnerTracking}
                  ownerSummary={
                    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-400 break-words">
                      Base ({config.profile.baseViews ?? 236}) + Real IPs ({totalViews}) ={" "}
                      <span className="font-medium text-white">
                        {((config.profile.baseViews ?? 236) + totalViews).toLocaleString()}
                      </span>
                    </div>
                  }
                >
                  {!showOwnerTracking &&
                    config.profile.showViewCounter &&
                    (() => {
                      const vcStyle = config.profile.viewCounterStyle ?? "glass";
                      const vcNum = config.profile.viewCounterCompact
                        ? Intl.NumberFormat("en", {
                            notation: "compact",
                            maximumFractionDigits: 1,
                          }).format(totalViews)
                        : totalViews.toLocaleString();
                      const cls =
                        vcStyle === "solid"
                          ? "rounded-full bg-white text-black border border-transparent px-2.5 py-0.5 font-semibold"
                          : vcStyle === "minimal"
                            ? "border border-transparent px-1 py-0.5 text-zinc-400"
                            : vcStyle === "pill"
                              ? "rounded-full bg-white/[0.07] border border-white/15 px-2.5 py-0.5 text-white"
                              : "rounded-lg bg-white/[0.04] border border-white/[0.08] px-2.5 py-0.5 text-zinc-300";
                      return (
                        <div className="border-t border-white/[0.06] pt-3">
                          <span className="mb-1.5 block text-[11px] text-zinc-400">
                            Live preview
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 font-mono text-[11px] leading-4 whitespace-nowrap ${cls}`}
                          >
                            {(config.profile.viewCounterShowIcon ?? true) && (
                              <Eye className="w-3 h-3" />
                            )}
                            <span>{vcNum}</span>
                            {config.profile.viewCounterLabel?.trim() && (
                              <span className="opacity-70">
                                {config.profile.viewCounterLabel.trim()}
                              </span>
                            )}
                          </span>
                        </div>
                      );
                    })()}
                </ViewCounterControls>
              </InterfaceSubCard>
            </InterfaceSection>

            <InterfaceSection
              title="Interactive & audio"
              hint="Browser tab animation and music-reactive glow."
            >
              <InterfaceSubCard>
                <div className="flex flex-col gap-3">
                  <ToggleRow
                    compact
                    label="Animated browser tab title"
                    checked={config.appearance.animatedTabTitle ?? false}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, animatedTabTitle: v },
                      }))
                    }
                  />
                  <ToggleRow
                    compact
                    label="Audio-reactive card pulse"
                    checked={config.appearance.audioReactive ?? false}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        appearance: { ...p.appearance, audioReactive: v },
                      }))
                    }
                  />
                  {(config.appearance.audioReactive ?? false) && (
                    <div className="border-t border-white/[0.06] pt-3">
                      <SliderRow
                        compact
                        label="Pulse intensity"
                        value={Math.round((config.appearance.audioReactiveStrength ?? 1) * 100)}
                        min={20}
                        max={200}
                        step={10}
                        display={`${Math.round((config.appearance.audioReactiveStrength ?? 1) * 100)}%`}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, audioReactiveStrength: v / 100 },
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
              </InterfaceSubCard>
            </InterfaceSection>

            {isOwner && (
              <InterfaceSection
                title="Location, timezone & live clock"
                hint="Exact city timezone, 12h/24h clock, live seconds, date and chip style."
              >
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
                        if (tz) {
                          patch((p) => ({
                            ...p,
                            profile: { ...p.profile, timezone: tz, showClock: true },
                          }));
                          notify(`Timezone set to ${tz}`);
                        }
                      } catch {
                        notify("Could not auto-detect timezone", "err");
                      }
                    }}
                    className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/[0.10] cursor-pointer"
                  >
                    Auto-detect my timezone
                  </button>
                </div>

                <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                  <InterfaceField label="Location label">
                    <input
                      className="dl-input"
                      value={config.profile.location}
                      onChange={(e) =>
                        patch((p) => ({
                          ...p,
                          profile: { ...p.profile, location: e.target.value },
                        }))
                      }
                      placeholder="Madrid, España"
                    />
                  </InterfaceField>
                  <InterfaceField label="Quick timezone selector">
                    <StudioSelect
                      value={
                        TIMEZONE_PRESETS.some((tz) => tz.value === config.profile.timezone)
                          ? config.profile.timezone
                          : "__custom__"
                      }
                      onChange={(val) => {
                        if (val !== "__custom__") {
                          patch((p) => ({
                            ...p,
                            profile: { ...p.profile, timezone: val },
                          }));
                        }
                      }}
                      options={[
                        ...TIMEZONE_PRESETS,
                        ...(!TIMEZONE_PRESETS.some(
                          (tz) => tz.value === config.profile.timezone
                        )
                          ? [
                              {
                                value: "__custom__",
                                label: `Custom (${config.profile.timezone || "None"})`,
                              },
                            ]
                          : []),
                      ]}
                    />
                  </InterfaceField>
                  <InterfaceField label="Exact IANA timezone" className="@md:col-span-2">
                    <input
                      className="dl-input font-mono"
                      value={config.profile.timezone}
                      onChange={(e) =>
                        patch((p) => ({
                          ...p,
                          profile: { ...p.profile, timezone: e.target.value },
                        }))
                      }
                      placeholder="Europe/Madrid"
                    />
                  </InterfaceField>
                </div>

                <div className="grid grid-cols-1 @md:grid-cols-2 gap-3">
                  <InterfaceField label="Time format">
                    <SegPick<"24h" | "12h">
                      compact
                      cols="grid-cols-2"
                      value={config.profile.clockFormat ?? "24h"}
                      onChange={(cf) =>
                        patch((p) => ({
                          ...p,
                          profile: { ...p.profile, clockFormat: cf },
                        }))
                      }
                      options={[
                        { id: "24h", label: "24-hour (21:45)" },
                        { id: "12h", label: "12-hour (9:45 PM)" },
                      ]}
                    />
                  </InterfaceField>
                  <InterfaceField label="Location & clock chip style">
                    <SegPick<"glass" | "pill" | "minimal">
                      compact
                      cols="grid-cols-3"
                      value={config.profile.metaChipStyle ?? "glass"}
                      onChange={(cs) =>
                        patch((p) => ({
                          ...p,
                          profile: { ...p.profile, metaChipStyle: cs },
                        }))
                      }
                      options={[
                        { id: "glass", label: "Glass" },
                        { id: "pill", label: "Pill" },
                        { id: "minimal", label: "Minimal" },
                      ]}
                    />
                  </InterfaceField>
                </div>

                <div className="grid grid-cols-1 @md:grid-cols-3 gap-3 border-t border-white/[0.06] pt-3">
                  <ToggleRow
                    compact
                    label="Show live clock"
                    checked={config.profile.showClock ?? true}
                    onChange={(v) =>
                      patch((p) => ({ ...p, profile: { ...p.profile, showClock: v } }))
                    }
                  />
                  <ToggleRow
                    compact
                    label="Show live seconds"
                    checked={config.profile.clockShowSeconds ?? false}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        profile: { ...p.profile, clockShowSeconds: v },
                      }))
                    }
                  />
                  <ToggleRow
                    compact
                    label="Show current date"
                    checked={config.profile.clockShowDate ?? false}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        profile: { ...p.profile, clockShowDate: v },
                      }))
                    }
                  />
                </div>
              </InterfaceSection>
            )}

            {isOwner && (
              <InterfaceSection
                title="Profile tags"
                hint="Max 8"
                aside={`${config.profile.tags.length}/8`}
              >
                {config.profile.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {config.profile.tags.map((tag, i) => (
                      <span
                        key={`${tag}-${i}`}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-zinc-200"
                      >
                        {tag}
                        <button
                          type="button"
                          onClick={() =>
                            patch((p) => ({
                              ...p,
                              profile: {
                                ...p.profile,
                                tags: p.profile.tags.filter((_, idx) => idx !== i),
                              },
                            }))
                          }
                          className="text-zinc-400 hover:text-white cursor-pointer"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    className="dl-input flex-1 min-w-0"
                    value={tagDraft}
                    onChange={(e) => setTagDraft(e.target.value)}
                    placeholder="Add tag (e.g. TypeScript, Linux, Night Owl)"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && tagDraft.trim() && config.profile.tags.length < 8) {
                        e.preventDefault();
                        patch((p) => ({
                          ...p,
                          profile: {
                            ...p.profile,
                            tags: [...p.profile.tags, tagDraft.trim()],
                          },
                        }));
                        setTagDraft("");
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!tagDraft.trim() || config.profile.tags.length >= 8) return;
                      patch((p) => ({
                        ...p,
                        profile: {
                          ...p.profile,
                          tags: [...p.profile.tags, tagDraft.trim()],
                        },
                      }));
                      setTagDraft("");
                    }}
                    className="shrink-0 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.10] border border-white/10 text-xs font-medium text-zinc-100 cursor-pointer transition"
                  >
                    Add
                  </button>
                </div>
              </InterfaceSection>
            )}
          </>
        )}

        {tab === "discord" && (
          <>
            {!discordVerified ? (
              <InterfaceSection title="Discord not linked">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/[0.08] bg-white/[0.04]">
                    <Radio className="w-4 h-4 text-zinc-300" />
                  </div>
                  <p className="min-w-0 text-xs leading-relaxed text-zinc-400">
                    Connect Discord in Settings so DEATHLOG can sync your live presence, avatar
                    and decoration.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onConnectDiscord}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] px-3 py-2 text-xs font-medium text-zinc-100 transition hover:bg-white/[0.10] cursor-pointer"
                >
                  Open Discord Settings
                </button>
              </InterfaceSection>
            ) : (
              <>
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full overflow-hidden border border-white/[0.12] bg-[#17171C] flex items-center justify-center shrink-0">
                      {discordAvatarUrl ? (
                        <img
                          src={discordAvatarUrl}
                          alt={discordHandle ? `@${discordHandle}` : "Discord avatar"}
                          className="w-full h-full object-cover"
                        />
                      ) : discordHandle ? (
                        <span className="text-sm font-medium text-white">
                          {discordHandle.charAt(0).toUpperCase()}
                        </span>
                      ) : (
                        <Radio className="w-4 h-4 text-zinc-300" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[13px] font-medium text-white truncate">
                          {discordHandle ? `@${discordHandle}` : "Discord account"}
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                          Linked
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        Presence source for your profile
                      </p>
                    </div>
                  </div>
                  {discordInGuild === false && (
                    <div className="flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/[0.06] px-3 py-2 text-xs leading-relaxed text-amber-200/90">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>
                        Join the official DEATHLOG Discord server to sync live presence.
                      </span>
                    </div>
                  )}
                </div>

                <InterfaceSection
                  title="Discord presence"
                  hint="Live avatar, status and activity."
                >
                  <InterfaceSubCard>
                    <ToggleRow
                      compact
                      label="Show Discord on profile"
                      checked={config.discord.enabled}
                      onChange={(v) => updateDiscord({ enabled: v })}
                    />
                  </InterfaceSubCard>
                  {!config.discord.enabled && (
                    <p className="text-xs leading-relaxed text-zinc-500">
                      Turn on Show Discord on profile to configure avatar, status and live
                      activity.
                    </p>
                  )}
                </InterfaceSection>

                {config.discord.enabled && (
                  <>
                    <InterfaceSection title="Avatar" hint="Picture and decoration.">
                      <SegPick
                        compact
                        cols="grid-cols-2"
                        value={config.discord.useDiscordAvatar ? "discord" : "account"}
                        onChange={(v) =>
                          updateDiscord({ useDiscordAvatar: v === "discord" })
                        }
                        options={[
                          { id: "account", label: "Account avatar" },
                          { id: "discord", label: "Discord avatar" },
                        ]}
                      />
                      <p className="text-xs leading-relaxed text-zinc-500">
                        Discord avatar syncs live from your linked account.
                      </p>
                      {config.discord.useDiscordAvatar && (
                        <InterfaceSubCard>
                          <ToggleRow
                            compact
                            label="Show Discord avatar decoration"
                            checked={config.discord.showAvatarDecoration}
                            onChange={(v) => updateDiscord({ showAvatarDecoration: v })}
                          />
                        </InterfaceSubCard>
                      )}
                    </InterfaceSection>

                    <InterfaceSection title="Live status" hint="Presence dot on your profile.">
                      <InterfaceSubCard>
                        <ToggleRow
                          compact
                          label="Sync live status dot (Online / Idle / DND)"
                          checked={config.discord.syncStatusDot}
                          onChange={(v) => updateDiscord({ syncStatusDot: v })}
                        />
                      </InterfaceSubCard>
                    </InterfaceSection>

                    <InterfaceSection title="Live activity card" hint="Games, apps and Spotify.">
                      <InterfaceSubCard>
                        <ToggleRow
                          compact
                          label="Show live activity card"
                          checked={config.discord.showCard}
                          onChange={(v) => updateDiscord({ showCard: v })}
                        />
                      </InterfaceSubCard>

                      {config.discord.showCard && (
                        <div className="space-y-3">
                          <InterfaceSubCard>
                            <div className="flex flex-col gap-3">
                              <ToggleRow
                                compact
                                label="Show game / app activity (Rich Presence)"
                                checked={config.discord.showActivities}
                                onChange={(v) => updateDiscord({ showActivities: v })}
                              />
                              <ToggleRow
                                compact
                                label="Show Spotify now playing"
                                checked={config.discord.showSpotify}
                                onChange={(v) => updateDiscord({ showSpotify: v })}
                              />
                            </div>
                            {!config.discord.showActivities && !config.discord.showSpotify && (
                              <p className="border-t border-white/[0.06] pt-3 text-xs leading-relaxed text-zinc-500">
                                The live activity card is hidden until you enable game activity
                                or Spotify.
                              </p>
                            )}
                          </InterfaceSubCard>

                          {config.discord.showSpotify && (
                            <InterfaceSubCard>
                              <InterfaceField label="Spotify style">
                                <SegPick
                                  compact
                                  cols="grid-cols-2 @xs:grid-cols-4"
                                  value={config.discord.spotifyStyle}
                                  onChange={(v) => updateDiscord({ spotifyStyle: v })}
                                  options={[
                                    { id: "glass", label: "Glass" },
                                    { id: "banner", label: "Banner" },
                                    { id: "vinyl", label: "Vinyl" },
                                    { id: "minimal", label: "Minimal" },
                                  ]}
                                />
                              </InterfaceField>

                              <div className="grid grid-cols-1 @xs:grid-cols-[minmax(0,1fr)_auto] gap-3 items-end">
                                <InterfaceField label="Header text">
                                  <input
                                    className="dl-input w-full min-w-0"
                                    value={config.discord.spotifyLabel}
                                    maxLength={40}
                                    placeholder="Listening to Spotify"
                                    onChange={(e) =>
                                      updateDiscord({ spotifyLabel: e.target.value })
                                    }
                                  />
                                </InterfaceField>
                                <div className="flex items-center @xs:pb-1.5">
                                  <ColorField
                                    compact
                                    label="Accent color"
                                    value={config.discord.spotifyColor}
                                    onChange={(v) => updateDiscord({ spotifyColor: v })}
                                  />
                                </div>
                              </div>

                              <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-3">
                                <ToggleRow
                                  compact
                                  label="Show album cover art"
                                  checked={config.discord.spotifyShowCover}
                                  onChange={(v) => updateDiscord({ spotifyShowCover: v })}
                                />
                                <ToggleRow
                                  compact
                                  label="Show progress bar & time"
                                  checked={config.discord.spotifyShowProgress}
                                  onChange={(v) =>
                                    updateDiscord({ spotifyShowProgress: v })
                                  }
                                />
                                <ToggleRow
                                  compact
                                  label="Show animated equalizer"
                                  checked={config.discord.spotifyShowEqualizer}
                                  onChange={(v) =>
                                    updateDiscord({ spotifyShowEqualizer: v })
                                  }
                                />
                                <ToggleRow
                                  compact
                                  label="Click to open song in Spotify"
                                  checked={config.discord.spotifyClickable}
                                  onChange={(v) => updateDiscord({ spotifyClickable: v })}
                                />
                                <ToggleRow
                                  compact
                                  label="Match profile accent to album cover"
                                  checked={config.discord.spotifyColorSync}
                                  onChange={(v) => updateDiscord({ spotifyColorSync: v })}
                                />
                              </div>
                            </InterfaceSubCard>
                          )}
                        </div>
                      )}
                    </InterfaceSection>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
