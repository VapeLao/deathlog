"use client";

import React, { useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import type { ContainerStyle, MediaAsset, ProfileConfig } from "@/lib/types";
import { getProfileFont, type ProfileFontId } from "@/lib/fonts";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";
import { FontPicker } from "@/components/studio/FontPicker";
import { StudioSelect } from "@/components/studio/StudioSelect";
import { FileUploadSlot } from "@/components/admin/FileUploadSlot";
import { CARD_SURFACE_FX_OPTIONS, type CardSurfaceFxId } from "@/components/profile/CardSurfaceFx";

type Appearance = ProfileConfig["appearance"];

function Switch({
  checked,
  onChange,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => !disabled && onChange(!checked)}
      className={`inline-flex h-6 w-10 shrink-0 items-center rounded-full border p-[2px] transition-colors ${
        disabled ? "opacity-40 cursor-not-allowed" : "cursor-pointer"
      } ${checked ? "bg-white border-white" : "bg-white/[0.08] border-white/[0.12]"}`}
    >
      <span
        className={`block h-[18px] w-[18px] rounded-full transition-transform duration-200 ${
          checked ? "translate-x-4 bg-black" : "translate-x-0 bg-zinc-200"
        }`}
      />
    </button>
  );
}

function SwitchRow({
  title,
  desc,
  checked,
  onChange,
  disabled = false,
}: {
  title: string;
  desc?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`flex items-center justify-between gap-4 py-3 ${disabled ? "opacity-60" : ""}`}>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-white">{title}</div>
        {desc && <p className="text-[12px] text-zinc-500 mt-0.5">{desc}</p>}
      </div>
      <Switch checked={checked} onChange={onChange} label={title} disabled={disabled} />
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-400">{label}</span>
        <span className="font-mono text-[11px] text-white bg-white/[0.08] px-2 py-0.5 rounded-full">
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full ios-slider"
      />
    </div>
  );
}

function ColorTile({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
}) {
  const safe = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#FFFFFF";
  return (
    <div className="dl-studio-subcard rounded-xl p-2.5 flex items-center gap-3">
      <StudioColorPicker value={safe} onChange={onChange} compact title={label} />
      <div className="min-w-0 flex-1">
        <span className="block text-[11px] font-medium text-zinc-200 truncate">{label}</span>
        <span className="block font-mono text-[11px] text-zinc-400 uppercase">{safe}</span>
      </div>
    </div>
  );
}

/**
 * Shared editor for widget / music containers:
 * Glass & Fonts options + optional 3D Card, with a "match main card" switch
 * that hides color / transparency options (fonts stay available).
 */
export function ContainerStyleEditor({
  value,
  onChange,
  appearance,
  title = "Container Style",
  description = "Customize colors, glass, fonts and 3D motion for this container.",
  showPlayButtonColor = false,
  coverArtBg = false,
  onCoverArtBgChange,
  accentSource = "theme",
  onAccentSourceChange,
  showTilt = true,
  tiltLocked = false,
  tiltLockedReason = "Unavailable while Inline is selected.",
  apiBase,
  onUploaded,
  showMedia = true,
}: {
  value: ContainerStyle | undefined;
  onChange: (next: ContainerStyle) => void;
  appearance: Appearance;
  title?: string;
  description?: string;
  showPlayButtonColor?: boolean;
  coverArtBg?: boolean;
  onCoverArtBgChange?: (next: boolean) => void;
  accentSource?: "theme" | "cover";
  onAccentSourceChange?: (next: "theme" | "cover") => void;
  showTilt?: boolean;
  tiltLocked?: boolean;
  tiltLockedReason?: string;
  apiBase?: string;
  onUploaded?: (asset: MediaAsset) => void;
  showMedia?: boolean;
}) {
  const v: ContainerStyle = value ?? {};
  const [fontOpen, setFontOpen] = useState(false);
  const hasOwnStyle = value !== undefined && Object.keys(value).length > 0;
  const isMediaPatch = (patch: Partial<ContainerStyle>) =>
    patch.backgroundType !== undefined ||
    patch.mediaUrl !== undefined ||
    patch.mediaOpacity !== undefined ||
    patch.mediaBlur !== undefined ||
    patch.mediaDim !== undefined ||
    patch.surfaceFx !== undefined ||
    patch.surfaceFxOpacity !== undefined ||
    patch.surfaceFxSparkles !== undefined;
  const update = (patch: Partial<ContainerStyle>) => {
    // A widget without its own style mirrors the main card; adding only a background
    // media must not silently switch the rest of its look to custom defaults.
    const base: ContainerStyle =
      !hasOwnStyle && isMediaPatch(patch) ? { matchMain: true } : v;
    onChange({ ...base, ...patch });
  };
  const coverArtActive = Boolean(coverArtBg) || accentSource === "cover";
  // Cover Art and "Same as main card" are mutually exclusive: Cover Art supplies its own
  // backdrop, so matching the main card is ignored while Cover Art is on.
  const match = Boolean(v.matchMain) && !coverArtActive;
  const setMatchMain = (next: boolean) => {
    if (next) {
      onCoverArtBgChange?.(false);
      onAccentSourceChange?.("theme");
    }
    update({ matchMain: next });
  };
  const setCoverArt = (next: boolean) => {
    onCoverArtBgChange?.(next);
    onAccentSourceChange?.(next ? "cover" : "theme");
    if (next && v.matchMain) update({ matchMain: false });
  };

  const opacity = v.opacity ?? appearance.glassOpacity;
  const blur = v.blur ?? appearance.glassBlur;
  const borderOpacity = v.borderOpacity ?? appearance.borderOpacity;
  const radius = v.radius ?? (match ? appearance.borderRadius : Math.min(appearance.borderRadius, 28));
  const tiltOn = v.tilt ?? (match ? Boolean(appearance.hoverTilt) : false);
  const fontId = (v.fontFamily ?? appearance.fontFamily) as ProfileFontId;
  // Container media is per widget only, independent from appearance.cardSurface.
  const backgroundType = v.backgroundType ?? "solid";
  const mediaOpacity = v.mediaOpacity ?? 1;
  const mediaBlur = v.mediaBlur ?? 0;
  const mediaDim = v.mediaDim ?? 0.2;
  const surfaceFx: CardSurfaceFxId = v.surfaceFx ?? "none";
  const surfaceFxOpacity = v.surfaceFxOpacity ?? 0.45;
  const surfaceFxSparkles = Boolean(v.surfaceFxSparkles);

  const presets: { id: string; label: string; patch: Partial<ContainerStyle> }[] = [
    { id: "glass", label: "Glass", patch: { opacity: 0.62, blur: 22, borderOpacity: 0.11 } },
    { id: "transparent", label: "Transparent", patch: { opacity: 0, blur: 0, borderOpacity: 0.1 } },
    { id: "borderless", label: "Borderless", patch: { opacity: 0.55, blur: 18, borderOpacity: 0 } },
    { id: "solid", label: "Solid", patch: { opacity: 0.96, blur: 0, borderOpacity: 0.14 } },
  ];

  return (
    <div className="ios-card dl-music-card p-5 space-y-4">
      <div>
        <div className="text-sm font-semibold text-white">{title}</div>
        <div className="text-xs text-zinc-500 mt-0.5">{description}</div>
      </div>

      <div className="divide-y divide-white/[0.07]">
        {!coverArtActive && (
          <SwitchRow
            title="Same as main card"
            desc="Use the exact glass, colors and border of your main profile container."
            checked={match}
            onChange={setMatchMain}
          />
        )}

        {!match && (
          <div className="py-4 space-y-4">
            <div>
              <div className="text-[10.5px] font-mono uppercase tracking-[0.16em] text-zinc-500 mb-2">
                Surface Presets
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {presets.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => update(p.patch)}
                    className="dl-studio-subcard px-3 py-2 rounded-xl text-[11px] font-medium text-zinc-200 hover:text-white hover:border-white/25 transition cursor-pointer"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {!coverArtActive && (
                  <ColorTile
                    label="Background"
                    value={v.bgColor || appearance.cardColor}
                    onChange={(hex) => update({ bgColor: hex })}
                  />
                )}
                <ColorTile
                  label="Text"
                  value={v.textColor || appearance.textColor}
                  onChange={(hex) => update({ textColor: hex })}
                />
                <ColorTile
                  label="Accent"
                  value={v.accentColor || appearance.accentColor}
                  onChange={(hex) => update({ accentColor: hex })}
                />
                <ColorTile
                  label="Border"
                  value={v.borderColor || "#FFFFFF"}
                  onChange={(hex) => update({ borderColor: hex })}
                />
              </div>
              {coverArtActive && (
                <p className="text-[12px] text-zinc-500">
                  Background color is hidden while Cover Art is active — the player background and custom colors follow the track&apos;s cover art instead.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Slider
                label="Transparency"
                value={Math.round(opacity * 100)}
                min={0}
                max={100}
                step={1}
                display={opacity <= 0.01 ? "Clear" : `${Math.round(opacity * 100)}%`}
                onChange={(n) => update({ opacity: n / 100 })}
              />
              <Slider
                label="Blur"
                value={blur}
                min={0}
                max={40}
                step={1}
                display={`${blur}px`}
                onChange={(n) => update({ blur: n })}
              />
              <Slider
                label="Border Opacity"
                value={Math.round(borderOpacity * 100)}
                min={0}
                max={60}
                step={1}
                display={borderOpacity <= 0.005 ? "Off" : `${Math.round(borderOpacity * 100)}%`}
                onChange={(n) => update({ borderOpacity: n / 100 })}
              />
            </div>

          </div>
        )}

        {showMedia && !coverArtActive && (
          <div className="py-4 space-y-3">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-white">Container background</div>
              <p className="text-[12px] text-zinc-500 mt-0.5">
                Background image or video for this container only. Independent from the main card.
              </p>
            </div>
            <StudioSelect
              value={backgroundType}
              onChange={(next) =>
                update({ backgroundType: next as "solid" | "image" | "video" })
              }
              options={[
                { value: "solid", label: "Solid" },
                { value: "image", label: "Image" },
                { value: "video", label: "Video" },
              ]}
              className="dl-select-trigger"
            />
            {backgroundType !== "solid" && (
              <div className="dl-studio-subcard rounded-xl p-3 space-y-3">
                <FileUploadSlot
                  apiBase={apiBase}
                  compact
                  category="background"
                  label="Background media"
                  accept={
                    backgroundType === "video"
                      ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                      : "image/*"
                  }
                  value={v.mediaUrl ?? ""}
                  onUploaded={onUploaded}
                  onChange={(url, asset) =>
                    update({
                      mediaUrl: url,
                      backgroundType: asset?.mimeType.startsWith("video/")
                        ? "video"
                        : asset?.mimeType.startsWith("image/")
                          ? "image"
                          : backgroundType,
                    })
                  }
                />
                <Slider
                  label="Media Opacity"
                  value={Math.round(mediaOpacity * 100)}
                  min={0}
                  max={100}
                  step={1}
                  display={`${Math.round(mediaOpacity * 100)}%`}
                  onChange={(n) => update({ mediaOpacity: n / 100 })}
                />
                <Slider
                  label="Media Blur"
                  value={mediaBlur}
                  min={0}
                  max={24}
                  step={1}
                  display={`${mediaBlur}px`}
                  onChange={(n) => update({ mediaBlur: n })}
                />
                <Slider
                  label="Media Dimming"
                  value={Math.round(mediaDim * 100)}
                  min={0}
                  max={90}
                  step={1}
                  display={`${Math.round(mediaDim * 100)}%`}
                  onChange={(n) => update({ mediaDim: n / 100 })}
                />
              </div>
            )}
          </div>
        )}

        <div className="py-4 space-y-3">
          <div className="min-w-0">
            <div className="text-[13px] font-semibold text-white">Container effect</div>
            <p className="text-[12px] text-zinc-500 mt-0.5">
              Animated surface overlay rendered inside this container.
            </p>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {CARD_SURFACE_FX_OPTIONS.map((fx) => {
              const active = surfaceFx === fx.id;
              return (
                <button
                  key={fx.id}
                  type="button"
                  onClick={() => update({ surfaceFx: fx.id })}
                  className={`px-2 py-1.5 rounded-xl text-[11px] font-medium border transition cursor-pointer ${
                    active
                      ? "bg-white text-black border-white font-semibold"
                      : "dl-studio-subcard text-zinc-300 hover:text-white hover:border-white/25"
                  }`}
                >
                  {fx.label}
                </button>
              );
            })}
          </div>
          <SwitchRow
            title="Sparkles overlay"
            desc="Adds floating white sparkles inside the container."
            checked={surfaceFxSparkles}
            onChange={(next) => update({ surfaceFxSparkles: next })}
          />
          {(surfaceFx !== "none" || surfaceFxSparkles) && (
            <Slider
              label="Effect opacity"
              value={Math.round(surfaceFxOpacity * 100)}
              min={10}
              max={100}
              step={5}
              display={`${Math.round(surfaceFxOpacity * 100)}%`}
              onChange={(n) => update({ surfaceFxOpacity: n / 100 })}
            />
          )}
        </div>

        <SwitchRow
          title="Accent Glow"
          desc="Control the glow independently, including when matching the main card."
          checked={v.glowOverride ?? (match ? Boolean(appearance.cardGlow) : Boolean(v.glow))}
          onChange={(next) => update({ glowOverride: next })}
        />

        {/* Theme (cover art + play colors) + corner roundness — always available, even when matching the main card */}
        <div className="py-4 space-y-4">
          {showPlayButtonColor && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-white">Theme</div>
                  <p className="text-[12px] text-zinc-500 mt-0.5">
                    Cover art styling and play / pause button &amp; playback bar colors. Stays editable even with “Same as main card” on.
                  </p>
                </div>
                {!coverArtActive && (v.playButtonColor || v.progressBarColor) && (
                  <button
                    type="button"
                    onClick={() =>
                      update({ playButtonColor: undefined, progressBarColor: undefined })
                    }
                    className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium text-zinc-200 hover:text-white transition cursor-pointer shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                )}
              </div>

              {!match && (
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 divide-y divide-white/[0.06]">
                  <SwitchRow
                    title="Cover Art"
                    desc="Fill the music player with a blurred version of the track's cover art and match the play button and playback bar to its colors."
                    checked={coverArtActive}
                    onChange={setCoverArt}
                  />
                </div>
              )}

              {coverArtActive ? (
                <p className="text-[12px] text-zinc-500 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2.5">
                  Using the cover art accent — the play button and playback bar automatically match each track&apos;s cover, so custom Play Button and Playback Bar colors are hidden.
                </p>
              ) : (
                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-zinc-400">
                    Play Button &amp; Playback Bar Colors
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <ColorTile
                      label="Play Button"
                      value={v.playButtonColor || "#FFFFFF"}
                      onChange={(hex) => update({ playButtonColor: hex })}
                    />
                    <ColorTile
                      label="Playback Bar"
                      value={v.progressBarColor || "#FFFFFF"}
                      onChange={(hex) => update({ progressBarColor: hex })}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <div className="text-[13px] font-semibold text-white">Corner Roundness</div>
                </div>
                <p className="text-[12px] text-zinc-500 mt-0.5">
                  Adjust the container border radius. Stays editable even with “Same as main card” on.
                </p>
              </div>
              {v.radius !== undefined && (
                <button
                  type="button"
                  onClick={() => update({ radius: undefined })}
                  className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium text-zinc-200 hover:text-white transition cursor-pointer shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>
            <Slider
              label="Roundness"
              value={radius}
              min={0}
              max={40}
              step={1}
              display={`${radius}px`}
              onChange={(n) => update({ radius: n })}
            />
          </div>
        </div>

        {/* Fonts — always available, even when matching the main card */}
        <div className="py-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-white">Font</div>
              <p className="text-[12px] text-zinc-500 mt-0.5">
                {v.fontFamily ? getProfileFont(v.fontFamily).label : "Using main profile font"}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {v.fontFamily && (
                <button
                  type="button"
                  onClick={() => update({ fontFamily: undefined })}
                  className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium text-zinc-200 hover:text-white transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setFontOpen((o) => !o)}
                aria-expanded={fontOpen}
                className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-medium text-zinc-200 hover:text-white transition cursor-pointer"
              >
                <span>Choose font</span>
                <ChevronDown className={`w-3 h-3 transition-transform ${fontOpen ? "rotate-180" : ""}`} />
              </button>
            </div>
          </div>
          {fontOpen && (
            <FontPicker value={fontId} onChange={(next) => update({ fontFamily: next })} />
          )}
        </div>

        {/* 3D Card — Cursor & Motion (floating players only) */}
        {showTilt && (
          <div className="py-1">
            <SwitchRow
              title="3D Card"
              desc={
                tiltLocked
                  ? tiltLockedReason
                  : "The container leans toward your cursor in 3D (floating positions only)."
              }
              checked={tiltLocked ? false : tiltOn}
              disabled={tiltLocked}
              onChange={(next) => update({ tilt: next })}
            />
            {tiltOn && !tiltLocked && (
              <div className="pb-3 max-w-sm">
                <Slider
                  label="3D Card Strength"
                  value={v.tiltStrength ?? appearance.tiltStrength ?? 5}
                  min={1}
                  max={16}
                  step={1}
                  display={`${v.tiltStrength ?? appearance.tiltStrength ?? 5}`}
                  onChange={(n) => update({ tiltStrength: n })}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
