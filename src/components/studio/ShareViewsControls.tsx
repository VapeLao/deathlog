"use client";

import React from "react";
import type { ProfileConfig } from "@/lib/types";
import {
  ColorField,
  SegPick,
  SliderRow,
  ToggleRow,
} from "@/components/studio/StudioControls";
import { StudioSelect } from "@/components/studio/StudioSelect";

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

export type ShareBgModeValue = "theme" | "glass" | "custom" | "none";
export type ShareBorderStyleValue = "subtle" | "glow" | "gradient" | "beam" | "none";
export type SharePositionValue =
  | "top-right"
  | "top-left"
  | "bottom-right"
  | "bottom-left";

export interface ShareButtonValues {
  show: boolean;
  bgMode: ShareBgModeValue;
  bgColor: string;
  /** 0..100 */
  bgOpacity: number;
  /** 0..40 */
  bgBlur: number;
  /** 0..36 */
  radius: number;
  borderStyle: ShareBorderStyleValue;
  /** 0..50 */
  borderOpacity: number;
  glow: boolean;
  border: boolean;
  position: SharePositionValue;
  /** 4..32 */
  offset: number;
  iconColor: string;
  /** 10..20 */
  iconSize: number;
}

export type ShareButtonPatch = Partial<ShareButtonValues>;

export type ViewCounterStyleValue = "themed" | "glass" | "pill" | "minimal" | "solid";
export type ViewCounterPositionValue = "footer" | "top-right" | "bottom-right";

export interface ViewCounterValues {
  show: boolean;
  style: ViewCounterStyleValue;
  showIcon: boolean;
  compact: boolean;
  label: string;
  position: ViewCounterPositionValue;
  iconColor?: string;
  textColor?: string;
  baseViews?: number;
  viewCountMode?: "per-ip" | "per-ip-daily";
}

export type ViewCounterPatch = Partial<ViewCounterValues>;

export type ViewCounterStylePatch = Partial<
  Pick<ViewCounterValues, "style" | "showIcon" | "compact" | "label" | "iconColor" | "textColor">
>;

export function shareButtonValuesFromAppearance(
  appearance: ProfileConfig["appearance"]
): ShareButtonValues {
  const a = appearance;
  return {
    show: a.showShareButton ?? false,
    bgMode:
      a.shareButtonBgMode ?? (a.shareButtonBackground === false ? "none" : "glass"),
    bgColor: a.shareButtonBgColor ?? a.cardColor,
    bgOpacity: a.shareButtonBgOpacity ?? Math.round(a.glassOpacity * 100),
    bgBlur: a.shareButtonBgBlur ?? a.glassBlur,
    radius: a.shareButtonRadius ?? a.borderRadius,
    borderStyle:
      a.shareButtonBorderStyle ??
      (a.shareButtonBorder === false ? "none" : (a.borderStyle ?? "subtle")),
    borderOpacity: clamp(
      a.shareButtonBorderOpacity ?? Math.round(a.borderOpacity * 100),
      0,
      50
    ),
    glow: a.shareButtonGlow ?? a.cardGlow,
    border: a.shareButtonBorder ?? true,
    position: a.shareButtonPosition ?? "top-right",
    offset: a.shareButtonOffset ?? 12,
    iconColor: a.shareButtonIconColor ?? "#E4E4E7",
    iconSize: a.shareButtonIconSize ?? 12,
  };
}

export function applyShareButtonPatch(
  appearance: ProfileConfig["appearance"],
  patch: ShareButtonPatch
): ProfileConfig["appearance"] {
  const next = { ...appearance };
  if (patch.show !== undefined) next.showShareButton = patch.show;
  if (patch.bgMode !== undefined) {
    next.shareButtonBgMode = patch.bgMode;
    next.shareButtonBackground = patch.bgMode !== "none";
  }
  if (patch.bgColor !== undefined) next.shareButtonBgColor = patch.bgColor;
  if (patch.bgOpacity !== undefined) {
    next.shareButtonBgOpacity = clamp(Math.round(patch.bgOpacity), 0, 100);
  }
  if (patch.bgBlur !== undefined) {
    next.shareButtonBgBlur = clamp(Math.round(patch.bgBlur), 0, 40);
  }
  if (patch.radius !== undefined) {
    next.shareButtonRadius = clamp(Math.round(patch.radius), 0, 36);
  }
  if (patch.borderStyle !== undefined) {
    next.shareButtonBorderStyle = patch.borderStyle;
  }
  if (patch.borderOpacity !== undefined) {
    next.shareButtonBorderOpacity = clamp(Math.round(patch.borderOpacity), 0, 50);
  }
  if (patch.glow !== undefined) next.shareButtonGlow = patch.glow;
  if (patch.border !== undefined) next.shareButtonBorder = patch.border;
  if (patch.position !== undefined) next.shareButtonPosition = patch.position;
  if (patch.offset !== undefined) {
    next.shareButtonOffset = clamp(Math.round(patch.offset), 4, 32);
  }
  if (patch.iconColor !== undefined) next.shareButtonIconColor = patch.iconColor;
  if (patch.iconSize !== undefined) {
    next.shareButtonIconSize = clamp(Math.round(patch.iconSize), 10, 20);
  }
  return next;
}

export function viewCounterValuesFromProfile(
  profile: ProfileConfig["profile"]
): ViewCounterValues {
  return {
    show: profile.showViewCounter,
    style: profile.viewCounterStyle ?? "glass",
    showIcon: profile.viewCounterShowIcon ?? true,
    compact: profile.viewCounterCompact ?? false,
    label: profile.viewCounterLabel ?? "",
    position: profile.viewCounterPosition ?? "footer",
    iconColor: profile.viewCounterIconColor ?? "",
    textColor: profile.viewCounterTextColor ?? "",
    baseViews: profile.baseViews,
    viewCountMode: profile.viewCountMode ?? "per-ip",
  };
}

export function applyViewCounterProfilePatch(
  profile: ProfileConfig["profile"],
  patch: ViewCounterPatch
): ProfileConfig["profile"] {
  const next = { ...profile };
  if (patch.show !== undefined) next.showViewCounter = patch.show;
  if (patch.style !== undefined) next.viewCounterStyle = patch.style;
  if (patch.showIcon !== undefined) next.viewCounterShowIcon = patch.showIcon;
  if (patch.compact !== undefined) next.viewCounterCompact = patch.compact;
  if (patch.label !== undefined) next.viewCounterLabel = patch.label.slice(0, 24);
  if (patch.position !== undefined) next.viewCounterPosition = patch.position;
  if (patch.iconColor !== undefined) next.viewCounterIconColor = patch.iconColor;
  if (patch.textColor !== undefined) next.viewCounterTextColor = patch.textColor;
  if (patch.baseViews !== undefined) {
    next.baseViews = clamp(Math.round(patch.baseViews), 0, 10_000_000);
  }
  if (patch.viewCountMode !== undefined) next.viewCountMode = patch.viewCountMode;
  return next;
}

const SHARE_BG_HINTS: Record<ShareBgModeValue, string> = {
  theme:
    "Copies the card container exactly: background, blur, border style, glow and corner radius.",
  custom:
    "Starts from the card container surface. Adjust each part independently.",
  glass: "Compact dark glass pill with a subtle edge.",
  none: "Transparent icon only.",
};

const SHARE_BG_OPTIONS: { id: ShareBgModeValue; label: string }[] = [
  { id: "theme", label: "Theme" },
  { id: "glass", label: "Glass" },
  { id: "custom", label: "Custom" },
  { id: "none", label: "None" },
];

const SHARE_BORDER_OPTIONS: { id: ShareBorderStyleValue; label: string }[] = [
  { id: "subtle", label: "Subtle" },
  { id: "glow", label: "Accent glow" },
  { id: "gradient", label: "Gradient" },
  { id: "beam", label: "Beam" },
  { id: "none", label: "None" },
];

const SHARE_POSITION_OPTIONS: { id: SharePositionValue; label: string }[] = [
  { id: "top-right", label: "Top right" },
  { id: "top-left", label: "Top left" },
  { id: "bottom-right", label: "Bottom right" },
  { id: "bottom-left", label: "Bottom left" },
];

const VIEW_STYLE_OPTIONS: { id: ViewCounterStyleValue; label: string }[] = [
  { id: "themed", label: "Themed" },
  { id: "glass", label: "Glass" },
  { id: "pill", label: "Pill" },
  { id: "minimal", label: "Minimal" },
  { id: "solid", label: "Solid" },
];

const VIEW_POSITION_OPTIONS: { id: ViewCounterPositionValue; label: string }[] = [
  { id: "footer", label: "Footer" },
  { id: "top-right", label: "Top right" },
  { id: "bottom-right", label: "Bottom right" },
];

type ControlsVariant = "panel" | "inspector";

function inputClass(variant: ControlsVariant, extra = "") {
  return variant === "panel"
    ? `dl-input text-xs ${extra}`
    : `mt-1 w-full rounded-lg dl-glass-btn p-2 text-[11px] text-white outline-none placeholder:text-zinc-500 focus:ring-1 focus:ring-white/60 ${extra}`;
}

export function ShareButtonControls({
  value,
  onChange,
  showToggle = true,
  showPosition = true,
  variant = "inspector",
  toggleLabel = "Show share profile button",
  compactHint,
  children,
}: {
  value: ShareButtonValues;
  onChange: (patch: ShareButtonPatch) => void;
  showToggle?: boolean;
  showPosition?: boolean;
  variant?: ControlsVariant;
  toggleLabel?: string;
  compactHint?: string;
  children?: React.ReactNode;
}) {
  const selectBgMode = (mode: ShareBgModeValue) => {
    if (mode === "custom") {
      // Snapshot the effective card surface so Custom starts as an exact copy
      // and stays independent once the card changes.
      onChange({
        bgMode: mode,
        bgColor: value.bgColor,
        bgOpacity: value.bgOpacity,
        bgBlur: value.bgBlur,
        radius: value.radius,
        borderStyle: value.borderStyle,
        borderOpacity: value.borderOpacity,
        glow: value.glow,
      });
      return;
    }
    onChange({ bgMode: mode });
  };

  if (variant === "inspector") {
    return (
      <>
        <section className="dl-card" data-sidebar-group data-sidebar-category="info">
          <h3 className="dl-card-title">Share Button</h3>
          <div className="space-y-3">
            {showToggle && (
              <ToggleRow
                compact
                label={toggleLabel}
                checked={value.show}
                onChange={(v) => onChange({ show: v })}
              />
            )}
            <ColorField
              compact
              label="Icon color"
              value={value.iconColor}
              onChange={(v) => onChange({ iconColor: v })}
            />
            <SliderRow
              compact
              label="Icon size"
              value={value.iconSize}
              min={10}
              max={20}
              step={1}
              display={`${value.iconSize}px`}
              onChange={(v) => onChange({ iconSize: v })}
            />
          </div>
        </section>

        <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
          <h3 className="dl-card-title">Surface &amp; Border</h3>
          <div className="space-y-3">
            <div className="dl-field">
              <span className="dl-field-label">Background</span>
              <div className="dl-choice-grid" role="group" aria-label="Share button background">
                {SHARE_BG_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={value.bgMode === opt.id}
                    onClick={() => selectBgMode(opt.id)}
                    className="dl-choice"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-snug text-zinc-500">
                {compactHint ?? SHARE_BG_HINTS[value.bgMode]}
              </p>
            </div>

            {value.bgMode === "glass" && (
              <ToggleRow
                compact
                label="Show border"
                checked={value.border}
                onChange={(v) => onChange({ border: v })}
              />
            )}

            {value.bgMode === "custom" && (
              <div className="dl-well">
                <ColorField
                  compact
                  label="Background color"
                  value={value.bgColor}
                  onChange={(v) => onChange({ bgColor: v })}
                />
                <SliderRow
                  compact
                  label="Opacity"
                  value={value.bgOpacity}
                  min={0}
                  max={100}
                  step={1}
                  display={`${value.bgOpacity}%`}
                  onChange={(v) => onChange({ bgOpacity: v })}
                />
                <SliderRow
                  compact
                  label="Backdrop blur"
                  value={value.bgBlur}
                  min={0}
                  max={40}
                  step={1}
                  display={`${value.bgBlur}px`}
                  onChange={(v) => onChange({ bgBlur: v })}
                />
                <SliderRow
                  compact
                  label="Corner radius"
                  value={value.radius}
                  min={0}
                  max={36}
                  step={1}
                  display={`${value.radius}px`}
                  onChange={(v) => onChange({ radius: v })}
                />
                <div className="dl-field">
                  <span className="dl-field-label">Border style</span>
                  <div className="dl-choice-grid" role="group" aria-label="Border style">
                    {SHARE_BORDER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={value.borderStyle === opt.id}
                        data-span={opt.id === "none" ? "2" : undefined}
                        onClick={() => onChange({ borderStyle: opt.id })}
                        className="dl-choice"
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
                {value.borderStyle === "subtle" && (
                  <SliderRow
                    compact
                    label="Border opacity"
                    value={value.borderOpacity}
                    min={0}
                    max={50}
                    step={1}
                    display={`${value.borderOpacity}%`}
                    onChange={(v) => onChange({ borderOpacity: v })}
                  />
                )}
                <ToggleRow
                  compact
                  label="Ambient glow"
                  checked={value.glow}
                  onChange={(v) => onChange({ glow: v })}
                />
              </div>
            )}
          </div>
        </section>

        {showPosition && (
          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
            <h3 className="dl-card-title">Position</h3>
            <div className="space-y-3">
              <div className="dl-field">
                <span className="dl-field-label">Corner</span>
                <div className="dl-choice-grid" role="group" aria-label="Share button position">
                  {SHARE_POSITION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={value.position === opt.id}
                      onClick={() => onChange({ position: opt.id })}
                      className="dl-choice"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <SliderRow
                compact
                label="Edge distance"
                value={value.offset}
                min={4}
                max={32}
                step={1}
                display={`${value.offset}px`}
                onChange={(v) => onChange({ offset: v })}
              />
            </div>
          </section>
        )}
        {children}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {showToggle && (
        <ToggleRow
          compact
          label={toggleLabel}
          checked={value.show}
          onChange={(v) => onChange({ show: v })}
        />
      )}
      <div
        className={`flex flex-col gap-3 ${
          showToggle ? "border-t border-white/[0.06] pt-3" : ""
        }`}
      >
        <div className="space-y-1.5">
          <span className="block text-[11px] text-zinc-400">Background</span>
          <SegPick
            compact
            cols="grid-cols-2"
            value={value.bgMode}
            onChange={selectBgMode}
            options={SHARE_BG_OPTIONS}
          />
          <p className="text-[11px] leading-snug text-zinc-500">
            {compactHint ?? SHARE_BG_HINTS[value.bgMode]}
          </p>
        </div>

        {value.bgMode === "custom" && (
          <div className="flex flex-col gap-3">
            <ColorField
              compact
              label="Background color"
              value={value.bgColor}
              onChange={(v) => onChange({ bgColor: v })}
            />
            <div className="grid grid-cols-2 gap-3">
              <SliderRow
                compact
                label="Opacity"
                value={value.bgOpacity}
                min={0}
                max={100}
                step={1}
                display={`${value.bgOpacity}%`}
                onChange={(v) => onChange({ bgOpacity: v })}
              />
              <SliderRow
                compact
                label="Backdrop blur"
                value={value.bgBlur}
                min={0}
                max={40}
                step={1}
                display={`${value.bgBlur}px`}
                onChange={(v) => onChange({ bgBlur: v })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SliderRow
                compact
                label="Corner radius"
                value={value.radius}
                min={0}
                max={36}
                step={1}
                display={`${value.radius}px`}
                onChange={(v) => onChange({ radius: v })}
              />
              {value.borderStyle === "subtle" ? (
                <SliderRow
                  compact
                  label="Border opacity"
                  value={value.borderOpacity}
                  min={0}
                  max={50}
                  step={1}
                  display={`${value.borderOpacity}%`}
                  onChange={(v) => onChange({ borderOpacity: v })}
                />
              ) : (
                <div />
              )}
            </div>
            <div className="space-y-1.5">
              <span className="block text-[11px] text-zinc-400">Border style</span>
              <SegPick
                compact
                cols="grid-cols-2"
                value={value.borderStyle}
                onChange={(v) => onChange({ borderStyle: v })}
                options={SHARE_BORDER_OPTIONS}
              />
            </div>
            <ToggleRow
              compact
              label="Ambient glow"
              checked={value.glow}
              onChange={(v) => onChange({ glow: v })}
            />
          </div>
        )}

        {value.bgMode === "glass" && (
          <ToggleRow
            compact
            label="Show border"
            checked={value.border}
            onChange={(v) => onChange({ border: v })}
          />
        )}

        {showPosition && (
          <div className="space-y-2">
            <div className="space-y-1.5">
              <span className="block text-[11px] text-zinc-400">Position</span>
              <SegPick
                compact
                cols="grid-cols-2"
                value={value.position}
                onChange={(v) => onChange({ position: v })}
                options={SHARE_POSITION_OPTIONS}
              />
            </div>
            <SliderRow
              compact
              label="Edge distance"
              value={value.offset}
              min={4}
              max={32}
              step={1}
              display={`${value.offset}px`}
              onChange={(v) => onChange({ offset: v })}
            />
          </div>
        )}

        <div className="grid grid-cols-1 @xs:grid-cols-2 gap-3 items-center">
          <ColorField
            compact
            label="Icon color"
            value={value.iconColor}
            onChange={(v) => onChange({ iconColor: v })}
          />
          <SliderRow
            compact
            label="Icon size"
            value={value.iconSize}
            min={10}
            max={20}
            step={1}
            display={`${value.iconSize}px`}
            onChange={(v) => onChange({ iconSize: v })}
          />
        </div>
        {children}
      </div>
    </div>
  );
}

export function ViewCounterControls({
  value,
  onChange,
  showToggle = true,
  showPosition = true,
  isOwner = false,
  variant = "inspector",
  toggleLabel = "Show public view counter",
  ownerSummary,
  children,
}: {
  value: ViewCounterValues;
  onChange: (patch: ViewCounterPatch) => void;
  showToggle?: boolean;
  showPosition?: boolean;
  isOwner?: boolean;
  variant?: ControlsVariant;
  toggleLabel?: string;
  ownerSummary?: React.ReactNode;
  children?: React.ReactNode;
}) {
  if (variant === "inspector") {
    return (
      <>
        <section className="dl-card" data-sidebar-group data-sidebar-category="info">
          <h3 className="dl-card-title">Display</h3>
          <div className="space-y-3">
            {showToggle && (
              <ToggleRow
                compact
                label={toggleLabel}
                checked={value.show}
                onChange={(v) => onChange({ show: v })}
              />
            )}
            <label className="dl-field">
              <span className="dl-field-label">Custom label</span>
              <input
                maxLength={24}
                value={value.label}
                onChange={(e) => onChange({ label: e.target.value })}
                placeholder="views (or leave empty)"
                className="dl-glass-btn w-full text-white outline-none placeholder:text-zinc-500"
              />
            </label>
            <ToggleRow
              compact
              label="Show eye icon"
              checked={value.showIcon}
              onChange={(v) => onChange({ showIcon: v })}
            />
            <ToggleRow
              compact
              label="Compact format (1.2K)"
              checked={value.compact}
              onChange={(v) => onChange({ compact: v })}
            />
          </div>
        </section>

        <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
          <h3 className="dl-card-title">Style &amp; Layout</h3>
          <div className="space-y-3">
            <div className="dl-field">
              <span className="dl-field-label">Button style</span>
              <div className="dl-choice-grid" data-cols="3" role="group" aria-label="View counter style">
                {VIEW_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={value.style === opt.id}
                    onClick={() => onChange({ style: opt.id })}
                    className="dl-choice"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <ColorField
              compact
              label="Icon color"
              value={value.iconColor || "#FFFFFF"}
              onChange={(v) => onChange({ iconColor: v })}
            />
            <ColorField
              compact
              label="Text color"
              value={value.textColor || "#FFFFFF"}
              onChange={(v) => onChange({ textColor: v })}
            />

            {showPosition && (
              <div className="dl-field">
                <span className="dl-field-label">Position</span>
                <div className="dl-choice-grid" data-cols="3" role="group" aria-label="View counter position">
                  {VIEW_POSITION_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={value.position === opt.id}
                      onClick={() => onChange({ position: opt.id })}
                      className="dl-choice"
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {isOwner && (
          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
            <h3 className="dl-card-title">Owner Tracking</h3>
            <div className="space-y-3">
              {ownerSummary}
              <label className="dl-field">
                <span className="dl-field-label">Base views</span>
                <input
                  type="number"
                  min={0}
                  max={10000000}
                  value={value.baseViews ?? 0}
                  onChange={(e) =>
                    onChange({ baseViews: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="dl-glass-btn w-full font-mono text-white outline-none"
                />
              </label>
              <div className="dl-field">
                <span className="dl-field-label">IP counting rule</span>
                <StudioSelect
                  value={value.viewCountMode ?? "per-ip"}
                  onChange={(val) =>
                    onChange({ viewCountMode: val as "per-ip" | "per-ip-daily" })
                  }
                  className="dl-select-trigger"
                  options={[
                    { value: "per-ip", label: "1 view per unique IP (all-time)" },
                    { value: "per-ip-daily", label: "1 view per IP per day" },
                  ]}
                />
              </div>
            </div>
          </section>
        )}
        {children}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {showToggle && (
        <ToggleRow
          compact
          label={toggleLabel}
          checked={value.show}
          onChange={(v) => onChange({ show: v })}
        />
      )}
      <div
        className={`flex flex-col gap-3 ${
          showToggle ? "border-t border-white/[0.06] pt-3" : ""
        }`}
      >
        {showPosition && (
          <div className="space-y-1.5">
            <span className="block text-[11px] text-zinc-400">Position</span>
            <SegPick
              compact
              cols="grid-cols-3"
              value={value.position}
              onChange={(v) => onChange({ position: v })}
              options={VIEW_POSITION_OPTIONS}
            />
          </div>
        )}

        <div className="space-y-1.5">
          <span className="block text-[11px] text-zinc-400">Button style</span>
          <SegPick
            compact
            cols="grid-cols-3"
            value={value.style}
            onChange={(v) => onChange({ style: v })}
            options={VIEW_STYLE_OPTIONS}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <ColorField
            compact
            label="Icon color"
            value={value.iconColor || "#FFFFFF"}
            onChange={(v) => onChange({ iconColor: v })}
          />
          <ColorField
            compact
            label="Text color"
            value={value.textColor || "#FFFFFF"}
            onChange={(v) => onChange({ textColor: v })}
          />
        </div>

        <label className="block text-[11px] text-zinc-400">
          Custom label
          <input
            maxLength={24}
            value={value.label}
            onChange={(e) => onChange({ label: e.target.value })}
            placeholder="views (or leave empty)"
            className={inputClass(variant)}
          />
        </label>

        <div className="flex flex-col gap-2 border-t border-white/[0.06] pt-3">
          <ToggleRow
            compact
            label="Show eye icon"
            checked={value.showIcon}
            onChange={(v) => onChange({ showIcon: v })}
          />
          <ToggleRow
            compact
            label="Compact format (1.2K)"
            checked={value.compact}
            onChange={(v) => onChange({ compact: v })}
          />
        </div>

        {isOwner && (
          <div className="flex flex-col gap-3 border-t border-white/[0.06] pt-3">
            <span className="block text-[11px] font-medium text-zinc-300">
              Owner tracking
            </span>
            {ownerSummary}
            <label className="block text-[11px] text-zinc-400">
              Base views (starting count)
              <input
                type="number"
                min={0}
                max={10000000}
                value={value.baseViews ?? 0}
                onChange={(e) =>
                  onChange({ baseViews: Math.max(0, Number(e.target.value) || 0) })
                }
                className={inputClass(variant, "font-mono")}
              />
            </label>
            <div>
              <span className="mb-1 block text-[11px] text-zinc-400">IP counting rule</span>
              <StudioSelect
                value={value.viewCountMode ?? "per-ip"}
                onChange={(val) =>
                  onChange({ viewCountMode: val as "per-ip" | "per-ip-daily" })
                }
                options={[
                  { value: "per-ip", label: "1 view per unique IP (all-time)" },
                  { value: "per-ip-daily", label: "1 view per IP per day" },
                ]}
              />
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
