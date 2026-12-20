"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  CopyPlus,
  Eye,
  EyeOff,
  Group,
  Layers,
  Loader2,
  Lock,
  Monitor,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Save,
  Scaling,
  Share2,
  Smartphone,
  Trash2,
  Undo2,
  Ungroup,
  X,
} from "lucide-react";
import type {
  ContainerStyle,
  MediaAsset,
  CustomCanvasConfig,
  CustomCanvasItem,
  ProfileConfig,
  PresetGeometry,
} from "@/lib/types";
import {
  buildItemBoxStyle,
  canvasTransformStyle,
  buildUnifiedMusicPlaylists,
  CUSTOM_ANCHORS,
  CUSTOM_MUSIC_ANCHORS,
  CUSTOM_STAGE_H,
  CUSTOM_STAGE_W,
  hasConfiguredMusic,
  parseCanvasItemKey,
  resolveAnchorCoords,
  resolveCanvasLinkGroups,
  resolveCustomCanvas,
  resolveMusicAnchorCoords,
  resolveMusicAnchorStyle,
  selectBadgesForItem,
  selectLinksForItem,
} from "@/lib/custom-canvas";
import {
  OFFICIAL_BADGE_CATALOG,
  OFFICIAL_BADGE_IDS,
  type OfficialBadgeId,
} from "@/lib/badges";
import { CanvasItemPicker, type PickerItem } from "@/components/studio/CanvasItemPicker";
import {
  hexToRgbTriplet,
  materializeContainerStyle,
  resolveContainerStyle,
} from "@/lib/container-style";
import { buildSocialGlass, resolveSocialTextColor } from "@/lib/social-glass";
import { normalizeGlowColor } from "@/lib/glow-color";
import { mergeMobilePresetEntries, updateMobileStyleOverrides } from "@/lib/preset-presentation";
import { SEPARATOR_LINES_BY_LAYOUT, resolveSeparatorLine, type SeparatorLineId, type SeparatorLineStyle } from "@/lib/card-separators";
import { resolvePlatformCardButton } from "@/lib/platform-card-button";
import { getProfileFontCss, PROFILE_FONTS } from "@/lib/fonts";
import { ProfileFontLoader } from "@/components/studio/FontPicker";
import { BackgroundCanvas } from "@/components/profile/BackgroundCanvas";
import { alignCanvasRect, alignCanvasResize } from "@/lib/canvas-alignment";
import { ProfileExperience } from "@/components/profile/ProfileExperience";
import { CanvasInnerSurface } from "@/components/profile/CanvasInnerSurface";
import {
  CardSurfaceFx,
  CARD_SURFACE_FX_OPTIONS,
  type CardSurfaceFxId,
} from "@/components/profile/CardSurfaceFx";
import { CanvasCardBanner } from "@/components/profile/CanvasCardBanner";
import { CardAudioHalo } from "@/components/profile/CardAudioHalo";
import { SocialSurfaceBeam } from "@/components/profile/SocialSurfaceMedia";
import { LiveActivityStrip } from "@/components/profile/LiveActivityStrip";
import { useDiscordLive } from "@/lib/use-discord-live";
import { ProfileOverlayFx } from "@/components/profile/ProfileOverlayFx";
import { ProfileShaderLayer } from "@/components/profile/ProfileShaderLayer";
import { DEFAULT_PROFILE_CONFIG, THEME_PRESETS, designPresentationSchema, isSafeMediaUrl } from "@/lib/types";
import { resetCardDesign, switchCardDesign } from "@/lib/design-presentation";
import { MusicPlayerDock } from "@/components/profile/MusicPlayerDock";
import { DiscordServerCard } from "@/components/profile/DiscordServerCard";
import {
  CountdownWidget,
  LiveClockWidget,
  MilestoneWidget,
  NameMCCharacter,
  PlatformCardWidget,
  loadPlatformStats,
  QuoteNoteWidget,
  RobloxCharacter,
  VisualizerWidget,
  formatQuoteIconOffset,
  quoteIconOffsetFor,
  quoteIconSizeFor,
  QUOTE_ICON_MAX_OFFSET,
  QUOTE_ICON_MAX_SIZE,
  QUOTE_ICON_MIN_OFFSET,
  QUOTE_ICON_MIN_SIZE,
} from "@/components/profile/CustomProfileWidgets";
import { StyledContainer, useContainerTilt } from "@/components/profile/StyledContainer";
import { AnimatedBioText } from "@/components/profile/AnimatedBioText";
import { TypewriterText } from "@/components/profile/TypewriterText";
import {
  BadgeVectorIcon,
  SOCIAL_PLATFORMS,
  SocialPlatformIcon,
} from "@/components/icons/BrandIcons";
import { RobloxCardControls } from "@/components/studio/RobloxCardControls";
import { FileUploadSlot } from "@/components/admin/FileUploadSlot";
import { hidesNativeCursor, MouseEffectsLayer } from "@/components/profile/MouseEffectsLayer";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";
import { StudioSelect } from "@/components/studio/StudioSelect";
import {
  ShareButtonControls,
  ViewCounterControls,
  applyShareButtonPatch,
  applyViewCounterProfilePatch,
  shareButtonValuesFromAppearance,
  type ShareButtonPatch,
  type ViewCounterPatch,
} from "@/components/studio/ShareViewsControls";

interface Props {
  apiBase?: string;
  onUploaded?: (asset: MediaAsset) => void;
  config: ProfileConfig;
  patch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  totalViews: number;
  discordVerified?: boolean;
  discordAvatarUrl?: string;
  discordUsername?: string;
  discordInGuild?: boolean;
  onConnectDiscord?: () => void;
  notify?: (msg: string, kind?: "ok" | "err") => void;
  hasPremium?: boolean;
  /** Official badges owned by the member (unlocked), including ones hidden from /badges. */
  memberOfficialBadges?: OfficialBadgeId[];
  /** Official badges owned but hidden in /badges. */
  memberHiddenBadges?: OfficialBadgeId[];
  /** True while there are local changes not yet saved to the draft. */
  dirty?: boolean;
  /** True while the draft save request is in flight. */
  saving?: boolean;
  /** True when Settings → Auto save is enabled (hides the manual Save button). */
  autoSave?: boolean;
  /** Site owner / founder tracking: unlocks counter base views and IP counting rule. */
  isOwner?: boolean;
  /** Workspace owner mode: unlocks theme presets, manual status dot, location/tags extras. */
  canEditOwnerExtras?: boolean;
  /** Persists the current draft. */
  onSave?: () => void;
}

type SelectionId = "card" | "music" | string;

const VARIANT_STYLE_BASES = new Set(["name", "badges", "bio", "views", "links", "link"]);
const MAX_CANVAS_ITEMS = 60;

const BASE_VARIANT_LABELS: Record<string, string> = {
  name: "Display name",
  badges: "Badges",
  bio: "Bio",
  views: "Views",
  links: "Links",
  link: "Link",
};

function nextVariantId(existingKeys: string[]): string {
  const used = new Set<string>();
  for (const key of existingKeys) {
    const info = parseCanvasItemKey(key);
    if (info.variantId) used.add(info.variantId);
  }
  let n = 1;
  while (used.has(`v${n}`)) n += 1;
  return `v${n}`;
}

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function trackPointerFrame(pointerId: number, move: (event: PointerEvent) => void) {
  let pending: PointerEvent | undefined;
  let frame: number | undefined;
  const flush = () => {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
    const event = pending;
    pending = undefined;
    if (event) move(event);
  };
  return {
    enqueue(event: PointerEvent) {
      if (event.pointerId !== pointerId) return;
      pending = event;
      if (frame === undefined) frame = requestAnimationFrame(flush);
    },
    finish(commit: boolean) {
      if (!commit) pending = undefined;
      flush();
    },
  };
}

type LinkFlowSocial = { id: string };
type LinkFlowBox = { x: number; y: number; w?: number; h?: number; z?: number };
type LinkChipRect = { x: number; y: number; w: number; h: number };
type LinkChipSlot = LinkChipRect & { z: number };

function linkGroupRows(
  socials: LinkFlowSocial[],
  widths: Record<string, number>,
  tileSize: number,
  tileGap: number,
  boxW: number
): { id: string; w: number }[][] {
  const innerW = Math.max(tileSize, boxW - 16);
  const rows: { id: string; w: number }[][] = [];
  for (const s of socials) {
    const w = Math.max(tileSize, Math.ceil(widths[s.id] ?? tileSize));
    const cur = rows[rows.length - 1];
    const curW = cur ? cur.reduce((sum, it, i) => sum + it.w + (i ? tileGap : 0), 0) : 0;
    if (!cur || (cur.length > 0 && curW + tileGap + w > innerW + 0.5)) {
      rows.push([{ id: s.id, w }]);
    } else {
      cur.push({ id: s.id, w });
    }
  }
  return rows;
}

function linkGroupHeight(
  socials: LinkFlowSocial[],
  widths: Record<string, number>,
  tileSize: number,
  tileGap: number,
  boxW: number
): number {
  const rows = linkGroupRows(socials, widths, tileSize, tileGap, boxW).length;
  return rows === 0 ? 0 : rows * tileSize + (rows - 1) * tileGap + 12;
}

function buildLinkFlowSlots(
  groupBox: LinkFlowBox,
  socials: LinkFlowSocial[],
  widths: Record<string, number>,
  tileSize: number,
  tileGap: number,
  align: "left" | "center" | "right",
  cardW: number,
  cardH: number
): Record<string, LinkChipSlot> {
  const boxW = groupBox.w ?? 320;
  const innerW = Math.max(tileSize, boxW - 16);
  const slots: Record<string, LinkChipSlot> = {};
  linkGroupRows(socials, widths, tileSize, tileGap, boxW).forEach((row, rowIndex) => {
    const rowW = row.reduce((sum, it, i) => sum + it.w + (i ? tileGap : 0), 0);
    const free = innerW - rowW;
    let cursor =
      groupBox.x + 8 + (align === "center" ? Math.round(free / 2) : align === "right" ? Math.round(free) : 0);
    const y = clamp(groupBox.y + 6 + rowIndex * (tileSize + tileGap), -20, cardH - 20);
    for (const it of row) {
      slots[it.id] = {
        x: clamp(Math.round(cursor), -40, cardW - 24),
        y,
        w: it.w,
        h: tileSize,
        z: groupBox.z ?? 5,
      };
      cursor += it.w + tileGap;
    }
  });
  return slots;
}

function linkRectsOverlap(a: LinkChipRect, b: LinkChipRect, margin = 4): boolean {
  return (
    a.x < b.x + b.w + margin &&
    a.x + a.w + margin > b.x &&
    a.y < b.y + b.h + margin &&
    a.y + a.h + margin > b.y
  );
}

function findDetachedLinkPosition(
  groupBox: LinkFlowBox,
  groupHeight: number,
  obstacles: LinkFlowBox[],
  chipW: number,
  tileSize: number,
  tileGap: number,
  align: "left" | "center" | "right",
  cardW: number,
  cardH: number
): { x: number; y: number } {
  const boxW = groupBox.w ?? 320;
  const rawX =
    align === "center"
      ? groupBox.x + 8 + (boxW - 16 - chipW) / 2
      : align === "right"
        ? groupBox.x + boxW - 8 - chipW
        : groupBox.x + 8;
  const x = clamp(Math.round(rawX), -40, cardW - 24);
  const belowY = Math.round(groupBox.y + groupHeight + 8);
  const aboveY = Math.round(groupBox.y - tileSize - 8);
  const preferAbove = belowY + tileSize > cardH && aboveY >= 0;
  const step = tileSize + tileGap;
  let y = preferAbove ? aboveY : belowY;
  const collides = (candidateY: number) =>
    obstacles.some((it) =>
      linkRectsOverlap(
        { x, y: candidateY, w: chipW, h: tileSize },
        { x: it.x, y: it.y, w: Math.max(tileSize, it.w ?? tileSize), h: it.h ?? tileSize }
      )
    );
  for (let i = 0; i < 32 && collides(y); i++) {
    y += preferAbove ? -step : step;
  }
  return { x, y };
}

const PLATFORM_CARD_WIDGET_KEYS = [
  "github",
  "youtube",
  "twitch",
  "steam",
  "roblox",
  "valorant",
  "minecraft",
  "lastfm",
] as const;
type PlatformCardWidgetKey = (typeof PLATFORM_CARD_WIDGET_KEYS)[number];

function platformSecondaryStatLabel(key: PlatformCardWidgetKey): string {
  if (key === "roblox") return "Friends";
  if (key === "github") return "Repos";
  if (key === "youtube") return "Videos / 2nd stat";
  return "2nd stat";
}

const STUDIO_TIMEZONE_PRESETS: { value: string; label: string }[] = [
  { value: "Europe/Madrid", label: "Madrid / España (CET)" },
  { value: "Atlantic/Canary", label: "Islas Canarias (WET)" },
  { value: "America/Mexico_City", label: "Ciudad de México (CST)" },
  { value: "America/Tijuana", label: "Tijuana / Baja California (PST)" },
  { value: "America/Bogota", label: "Bogotá / Colombia (COT)" },
  { value: "America/Lima", label: "Lima / Perú (PET)" },
  { value: "America/Santiago", label: "Santiago / Chile (CLT)" },
  { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires / Argentina (ART)" },
  { value: "America/Caracas", label: "Caracas / Venezuela (VET)" },
  { value: "America/Guayaquil", label: "Quito / Ecuador (ECT)" },
  { value: "America/Santo_Domingo", label: "Santo Domingo (AST)" },
  { value: "America/New_York", label: "New York / Miami (EST)" },
  { value: "America/Chicago", label: "Chicago / Dallas (CST)" },
  { value: "America/Los_Angeles", label: "Los Angeles (PST)" },
  { value: "America/Sao_Paulo", label: "São Paulo / Brasil (BRT)" },
  { value: "Europe/London", label: "London / UK (GMT)" },
  { value: "Europe/Paris", label: "Paris / Berlin / Rome (CET)" },
  { value: "Asia/Tokyo", label: "Tokyo / Japan (JST)" },
  { value: "UTC", label: "UTC (Universal Time)" },
];

type SidebarTabId =
  | "all"
  | "info"
  | "appearance"
  | "surface"
  | "border"
  | "colors"
  | "layout"
  | "motion"
  | "extras"
  | "player";

const STANDARD_SIDEBAR_TABS: readonly (readonly [SidebarTabId, string])[] = [
  ["all", "All"],
  ["info", "Content"],
  ["appearance", "Style"],
  ["motion", "Effects"],
];

const CARD_SIDEBAR_TABS: readonly (readonly [SidebarTabId, string])[] = [
  ["surface", "Surface"],
  ["border", "Border"],
  ["colors", "Colors"],
  ["layout", "Layout"],
  ["motion", "Motion"],
  ["extras", "Extras"],
  ["player", "Player"],
];

const CARD_CATEGORY_SET = new Set<string>([
  "surface",
  "border",
  "colors",
  "layout",
  "extras",
  "player",
]);

function SidebarTabs({
  title,
  resetKey,
  onClose,
  children,
}: {
  title: string;
  resetKey: string;
  onClose?: () => void;
  children: React.ReactNode;
}) {
  const [tab, setTab] = useState<SidebarTabId>("all");
  const [available, setAvailable] = useState<SidebarTabId[]>([]);
  const [isCardMode, setIsCardMode] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useLayoutEffect(() => {
    setTab(resetKey === "card" ? "surface" : "all");
  }, [resetKey]);

  useLayoutEffect(() => {
    const root = contentRef.current;
    if (!root) return;
    const classify = (label: string): SidebarTabId => {
      const text = label.toLowerCase();
      if (/motion|animation|entrance|tilt|effect|cursor|shader|overlay|ambient|glow|shimmer|ring|pose/.test(text)) return "motion";
      if (/profile details|visible data|information|identity|handle|username|subtitle|bio|display name|followers|friends|joined|description|extras|tags|location|clock|discord|goal|countdown|quote|server/.test(text)) return "info";
      return "appearance";
    };
    const update = () => {
      const categories = new Set<string>();
      const taggedElements: Array<{ element: HTMLElement; category: string }> = [];
      const walk = (parent: Element) => {
        for (const child of Array.from(parent.children)) {
          if (!(child instanceof HTMLElement) || child.classList.contains("dl-inspector-heading")) continue;
          if (child.dataset.sidebarGroup !== undefined) {
            const category = child.dataset.sidebarCategory || classify(child.textContent ?? "");
            const hasControls =
              child.matches("button, input, select, textarea") ||
              Boolean(child.querySelector("button, input, select, textarea, [role='switch']"));
            const isAvailable = hasControls && !child.hidden && !child.closest("[hidden]");
            if (isAvailable) categories.add(category);
            taggedElements.push({ element: child, category });
            continue;
          }
          delete child.dataset.sidebarFiltered;
          walk(child);
        }
      };
      walk(root);

      const multiCardMode = Array.from(categories).some((c) => CARD_CATEGORY_SET.has(c));
      setIsCardMode((prev) => (prev === multiCardMode ? prev : multiCardMode));

      const order: SidebarTabId[] = multiCardMode
        ? ["surface", "border", "colors", "layout", "motion", "extras", "player"]
        : ["info", "appearance", "motion"];
      const next = order.filter((category) => categories.has(category));
      setAvailable((previous) => (previous.join(",") === next.join(",") ? previous : next));

      let activeTab = tab;
      if (multiCardMode) {
        if (activeTab === "all" || !categories.has(activeTab)) {
          activeTab = next[0] ?? "surface";
          if (activeTab !== tab) setTab(activeTab);
        }
      } else if (activeTab !== "all" && !categories.has(activeTab)) {
        activeTab = "all";
        setTab("all");
      }

      for (const { element, category } of taggedElements) {
        element.dataset.sidebarFiltered =
          activeTab !== "all" && category !== activeTab ? "true" : "false";
      }
    };
    update();
    const observer = new MutationObserver(update);
    observer.observe(root, { childList: true, subtree: true });
    return () => observer.disconnect();
  });

  const visibleTabs = isCardMode
    ? CARD_SIDEBAR_TABS.filter(([id]) => available.includes(id))
    : STANDARD_SIDEBAR_TABS.filter(([id]) => id === "all" || available.includes(id));

  const selectTab = (next: SidebarTabId) => {
    setTab(next);
    if (contentRef.current) contentRef.current.scrollTop = 0;
  };

  const handleTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const ids = visibleTabs.map(([id]) => id);
    const index = ids.indexOf(tab);
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % ids.length;
    else if (event.key === "ArrowLeft") nextIndex = (index - 1 + ids.length) % ids.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = ids.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const nextId = ids[nextIndex];
    selectTab(nextId);
    tabRefs.current[nextId]?.focus();
  };

  return (
    <>
      <header className="dl-inspector-header">
        <div className="dl-inspector-titlebar">
          <span className="dl-inspector-title">{title}</span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close inspector"
              title="Close"
              className="dl-inspector-close"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        {(isCardMode ? visibleTabs.length > 1 : visibleTabs.length > 2) && (
          <div
            role="tablist"
            aria-label="Settings sections"
            className="dl-inspector-tabs"
            data-multi-row={visibleTabs.length > 4 ? "true" : undefined}
            onKeyDown={handleTabKeyDown}
          >
            {visibleTabs.map(([id, label]) => (
              <button
                key={id}
                ref={(node) => { tabRefs.current[id] = node; }}
                type="button"
                role="tab"
                aria-selected={tab === id}
                tabIndex={tab === id ? 0 : -1}
                onClick={() => selectTab(id)}
                className="dl-inspector-tab"
              >
                {label}
              </button>
            ))}
          </div>
        )}
      </header>
      <div key={resetKey} ref={contentRef} className="dl-inspector-scroll">
        {children}
      </div>
    </>
  );
}

function WidgetToggle({
  label,
  checked,
  onChange,
  variant = "switch",
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  variant?: "switch" | "checkbox";
}) {
  if (variant === "checkbox") {
    return (
      <label className="dl-check-row flex min-h-8 cursor-pointer items-center gap-2 rounded-lg px-2 text-[11.5px] text-zinc-200 hover:bg-white/[0.05]">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="h-4 w-4 shrink-0 accent-white" />
        <span className="min-w-0 truncate">{label}</span>
      </label>
    );
  }
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className="dl-switch-row"
    >
      <span className="dl-switch-label">{label}</span>
      <span aria-hidden="true" className="dl-switch" data-on={checked ? "true" : undefined}>
        <span className="dl-switch-thumb" />
      </span>
    </button>
  );
}

function WidgetDesignSelect({
  label = "Design",
  value,
  options,
  onChange,
}: {
  label?: string;
  value: string;
  options: readonly { value: string; label: string }[];
  onChange: (next: string) => void;
}) {
  return (
    <div className="dl-field">
      <span className="dl-field-label">{label}</span>
      <StudioSelect
        value={value}
        onChange={onChange}
        options={options}
        className="dl-select-trigger"
      />
    </div>
  );
}

function MiniSlider({
  label,
  ariaLabel,
  value,
  min,
  max,
  step = 1,
  display,
  onChange,
  onReset,
}: {
  label: string;
  ariaLabel?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  display: string;
  onChange: (v: number) => void;
  onReset?: () => void;
}) {
  const pct = max > min ? Math.round(((clamp(value, min, max) - min) / (max - min)) * 100) : 0;
  return (
    <div className="dl-slider">
      <div className="dl-slider-head">
        <span className="dl-slider-label">{label}</span>
        <span className="dl-slider-meta">
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              aria-label={`Reset ${label}`}
              className="dl-slider-reset"
            >
              Reset
            </button>
          )}
          <span className="dl-slider-value">{display}</span>
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel ?? label}
        onChange={(e) => onChange(Number(e.target.value))}
        className="dl-slider-input"
        style={{ "--dl-slider-pct": `${pct}%` } as React.CSSProperties}
      />
    </div>
  );
}

function ColorRow({
  label,
  value,
  onChange,
  onReset,
  title,
}: {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  onReset?: () => void;
  title?: string;
}) {
  return (
    <div className="dl-color-row">
      <span>{label}</span>
      <span className="inline-flex items-center gap-2">
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            className="dl-slider-reset"
          >
            Reset
          </button>
        )}
        <StudioColorPicker
          value={value}
          onChange={onChange}
          title={title ?? `${label} color`}
          className="dl-color-chip"
        />
      </span>
    </div>
  );
}

const CARD_LOOK_PRESETS = [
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
] as const;

const CARD_BORDER_OPTIONS = [
  { id: "subtle", label: "Subtle" },
  { id: "glow", label: "Accent glow" },
  { id: "gradient", label: "Gradient" },
  { id: "beam", label: "Beam" },
  { id: "none", label: "None" },
] as const;

const CARD_ENTRANCE_OPTIONS = [
  { id: "slide-up", label: "Slide up" },
  { id: "fade", label: "Fade" },
  { id: "scale", label: "Pop" },
  { id: "blur-in", label: "Blur in" },
] as const;

/**
 * Appearance controls for the card in /Custom. Edits patch the shared appearance
 * so the named preset layout (or the custom canvas) stays intact while colors,
 * glass, type and geometry update live. Gated behind Premium in the studio UI.
 */
function PresetAppearanceControls({
  appearance,
  patch,
  context = "preset",
}: {
  appearance: ProfileConfig["appearance"];
  patch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  context?: "preset" | "custom";
}) {
  const patchAppearance = (partial: Partial<ProfileConfig["appearance"]>) =>
    patch((p) => ({ ...p, appearance: { ...p.appearance, ...partial } }));
  const surfaceDefaults: NonNullable<ProfileConfig["appearance"]["cardSurface"]> = {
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
  const surface = { ...surfaceDefaults, ...appearance.cardSurface };
  const updateSurface = (next: Partial<typeof surface>) =>
    patch((p) => ({
      ...p,
      appearance: {
        ...p.appearance,
        cardSurface: { ...surfaceDefaults, ...p.appearance.cardSurface, ...next },
      },
    }));
  const autoWidth =
    appearance.cardMaxWidth && appearance.cardMaxWidth >= 320 ? appearance.cardMaxWidth : null;
  const cardPadding = appearance.cardPadding ?? 26;

  return (
    <>
      <section className="dl-card" data-sidebar-group data-sidebar-category="surface">
        <h3 className="dl-card-title">Card surface</h3>
        <div className="space-y-3">
          {appearance.layout === "minimal" && context === "preset" && (
            <>
              <WidgetToggle
                label="Enable Classic surface"
                checked={Boolean(appearance.minimalSurfaceEnabled)}
                onChange={(v) => patchAppearance({ minimalSurfaceEnabled: v })}
              />
              {!appearance.minimalSurfaceEnabled && (
                <p className="text-[11px] leading-relaxed text-zinc-500">
                  Enable the surface to show its background and border. Glow can be used independently.
                </p>
              )}
            </>
          )}
          <div className="dl-material-grid" role="group" aria-label="Card look">
            {CARD_LOOK_PRESETS.map((preset) => {
              const active =
                Math.abs(appearance.glassOpacity - preset.apply.glassOpacity) < 0.04 &&
                appearance.glassBlur === preset.apply.glassBlur &&
                (appearance.borderStyle ?? "subtle") === preset.apply.borderStyle;
              const look = preset.label.toLowerCase();
              return (
                <button
                  key={preset.label}
                  type="button"
                  aria-pressed={active}
                  data-look={look}
                  onClick={() => patchAppearance(preset.apply)}
                  className="dl-material-option"
                >
                  <span className="dl-material-swatch" data-look={look} aria-hidden="true" />
                  <span className="truncate">{preset.label}</span>
                </button>
              );
            })}
          </div>
          <ColorRow
            label="Background color"
            value={appearance.cardColor}
            onChange={(cardColor) => patchAppearance({ cardColor })}
            title="Card background color"
          />
          <MiniSlider
            label="Opacity"
            value={Math.round(appearance.glassOpacity * 100)}
            min={0}
            max={100}
            display={`${Math.round(appearance.glassOpacity * 100)}%`}
            onChange={(v) => patchAppearance({ glassOpacity: v / 100 })}
          />
          <MiniSlider
            label="Blur"
            value={appearance.glassBlur}
            min={0}
            max={40}
            display={`${appearance.glassBlur}px`}
            onChange={(v) => patchAppearance({ glassBlur: v })}
          />
          <MiniSlider
            label="Corner radius"
            value={Math.min(36, appearance.borderRadius)}
            min={0}
            max={36}
            display={`${Math.min(36, appearance.borderRadius)}px`}
            onChange={(v) => patchAppearance({ borderRadius: Math.min(36, v) })}
          />
          <div className="dl-field">
            <span className="dl-field-label">Card effect</span>
            <div className="dl-choice-grid" role="group" aria-label="Card surface effect">
              {CARD_SURFACE_FX_OPTIONS.map((fx) => (
                <button
                  key={fx.id}
                  type="button"
                  aria-pressed={((surface.surfaceFx ?? "none") as CardSurfaceFxId) === fx.id}
                  data-span={fx.id === "none" ? "2" : undefined}
                  onClick={() => updateSurface({ surfaceFx: fx.id })}
                  className="dl-choice"
                >
                  {fx.label}
                </button>
              ))}
            </div>
          </div>
          <WidgetToggle
            label="Sparkles overlay"
            checked={Boolean(surface.surfaceFxSparkles)}
            onChange={(v) => updateSurface({ surfaceFxSparkles: v })}
          />
          {((surface.surfaceFx && surface.surfaceFx !== "none") || surface.surfaceFxSparkles) && (
            <MiniSlider
              label="Effect opacity"
              value={Math.round((surface.surfaceFxOpacity ?? 0.45) * 100)}
              min={10}
              max={100}
              step={5}
              display={`${Math.round((surface.surfaceFxOpacity ?? 0.45) * 100)}%`}
              onChange={(v) => updateSurface({ surfaceFxOpacity: v / 100 })}
            />
          )}
        </div>
      </section>

      <section className="dl-card" data-sidebar-group data-sidebar-category="border">
        <h3 className="dl-card-title">Border, glow &amp; shadow</h3>
        <div className="space-y-3">
          <div className="dl-field">
            <span className="dl-field-label">Border style</span>
            <div className="dl-choice-grid" role="group" aria-label="Border style">
              {CARD_BORDER_OPTIONS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={(appearance.borderStyle ?? "subtle") === b.id}
                  data-span={b.id === "none" ? "2" : undefined}
                  onClick={() => patchAppearance({ borderStyle: b.id })}
                  className="dl-choice"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
          {(appearance.borderStyle ?? "subtle") !== "none" && (
            <div className="dl-well">
              <MiniSlider
                label="Border opacity"
                value={Math.round(Math.min(0.5, appearance.borderOpacity) * 100)}
                min={0}
                max={50}
                display={`${Math.round(Math.min(0.5, appearance.borderOpacity) * 100)}%`}
                onChange={(v) => patchAppearance({ borderOpacity: Math.min(0.5, v / 100) })}
              />
              <MiniSlider
                label="Border width"
                value={surface.borderWidth}
                min={0}
                max={6}
                step={0.5}
                display={`${surface.borderWidth}px`}
                onChange={(v) => updateSurface({ borderWidth: v })}
              />
            </div>
          )}
          <WidgetToggle
            label="Card glow"
            checked={Boolean(appearance.cardGlow)}
            onChange={() =>
              patch((p) => {
                const nextGlow = !p.appearance.cardGlow;
                return {
                  ...p,
                  appearance: {
                    ...p.appearance,
                    cardGlow: nextGlow,
                    borderStyle:
                      !nextGlow && p.appearance.borderStyle === "glow"
                        ? "subtle"
                        : p.appearance.borderStyle,
                  },
                };
              })
            }
          />
          {(appearance.cardGlow || appearance.borderStyle === "glow" || appearance.borderStyle === "beam") && (
            <ColorRow
              label="Glow color"
              value={appearance.cardGlowColor || appearance.accentColor}
              onChange={(hex) => patchAppearance({ cardGlowColor: hex })}
              title="Card glow color"
            />
          )}
          <WidgetToggle
            label="Drop shadow"
            checked={!appearance.hideContainerShadows}
            onChange={(visible) => patchAppearance({ hideContainerShadows: !visible })}
          />
          {!appearance.hideContainerShadows && (
            <div className="dl-well">
              <ColorRow
                label="Shadow color"
                value={surface.shadowColor}
                onChange={(v) => updateSurface({ shadowColor: v })}
              />
              <MiniSlider
                label="Shadow blur"
                value={surface.shadowBlur}
                min={0}
                max={80}
                step={2}
                display={`${surface.shadowBlur}px`}
                onChange={(v) => updateSurface({ shadowBlur: v })}
              />
              <MiniSlider
                label="Shadow opacity"
                value={Math.round(surface.shadowOpacity * 100)}
                min={0}
                max={80}
                step={5}
                display={`${Math.round(surface.shadowOpacity * 100)}%`}
                onChange={(v) => updateSurface({ shadowOpacity: v / 100 })}
              />
            </div>
          )}
        </div>
      </section>

      {context === "preset" && (
        <section className="dl-card" data-sidebar-group data-sidebar-category="layout">
          <h3 className="dl-card-title">Layout &amp; size</h3>
          <div className="space-y-3">
            {appearance.layout !== "lyrics-card" && (
              <WidgetDesignSelect
                label="Content alignment"
                value={appearance.contentAlign ?? "auto"}
                options={[
                  { value: "auto", label: "Default" },
                  { value: "left", label: "Left" },
                  { value: "center", label: "Center" },
                  { value: "right", label: "Right" },
                ]}
                onChange={(value) =>
                  patchAppearance({
                    contentAlign: value as ProfileConfig["appearance"]["contentAlign"],
                  })
                }
              />
            )}
            <MiniSlider
              label="Card width"
              value={autoWidth ?? 560}
              min={320}
              max={900}
              step={10}
              display={autoWidth ? `${autoWidth}px` : "Auto"}
              onReset={() => patchAppearance({ cardMaxWidth: 0 })}
              onChange={(v) => patchAppearance({ cardMaxWidth: v })}
            />
            <MiniSlider
              label="Card padding"
              value={cardPadding}
              min={14}
              max={44}
              display={`${cardPadding}px`}
              onReset={() => patchAppearance({ cardPadding: 26 })}
              onChange={(v) => patchAppearance({ cardPadding: v })}
            />
          </div>
        </section>
      )}
    </>
  );
}

const CONTAINER_STYLE_PRESETS = [
  {
    id: "glass",
    label: "Glass",
    patch: { opacity: 0.58, blur: 20, borderStyle: "subtle", borderOpacity: 0.12, glow: true },
  },
  {
    id: "transparent",
    label: "Transparent",
    patch: { opacity: 0, blur: 0, borderStyle: "none", borderOpacity: 0, glow: false },
  },
  {
    id: "borderless",
    label: "Borderless",
    patch: { opacity: 0.42, blur: 18, borderStyle: "none", borderOpacity: 0, glow: false },
  },
  {
    id: "solid",
    label: "Solid",
    patch: { opacity: 0.96, blur: 0, borderStyle: "subtle", borderOpacity: 0.14, glow: false },
  },
] as const;

const CONTAINER_BORDERS = [
  { id: "subtle", label: "Subtle" },
  { id: "glow", label: "Accent glow" },
  { id: "gradient", label: "Gradient" },
  { id: "none", label: "None" },
] as const;

const CONTAINER_ENTRANCES = [
  { id: "slide-up", label: "Slide up" },
  { id: "fade", label: "Fade" },
  { id: "scale", label: "Pop" },
  { id: "blur-in", label: "Blur in" },
] as const;

/**
 * Container background media & inner glass layers for the Main Card.
 */
function CardMediaControls({
  config,
  patch,
  apiBase,
  onUploaded,
}: {
  config: ProfileConfig;
  patch: (updater: (p: ProfileConfig) => ProfileConfig) => void;
  apiBase?: string;
  onUploaded?: (asset: MediaAsset) => void;
}) {
  const defaults: NonNullable<ProfileConfig["appearance"]["cardSurface"]> = {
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
  const surface = { ...defaults, ...config.appearance.cardSurface };
  const update = (next: Partial<typeof surface>) =>
    patch((p) => ({
      ...p,
      appearance: {
        ...p.appearance,
        cardSurface: { ...defaults, ...p.appearance.cardSurface, ...next },
      },
    }));
  return (
    <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
      <h3 className="dl-card-title">Card layers</h3>
      <div className="space-y-3">
        <WidgetDesignSelect
          label="Surface media"
          value={surface.backgroundType}
          options={[
            { value: "solid", label: "Solid" },
            { value: "image", label: "Image" },
            { value: "video", label: "Video" },
          ]}
          onChange={(v) => update({ backgroundType: v as typeof surface.backgroundType })}
        />
        {surface.backgroundType !== "solid" && (
          <div className="dl-well">
            <FileUploadSlot
              apiBase={apiBase}
              compact
              category="background"
              label="Container media"
              accept={
                surface.backgroundType === "video"
                  ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                  : "image/*"
              }
              value={surface.mediaUrl}
              onUploaded={onUploaded}
              onChange={(url, asset) =>
                update({
                  mediaUrl: url,
                  backgroundType: asset?.mimeType.startsWith("video/")
                    ? "video"
                    : asset?.mimeType.startsWith("image/")
                      ? "image"
                      : surface.backgroundType,
                })
              }
            />
            <MiniSlider
              label="Media opacity"
              value={Math.round(surface.mediaOpacity * 100)}
              min={0}
              max={100}
              display={`${Math.round(surface.mediaOpacity * 100)}%`}
              onChange={(v) => update({ mediaOpacity: v / 100 })}
            />
            <MiniSlider
              label="Media blur"
              value={surface.mediaBlur}
              min={0}
              max={24}
              display={`${surface.mediaBlur}px`}
              onChange={(v) => update({ mediaBlur: v })}
            />
            <MiniSlider
              label="Media dimming"
              value={Math.round(surface.mediaDim * 100)}
              min={0}
              max={90}
              display={`${Math.round(surface.mediaDim * 100)}%`}
              onChange={(v) => update({ mediaDim: v / 100 })}
            />
          </div>
        )}
        <WidgetToggle
          label="Inner glass layer"
          checked={surface.innerEnabled}
          onChange={(v) => update({ innerEnabled: v })}
        />
        {surface.innerEnabled && (
          <div className="dl-well">
            <ColorRow
              label="Inner color"
              value={surface.innerColor}
              onChange={(hex) => update({ innerColor: hex })}
            />
            <MiniSlider
              label="Inner opacity"
              value={Math.round(surface.innerOpacity * 100)}
              min={0}
              max={100}
              display={`${Math.round(surface.innerOpacity * 100)}%`}
              onChange={(v) => update({ innerOpacity: v / 100 })}
            />
            <MiniSlider
              label="Inner blur"
              value={surface.innerBlur}
              min={0}
              max={40}
              display={`${surface.innerBlur}px`}
              onChange={(v) => update({ innerBlur: v })}
            />
            <MiniSlider
              label="Inner border opacity"
              value={Math.round(surface.innerBorderOpacity * 100)}
              min={0}
              max={60}
              display={`${Math.round(surface.innerBorderOpacity * 100)}%`}
              onChange={(v) => update({ innerBorderOpacity: v / 100 })}
            />
            <MiniSlider
              label="Inner radius"
              value={surface.innerRadius}
              min={0}
              max={36}
              display={`${surface.innerRadius}px`}
              onChange={(v) => update({ innerRadius: v })}
            />
          </div>
        )}
      </div>
    </section>
  );
}

function CardPaletteControls({
  appearance,
  patch,
  showThemePresets = false,
}: Parameters<typeof PresetAppearanceControls>[0] & { showThemePresets?: boolean }) {
  const patchAppearance = (partial: Partial<ProfileConfig["appearance"]>) =>
    patch((p) => ({ ...p, appearance: { ...p.appearance, ...partial } }));
  const fontOptions = useMemo(
    () =>
      PROFILE_FONTS.map((f) => ({
        value: f.id,
        label: `${f.label} (${f.category})`,
        fontFamily: f.css,
      })),
    []
  );
  return (
    <section className="dl-card" data-sidebar-group data-sidebar-category="colors">
      <h3 className="dl-card-title">Colors &amp; fonts</h3>
      <div className="space-y-3">
        {(
          [
            { key: "textColor", label: "Text color", value: appearance.textColor },
            { key: "accentColor", label: "Accent color", value: appearance.accentColor },
            { key: "secondaryAccent", label: "Secondary accent", value: appearance.secondaryAccent },
          ] as const
        ).map((item) => (
          <ColorRow
            key={item.key}
            label={item.label}
            value={item.value}
            onChange={(hex) => patchAppearance({ [item.key]: hex })}
          />
        ))}
        <details className="dl-fold">
          <summary>Default profile fonts</summary>
          <div className="space-y-3">
            <WidgetDesignSelect
              label="Name font"
              value={appearance.nameFontFamily ?? appearance.fontFamily}
              options={fontOptions}
              onChange={(value) =>
                patchAppearance({
                  nameFontFamily: value as ProfileConfig["appearance"]["fontFamily"],
                })
              }
            />
            <WidgetDesignSelect
              label="Body & bio font"
              value={appearance.fontFamily}
              options={fontOptions}
              onChange={(value) =>
                patchAppearance({
                  fontFamily: value as ProfileConfig["appearance"]["fontFamily"],
                })
              }
            />
          </div>
        </details>
        {showThemePresets && (
          <details className="dl-fold">
            <summary>Quick theme presets</summary>
            <div className="grid grid-cols-1 gap-1.5">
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
                  className="dl-action-btn !justify-between px-2.5"
                >
                  <span className="truncate">{preset.name}</span>
                  <span className="flex items-center gap-1 shrink-0">
                    {[preset.bgColor, preset.cardColor, preset.accentColor, preset.secondaryAccent].map(
                      (c, idx) => (
                        <span
                          key={idx}
                          className="h-2.5 w-2.5 rounded-full border border-white/25"
                          style={{ backgroundColor: c }}
                        />
                      )
                    )}
                  </span>
                </button>
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}

function CardExtrasControls({
  config,
  patch,
  discordVerified,
  discordUsername,
  discordInGuild,
  onConnectDiscord,
}: {
  config: ProfileConfig;
  patch: (updater: (p: ProfileConfig) => ProfileConfig) => void;
  discordVerified?: boolean;
  discordUsername?: string;
  discordInGuild?: boolean;
  onConnectDiscord?: () => void;
}) {
  return (
    <section className="dl-card" data-sidebar-group data-sidebar-category="extras">
      <h3 className="dl-card-title">Card toggles &amp; Discord</h3>
      <div className="space-y-1.5">
        <WidgetToggle
          label="Show share button"
          checked={config.appearance.showShareButton !== false}
          onChange={(v) =>
            patch((p) => ({
              ...p,
              appearance: { ...p.appearance, showShareButton: v },
            }))
          }
        />
        <WidgetToggle
          label="Show view counter"
          checked={config.profile.showViewCounter}
          onChange={(v) =>
            patch((p) => ({
              ...p,
              profile: { ...p.profile, showViewCounter: v },
            }))
          }
        />
        <WidgetToggle
          label="Copy @handle on click"
          checked={config.appearance.showCopyHandle ?? true}
          onChange={(v) =>
            patch((p) => ({
              ...p,
              appearance: { ...p.appearance, showCopyHandle: v },
            }))
          }
        />
        {discordVerified ? (
          <div className="dl-well mt-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-zinc-300 truncate">
                {discordUsername ? `@${discordUsername}` : "Discord linked"}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Linked
              </span>
            </div>
            {discordInGuild === false && (
              <p className="text-[10.5px] leading-snug text-amber-200/85">
                Join the DEATHLOG Discord server to sync live presence.
              </p>
            )}
            <WidgetToggle
              label="Show Discord on profile"
              checked={config.discord.enabled}
              onChange={(v) =>
                patch((p) => ({ ...p, discord: { ...p.discord, enabled: v } }))
              }
            />
            {config.discord.enabled && (
              <WidgetToggle
                label="Show live activity card"
                checked={config.discord.showCard}
                onChange={(v) =>
                  patch((p) => ({ ...p, discord: { ...p.discord, showCard: v } }))
                }
              />
            )}
          </div>
        ) : onConnectDiscord ? (
          <button
            type="button"
            onClick={onConnectDiscord}
            className="dl-action-btn mt-2"
          >
            Connect Discord in Settings
          </button>
        ) : null}
      </div>
    </section>
  );
}

function CardInteractionControls({ appearance, patch }: { appearance: ProfileConfig["appearance"]; patch: (updater: (p: ProfileConfig) => ProfileConfig) => void }) {
  const update = (next: Partial<ProfileConfig["appearance"]>) => patch((p) => ({ ...p, appearance: { ...p.appearance, ...next } }));
  const motionStrength = Math.round((appearance.cardMotionStrength ?? 0.65) * 100);
  return (
    <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
      <h3 className="dl-card-title">Card motion</h3>
      <div className="space-y-3">
        <WidgetDesignSelect label="Entrance" value={appearance.entryAnimation ?? "slide-up"} options={CARD_ENTRANCE_OPTIONS.map(({ id, label }) => ({ value: id, label }))} onChange={(value) => update({ entryAnimation: value as ProfileConfig["appearance"]["entryAnimation"] })} />
        <WidgetToggle label="3D tilt" checked={appearance.hoverTilt} onChange={(hoverTilt) => update({ hoverTilt })} />
        {appearance.hoverTilt && <MiniSlider label="Tilt strength" value={appearance.tiltStrength ?? 5} min={1} max={16} display={`${appearance.tiltStrength ?? 5}°`} onChange={(tiltStrength) => update({ tiltStrength })} />}
        <WidgetDesignSelect label="Idle motion" value={appearance.cardMotion ?? "none"} options={[{value:"none",label:"None"},{value:"float",label:"Float"},{value:"breathe",label:"Breathe"},{value:"sway",label:"Sway"}]} onChange={(cardMotion) => update({ cardMotion:cardMotion as ProfileConfig["appearance"]["cardMotion"] })} />
        {(appearance.cardMotion ?? "none") !== "none" && (
          <div className="dl-well">
            <MiniSlider
              label="Motion strength"
              value={motionStrength}
              min={20}
              max={150}
              step={5}
              display={`${motionStrength}%`}
              onReset={() => update({ cardMotionStrength: 0.65 })}
              onChange={(v) => update({ cardMotionStrength: v / 100 })}
            />
          </div>
        )}
        <p className="text-[11px] leading-relaxed text-zinc-500">
          Entrance, 3D tilt, and idle motion are only visible in Test mode.
        </p>
      </div>
    </section>
  );
}

function CardBannerControls({ config, patch, apiBase, onUploaded }: { config: ProfileConfig; patch: (updater: (p: ProfileConfig) => ProfileConfig) => void; apiBase?: string; onUploaded?: (asset: MediaAsset) => void }) {
  const profile = config.profile;
  const updateProfile = (updates: Partial<ProfileConfig["profile"]>) => patch((p) => ({ ...p, profile: { ...p.profile, ...updates } }));
  return (
    <section className="dl-card" data-sidebar-group data-sidebar-category="surface">
      <h3 className="dl-card-title">Banner</h3>
      <div className="space-y-3">
        <FileUploadSlot apiBase={apiBase} compact category="banner" label="Banner image" accept="image/*" value={profile.bannerUrl ?? ""} onChange={(url) => updateProfile({ bannerUrl: url })} onUploaded={onUploaded} />
        {profile.bannerUrl && <>
          <MiniSlider label="Height" value={profile.bannerHeight ?? 120} min={70} max={220} step={5} display={`${profile.bannerHeight ?? 120}px`} onChange={(v) => updateProfile({ bannerHeight:v })} />
          <MiniSlider label="Opacity" value={profile.bannerOpacity ?? 100} min={20} max={100} step={5} display={`${profile.bannerOpacity ?? 100}%`} onChange={(v) => updateProfile({ bannerOpacity:v })} />
          <MiniSlider label="Blur" value={profile.bannerBlur ?? 0} min={0} max={16} display={`${profile.bannerBlur ?? 0}px`} onChange={(v) => updateProfile({ bannerBlur:v })} />
          {(config.customCanvas?.enabled || config.appearance.layout !== "lyrics-card") && <>
            <WidgetToggle label="Fade into card" checked={profile.bannerFade ?? true} onChange={(v) => updateProfile({ bannerFade:v })} />
            {(profile.bannerFade ?? true) && <MiniSlider label="Fade strength" value={profile.bannerFadeStrength ?? 92} min={0} max={100} step={2} display={`${profile.bannerFadeStrength ?? 92}%`} onChange={(v) => updateProfile({ bannerFadeStrength:v })} />}
          </>}
        </>}
      </div>
    </section>
  );
}

function PresetCardDetails({ config, patch, apiBase, onUploaded }: { config: ProfileConfig; patch: (updater: (p: ProfileConfig) => ProfileConfig) => void; apiBase?: string; onUploaded?: (asset: MediaAsset) => void; isOwner: boolean }) {
  const [selectedLine, setSelectedLine] = useState<SeparatorLineId | null>(null);
  const options = SEPARATOR_LINES_BY_LAYOUT[config.appearance.layout] ?? [];
  const active = options.find((option) => option.id === selectedLine)?.id ?? options[0]?.id;
  const line = active ? resolveSeparatorLine(config.appearance, active) : null;
  const updateLine = (updates: Partial<SeparatorLineStyle>) => {
    if (!active) return;
    patch((p) => ({ ...p, appearance: { ...p.appearance, cardSeparators: { ...p.appearance.cardSeparators, lines: { ...p.appearance.cardSeparators?.lines, [active]: { ...p.appearance.cardSeparators?.lines?.[active], ...updates } } } } }));
  };
  return (
    <>
      {config.appearance.layout !== "compact" && (config.appearance.layout !== "minimal" || config.appearance.minimalSurfaceEnabled) && <CardBannerControls config={config} patch={patch} apiBase={apiBase} onUploaded={onUploaded} />}
      {options.length > 0 && (
        <section className="dl-card" data-sidebar-group data-sidebar-category="border">
          <h3 className="dl-card-title">Separator lines</h3>
          <div className="space-y-3">
            <WidgetToggle label="Show lines" checked={config.appearance.cardSeparators?.enabled ?? true} onChange={(v) => patch((p) => ({ ...p, appearance: { ...p.appearance, cardSeparators: { ...p.appearance.cardSeparators, enabled:v } } }))} />
            {(config.appearance.cardSeparators?.enabled ?? true) && line && active && <>
              {options.length > 1 && <WidgetDesignSelect label="Line" value={active} options={options.map((option) => ({ value:option.id, label:option.label }))} onChange={(v) => setSelectedLine(v as SeparatorLineId)} />}
              <WidgetToggle label="Show selected line" checked={line.visible} onChange={(v) => updateLine({ visible:v })} />
              {line.visible && <>
                <MiniSlider label="Thickness" value={line.thickness} min={1} max={12} display={`${line.thickness}px`} onChange={(v) => updateLine({ thickness:v })} />
                <MiniSlider label="Length" value={line.length} min={10} max={100} display={`${line.length}%`} onChange={(v) => updateLine({ length:v })} />
                <MiniSlider label="Opacity" value={line.opacity} min={0} max={100} display={`${line.opacity}%`} onChange={(v) => updateLine({ opacity:v })} />
                <ColorRow label="Line color" value={line.color} onChange={(color) => updateLine({ color })} />
              </>}
            </>}
          </div>
        </section>
      )}
    </>
  );
}

function WidgetContainerPanel({
  value,
  appearance,
  accent,
  onChange,
  apiBase,
  onUploaded,
  showMedia = true,
}: {
  value?: ContainerStyle;
  appearance: ProfileConfig["appearance"];
  accent: string;
  onChange: (next: ContainerStyle) => void;
  apiBase?: string;
  onUploaded?: (asset: MediaAsset) => void;
  showMedia?: boolean;
}) {
  const style: ContainerStyle = value ?? { matchMain: true };
  const mode: "theme" | "custom" = style.matchMain ? "theme" : "custom";
  const resolved = resolveContainerStyle(style, appearance, accent);
  const update = (next: Partial<ContainerStyle>) => onChange({ ...style, ...next });
  const updateShadow = (next: Partial<ContainerStyle>) => update({ shadowColor: style.shadowColor ?? "#000000", shadowBlur: style.shadowBlur ?? 70, shadowOpacity: style.shadowOpacity ?? 0.8, ...next });

  const rawOpacity = style.opacity ?? appearance.glassOpacity;
  const rawBlur = style.blur ?? appearance.glassBlur;
  const rawBorderOpacity = style.borderOpacity ?? appearance.borderOpacity;
  const borderStyle = style.borderStyle ?? "subtle";
  const glowOn = style.glowOverride ?? Boolean(style.glow || borderStyle === "glow" || borderStyle === "beam");
  const themeGlowOn = style.glowOverride ?? Boolean(appearance.cardGlow || appearance.borderStyle === "glow" || appearance.borderStyle === "beam");
  const radius = resolved.radiusPx;
  const tiltOn = style.tilt ?? false;
  const tiltStrength = style.tiltStrength ?? appearance.tiltStrength ?? 5;
  const glowColor = resolved.glowColor;
  // Container media is owned by this widget only; never fall back to appearance.cardSurface.
  const backgroundType = style.backgroundType ?? "solid";
  const mediaOpacity = style.mediaOpacity ?? 1;
  const mediaBlur = style.mediaBlur ?? 0;
  const mediaDim = style.mediaDim ?? 0.2;

  const switchMode = (next: "theme" | "custom") => {
    if (next === mode) return;
    if (next === "theme") {
      onChange({
        matchMain: true,
        fontFamily: style.fontFamily,
        playButtonColor: style.playButtonColor,
        progressBarColor: style.progressBarColor,
        glowOverride: style.glowOverride,
        glowColor: style.glowColor,
        radius: style.radius,
        backgroundType: style.backgroundType,
        mediaUrl: style.mediaUrl,
        mediaOpacity: style.mediaOpacity,
        mediaBlur: style.mediaBlur,
        mediaDim: style.mediaDim,
        surfaceFx: style.surfaceFx,
        surfaceFxOpacity: style.surfaceFxOpacity,
        surfaceFxSparkles: style.surfaceFxSparkles,
      });
    } else {
      onChange(materializeContainerStyle(style, appearance, accent));
    }
  };

  return (
    <>
    <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
      <h3 className="dl-card-title">Container</h3>
      <div className="space-y-3">
      <div className="dl-field">
        <span className="dl-field-label">Style source</span>
        <div className="dl-choice-grid" role="group" aria-label="Container style source">
          {(["theme", "custom"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => switchMode(m)}
              className="dl-choice"
            >
              {m === "theme" ? "Theme" : "Custom"}
            </button>
          ))}
        </div>
        <p className="text-[11px] leading-snug text-zinc-500">
          {mode === "theme"
            ? "Mirrors the main card glass, colors, border and accent."
            : "Independent from the main card. Edit each part below."}
        </p>
      </div>

      {mode === "theme" ? (
        <div key="theme" className="dl-inspector-panel-in space-y-3">
          <WidgetToggle label="Accent glow" checked={themeGlowOn} onChange={(next) => update({ glowOverride: next })} />
          {themeGlowOn && (
            <ColorRow label="Glow color" value={glowColor} onChange={(hex) => update({ glowColor: hex })} />
          )}
          <MiniSlider
            label="Corner roundness"
            value={radius}
            min={0}
            max={40}
            display={`${Math.round(radius)}px`}
            onChange={(v) => update({ radius: v })}
            onReset={style.radius !== undefined ? () => update({ radius: undefined }) : undefined}
          />
        </div>
      ) : (
        <div key="custom" className="dl-inspector-panel-in space-y-3">
          <div className="dl-field">
            <span className="dl-field-label">Card style</span>
            <div className="dl-material-grid" role="group" aria-label="Container card style">
              {CONTAINER_STYLE_PRESETS.map((preset) => {
                const active =
                  Math.abs(rawOpacity - preset.patch.opacity) < 0.04 &&
                  rawBlur === preset.patch.blur &&
                  borderStyle === preset.patch.borderStyle &&
                  glowOn === preset.patch.glow;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    data-look={preset.id}
                    onClick={() => update({ ...preset.patch, glowOverride: undefined })}
                    className="dl-material-option"
                  >
                    <span className="dl-material-swatch" data-look={preset.id} aria-hidden="true" />
                    <span className="truncate">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="dl-field">
            <span className="dl-field-label">Colors</span>
            <div className="space-y-3">
              {[
                {
                  key: "bg",
                  label: "Background",
                  value: style.bgColor || appearance.cardColor,
                  set: (hex: string) => update({ bgColor: hex }),
                },
                {
                  key: "text",
                  label: "Text",
                  value: style.textColor || appearance.textColor,
                  set: (hex: string) => update({ textColor: hex }),
                },
                {
                  key: "accent",
                  label: "Accent",
                  value: style.accentColor || accent,
                  set: (hex: string) => update({ accentColor: hex }),
                },
                ...(borderStyle === "subtle"
                  ? [
                      {
                        key: "border",
                        label: "Border",
                        value: style.borderColor || "#FFFFFF",
                        set: (hex: string) => update({ borderColor: hex }),
                      },
                    ]
                  : []),
              ].map((row) => (
                <ColorRow key={row.key} label={row.label} value={row.value} onChange={row.set} title={`${row.label} color`} />
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <MiniSlider
              label="Opacity"
              value={Math.round(rawOpacity * 100)}
              min={0}
              max={100}
              display={rawOpacity <= 0.01 ? "Clear" : `${Math.round(rawOpacity * 100)}%`}
              onChange={(v) => update({ opacity: v / 100 })}
            />
            <MiniSlider
              label="Blur"
              value={Math.min(40, Math.round(rawBlur))}
              min={0}
              max={40}
              display={`${Math.round(rawBlur)}px`}
              onChange={(v) => update({ blur: v })}
            />
            {borderStyle === "subtle" && (
              <MiniSlider
                label="Border opacity"
                value={Math.round(Math.min(0.6, rawBorderOpacity) * 100)}
                min={0}
                max={60}
                display={
                  rawBorderOpacity <= 0.005
                    ? "Off"
                    : `${Math.round(Math.min(0.6, rawBorderOpacity) * 100)}%`
                }
                onChange={(v) => update({ borderOpacity: Math.min(0.6, v / 100) })}
              />
            )}
            <MiniSlider
              label="Corner roundness"
              value={radius}
              min={0}
              max={40}
              display={`${Math.round(radius)}px`}
              onChange={(v) => update({ radius: v })}
            />
          </div>

          <div className="dl-field">
            <span className="dl-field-label">Border</span>
            <div className="dl-choice-grid" role="group" aria-label="Container border style">
              {CONTAINER_BORDERS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-pressed={borderStyle === b.id}
                  onClick={() => update({ borderStyle: b.id })}
                  className="dl-choice"
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <details open className="dl-fold">
            <summary>Border and shadow</summary>
            <div className="space-y-3">
              <MiniSlider label="Border width" value={style.borderWidth ?? 1} min={0} max={6} step={0.5} display={`${style.borderWidth ?? 1}px`} onChange={(v) => update({ borderWidth:v })} />
              <ColorRow label="Shadow color" value={style.shadowColor ?? "#000000"} onChange={(v) => updateShadow({ shadowColor:v })} />
              <MiniSlider label="Shadow blur" value={style.shadowBlur ?? 70} min={0} max={80} step={2} display={`${style.shadowBlur ?? 70}px`} onChange={(v) => updateShadow({ shadowBlur:v })} />
              <MiniSlider label="Shadow opacity" value={Math.round((style.shadowOpacity ?? 0.8)*100)} min={0} max={80} step={5} display={`${Math.round((style.shadowOpacity ?? 0.8)*100)}%`} onChange={(v) => updateShadow({ shadowOpacity:v/100 })} />
            </div>
          </details>

          <WidgetToggle
            label="Accent glow"
            checked={glowOn}
            onChange={(next) => update({ glow: next, glowOverride: next })}
          />
          {glowOn && (
            <ColorRow
              label="Glow color"
              value={glowColor}
              onChange={(hex) => update({ glowColor: hex })}
            />
          )}

          <div className="dl-field">
            <div className="flex items-center justify-between gap-2">
              <span className="dl-field-label">Font</span>
              {style.fontFamily && (
                <button
                  type="button"
                  onClick={() => update({ fontFamily: undefined })}
                  className="dl-slider-reset"
                >
                  Reset
                </button>
              )}
            </div>
            <StudioSelect
              value={style.fontFamily ?? ""}
              onChange={(next) =>
                update({
                  fontFamily: next ? (next as ContainerStyle["fontFamily"]) : undefined,
                })
              }
              options={[
                { value: "", label: "Main profile font" },
                ...PROFILE_FONTS.map((f) => ({
                  value: f.id,
                  label: f.label,
                  fontFamily: f.css,
                })),
              ]}
              className="dl-select-trigger"
            />
          </div>
        </div>
      )}

      {showMedia && (
        <details className="dl-fold">
          <summary>Background media</summary>
          <div className="space-y-3">
            <WidgetDesignSelect
              label="Source"
              value={backgroundType}
              options={[
                { value: "solid", label: "Solid" },
                { value: "image", label: "Image" },
                { value: "video", label: "Video" },
              ]}
              onChange={(v) => update({ backgroundType: v as "solid" | "image" | "video" })}
            />
            {backgroundType !== "solid" && (
              <div className="dl-well">
                <FileUploadSlot
                  apiBase={apiBase}
                  compact
                  category="background"
                  label="Widget background media"
                  accept={
                    backgroundType === "video"
                      ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov"
                      : "image/*"
                  }
                  value={style.mediaUrl ?? ""}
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
                <MiniSlider
                  label="Media opacity"
                  value={Math.round(mediaOpacity * 100)}
                  min={0}
                  max={100}
                  display={`${Math.round(mediaOpacity * 100)}%`}
                  onChange={(v) => update({ mediaOpacity: v / 100 })}
                />
                <MiniSlider
                  label="Media blur"
                  value={mediaBlur}
                  min={0}
                  max={24}
                  display={`${mediaBlur}px`}
                  onChange={(v) => update({ mediaBlur: v })}
                />
                <MiniSlider
                  label="Media dimming"
                  value={Math.round(mediaDim * 100)}
                  min={0}
                  max={90}
                  display={`${Math.round(mediaDim * 100)}%`}
                  onChange={(v) => update({ mediaDim: v / 100 })}
                />
              </div>
            )}
          </div>
        </details>
      )}
      <details className="dl-fold" open={Boolean((style.surfaceFx && style.surfaceFx !== "none") || style.surfaceFxSparkles)}>
        <summary>Container effect</summary>
        <div className="space-y-3">
          <div className="dl-choice-grid" role="group" aria-label="Container surface effect">
            {CARD_SURFACE_FX_OPTIONS.map((fx) => (
              <button
                key={fx.id}
                type="button"
                aria-pressed={((style.surfaceFx ?? "none") as CardSurfaceFxId) === fx.id}
                data-span={fx.id === "none" ? "2" : undefined}
                onClick={() => update({ surfaceFx: fx.id })}
                className="dl-choice"
              >
                {fx.label}
              </button>
            ))}
          </div>
          <WidgetToggle
            label="Sparkles overlay"
            checked={Boolean(style.surfaceFxSparkles)}
            onChange={(v) => update({ surfaceFxSparkles: v })}
          />
          {((style.surfaceFx && style.surfaceFx !== "none") || style.surfaceFxSparkles) && (
            <MiniSlider
              label="Effect opacity"
              value={Math.round((style.surfaceFxOpacity ?? 0.45) * 100)}
              min={10}
              max={100}
              step={5}
              display={`${Math.round((style.surfaceFxOpacity ?? 0.45) * 100)}%`}
              onChange={(v) => update({ surfaceFxOpacity: v / 100 })}
            />
          )}
        </div>
      </details>
      </div>
    </section>

    <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
      <h3 className="dl-card-title">Container motion</h3>
      <div className="space-y-3">
        <div className="dl-field">
          <div className="flex items-center justify-between gap-2">
            <span className="dl-field-label">Entrance</span>
            {style.entryAnimation && (
              <button
                type="button"
                onClick={() => update({ entryAnimation: undefined })}
                className="dl-slider-reset"
              >
                Reset
              </button>
            )}
          </div>
          <div className="dl-choice-grid" role="group" aria-label="Container entrance">
            {CONTAINER_ENTRANCES.map((e) => (
              <button
                key={e.id}
                type="button"
                aria-pressed={style.entryAnimation === e.id}
                onClick={() => update({ entryAnimation: e.id })}
                className="dl-choice"
              >
                {e.label}
              </button>
            ))}
          </div>
        </div>
        <WidgetToggle
          label="3D tilt"
          checked={tiltOn}
          onChange={(next) => update({ tilt: next })}
        />
        {tiltOn && (
          <MiniSlider
            label="Tilt strength"
            value={Math.max(1, tiltStrength)}
            min={1}
            max={16}
            display={`${tiltStrength}°`}
            onChange={(v) => update({ tiltStrength: v })}
          />
        )}
        <p className="text-[11px] leading-relaxed text-zinc-500">
          Entrance and 3D tilt are only visible in Test mode.
        </p>
      </div>
    </section>
    </>
  );
}

const CARD_DESIGNS = [
  { value: "custom", label: "Custom" },
  { value: "classic-glass", label: "Modern" },
  { value: "centered", label: "Centered" },
  { value: "wide-split", label: "Split" },
  { value: "minimal", label: "Classic" },
  { value: "compact", label: "Compact" },
  { value: "mosaic", label: "Mosaic" },
  { value: "lyrics-card", label: "Lyrics Card" },
] as const;
type CardDesignId = (typeof CARD_DESIGNS)[number]["value"];

export function CustomCanvasStudio({
  apiBase,
  onUploaded,
  config,
  patch: rawPatch,
  totalViews,
  discordVerified = false,
  discordAvatarUrl,
  discordUsername,
  discordInGuild,
  onConnectDiscord,
  notify,
  hasPremium = false,
  memberOfficialBadges,
  memberHiddenBadges,
  dirty = false,
  saving = false,
  autoSave = false,
  isOwner = false,
  canEditOwnerExtras = false,
  onSave,
}: Props) {
  const [tagDraft, setTagDraft] = useState("");
  const [canvasDraft, setCanvasDraft] = useState<CustomCanvasConfig | null>(null);
  const canvasDraftRef = useRef<CustomCanvasConfig | null>(null);
  const savedCanvas = useMemo(() => resolveCustomCanvas(config), [config]);
  const canvas = canvasDraft ?? savedCanvas;
  const activeDesign: CardDesignId = config.customCanvas?.enabled
    ? "custom"
    : config.customCanvas?.designId && config.customCanvas.designId !== "custom"
      ? (config.customCanvas.designId as CardDesignId)
      : (CARD_DESIGNS.find((d) => d.value === config.appearance.layout)?.value ??
        "classic-glass");
  const showingNamedDesign = activeDesign !== "custom";
  const [selectedIds, setSelectedIds] = useState<SelectionId[]>([]);
  const [previewInteraction, setPreviewInteraction] = useState<"edit" | "test">("edit");
  const editing = previewInteraction === "edit";
  const [gearOpen, setGearOpen] = useState(false);
  const [elementsDrawerOpen, setElementsDrawerOpen] = useState(false);
  const [backgroundSelected, setBackgroundSelected] = useState(false);
  const backgroundPress = useRef<{ pointerId: number; x: number; y: number } | null>(null);
  const [sidebarWidth, setSidebarWidth] = useState(300);
  const sidebarResize = useRef<{ pointerId: number; x: number; width: number; maxWidth: number; currentWidth: number } | null>(null);
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("deathlog.custom.sidebarWidth");
      if (saved !== null && Number.isFinite(Number(saved))) setSidebarWidth(clamp(Number(saved), 180, 640));
    } catch {
      // Storage may be disabled; keep the default width.
    }
  }, []);
  const rememberSidebarWidth = (width: number) => {
    setSidebarWidth(width);
    try {
      window.localStorage.setItem("deathlog.custom.sidebarWidth", String(width));
    } catch {
      // The width remains available for the current session.
    }
  };
  const openBackgroundInspector = () => {
    setSelectedIds([]);
    setGearOpen(false);
    setPresetSelection(null);
    setPresetInspectorOpen(false);
    setPickerTarget(null);
    setPresetPicker(null);
    setBackgroundSelected(true);
  };
  const isBackgroundTarget = (target: EventTarget) =>
    target instanceof Element &&
    !target.closest("[data-align-box], [data-preset-container], [data-mobile-align], [data-preset-ui], a, button, input, select, textarea, [role='separator']");
  const startBackgroundPress = (event: React.PointerEvent) => {
    backgroundPress.current = null;
    if (!editing || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!isBackgroundTarget(event.target)) return;
    backgroundPress.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY };
  };
  const finishBackgroundPress = (event: React.PointerEvent) => {
    const press = backgroundPress.current;
    backgroundPress.current = null;
    if (!editing || !press || press.pointerId !== event.pointerId || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 4 || !isBackgroundTarget(event.target)) return;
    openBackgroundInspector();
  };
  const cancelBackgroundDrag = (event: React.PointerEvent) => {
    const press = backgroundPress.current;
    if (press?.pointerId === event.pointerId && Math.hypot(event.clientX - press.x, event.clientY - press.y) >= 4) {
      backgroundPress.current = null;
    }
  };
  /** Selected container in the named-preset live preview ("card", "music", "widget:<id>"). */
  const [presetSelectedIds, setPresetSelectedIds] = useState<string[]>([]);
  const presetSelection = presetSelectedIds.at(-1) ?? null;
  const setPresetSelection = (id: string | null) => setPresetSelectedIds(id ? [id] : []);
  const [presetMultiSelect, setPresetMultiSelect] = useState(false);
  const [presetDraft, setPresetDraft] = useState<Record<string, PresetGeometry> | null>(null);
  const [presetInspectorOpen, setPresetInspectorOpen] = useState(false);
  /** Container currently being dragged in the named-preset preview. */
  const [presetDraggingId, setPresetDraggingId] = useState<string | null>(null);
  /** Containers being dragged on the freeform Custom canvas (pause their 3D tilt). */
  const [draggingContainerIds, setDraggingContainerIds] = useState<string[]>([]);
  const customCardTilt = useContainerTilt(
    Boolean(config.appearance.hoverTilt) && !editing,
    config.appearance.tiltStrength ?? 5
  );
  const [presetBoxes, setPresetBoxes] = useState<Record<string, {
    x: number;
    y: number;
    w: number;
    h: number;
    radius: string;
  }>>({});
  const presetBox = presetSelection ? presetBoxes[presetSelection] : undefined;
  const [presetStageW, setPresetStageW] = useState(0);
  const [presetStageH, setPresetStageH] = useState(0);
  const presetStageRef = useRef<HTMLDivElement | null>(null);
  const presetSelectionRef = useRef<string | null>(null);
  const [deviceView, setDeviceView] = useState<"desktop" | "mobile">("desktop");
  const previewBeatRef = useRef<HTMLDivElement | null>(null);
  const discordPresence = useDiscordLive(Boolean(discordVerified && config.discord.enabled && !showingNamedDesign && deviceView === "desktop"), config.discord.userId, true, apiBase);
  const snapEnabled = true;
  const [guides, setGuides] = useState<{ x?: number; y?: number }>({});
  const [presetGuides, setPresetGuides] = useState<{ x?: number; y?: number }>({});
  const [lyricLineCount, setLyricLineCount] = useState<number | null>(null);
  const [pickerTarget, setPickerTarget] = useState<{
    id: string;
    kind: "badges" | "links";
  } | null>(null);
  const [canvasHint, setCanvasHint] = useState<string | null>(null);
  const hintTimerRef = useRef<number | null>(null);
  const flashHint = (message: string) => {
    setCanvasHint(message);
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setCanvasHint(null), 2400);
  };
  useEffect(
    () => () => {
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    },
    []
  );

  type VariantClipboard = {
    base: string;
    socialId?: string;
    style?: CustomCanvasItem["style"];
    w?: number;
    h?: number;
    x: number;
    y: number;
    z: number;
    label: string;
    pasteCount: number;
  };
  const clipboardRef = useRef<VariantClipboard | null>(null);

  // Snapshot the whole draft so undo/redo also restores widget, profile and
  // discord flags toggled when a container is deleted (not just the canvas).
  type CanvasSnapshot = ProfileConfig;
  const configRef = useRef(config);
  configRef.current = config;
  const undoStackRef = useRef<CanvasSnapshot[]>([]);
  const redoStackRef = useRef<CanvasSnapshot[]>([]);
  const lastHistoryPushRef = useRef(0);
  const isRestoringRef = useRef(false);
  const inDragRef = useRef(false);
  const [historyState, setHistoryState] = useState({ canUndo: false, canRedo: false });

  const takeSnapshot = (cfg: ProfileConfig): CanvasSnapshot =>
    JSON.parse(JSON.stringify(cfg)) as CanvasSnapshot;

  const syncHistoryState = () => {
    setHistoryState({
      canUndo: undoStackRef.current.length > 0,
      canRedo: redoStackRef.current.length > 0,
    });
  };

  const pushUndoSnapshot = (snap: CanvasSnapshot, coalesce = false) => {
    if (isRestoringRef.current) return;
    const now = Date.now();
    if (coalesce && now - lastHistoryPushRef.current < 450 && undoStackRef.current.length > 0) {
      lastHistoryPushRef.current = now;
      return;
    }
    undoStackRef.current.push(snap);
    if (undoStackRef.current.length > 50) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
    lastHistoryPushRef.current = now;
    syncHistoryState();
  };

  const patch = (updater: (prev: ProfileConfig) => ProfileConfig, coalesce = true) => {
    if (!isRestoringRef.current && !inDragRef.current) {
      pushUndoSnapshot(takeSnapshot(configRef.current), coalesce);
    }
    rawPatch((previous) => {
      const next = updater(previous);
      if (previous.designBaseline || next === previous) return next;
      return { ...next, designBaseline: designPresentationSchema.parse(previous) };
    });
  };

  const handleUndo = () => {
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    redoStackRef.current.push(takeSnapshot(configRef.current));
    if (redoStackRef.current.length > 50) redoStackRef.current.shift();
    isRestoringRef.current = true;
    rawPatch(() => takeSnapshot(prev));
    isRestoringRef.current = false;
    lastHistoryPushRef.current = 0;
    syncHistoryState();
  };

  const handleRedo = () => {
    const next = redoStackRef.current.pop();
    if (!next) return;
    undoStackRef.current.push(takeSnapshot(configRef.current));
    if (undoStackRef.current.length > 50) undoStackRef.current.shift();
    isRestoringRef.current = true;
    rawPatch(() => takeSnapshot(next));
    isRestoringRef.current = false;
    lastHistoryPushRef.current = 0;
    syncHistoryState();
  };

  const undoRedoRef = useRef({ undo: handleUndo, redo: handleRedo });
  undoRedoRef.current = { undo: handleUndo, redo: handleRedo };
  const showingNamedDesignRef = useRef(showingNamedDesign);
  showingNamedDesignRef.current = showingNamedDesign;
  presetSelectionRef.current = presetSelection;
  const clipboardOpsRef = useRef<{ copy: () => boolean; paste: () => boolean }>({
    copy: () => false,
    paste: () => false,
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === "z" && !e.shiftKey) {
        e.preventDefault();
        undoRedoRef.current.undo();
      } else if (key === "y" || (key === "z" && e.shiftKey)) {
        e.preventDefault();
        undoRedoRef.current.redo();
      } else if (key === "c" && !e.shiftKey && !showingNamedDesignRef.current) {
        if (clipboardOpsRef.current.copy()) e.preventDefault();
      } else if (key === "v" && !e.shiftKey && !showingNamedDesignRef.current) {
        if (clipboardOpsRef.current.paste()) e.preventDefault();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const stageElRef = useRef<HTMLDivElement | null>(null);
  const [stageScale, setStageScale] = useState(1);
  const [stageReady, setStageReady] = useState(false);
  const useIsomorphicLayoutEffect =
    typeof window !== "undefined" ? useLayoutEffect : useEffect;

  // Measure before paint (not in a passive effect) and keep the stage hidden
  // until the first measurement so it never flashes at scale(1).
  useIsomorphicLayoutEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    let raf = 0;
    let settleTimer = 0;
    const update = () => {
      const rect = el.getBoundingClientRect();
      const sx = (rect.width - 24) / CUSTOM_STAGE_W;
      const sy = (rect.height - 24) / CUSTOM_STAGE_H;
      const next = Math.max(0.01, Math.min(1.15, Math.min(sx, sy)));
      setStageScale(Number.isFinite(next) ? next : 1);
      setStageReady(true);
    };
    update();
    // Surrounding chrome (sidebar, auth state) can settle right after mount.
    // Re-measure on the next frames and once more shortly after as a fallback.
    raf = window.requestAnimationFrame(() => {
      update();
      raf = window.requestAnimationFrame(update);
    });
    settleTimer = window.setTimeout(update, 120);
    const ro = new ResizeObserver(update);
    ro.observe(el);
    window.addEventListener("resize", update);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [deviceView, showingNamedDesign]);

  // Measure after a canvas update or viewport change. Avoid scanning the
  // preview continuously when the editor is idle.
  useEffect(() => {
    if (!showingNamedDesign || !presetSelection || !editing) {
      setPresetBoxes({});
      return;
    }
    const stage = presetStageRef.current;
    if (!stage) return;
    let raf = 0;
    const tick = () => {
      raf = 0;
      const stageRect = stage.getBoundingClientRect();
      const boxes: typeof presetBoxes = {};
      for (const el of stage.querySelectorAll<HTMLElement>("[data-preset-container]")) {
        const id = el.dataset.presetContainer;
        if (!id || !presetSelectedIds.includes(id)) continue;
        let surface = el;
        let rect = el.getBoundingClientRect();
        let radius = "0px";
        if (id.endsWith("_character")) {
          const model = el.querySelector("canvas, img");
          if (model) rect = model.getBoundingClientRect();
          radius = "16px";
        } else if (id === "links") {
          const links = Array.from(el.querySelectorAll<HTMLElement>("a"))
            .map((item) => item.getBoundingClientRect())
            .filter((item) => item.width > 0 && item.height > 0);
          if (links.length) {
            const left = Math.min(...links.map((item) => item.left));
            const top = Math.min(...links.map((item) => item.top));
            const right = Math.max(...links.map((item) => item.right));
            const bottom = Math.max(...links.map((item) => item.bottom));
            // The Custom link group has 8px horizontal and 6px vertical padding.
            // Match that spacing in the preset outline without moving the links.
            const scale = el.offsetWidth > 0 ? rect.width / el.offsetWidth : 1;
            const padX = 8 * scale;
            const padY = 6 * scale;
            rect = new DOMRect(left - padX, top - padY, right - left + padX * 2, bottom - top + padY * 2);
            radius = `${Math.min(16, rect.height / 2)}px`;
          }
        } else {
          if (id.startsWith("widget:") || id === "music") {
            const candidates = Array.from(el.querySelectorAll<HTMLElement>(".dl-styled-container, .dl-widget-surface, div"));
            const actual = candidates.find((child) => {
              const bounds = child.getBoundingClientRect();
              const style = window.getComputedStyle(child);
              return bounds.width >= rect.width * 0.7 && bounds.height >= rect.height * 0.7 && parseFloat(style.borderTopLeftRadius) > 0;
            });
            if (actual) { surface = actual; rect = actual.getBoundingClientRect(); }
          }
          const style = window.getComputedStyle(surface);
          const scale = surface.offsetWidth > 0 ? rect.width / surface.offsetWidth : 1;
          const corner = (value: string) => value.includes("%") ? value : `${(parseFloat(value) || 0) * scale}px`;
          radius = [style.borderTopLeftRadius, style.borderTopRightRadius, style.borderBottomRightRadius, style.borderBottomLeftRadius].map(corner).join(" ");
        }
        boxes[id] = {
          x: Math.round((rect.left - stageRect.left) * 10) / 10,
          y: Math.round((rect.top - stageRect.top) * 10) / 10,
          w: Math.round(rect.width * 10) / 10,
          h: Math.round(rect.height * 10) / 10,
          radius,
        };
      }
      setPresetBoxes((previous) => {
        const entries = Object.entries(boxes);
        if (entries.length === Object.keys(previous).length && entries.every(([id, box]) => {
          const old = previous[id];
          return old && old.x === box.x && old.y === box.y && old.w === box.w && old.h === box.h && old.radius === box.radius;
        })) return previous;
        return boxes;
      });
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(tick);
    };
    tick();
    window.addEventListener("resize", schedule);
    window.addEventListener("scroll", schedule, true);
    const observer = new ResizeObserver(schedule);
    observer.observe(stage);
    return () => {
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener("resize", schedule);
      window.removeEventListener("scroll", schedule, true);
    };
  }, [config, presetDraft, showingNamedDesign, deviceView, editing, presetSelection, presetSelectedIds]);

  // Refresh selection bounds when the preview changes.
  useEffect(() => {
    const el = presetStageRef.current;
    if (!el || !showingNamedDesign) {
      setPresetStageW(0);
      setPresetStageH(0);
      return;
    }
    const update = () => {
      setPresetStageW(el.clientWidth);
      setPresetStageH(el.clientHeight);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showingNamedDesign, deviceView]);

  // Named-preset desktop preview: grow the scrollport padding dynamically so
  // moved/resized containers and the bottom of the card are never clipped.
  useEffect(() => {
    const stage = presetStageRef.current;
    if (!stage || !showingNamedDesign || deviceView !== "desktop") return;
    stage.style.boxSizing = "content-box";
    let raf = 0;
    let stopped = false;
    let lastTop = 0;
    let lastBottom = 0;
    const measure = () => {
      const currentStage = presetStageRef.current;
      if (!currentStage) return;
      const root = currentStage.querySelector<HTMLElement>("[data-preset-preview-root]");
      if (!root) return;
      const rootRect = root.getBoundingClientRect();
      let minTop = Infinity;
      let maxBottom = -Infinity;
      for (const el of currentStage.querySelectorAll<HTMLElement>("[data-preset-measure]")) {
        if (el.closest("[inert]")) continue;
        const cs = window.getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none") continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        const relTop = rect.top - rootRect.top;
        const relBottom = rect.bottom - rootRect.top;
        if (relTop < minTop) minTop = relTop;
        if (relBottom > maxBottom) maxBottom = relBottom;
      }
      const overflowTop = Number.isFinite(minTop) ? Math.max(0, -minTop) : 0;
      const overflowBottom = Number.isFinite(maxBottom)
        ? Math.max(0, maxBottom - rootRect.height)
        : 0;
      const nextTop = overflowTop > 0 ? Math.ceil(overflowTop + 8) : 0;
      const nextBottom = overflowBottom > 0 ? Math.ceil(overflowBottom + 8) : 0;
      if (nextTop !== lastTop) {
        lastTop = nextTop;
        currentStage.style.paddingTop = `${nextTop}px`;
      }
      if (nextBottom !== lastBottom) {
        lastBottom = nextBottom;
        currentStage.style.paddingBottom = `${nextBottom}px`;
      }
    };
    const tick = () => {
      if (stopped) return;
      measure();
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    return () => {
      stopped = true;
      window.cancelAnimationFrame(raf);
      ro.disconnect();
      stage.style.boxSizing = "";
      stage.style.paddingTop = "";
      stage.style.paddingBottom = "";
    };
  }, [showingNamedDesign, deviceView]);

  const primarySelection: SelectionId | null =
    selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null;

  const updateCanvas = (
    updater: (cur: CustomCanvasConfig) => CustomCanvasConfig,
    coalesce = true
  ) => {
    if (inDragRef.current) {
      const next = updater(canvasDraftRef.current ?? resolveCustomCanvas(configRef.current));
      canvasDraftRef.current = next;
      setCanvasDraft(next);
      return;
    }
    patch((p) => {
      const cur = resolveCustomCanvas(p);
      return {
        ...p,
        customCanvas: {
          ...updater(cur),
          enabled: true,
          designId: "custom",
        },
      };
    }, coalesce);
  };

  const presetGeometryKey = deviceView === "mobile" ? "presetMobileOffsets" : "presetOffsets";
  const presetOffsetFor = (id: string): PresetGeometry =>
    configRef.current.customCanvas?.[presetGeometryKey]?.[configRef.current.appearance.layout]?.[id] ?? { x: 0, y: 0 };

  const withPresetGeometry = (profile: ProfileConfig, changes: Record<string, PresetGeometry>) => {
    const base = profile.customCanvas ?? resolveCustomCanvas(profile);
    const layout = profile.appearance.layout;
    const byDesign = base[presetGeometryKey] ?? {};
    return {
      ...profile,
      customCanvas: {
        ...base,
        [presetGeometryKey]: {
          ...byDesign,
          [layout]: { ...byDesign[layout], ...changes },
        },
      },
    };
  };

  const presetPreviewConfig = presetDraft ? withPresetGeometry(config, presetDraft) : config;
  const cardGeometry = config.customCanvas?.[presetGeometryKey]?.[config.appearance.layout]?.card;
  const resetPresetCardPosition = () => {
    patch((profile) => {
      const card = profile.customCanvas?.[presetGeometryKey]?.[profile.appearance.layout]?.card;
      return withPresetGeometry(profile, { card: { ...card, x: 0, y: 0, hidden: false } });
    }, false);
    setBackgroundSelected(false);
    setPresetSelection("card");
    setPresetInspectorOpen(true);
  };
  const disableWidgetInProfile = (profile: ProfileConfig, rawId: string): ProfileConfig => {
    const id = rawId.startsWith("widget:") ? rawId.slice(7) : rawId;
    const keysToPrune = new Set<string>([`widget:${id}`]);
    if (id === "minecraft") keysToPrune.add("widget:mc_character");
    if (id === "roblox") keysToPrune.add("widget:roblox_character");

    const pruneGeometryMap = (
      byDesign?: Record<string, Record<string, PresetGeometry>>
    ): Record<string, Record<string, PresetGeometry>> | undefined => {
      if (!byDesign) return byDesign;
      const nextByDesign: Record<string, Record<string, PresetGeometry>> = {};
      for (const [designKey, entries] of Object.entries(byDesign)) {
        const nextEntries: Record<string, PresetGeometry> = {};
        for (const [entryKey, geom] of Object.entries(entries)) {
          if (!keysToPrune.has(entryKey)) nextEntries[entryKey] = geom;
        }
        nextByDesign[designKey] = nextEntries;
      }
      return nextByDesign;
    };

    const nextCanvas = profile.customCanvas
      ? (() => {
          const nextLayouts = profile.customCanvas.widgetLayouts
            ? { ...profile.customCanvas.widgetLayouts }
            : undefined;
          if (nextLayouts) {
            delete nextLayouts[id];
            if (id === "minecraft") delete nextLayouts.mc_character;
            if (id === "roblox") delete nextLayouts.roblox_character;
          }
          const nextTransforms = profile.customCanvas.containerTransforms
            ? { ...profile.customCanvas.containerTransforms }
            : undefined;
          if (nextTransforms) {
            for (const key of keysToPrune) delete nextTransforms[key];
          }
          return {
            ...profile.customCanvas,
            presetOffsets: pruneGeometryMap(profile.customCanvas.presetOffsets),
            presetMobileOffsets: pruneGeometryMap(profile.customCanvas.presetMobileOffsets),
            widgetLayouts: nextLayouts,
            containerTransforms: nextTransforms,
          };
        })()
      : profile.customCanvas;

    const nextOrder =
      id === "mc_character" || id === "roblox_character"
        ? profile.widgets?.order
        : Array.isArray(profile.widgets?.order)
          ? profile.widgets.order.filter((x) => x !== id)
          : profile.widgets?.order;

    if (id === "clock") {
      return {
        ...profile,
        profile: { ...profile.profile, showClock: false },
        widgets: { ...profile.widgets, order: nextOrder },
        customCanvas: nextCanvas,
      };
    }
    if (id === "discord_presence") {
      return {
        ...profile,
        discord: { ...profile.discord, enabled: false, showCard: false },
        widgets: { ...profile.widgets, order: nextOrder },
        customCanvas: nextCanvas,
      };
    }
    if (id === "spotify") {
      return {
        ...profile,
        discord: { ...profile.discord, showSpotify: false },
        widgets: { ...profile.widgets, order: nextOrder },
        customCanvas: nextCanvas,
      };
    }
    if (id === "discord_server") {
      return {
        ...profile,
        widgets: { ...profile.widgets, discordServerEnabled: false, order: nextOrder },
        customCanvas: nextCanvas,
      };
    }
    if (id === "quote" || id === "countdown") {
      return {
        ...profile,
        widgets: {
          ...profile.widgets,
          order: nextOrder,
          [id]: { ...profile.widgets[id], enabled: false },
        },
        customCanvas: nextCanvas,
      };
    }
    if (id === "visualizer" || id === "milestone") {
      const widget = profile.widgets[id];
      return {
        ...profile,
        widgets: {
          ...profile.widgets,
          order: nextOrder,
          ...(widget ? { [id]: { ...widget, enabled: false } } : {}),
        },
        customCanvas: nextCanvas,
      };
    }
    const platform = id === "mc_character" ? "minecraft" : id === "roblox_character" ? "roblox" : id;
    const cards = profile.widgets.platformCards;
    const card = cards?.[platform as keyof typeof cards];
    if (!card) return { ...profile, customCanvas: nextCanvas };
    return {
      ...profile,
      widgets: {
        ...profile.widgets,
        order: nextOrder,
        platformCards: {
          ...cards,
          [platform]:
            id === "mc_character" || id === "roblox_character"
              ? { ...card, showCharacter: false }
              : { ...card, enabled: false },
        },
      },
      customCanvas: nextCanvas,
    };
  };

  const hidePresetElement = (id: string) => {
    if (id === "card" || id === "avatar" || id === "name") return;
    if (id.startsWith("widget:")) {
      patch((profile) => disableWidgetInProfile(profile, id.slice(7)), false);
      setPresetSelection(null);
      setPresetInspectorOpen(false);
      return;
    }
    if (id === "music") {
      patch((profile) => ({
        ...profile,
        music: { ...profile.music, showPlayer: false },
      }), false);
      setPresetSelection(null);
      setPresetInspectorOpen(false);
      return;
    }
    const element = Array.from(presetStageRef.current?.querySelectorAll<HTMLElement>("[data-preset-container]") ?? [])
      .find((entry) => entry.dataset.presetContainer === id);
    const geometry = presetOffsetFor(id);
    const footprint = geometry.footprint ?? (element ? { width: element.offsetWidth, height: element.offsetHeight } : undefined);
    patch((profile) => {
      const updated = withPresetGeometry(profile, { [id]: { ...geometry, footprint, hidden: true } });
      const base = updated.customCanvas!;
      const layout = profile.appearance.layout;
      const desktop = base.presetOffsets?.[layout] ?? {};
      return {
        ...updated,
        customCanvas: { ...base, presetOffsets: {
          ...base.presetOffsets,
          [layout]: { ...desktop, [id]: { ...(desktop[id] ?? { x: 0, y: 0 }), hidden: true } },
        } },
      };
    }, false);
    setPresetSelection(null);
    setPresetInspectorOpen(false);
  };

  const getPresetResizeAxes = (id: string) => {
    const style = config.music.playerStyle;
    const lyrics = config.appearance.layout === "lyrics-card" || style === "lyrics";
    const isCharacter = id.endsWith("_character");
    return {
      width: isCharacter || (id !== "music" || lyrics || !["invisible", "controls-only", "volume-only"].includes(style)),
      height: isCharacter || id === "card" || (id === "music" && lyrics),
      proportional: isCharacter || id.startsWith("widget:"),
    };
  };

  const presetCoordinate = (value: number) => clamp(Math.round(value), -2000, 2000);

  const nudgePresetSelection = (dx: number, dy: number) => {
    if (!presetSelectedIds.length) return;
    const allElements = Array.from(
      presetStageRef.current?.querySelectorAll<HTMLElement>("[data-preset-container]") ?? []
    );
    const selected = allElements.filter((element) =>
      presetSelectedIds.includes(element.dataset.presetContainer!)
    );
    const moving = selected.filter((element) =>
      !selected.some((other) => other !== element && other.contains(element))
    );
    const cardEl = moving.find((el) => el.dataset.presetContainer === "card");
    if (cardEl) {
      const cardRect = cardEl.getBoundingClientRect();
      for (const other of allElements) {
        if (other === cardEl || cardEl.contains(other) || moving.includes(other)) continue;
        const r = other.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        if (cx >= cardRect.left && cx <= cardRect.right && cy >= cardRect.top && cy <= cardRect.bottom) {
          moving.push(other);
        }
      }
    }
    const changes = Object.fromEntries(
      moving.map((element) => {
        const id = element.dataset.presetContainer!;
        const position = presetOffsetFor(id);
        return [id, { ...position, x: presetCoordinate(position.x + dx), y: presetCoordinate(position.y + dy) }];
      })
    );
    if (!Object.keys(changes).length) return;
    patch((profile) => withPresetGeometry(profile, changes));
  };

  useEffect(() => {
    if (!editing || !showingNamedDesign) return;
    const onArrow = (event: KeyboardEvent) => {
      if (!presetSelectionRef.current || event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      const direction: Record<string, [number, number]> = {
        ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1],
      };
      const delta = direction[event.key];
      if (!delta) return;
      event.preventDefault();
      const step = event.shiftKey ? 10 : 1;
      nudgePresetSelection(delta[0] * step, delta[1] * step);
    };
    window.addEventListener("keydown", onArrow);
    return () => window.removeEventListener("keydown", onArrow);
  }, [editing, showingNamedDesign, deviceView, presetSelectedIds]);

  const openPresetInspector = (id: string) => {
    setBackgroundSelected(false);
    if (presetSelection !== id) setPresetPicker(null);
    if (!presetSelectedIds.includes(id)) setPresetSelection(id);
    setPresetInspectorOpen(true);
  };

  const handlePresetDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!editing || !(event.target instanceof Element) || event.target.closest("[data-preset-ui]")) return;
    const id = event.target.closest<HTMLElement>("[data-preset-container]")?.dataset.presetContainer;
    if (!id) return;
    event.preventDefault();
    openPresetInspector(id);
  };

  const startPresetGesture = (
    event: React.PointerEvent<HTMLDivElement>,
    id: string,
    edge?: "left" | "right" | "top" | "bottom"
  ) => {
    const stage = presetStageRef.current;
    if (!stage || event.button !== 0) return;
    const elements = Array.from(stage.querySelectorAll<HTMLElement>("[data-preset-container]"));
    const element = elements.find((entry) => entry.dataset.presetContainer === id);
    if (!element) return;

    event.preventDefault();
    const extend = !edge && (event.ctrlKey || event.metaKey || (deviceView === "mobile" && presetMultiSelect));
    const alreadySelected = presetSelectedIds.includes(id);
    const coveringSelection = !extend && !edge && presetSelectedIds.length > 1 && elements.some((entry) =>
      presetSelectedIds.includes(entry.dataset.presetContainer!) && entry.contains(element)
    );
    const ids = alreadySelected || coveringSelection ? presetSelectedIds : extend ? [...presetSelectedIds, id] : [id];
    if (!ids.length) return;
    const moving = elements.filter((entry) => {
      const key = entry.dataset.presetContainer!;
      if (!ids.includes(key)) return false;
      // A selected child inherits its selected parent's movement.
      return edge || !elements.some((parent) => parent !== entry && ids.includes(parent.dataset.presetContainer!) && parent.contains(entry));
    });
    // Any external container (e.g. widget or music player) placed inside the main card
    // rides along automatically when the card itself is moved.
    if (!edge) {
      const cardEl = moving.find((entry) => entry.dataset.presetContainer === "card");
      if (cardEl) {
        const cardRect = cardEl.getBoundingClientRect();
        for (const other of elements) {
          if (other === cardEl || cardEl.contains(other) || moving.includes(other)) continue;
          const r = other.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          const cx = r.left + r.width / 2;
          const cy = r.top + r.height / 2;
          if (cx >= cardRect.left && cx <= cardRect.right && cy >= cardRect.top && cy <= cardRect.bottom) {
            moving.push(other);
          }
        }
      }
    }
    const entries = moving.map((entry) => {
      const key = entry.dataset.presetContainer!;
      const rect = entry.getBoundingClientRect();
      return { key, rect, width: entry.offsetWidth, height: entry.offsetHeight, before: presetOffsetFor(key), axes: getPresetResizeAxes(key) };
    });
    const startRect = element.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const viewportRect = deviceView === "desktop" && stage.parentElement
      ? stage.parentElement.getBoundingClientRect()
      : stageRect;
    const movingCard = !edge ? entries.find((entry) => entry.key === "card") : undefined;
    const targets = elements.filter((other) => !moving.some((entry) =>
      entry === other || entry.contains(other) || other.contains(entry)
    )).map((other) => other.getBoundingClientRect());
    targets.push(new DOMRect(stageRect.left + stageRect.width / 2, stageRect.top + stageRect.height / 2, 0, 0));
    const { pointerId, clientX, clientY } = event;
    let changes: Record<string, PresetGeometry> | null = null;

    const move = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId) return;
      const dx = pointer.clientX - clientX;
      const dy = pointer.clientY - clientY;
      if (!changes && Math.hypot(dx, dy) < 4) return;
      if (!changes) {
        setPresetDraggingId(id);
      }
      const horizontal = edge === "left" || edge === "right";
      const aligned = snapEnabled
        ? edge
          ? alignCanvasResize(startRect, targets, dx, dy, 6, { x: horizontal, y: !horizontal, left: edge === "left", top: edge === "top" })
          : alignCanvasRect(startRect, targets, dx, dy, 6)
        : null;
      let moveX = dx + (aligned?.adjustX ?? 0);
      let moveY = dy + (aligned?.adjustY ?? 0);
      if (movingCard) {
        // Keep a section of the main card reachable even when the whole group moves.
        const rect = movingCard.rect;
        const visibleX = Math.min(96, rect.width, viewportRect.width / 2);
        const visibleY = Math.min(96, rect.height, viewportRect.height / 2);
        moveX = clamp(moveX, viewportRect.left + visibleX - rect.right, viewportRect.right - visibleX - rect.left);
        moveY = clamp(moveY, viewportRect.top + visibleY - rect.bottom, viewportRect.bottom - visibleY - rect.top);
      }
      changes = {};
      for (const { key, rect, width, height: originalHeight, before, axes } of entries) {
        const footprint = before.footprint ?? { width, height: originalHeight };
        const scaleX = width ? rect.width / width : 1;
        const scaleY = originalHeight ? rect.height / originalHeight : 1;
        const deltaX = moveX / (scaleX || 1);
        const deltaY = moveY / (scaleY || 1);
        if (!edge) {
          const gridX = ids.length === 1 && snapEnabled && aligned?.guideX === undefined ? 4 : 1;
          const gridY = ids.length === 1 && snapEnabled && aligned?.guideY === undefined ? 4 : 1;
          changes[key] = {
            ...before,
            x: presetCoordinate(before.x + Math.round(deltaX / gridX) * gridX),
            y: presetCoordinate(before.y + Math.round(deltaY / gridY) * gridY),
          };
        } else if (key.endsWith("_character")) {
          const isMcChar = key === "widget:mc_character";
          const ratio = isMcChar ? 0.68 : 0.85;
          const baseH = originalHeight > 0 ? originalHeight : isMcChar ? 190 : 200;
          const rawNextH = horizontal
            ? (width + (edge === "left" ? -deltaX : deltaX)) / ratio
            : baseH + (edge === "top" ? -deltaY : deltaY);
          const nextH = clamp(Math.round(rawNextH), 80, 420);
          const nextW = Math.round(nextH * ratio);
          changes[key] = {
            ...before,
            height: nextH,
            width: undefined,
            footprint: undefined,
            x: horizontal && edge === "left" ? presetCoordinate(before.x + (width - nextW)) : before.x,
            y: !horizontal && edge === "top" ? presetCoordinate(before.y + (baseH - nextH) / 2) : before.y,
          };
        } else if (horizontal && axes.width) {
          const maxWidth = key === "avatar" ? Math.max(width, 220) : Math.min(960, Math.floor(stageRect.width / scaleX));
          const nextWidth = clamp(Math.round(width + (edge === "left" ? -deltaX : deltaX)), key === "card" ? 220 : 36, Math.max(220, maxWidth));
          changes[key] = {
            ...before,
            footprint: key === "card" ? undefined : footprint,
            width: nextWidth,
            x: presetCoordinate(before.x + (edge === "left" ? width - nextWidth : 0)),
          };
        } else if (edge === "top" && axes.proportional && originalHeight > 0) {
          const factor = clamp(1 - deltaY / originalHeight, 36 / width, 960 / width);
          changes[key] = {
            ...before, footprint, width: Math.round(width * factor),
            widgetScale: (before.widgetScale ?? 1) * factor,
            y: presetCoordinate(before.y + originalHeight * (1 - factor)),
          };
        } else if (!horizontal && axes.height) {
          const height = clamp(Math.round(originalHeight + (edge === "top" ? -deltaY : deltaY)), key === "card" ? 120 : 72, 900);
          changes[key] = { ...before, footprint: key === "card" ? undefined : footprint, height, y: presetCoordinate(before.y + (edge === "top" ? originalHeight - height : 0)) };
        }
      }
      setPresetDraft(changes);
      setPresetGuides({
        x: aligned?.guideX === undefined ? undefined : aligned.guideX - stageRect.left,
        y: aligned?.guideY === undefined ? undefined : aligned.guideY - stageRect.top,
      });
    };

    const pointerFrames = trackPointerFrame(pointerId, move);
    const end = (pointer: PointerEvent) => {
      if (pointer.pointerId !== pointerId) return;
      window.removeEventListener("pointermove", pointerFrames.enqueue);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      pointerFrames.finish(pointer.type === "pointerup");
      setPresetDraggingId(null);
      setPresetDraft(null);
      setPresetGuides({});
      if (pointer.type === "pointercancel") return;
      setBackgroundSelected(false);
      if (changes) {
        const committed = changes;
        if (Object.keys(committed).length) {
          patch((profile) => {
            const sanitized: Record<string, PresetGeometry> = {};
            let nextProfile = profile;
            for (const [k, geom] of Object.entries(committed)) {
              if ((k === "widget:mc_character" || k === "widget:roblox_character") && typeof geom.height === "number") {
                const pKey = k === "widget:mc_character" ? "minecraft" : "roblox";
                const existingCard = nextProfile.widgets?.platformCards?.[pKey];
                if (existingCard) {
                  nextProfile = {
                    ...nextProfile,
                    widgets: {
                      ...nextProfile.widgets,
                      platformCards: {
                        ...nextProfile.widgets.platformCards,
                        [pKey]: {
                          ...existingCard,
                          characterSize: clamp(Math.round(geom.height), 80, 420),
                        },
                      },
                    },
                  };
                }
                sanitized[k] = { ...geom, height: undefined, width: undefined, footprint: undefined };
              } else {
                sanitized[k] = geom;
              }
            }
            return withPresetGeometry(nextProfile, sanitized);
          }, false);
        }
        setPresetSelectedIds(ids);
        setPresetInspectorOpen(true);
      } else if (!edge) {
        if (extend) {
          const nextIds = alreadySelected ? ids.filter((key) => key !== id) : ids;
          setPresetSelectedIds(nextIds);
          setPresetPicker(null);
          setPresetInspectorOpen(nextIds.length > 0);
        } else {
          openPresetInspector(id);
        }
      }
    };
    window.addEventListener("pointermove", pointerFrames.enqueue);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const handlePresetPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    backgroundPress.current = null;
    if (!editing || event.button !== 0 || !(event.target instanceof Element)) return;
    if (event.target.closest("[data-preset-ui], input, textarea, select, [role='slider'], [contenteditable='true']")) return;
    const linkId = event.target.closest<HTMLElement>("[data-preset-link]")?.dataset.presetLink;
    const directId = linkId || event.target.closest<HTMLElement>("[data-preset-container]")?.dataset.presetContainer;

    // Small elements (views, badges, share, single links) can be hard to hit by exact pixel
    // or can sit next to wider sibling boxes. Check nearby/overlapping non-card containers
    // with a generous hit-pad for compact items and prefer the smallest hit target.
    let resolvedId = directId;
    const stage = presetStageRef.current;
    if (stage && (!directId || directId === "card" || directId === "links")) {
      const { clientX, clientY } = event;
      const candidates: { id: string; area: number; direct: boolean }[] = [];
      for (const el of stage.querySelectorAll<HTMLElement>("[data-preset-container]")) {
        const cid = el.dataset.presetContainer;
        if (!cid || cid === "card") continue;
        const rect = el.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) continue;
        const isCompact = rect.width < 110 || rect.height < 44;
        const pad = isCompact ? 8 : 0;
        const inDirect =
          clientX >= rect.left && clientX <= rect.right && clientY >= rect.top && clientY <= rect.bottom;
        const inPadded =
          inDirect ||
          (pad > 0 &&
            clientX >= rect.left - pad &&
            clientX <= rect.right + pad &&
            clientY >= rect.top - pad &&
            clientY <= rect.bottom + pad);
        if (inPadded) {
          candidates.push({ id: cid, area: rect.width * rect.height, direct: inDirect });
        }
      }
      if (candidates.length > 0) {
        candidates.sort((a, b) => {
          if (a.direct !== b.direct) return a.direct ? -1 : 1;
          return a.area - b.area;
        });
        const best = candidates[0];
        if (!directId || directId === "card" || best.id !== directId) {
          resolvedId = best.id;
        }
      }
    }

    if (resolvedId) {
      startPresetGesture(event, resolvedId);
    } else {
      startBackgroundPress(event);
    }
  };

  const preventPresetNavigation = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!editing || !(event.target instanceof Element)) return;
    const control = event.target.closest("a, button");
    if (control?.closest("[data-preset-container]") && !control.closest("[data-preset-ui]")) {
      event.preventDefault();
      event.stopPropagation();
    }
  };

  const handleSelectDesign = (raw: string) => {
    const design = raw as CardDesignId;
    if (design === activeDesign) return;
    setBackgroundSelected(false);
    setSelectedIds([]);
    setGearOpen(false);
    setPresetSelection(null);
    setPresetInspectorOpen(false);
    setPresetDraggingId(null);
    setPickerTarget(null);
    setPresetPicker(null);
    undoStackRef.current = [];
    redoStackRef.current = [];
    lastHistoryPushRef.current = 0;
    syncHistoryState();
    rawPatch((p) => switchCardDesign(p, design));
  };

  const updateItem = (
    id: string,
    updater: (cur: CustomCanvasItem) => CustomCanvasItem,
    coalesce = true
  ) => {
    updateCanvas((c) => {
      const cur = c.items[id] ?? { x: 40, y: 40, z: 4 };
      return {
        ...c,
        items: {
          ...c.items,
          [id]: updater(cur),
        },
      };
    }, coalesce);
  };

  const removeElement = (selection: string) => {
    const info = parseCanvasItemKey(selection);
    const isBaseName = info.base === "name" && !info.variantId;
    const isBaseAvatar = info.base === "avatar" && !info.variantId;
    if (selection === "card" || isBaseAvatar || isBaseName) return;
    if (selection === "music") {
      // Destructive actions always get their own history entry (no 450ms coalescing).
      patch((p) => ({ ...p, music: { ...p.music, showPlayer: false } }), false);
    } else if (!selection.startsWith("widget:")) {
      if (info.variantId) {
        // Variants are stored keys, not defaults: delete them outright.
        updateCanvas((c) => {
          if (!(selection in c.items)) return c;
          const nextItems = { ...c.items };
          delete nextItems[selection];
          return { ...c, items: nextItems };
        }, false);
      } else {
        updateItem(selection, (item) => ({ ...item, hidden: true }), false);
      }
    } else {
      const id = selection.slice(7);
      patch((p) => disableWidgetInProfile(p, id), false);
    }
    setSelectedIds([]);
    setGearOpen(false);
    setPickerTarget((cur) => (cur?.id === selection ? null : cur));
  };

  const deleteButton = (selection: string) => (
    <button type="button" aria-label="Remove element" title="Remove element"
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => { event.stopPropagation(); removeElement(selection); }}
      className="absolute -bottom-3 -left-3 z-40 flex h-6 w-6 items-center justify-center rounded-full bg-white text-black shadow-lg hover:bg-red-200">
      <X className="h-3.5 w-3.5" />
    </button>
  );

  const handleResetDesign = () => {
    setBackgroundSelected(false);
    setSelectedIds([]);
    setGearOpen(false);
    setPresetSelection(null);
    setPresetInspectorOpen(false);
    setPickerTarget(null);
    setPresetPicker(null);
    patch((profile) => resetCardDesign(profile, DEFAULT_PROFILE_CONFIG), false);
  };

  const visibleSocials = useMemo(
    () => config.socials.filter((s) => s.visible),
    [config.socials]
  );
  const togglePresetLinkGrouping = () => {
    const separated = Boolean(config.customCanvas?.presetLinksSeparated?.[config.appearance.layout]);
    patch((profile) => {
      const canvas = resolveCustomCanvas(profile);
      return {
        ...profile,
        customCanvas: {
          ...canvas,
          presetLinksSeparated: { ...canvas.presetLinksSeparated, [profile.appearance.layout]: !separated },
        },
      };
    }, false);
    setPresetPicker(null);
    setPresetSelection(separated ? "links" : `link:${visibleSocials[0].id}`);
    setPresetInspectorOpen(true);
  };

  const linkLayout = useMemo(
    () => resolveCanvasLinkGroups(canvas, visibleSocials),
    [canvas, visibleSocials]
  );
  const separatedLinkSet = useMemo(
    () => new Set(linkLayout.separated.map((s) => s.id)),
    [linkLayout.separated]
  );
  const hasVisibleVerified = useMemo(
    () => config.badges.some((b) => b.visible && b.id === "official-verified"),
    [config.badges]
  );
  const verifiedPos = config.appearance.verifiedPosition ?? "badges";

  const visibleBadges = useMemo(() => {
    const order = config.appearance.badgeOrder ?? [];
    return [...config.badges]
      .filter((b) => {
        if (!b.visible) return false;
        if (b.id === "official-verified" && (verifiedPos === "left" || verifiedPos === "right")) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aKey = a.id.replace(/^official-/, "");
        const bKey = b.id.replace(/^official-/, "");
        const ai = order.indexOf(aKey);
        const bi = order.indexOf(bKey);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return a.order - b.order;
      });
  }, [config.badges, config.appearance.badgeOrder, verifiedPos]);
  const musicVisible = hasConfiguredMusic(config);
  const unifiedMusic = useMemo(() => buildUnifiedMusicPlaylists(config), [config]);

  const officialBadgeOwnedSet = useMemo(() => {
    if (memberOfficialBadges !== undefined) {
      return new Set<OfficialBadgeId>(memberOfficialBadges);
    }
    const set = new Set<OfficialBadgeId>();
    for (const b of config.badges) {
      if (!b.id.startsWith("official-")) continue;
      const raw = b.id.slice("official-".length) as OfficialBadgeId;
      if ((OFFICIAL_BADGE_IDS as readonly string[]).includes(raw)) set.add(raw);
    }
    return set;
  }, [memberOfficialBadges, config.badges]);
  const officialBadgeHiddenSet = useMemo(
    () => new Set<OfficialBadgeId>(memberHiddenBadges ?? []),
    [memberHiddenBadges]
  );

  const badgePickerItems = useMemo<PickerItem[]>(() => {
    const items: PickerItem[] = [];
    const seenOfficial = new Set<string>();
    for (const b of visibleBadges) {
      if (b.id.startsWith("official-")) seenOfficial.add(b.id.slice("official-".length));
      items.push({
        id: b.id,
        label: b.name,
        icon: b.iconUrl ? (
          <img src={b.iconUrl} alt="" className="h-5 w-5 object-contain" draggable={false} />
        ) : (
          <BadgeVectorIcon name={b.iconName} className="h-5 w-5" />
        ),
      });
    }
    for (const id of OFFICIAL_BADGE_IDS) {
      if (seenOfficial.has(id)) continue;
      const meta = OFFICIAL_BADGE_CATALOG[id];
      const owned = officialBadgeOwnedSet.has(id);
      items.push({
        id: `official-${id}`,
        label: meta.label,
        icon: <img src={meta.iconUrl} alt="" className="h-5 w-5 object-contain" draggable={false} />,
        locked: true,
        hint: officialBadgeHiddenSet.has(id)
          ? "Hidden"
          : owned
            ? "Not in Badges"
            : undefined,
      });
    }
    return items;
  }, [visibleBadges, officialBadgeOwnedSet, officialBadgeHiddenSet]);

  const linkPickerItems = useMemo<PickerItem[]>(
    () =>
      visibleSocials.map((s) => {
        const platformName = SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.name;
        return {
          id: s.id,
          label: platformName || s.label || s.platform,
          icon: <SocialPlatformIcon platform={s.platform} colored className="h-4 w-4" />,
        };
      }),
    [visibleSocials]
  );

  const socialDisplayName = (socialId?: string): string => {
    const social = visibleSocials.find((s) => s.id === socialId);
    if (!social) return "Link";
    const platformName = SOCIAL_PLATFORMS.find((p) => p.id === social.platform)?.name;
    return platformName || social.label || social.platform;
  };

  const variantLabelFor = (key: string): string => {
    const info = parseCanvasItemKey(key);
    if (info.base === "link") return socialDisplayName(info.socialId);
    return BASE_VARIANT_LABELS[info.base] ?? info.base;
  };

  const materializeVariantStyle = (item: CustomCanvasItem, info: ReturnType<typeof parseCanvasItemKey>) => {
    let style = item.style
      ? (JSON.parse(JSON.stringify(item.style)) as NonNullable<CustomCanvasItem["style"]>)
      : undefined;
    if (info.base === "badges") {
      style = {
        ...(style ?? {}),
        badgeIds: selectBadgesForItem(item, visibleBadges).map((b) => b.id),
      };
    } else if (info.base === "links") {
      style = {
        ...(style ?? {}),
        linkIds: selectLinksForItem(item, visibleSocials, linkLayout.grouped).map((s) => s.id),
      };
    }
    return style;
  };

  const addVariantFromSnapshot = (
    source: {
      base: string;
      socialId?: string;
      style?: CustomCanvasItem["style"];
      w?: number;
      h?: number;
      x: number;
      y: number;
      z: number;
    },
    offset: number
  ): string | null => {
    const existingKeys = Object.keys(canvas.items);
    if (existingKeys.length >= MAX_CANVAS_ITEMS) {
      flashHint(`Canvas item limit reached (${MAX_CANVAS_ITEMS})`);
      return null;
    }
    const vid = nextVariantId(existingKeys);
    const newKey =
      source.base === "link"
        ? `link:${source.socialId ?? ""}:${vid}`
        : `${source.base}:${vid}`;
    const styleCopy = source.style
      ? (JSON.parse(JSON.stringify(source.style)) as CustomCanvasItem["style"])
      : undefined;
    const x = clamp(source.x + offset, -40, Math.max(-40, canvas.cardW - 24));
    const y = clamp(source.y + offset, -20, Math.max(-20, canvas.cardH - 20));
    const z = clamp(source.z + 1, 1, 50);
    updateCanvas((c) => ({
      ...c,
      items: {
        ...c.items,
        [newKey]: {
          x,
          y,
          ...(source.w !== undefined ? { w: source.w } : {}),
          ...(source.h !== undefined ? { h: source.h } : {}),
          z,
          hidden: false,
          ...(styleCopy ? { style: styleCopy } : {}),
        },
      },
    }));
    return newKey;
  };

  const duplicateVariant = (selection: string) => {
    const info = parseCanvasItemKey(selection);
    if (!VARIANT_STYLE_BASES.has(info.base)) return;
    const it = canvas.items[selection];
    if (!it) return;
    if (info.base === "link" && !visibleSocials.some((s) => s.id === info.socialId)) return;
    const newKey = addVariantFromSnapshot(
      {
        base: info.base,
        socialId: info.socialId,
        style: materializeVariantStyle(it, info),
        w: it.w,
        h: it.h,
        x: it.x,
        y: it.y,
        z: it.z ?? 4,
      },
      16
    );
    if (!newKey) return;
    setSelectedIds([newKey]);
    setPickerTarget(null);
    flashHint(`Duplicated ${variantLabelFor(selection)}`);
  };

  const copySelectionToClipboard = (): boolean => {
    const current =
      selectedIds.length > 0 ? selectedIds[selectedIds.length - 1] : null;
    if (!current || current === "card" || current === "music" || current.startsWith("widget:")) {
      return false;
    }
    const info = parseCanvasItemKey(current);
    if (!VARIANT_STYLE_BASES.has(info.base)) return false;
    const it = canvas.items[current];
    if (!it) return false;
    if (info.base === "link" && !visibleSocials.some((s) => s.id === info.socialId)) return false;
    const label = variantLabelFor(current);
    clipboardRef.current = {
      base: info.base,
      socialId: info.socialId,
      style: materializeVariantStyle(it, info),
      w: it.w,
      h: it.h,
      x: it.x,
      y: it.y,
      z: it.z ?? 4,
      label,
      pasteCount: 0,
    };
    flashHint(`Copied ${label} — Ctrl+V to paste a variant`);
    return true;
  };

  const pasteVariantFromClipboard = (): boolean => {
    const clip = clipboardRef.current;
    if (!clip) return false;
    if (clip.base === "link" && !visibleSocials.some((s) => s.id === clip.socialId)) {
      return false;
    }
    const offset = 16 * (clip.pasteCount + 1);
    const newKey = addVariantFromSnapshot(
      {
        base: clip.base,
        socialId: clip.socialId,
        style: clip.style,
        w: clip.w,
        h: clip.h,
        x: clip.x,
        y: clip.y,
        z: clip.z,
      },
      offset
    );
    if (!newKey) return true;
    clip.pasteCount += 1;
    setSelectedIds([newKey]);
    setGearOpen(false);
    setPickerTarget(null);
    flashHint(`Pasted ${variantLabelFor(newKey)}`);
    return true;
  };

  clipboardOpsRef.current = { copy: copySelectionToClipboard, paste: pasteVariantFromClipboard };

  const togglePickerItem = (targetId: string, kind: "badges" | "links", optionId: string) => {
    updateItem(targetId, (cur) => {
      const style = { ...(cur.style ?? {}) };
      if (kind === "badges") {
        const current = style.badgeIds ?? visibleBadges.map((b) => b.id);
        const next = new Set(current);
        if (next.has(optionId)) next.delete(optionId);
        else next.add(optionId);
        style.badgeIds = visibleBadges.map((b) => b.id).filter((id) => next.has(id));
      } else {
        const current = style.linkIds ?? linkLayout.grouped.map((s) => s.id);
        const next = new Set(current);
        if (next.has(optionId)) next.delete(optionId);
        else next.add(optionId);
        style.linkIds = visibleSocials.map((s) => s.id).filter((id) => next.has(id));
      }
      return { ...cur, style };
    });
  };

  const openPickerFor = (targetId: string, kind: "badges" | "links") => {
    setPickerTarget((cur) =>
      cur && cur.id === targetId && cur.kind === kind ? null : { id: targetId, kind }
    );
  };

  useEffect(() => {
    if (!pickerTarget) return;
    if (!selectedIds.includes(pickerTarget.id) || !canvas.items[pickerTarget.id]) {
      setPickerTarget(null);
    }
  }, [selectedIds, pickerTarget, canvas.items]);

  const cardCoords = resolveAnchorCoords(
    canvas.cardAnchor,
    canvas.cardW,
    canvas.cardH,
    canvas.cardX,
    canvas.cardY
  );
  const musicGap =
    config.music.styleSettings?.[config.music.playerStyle ?? "dock"]?.playerGap ??
    config.music.playerGap ??
    16;
  const musicCoords = resolveMusicAnchorCoords(
    canvas.musicAnchor,
    canvas.musicWidth ?? 300,
    84,
    canvas.musicX,
    canvas.musicY,
    { x: cardCoords.x, y: cardCoords.y, w: canvas.cardW, h: canvas.cardH },
    musicGap
  );
  const musicPosStyle = resolveMusicAnchorStyle(
    canvas.musicAnchor,
    canvas.musicX,
    canvas.musicY,
    { x: cardCoords.x, y: cardCoords.y, w: canvas.cardW, h: canvas.cardH },
    musicGap,
    undefined,
    config.music.playerStyle
  );

  const dragStateRef = useRef<{
    kind:
      | "card-move"
      | "card-resize"
      | "music-move"
      | "music-resize"
      | "items-move"
      | "item-resize"
      | "widget-move"
      | "widget-resize";
    startClientX: number;
    startClientY: number;
    origCardX: number;
    origCardY: number;
    origCardW: number;
    origCardH: number;
    origMusicX: number;
    origMusicY: number;
    origMusicW: number;
    origMusicH: number;
    widgetId?: string;
    origWidgetX?: number;
    origWidgetY?: number;
    origWidgetW?: number;
    itemIds: string[];
    origItems: Record<string, { x: number; y: number; w: number; h: number }>;
    resizeEdge?: "se" | "e" | "w" | "s" | "n";
    /** All selected ids at drag start (used for group movement). */
    moveIds: string[];
    groupMove: boolean;
    /** Widget ids that move independently (not following a selected card). */
    moveWidgetIds: string[];
    /** Free widgets currently placed inside the main card that ride along when the card moves. */
    attachedWidgetIds: string[];
    /** True when the free music player sits inside the main card and rides along with it. */
    attachedMusic: boolean;
    origWidgets: Record<string, { x: number; y: number; w: number }>;
    musicMovesWithDrag: boolean;
    itemsMoveWithDrag: boolean;
    toggleOnClick?: string;
  } | null>(null);

  /** Widgets anchored to the card ride along whenever the card itself moves. */
  const widgetFollowsCardOnMove = (wid: string): boolean => {
    if (wid === "mc_character" || wid === "roblox_character") {
      const cardCfg =
        wid === "mc_character"
          ? config.widgets?.platformCards?.minecraft
          : config.widgets?.platformCards?.roblox;
      const defaultSide =
        wid === "mc_character" ? (cardCfg?.characterSide ?? "right") : (cardCfg?.characterSide ?? "left");
      const anchor =
        canvas.widgetLayouts?.[wid]?.anchor ??
        (defaultSide === "left" ? "left-of-card" : "right-of-card");
      return anchor === "left-of-card" || anchor === "right-of-card";
    }
    const slot =
      (config.widgets?.placement?.[wid] as WidgetPlacementSlot | undefined) ?? "bottom";
    const anchor = getWidgetEffectiveAnchor(wid, slot);
    // Corner/stage anchors are positioned against the stage, so only the
    // in-flow above/below slots actually travel with the card.
    return anchor === "above-container" || anchor === "below-container";
  };

  const startDrag = (
    e: React.PointerEvent,
    kind:
      | "card-move"
      | "card-resize"
      | "music-move"
      | "music-resize"
      | "items-move"
      | "item-resize"
      | "widget-move"
      | "widget-resize",
    targetId?: string,
    resizeEdge: "se" | "e" | "w" | "s" | "n" = "se"
  ) => {
    if (!editing) return;
    if (e.button !== 0) {
      e.stopPropagation();
      return;
    }
    backgroundPress.current = null;
    e.preventDefault();
    e.stopPropagation();

    const isMoveKind =
      kind === "card-move" ||
      kind === "music-move" ||
      kind === "widget-move" ||
      kind === "items-move";
    const targetKey =
      kind === "card-move"
        ? "card"
        : kind === "music-move"
          ? "music"
          : kind === "widget-move" && targetId
            ? `widget:${targetId}`
            : kind === "items-move" && targetId
              ? targetId
              : null;
    if (targetKey) {
      if (targetKey !== primarySelection) setPickerTarget(null);
    }
    const ctrlOrMeta = e.ctrlKey || e.metaKey;
    const extendSelection = ctrlOrMeta || e.shiftKey;
    let activeIds = selectedIds;
    let toggleOnClick: string | undefined;

    if (isMoveKind && targetKey) {
      const already = selectedIds.includes(targetKey);
      if (ctrlOrMeta) {
        // Ctrl/Cmd adds the container to the selection (or keeps it) so several
        // containers can be selected and dragged together. A click without drag
        // on an already-selected member toggles it off on pointerup.
        if (already) {
          if (selectedIds.length > 1) toggleOnClick = targetKey;
        } else activeIds = [...selectedIds, targetKey];
      } else if (e.shiftKey && kind === "items-move") {
        // Shift keeps the legacy multi-select for card elements.
        if (!already) {
          activeIds = [
            ...selectedIds.filter(
              (id) => id !== "card" && id !== "music" && !id.startsWith("widget:")
            ),
            targetKey,
          ];
        }
      } else if (!already && !(selectedIds.includes("card") && kind === "items-move")) {
        activeIds = [targetKey];
      }
    } else if (kind.endsWith("-resize") && targetId && selectedIds.length > 1 && selectedIds.includes(kind === "widget-resize" ? `widget:${targetId}` : targetId)) {
      activeIds = selectedIds;
    } else if (kind === "item-resize" && targetId) {
      if (selectedIds.length > 1 && selectedIds.includes(targetId)) {
        // Resizing any member of a multi-selection resizes the whole selected
        // group while keeping the selection so the primary handle stays put.
        activeIds = [
          targetId,
          ...selectedIds.filter(
            (id) => id !== targetId && id !== "card" && id !== "music" && !id.startsWith("widget:")
          ),
        ];
      } else {
        activeIds = [targetId];
        setSelectedIds(activeIds);
      }
    } else if (kind === "card-resize") {
      activeIds = ["card"];
      setSelectedIds(activeIds);
    } else if (kind === "music-resize") {
      activeIds = ["music"];
      setSelectedIds(activeIds);
    } else if (kind === "widget-resize" && targetId) {
      activeIds = [`widget:${targetId}`];
      setSelectedIds(activeIds);
    }

    const itemIds =
      isMoveKind
        ? activeIds.filter((id) => id !== "card" && id !== "music" && !id.startsWith("widget:"))
        : kind === "item-resize" && targetId
          ? activeIds.filter((id) => id !== "card" && id !== "music" && !id.startsWith("widget:"))
          : [];

    const origItems: Record<string, { x: number; y: number; w: number; h: number }> = {};
    for (const id of itemIds) {
      const it = canvas.items[id] ?? { x: 40, y: 40, w: 120, h: 40 };
      origItems[id] = { x: it.x, y: it.y, w: it.w ?? 160, h: it.h ?? 48 };
    }

    const stageRect = stageElRef.current?.getBoundingClientRect();
    // The stage has a hairline border; absolute children are laid out from its
    // padding box, so the border must be removed before converting screen
    // coordinates back to canvas units (otherwise every read is off by 1px).
    const dragScale = stageScale > 0.05 ? stageScale : 1;
    const stageBorderX = (stageElRef.current?.clientLeft ?? 0) * dragScale;
    const stageBorderY = (stageElRef.current?.clientTop ?? 0) * dragScale;
    const stageOriginX = stageRect ? stageRect.left + stageBorderX : 0;
    const stageOriginY = stageRect ? stageRect.top + stageBorderY : 0;

    // A grouped links row auto-fits its chips (`width: max-content`), so its
    // saved `w` can be smaller than the rendered box. Start resizes from the
    // measured width so the edge tracks the pointer 1:1 instead of dead-zoning.
    if (kind === "item-resize") {
      for (const id of itemIds) {
        if (parseCanvasItemKey(id).base !== "links") continue;
        const itemEl = stageElRef.current?.querySelector<HTMLElement>(
          `[data-canvas-item="${id}"]`
        );
        if (stageRect && itemEl) {
          const measured = Math.round(itemEl.getBoundingClientRect().width / dragScale);
          if (Number.isFinite(measured) && measured > 0) {
            origItems[id] = { ...origItems[id], w: measured };
          }
        }
      }
    }

    const origWidgets: Record<string, { x: number; y: number; w: number }> = {};
    const cardMoving = isMoveKind && activeIds.includes("card");
    const widgetFollowsCard = widgetFollowsCardOnMove;
    const selectedWidgetIds = activeIds
      .filter((id) => id.startsWith("widget:"))
      .map((id) => id.slice(7));

    // Detect free widgets placed inside the card so they move together with the card.
    const attachedWidgetIds: string[] = [];
    if (cardMoving && stageRect) {
      const cardL = cardCoords.x;
      const cardT = cardCoords.y;
      const cardR = cardCoords.x + canvas.cardW;
      const cardB = cardCoords.y + canvas.cardH;
      for (const el of stageElRef.current?.querySelectorAll<HTMLElement>("[data-custom-widget-box]") ?? []) {
        const wid = el.dataset.customWidgetBox;
        if (!wid || widgetFollowsCard(wid)) continue;
        const wRect = el.getBoundingClientRect();
        const wx = Math.round((wRect.left - stageOriginX) / dragScale);
        const wy = Math.round((wRect.top - stageOriginY) / dragScale);
        const ww = Math.max(48, Math.round(wRect.width / dragScale));
        const wh = Math.max(24, Math.round(wRect.height / dragScale));
        const cx = wx + ww / 2;
        const cy = wy + wh / 2;
        if (cx >= cardL && cx <= cardR && cy >= cardT && cy <= cardB) {
          attachedWidgetIds.push(wid);
        }
      }
    }

    const widgetOrigIds = Array.from(
      new Set([
        ...(isMoveKind ? selectedWidgetIds : kind === "widget-resize" && targetId ? [targetId] : []),
        ...attachedWidgetIds,
      ])
    );
    for (const wid of widgetOrigIds) {
      const existingLayout = canvas.widgetLayouts?.[wid];
      let wx = existingLayout?.anchor === "free" ? existingLayout.x : cardCoords.x;
      let wy =
        existingLayout?.anchor === "free"
          ? existingLayout.y
          : cardCoords.y + canvas.cardH + 12;
      let ww = Math.max(48, existingLayout?.w ?? canvas.cardW);
      const targetEl = stageElRef.current?.querySelector<HTMLElement>(
        `[data-custom-widget-box="${wid}"]`
      );
      if (stageRect && targetEl) {
        const wRect = targetEl.getBoundingClientRect();
        wx = Math.round((wRect.left - stageOriginX) / dragScale);
        wy = Math.round((wRect.top - stageOriginY) / dragScale);
        const measuredW = Math.max(48, Math.round(wRect.width / dragScale));
        ww =
          kind === "widget-resize"
            ? measuredW
            : Math.max(48, existingLayout?.w ?? measuredW);
      }
      origWidgets[wid] = { x: wx, y: wy, w: ww };
    }
    const targetWidgetOrig =
      (kind === "widget-move" || kind === "widget-resize") && targetId
        ? origWidgets[targetId]
        : undefined;
    const origWidgetX = targetWidgetOrig?.x ?? cardCoords.x;
    const origWidgetY = targetWidgetOrig?.y ?? cardCoords.y + canvas.cardH + 12;
    const origWidgetW = targetWidgetOrig?.w ?? canvas.cardW;

    // Music can be auto-width (compact pills) or anchored by its center/right
    // edge, so resolve its drag origin from the rendered box instead of config.
    const musicBoxEl = stageElRef.current?.querySelector<HTMLElement>("[data-music-box]");
    const musicBoxRect = musicBoxEl?.getBoundingClientRect();
    const origMusicX =
      stageRect && musicBoxRect
        ? Math.round((musicBoxRect.left - stageOriginX) / dragScale)
        : musicCoords.x;
    const origMusicY =
      stageRect && musicBoxRect
        ? Math.round((musicBoxRect.top - stageOriginY) / dragScale)
        : musicCoords.y;
    const origMusicW =
      stageRect && musicBoxRect
        ? Math.round(musicBoxRect.width / dragScale)
        : (canvas.musicWidth ?? 300);
    const origMusicH =
      canvas.musicHeight ?? (musicBoxRect ? Math.round(musicBoxRect.height / dragScale) : 160);

    const moveWidgetIds = isMoveKind
      ? Array.from(
          new Set([
            ...selectedWidgetIds.filter((wid) => !(cardMoving && widgetFollowsCard(wid))),
            ...attachedWidgetIds,
          ])
        )
      : [];
    // Only the in-flow music slots travel with the card automatically; if a free/stage
    // music container is placed inside the card, attach it so it rides along too.
    const musicFollowsCard =
      cardMoving &&
      (canvas.musicAnchor === "above-container" || canvas.musicAnchor === "below-container");
    const musicCenterX = origMusicX + origMusicW / 2;
    const musicCenterY = origMusicY + origMusicH / 2;
    const attachedMusic =
      cardMoving &&
      !musicFollowsCard &&
      Boolean(musicBoxRect) &&
      musicCenterX >= cardCoords.x &&
      musicCenterX <= cardCoords.x + canvas.cardW &&
      musicCenterY >= cardCoords.y &&
      musicCenterY <= cardCoords.y + canvas.cardH;
    const musicMovesWithDrag =
      isMoveKind && (activeIds.includes("music") || attachedMusic) && !musicFollowsCard;
    // Selected free widgets/items join any group drag; when the card is part of
    // the selection its child items and anchored widgets follow it automatically.
    const itemsMoveWithDrag = isMoveKind && itemIds.length > 0 && !cardMoving;
    const groupMove = isMoveKind && (activeIds.length > 1 || (cardMoving && kind !== "card-move"));

    dragStateRef.current = {
      kind,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origCardX: cardCoords.x,
      origCardY: cardCoords.y,
      origCardW: canvas.cardW,
      origCardH: canvas.cardH,
      origMusicX,
      origMusicY,
      origMusicW,
      origMusicH,
      widgetId: kind === "widget-move" || kind === "widget-resize" ? targetId : undefined,
      origWidgetX,
      origWidgetY,
      origWidgetW,
      itemIds,
      origItems,
      resizeEdge,
      moveIds: isMoveKind ? activeIds : [],
      groupMove,
      moveWidgetIds,
      attachedWidgetIds,
      attachedMusic,
      origWidgets,
      musicMovesWithDrag,
      itemsMoveWithDrag,
      toggleOnClick,
    };

    const dragStartSnap = takeSnapshot(configRef.current);
    const dragElement = e.currentTarget as HTMLElement;
    const isResizeKind =
      kind === "card-resize" ||
      kind === "music-resize" ||
      kind === "widget-resize" ||
      kind === "item-resize";
    // Resize handles sit on the container edge; alignment must measure the
    // container box itself, not the small handle.
    const alignBoxEl = isResizeKind
      ? (dragElement.closest<HTMLElement>("[data-align-box]") ?? dragElement)
      : dragElement;
    const startRect = alignBoxEl.getBoundingClientRect();
    const resizeGroup = isResizeKind && activeIds.length > 1
      ? Array.from(stageElRef.current?.querySelectorAll<HTMLElement>("[data-align-box]") ?? []).flatMap((element) => {
          const id = element.hasAttribute("data-main-card") ? "card"
            : element.hasAttribute("data-music-box") ? "music"
              : element.dataset.customWidgetBox ? `widget:${element.dataset.customWidgetBox}` : element.dataset.canvasItem;
          if (!id || !activeIds.includes(id) || id.endsWith("_character")) return [];
          const rect = element.getBoundingClientRect();
          return [{ id, width: Math.round(rect.width / dragScale), height: Math.round(rect.height / dragScale),
            x: Math.round((rect.left - stageOriginX) / dragScale), y: Math.round((rect.top - stageOriginY) / dragScale) }];
        })
      : [];

    const hasStage = !!stageElRef.current;
    const otherRects = Array.from(
      stageElRef.current?.querySelectorAll<HTMLElement>("[data-align-box]") ?? []
    )
      .filter((element) =>
        isResizeKind
          ? element !== alignBoxEl
          : element !== dragElement && !element.contains(dragElement) && !dragElement.contains(element)
      )
      .map((element) => element.getBoundingClientRect());
    let hasMoved = false;
    const pointerId = e.pointerId;
    const onMove = (ev: PointerEvent) => {
      if (ev.pointerId !== pointerId) return;
      const st = dragStateRef.current;
      if (!st) return;
      if (ev.buttons === 0) return;
      if (!hasMoved) {
        if (Math.hypot(ev.clientX - st.startClientX, ev.clientY - st.startClientY) < 4) {
          return;
        }
        hasMoved = true;
        inDragRef.current = true;
        // Moving a container pauses its 3D tilt until the drag ends.
        const movedContainerIds: string[] =
          kind === "card-resize"
            ? ["card"]
            : kind === "music-resize"
              ? ["music"]
              : kind === "widget-resize" && targetId
                ? [`widget:${targetId}`]
                : isMoveKind
                  ? activeIds.filter(
                      (id) => id === "card" || id === "music" || id.startsWith("widget:")
                    )
                  : [];
        if (movedContainerIds.length > 0) setDraggingContainerIds(movedContainerIds);
      }
      const screenDx = ev.clientX - st.startClientX;
      const screenDy = ev.clientY - st.startClientY;
      const isGroupDrag =
        st.groupMove &&
        (st.kind === "card-move" ||
          st.kind === "music-move" ||
          st.kind === "widget-move" ||
          st.kind === "items-move");
      const isResizeDrag =
        st.kind === "card-resize" ||
        st.kind === "music-resize" ||
        st.kind === "widget-resize" ||
        st.kind === "item-resize";
      const canAlign =
        snapEnabled &&
        (isResizeDrag
          ? hasStage
          : !isGroupDrag &&
            ["card-move", "music-move", "widget-move", "items-move"].includes(st.kind));
      // Resize compares only the dragged edge(s): card uses its active axes,
      // music/widget/item resize horizontally.
      const resizeAxes =
        st.kind === "card-resize"
          ? { x: st.resizeEdge !== "s" && st.resizeEdge !== "n", y: st.resizeEdge !== "e" && st.resizeEdge !== "w", left: st.resizeEdge === "w" }
          : { x: true, y: false, left: st.resizeEdge === "w" };
      const aligned = canAlign && st.resizeEdge !== "n" && !(st.kind === "music-resize" && st.resizeEdge === "s")
        ? isResizeDrag
          ? alignCanvasResize(startRect, otherRects, screenDx, screenDy, 6, resizeAxes)
          : alignCanvasRect(startRect, otherRects, screenDx, screenDy, 6)
        : null;
      const dx = (screenDx + (aligned?.adjustX ?? 0)) / stageScale;
      const dy = (screenDy + (aligned?.adjustY ?? 0)) / stageScale;
      const fromLeft = st.resizeEdge === "w";
      const resizeDx = (screenDx + (aligned?.adjustX ?? 0)) / dragScale * (fromLeft ? -1 : 1);
      const resizeDy = (screenDy + (aligned?.adjustY ?? 0)) / dragScale;
      const snapVal = (v: number) =>
        snapEnabled && aligned?.guideX === undefined && aligned?.guideY === undefined
          ? Math.round(v / 4) * 4
          : Math.round(v);
      const snapValX = (v: number) =>
        snapEnabled && aligned?.guideX === undefined ? Math.round(v / 4) * 4 : Math.round(v);
      const snapValY = (v: number) =>
        snapEnabled && aligned?.guideY === undefined ? Math.round(v / 4) * 4 : Math.round(v);
      const edgeTolerance = dragScale * 1.5 + 0.5;
      const findResizeGuideY = (edge: number): number | undefined => {
        let best: number | undefined;
        let bestDist = 7;
        for (const r of otherRects) {
          for (const line of [r.top, r.top + r.height / 2, r.top + r.height]) {
            const d = Math.abs(line - edge);
            if (d < bestDist) {
              bestDist = d;
              best = line;
            }
          }
        }
        return best;
      };
      let resizeGuideX: number | undefined;
      let resizeGuideY: number | undefined;

      if (resizeGroup.length > 1) {
        const widthChanged = st.resizeEdge !== "s" && st.resizeEdge !== "n";
        const heightChanged = (st.kind === "card-resize" || st.kind === "music-resize") && st.resizeEdge !== "e" && st.resizeEdge !== "w" &&
          (st.kind === "card-resize" || config.music.playerStyle === "lyrics") &&
          !(st.kind === "music-resize" && st.resizeEdge === "se");
        updateCanvas((current) => {
          const next = { ...current, items: { ...current.items }, widgetLayouts: { ...current.widgetLayouts } };
          for (const box of resizeGroup) {
            const width = Math.round(box.width + resizeDx);
            const height = Math.round(box.height + (st.resizeEdge === "n" ? -resizeDy : resizeDy));
            if (box.id === "card") {
              if (widthChanged) next.cardW = clamp(width, 260, 860);
              if (heightChanged) next.cardH = clamp(height, 220, 580);
              if (widthChanged || heightChanged) {
                next.cardAnchor = "free";
                next.cardX = box.x + (fromLeft ? box.width - next.cardW : 0);
                next.cardY = box.y + (heightChanged && st.resizeEdge === "n" ? box.height - next.cardH : 0);
              }
            } else if (box.id === "music") {
              if (widthChanged) next.musicWidth = clamp(width, 24, 820);
              const resizeHeight = heightChanged && config.music.playerStyle === "lyrics";
              if (resizeHeight) next.musicHeight = clamp(height, 120, 700);
              if (widthChanged || resizeHeight) {
                next.musicAnchor = "free";
                next.musicX = box.x + (fromLeft ? box.width - (next.musicWidth ?? box.width) : 0);
                next.musicY = box.y + (resizeHeight && st.resizeEdge === "n" ? box.height - next.musicHeight! : 0);
              }
            } else if ((widthChanged || (st.kind === "widget-resize" && st.resizeEdge === "n")) && box.id.startsWith("widget:")) {
              const id = box.id.slice(7);
              const layout = current.widgetLayouts?.[id];
              const proportional = st.kind === "widget-resize" && st.resizeEdge === "n";
              const w = clamp(proportional ? Math.round(box.width * height / Math.max(1, box.height)) : width, 96, 820);
              const originalScale = canvas.widgetLayouts?.[id]?.scale ?? 1;
              next.widgetLayouts[id] = {
                ...layout, anchor: "free", x: box.x + (fromLeft ? box.width - w : 0),
                y: box.y + (proportional ? Math.round(box.height * (1 - w / Math.max(1, box.width))) : 0), w,
                scale: proportional ? originalScale * w / Math.max(1, box.width) : originalScale,
              };
            } else if (widthChanged) {
              const item = current.items[box.id];
              if (!item) continue;
              const base = parseCanvasItemKey(box.id).base;
              const w = clamp(width, 36, Math.min(820, next.cardW));
              next.items[box.id] = { ...item, w,
                ...(fromLeft ? { x: box.x - (resizeGroup.some((entry) => entry.id === "card") ? next.cardX : st.origCardX) + box.width - w } : {}),
                ...(base === "links" ? { style: { ...item.style, linksFixedWidth: true } } : {}),
                ...(base === "avatar" ? { h: clamp(w, 40, 220) } : {}),
              };
            }
          }
          return next;
        });
      } else if (isGroupDrag) {
        // Group drag: move every selected container by the same rounded delta so
        // their relative layout never deforms, and clamp that delta collectively.
        const roundGlobal = (value: number) =>
          snapEnabled ? Math.round(value / 4) * 4 : Math.round(value);
        let gdx = roundGlobal(screenDx / stageScale);
        let gdy = roundGlobal(screenDy / stageScale);
        let minDx = -Infinity;
        let maxDx = Infinity;
        let minDy = -Infinity;
        let maxDy = Infinity;
        const addBounds = (
          origX: number,
          origY: number,
          minX: number,
          maxX: number,
          minY: number,
          maxY: number
        ) => {
          minDx = Math.max(minDx, minX - origX);
          maxDx = Math.min(maxDx, maxX - origX);
          minDy = Math.max(minDy, minY - origY);
          maxDy = Math.min(maxDy, maxY - origY);
        };
        const cardMoving = st.moveIds.includes("card");
        if (cardMoving) {
          addBounds(
            st.origCardX,
            st.origCardY,
            0,
            CUSTOM_STAGE_W - st.origCardW,
            0,
            CUSTOM_STAGE_H - st.origCardH
          );
        }
        if (st.musicMovesWithDrag) {
          addBounds(st.origMusicX, st.origMusicY, 0, CUSTOM_STAGE_W - 220, 0, CUSTOM_STAGE_H - 64);
        }
        for (const wid of st.moveWidgetIds) {
          const orig = st.origWidgets[wid];
          if (!orig) continue;
          addBounds(
            orig.x,
            orig.y,
            0,
            CUSTOM_STAGE_W - Math.min(orig.w, 200),
            0,
            CUSTOM_STAGE_H - 48
          );
        }
        if (st.itemsMoveWithDrag) {
          for (const id of st.itemIds) {
            const orig = st.origItems[id];
            if (!orig) continue;
            addBounds(
              orig.x,
              orig.y,
              -st.origCardX,
              CUSTOM_STAGE_W - st.origCardX - 24,
              -st.origCardY,
              CUSTOM_STAGE_H - st.origCardY - 20
            );
          }
        }
        if (Number.isFinite(minDx)) gdx = clamp(gdx, minDx, maxDx);
        else gdx = 0;
        if (Number.isFinite(minDy)) gdy = clamp(gdy, minDy, maxDy);
        else gdy = 0;
        updateCanvas((c) => {
          const next: CustomCanvasConfig = { ...c };
          if (cardMoving) {
            next.cardAnchor = "free";
            next.cardX = Math.round(st.origCardX + gdx);
            next.cardY = Math.round(st.origCardY + gdy);
          }
          if (st.musicMovesWithDrag) {
            next.musicAnchor = "free";
            next.musicX = Math.round(st.origMusicX + gdx);
            next.musicY = Math.round(st.origMusicY + gdy);
          }
          if (st.moveWidgetIds.length > 0) {
            const layouts = { ...(c.widgetLayouts ?? {}) };
            for (const wid of st.moveWidgetIds) {
              const orig = st.origWidgets[wid];
              if (!orig) continue;
              layouts[wid] = {
                ...(layouts[wid] ?? { anchor: "free", x: orig.x, y: orig.y }),
                anchor: "free",
                x: Math.round(orig.x + gdx),
                y: Math.round(orig.y + gdy),
                w: orig.w,
              };
            }
            next.widgetLayouts = layouts;
          }
          if (st.itemsMoveWithDrag && st.itemIds.length > 0) {
            const nextItems = { ...c.items };
            for (const id of st.itemIds) {
              const orig = st.origItems[id];
              if (!orig) continue;
              nextItems[id] = {
                ...(nextItems[id] ?? { x: orig.x, y: orig.y }),
                x: Math.round(orig.x + gdx),
                y: Math.round(orig.y + gdy),
              };
            }
            next.items = nextItems;
          }
          return next;
        });
        setGuides({});
      } else if (st.kind === "card-move") {
        let nx = clamp(snapVal(st.origCardX + dx), 0, CUSTOM_STAGE_W - st.origCardW);
        let ny = clamp(snapVal(st.origCardY + dy), 0, CUSTOM_STAGE_H - st.origCardH);
        const cx = Math.round((CUSTOM_STAGE_W - st.origCardW) / 2);
        const cy = Math.round((CUSTOM_STAGE_H - st.origCardH) / 2);
        const nextGuides: { x?: number; y?: number } = {};
        if (snapEnabled && Math.abs(nx - cx) <= 8) {
          nx = cx;
          nextGuides.x = CUSTOM_STAGE_W / 2;
        }
        if (snapEnabled && Math.abs(ny - cy) <= 8) {
          ny = cy;
          nextGuides.y = CUSTOM_STAGE_H / 2;
        }
        setGuides(nextGuides);
        const cardDeltaX = nx - st.origCardX;
        const cardDeltaY = ny - st.origCardY;
        updateCanvas((c) => {
          const next: CustomCanvasConfig = { ...c, cardAnchor: "free", cardX: nx, cardY: ny };
          if (st.attachedMusic) {
            next.musicAnchor = "free";
            next.musicX = Math.round(st.origMusicX + cardDeltaX);
            next.musicY = Math.round(st.origMusicY + cardDeltaY);
          }
          if (st.attachedWidgetIds.length > 0) {
            const layouts = { ...(c.widgetLayouts ?? {}) };
            for (const wid of st.attachedWidgetIds) {
              const orig = st.origWidgets[wid];
              if (!orig) continue;
              layouts[wid] = {
                ...(layouts[wid] ?? { anchor: "free", x: orig.x, y: orig.y }),
                anchor: "free",
                x: Math.round(orig.x + cardDeltaX),
                y: Math.round(orig.y + cardDeltaY),
                w: orig.w,
              };
            }
            next.widgetLayouts = layouts;
          }
          return next;
        });
      } else if (st.kind === "card-resize") {
        const nw =
          (st.resizeEdge === "s" || st.resizeEdge === "n")
            ? st.origCardW
            : clamp(snapValX(st.origCardW + resizeDx), 260, 860);
        const nh =
          st.resizeEdge === "e" || st.resizeEdge === "w"
            ? st.origCardH
            : clamp(snapValY(st.origCardH + (st.resizeEdge === "n" ? -resizeDy : resizeDy)), 220, 580);
        if (aligned) {
          if (
            aligned.guideX !== undefined &&
            Math.abs((fromLeft ? startRect.right - nw * dragScale : startRect.left + nw * dragScale) - aligned.guideX) <= edgeTolerance
          ) {
            resizeGuideX = aligned.guideX;
          }
          if (
            aligned.guideY !== undefined &&
            Math.abs(startRect.top + nh * dragScale - aligned.guideY) <= edgeTolerance
          ) {
            resizeGuideY = aligned.guideY;
          }
        }
        updateCanvas((c) => ({
          ...c,
          // Freeze the top-left while resizing so the dragged edge follows the
          // pointer 1:1 even when the card was centered/right-anchored.
          cardAnchor: "free",
          cardX: Math.round(st.origCardX + (fromLeft ? st.origCardW - nw : 0)),
          cardY: Math.round(st.origCardY + (st.resizeEdge === "n" ? st.origCardH - nh : 0)),
          cardW: nw,
          cardH: nh,
        }));
      } else if (st.kind === "music-move") {
        const nx = clamp(snapVal(st.origMusicX + dx), 0, CUSTOM_STAGE_W - 220);
        const ny = clamp(snapVal(st.origMusicY + dy), 0, CUSTOM_STAGE_H - 64);
        updateCanvas((c) => ({ ...c, musicAnchor: "free", musicX: nx, musicY: ny }));
      } else if (st.kind === "music-resize") {
        if (st.resizeEdge === "n" || st.resizeEdge === "s") {
          const height = clamp(snapValY(st.origMusicH + (st.resizeEdge === "n" ? -resizeDy : resizeDy)), 120, 700);
          updateCanvas((c) => ({ ...c, musicAnchor: "free", musicX: Math.round(st.origMusicX), musicY: Math.round(st.origMusicY + (st.resizeEdge === "n" ? st.origMusicH - height : 0)), musicHeight: height }));
        } else {
        const minMusicW = Math.min(64, Math.max(24, Math.round(st.origMusicW)));
        const nw = clamp(snapValX(st.origMusicW + resizeDx), minMusicW, 820);
        if (
          aligned?.guideX !== undefined &&
          Math.abs((fromLeft ? startRect.right - nw * dragScale : startRect.left + nw * dragScale) - aligned.guideX) <= edgeTolerance
        ) {
          resizeGuideX = aligned.guideX;
        }
        updateCanvas((c) => ({
          ...c,
          // Freeze the measured top-left so width changes don't shift anchored/centered players.
          musicAnchor: "free",
          musicX: Math.round(st.origMusicX + (fromLeft ? st.origMusicW - nw : 0)),
          musicY: Math.round(st.origMusicY),
          musicWidth: nw,
        }));
        }
      } else if (st.kind === "widget-move" && st.widgetId) {
        const wId = st.widgetId;
        const ww = st.origWidgetW ?? canvas.cardW;
        let nx = clamp(snapVal((st.origWidgetX ?? 0) + dx), 0, CUSTOM_STAGE_W - Math.min(ww, 200));
        const ny = clamp(snapVal((st.origWidgetY ?? 0) + dy), 0, CUSTOM_STAGE_H - 48);
        const nextGuides: { x?: number; y?: number } = {};
        const cardCenterX = Math.round(cardCoords.x + (canvas.cardW - ww) / 2);
        if (snapEnabled && Math.abs(nx - cardCenterX) <= 8) {
          nx = cardCenterX;
          nextGuides.x = cardCoords.x + canvas.cardW / 2;
        }
        setGuides(nextGuides);
        updateCanvas((c) => ({
          ...c,
          widgetLayouts: {
            ...(c.widgetLayouts ?? {}),
            [wId]: {
              ...(c.widgetLayouts?.[wId] ?? { anchor: "free", x: nx, y: ny }),
              anchor: "free",
              x: nx,
              y: ny,
              w: ww,
            },
          },
        }));
      } else if (st.kind === "widget-resize" && st.widgetId) {
        const wId = st.widgetId;
        if (wId === "mc_character" || wId === "roblox_character") {
          const ratio = wId === "mc_character" ? 0.68 : 0.85;
          const originalWidth = st.origWidgetW ?? Math.round((wId === "mc_character" ? 190 : 200) * ratio);
          const originalHeight = Math.max(1, startRect.height / dragScale);
          const verticalEdge = st.resizeEdge === "n" || st.resizeEdge === "s";
          const rawNextH = verticalEdge
            ? originalHeight + (st.resizeEdge === "n" ? -resizeDy : resizeDy)
            : (originalWidth + resizeDx) / ratio;
          const nextH = clamp(Math.round(rawNextH), 80, 420);
          const nextW = Math.round(nextH * ratio);
          updateCanvas((c) => ({
            ...c,
            widgetLayouts: {
              ...(c.widgetLayouts ?? {}),
              [wId]: {
                anchor: "free",
                x: Math.round((st.origWidgetX ?? cardCoords.x + canvas.cardW + 14) + (fromLeft ? originalWidth - nextW : 0)),
                y: Math.round((st.origWidgetY ?? cardCoords.y) + (st.resizeEdge === "n" ? originalHeight - nextH : 0)),
                w: nextW,
              },
            },
          }));
        } else {
          const originalWidth = st.origWidgetW ?? canvas.cardW;
          const originalHeight = Math.max(1, startRect.height / dragScale);
          const proportional = st.resizeEdge === "n";
          const nw = clamp(snapValX(proportional ? originalWidth * (1 - resizeDy / originalHeight) : originalWidth + resizeDx), 96, 820);
          if (
            aligned?.guideX !== undefined &&
            Math.abs((fromLeft ? startRect.right - nw * dragScale : startRect.left + nw * dragScale) - aligned.guideX) <= edgeTolerance
          ) {
            resizeGuideX = aligned.guideX;
          }
          updateCanvas((c) => ({
            ...c,
            widgetLayouts: {
              ...c.widgetLayouts,
              [wId]: {
                anchor: "free",
                x: (st.origWidgetX ?? cardCoords.x) + (fromLeft ? (st.origWidgetW ?? canvas.cardW) - nw : 0),
                y: Math.round((st.origWidgetY ?? cardCoords.y + canvas.cardH + 12) + (proportional ? originalHeight * (1 - nw / originalWidth) : 0)),
                w: nw,
                scale: (canvas.widgetLayouts?.[wId]?.scale ?? 1) * (proportional ? nw / originalWidth : 1),
              },
            },
          }));
        }
      } else if (st.kind === "items-move") {
        const nextGuides: { x?: number; y?: number } = {};
        updateCanvas((c) => {
          const nextItems = { ...c.items };
          for (const id of st.itemIds) {
            const orig = st.origItems[id];
            if (!orig) continue;
            let nx = clamp(
              snapVal(orig.x + dx),
              -st.origCardX,
              CUSTOM_STAGE_W - st.origCardX - 24
            );
            let ny = clamp(
              snapVal(orig.y + dy),
              -st.origCardY,
              CUSTOM_STAGE_H - st.origCardY - 20
            );
            if (st.itemIds.length === 1 && snapEnabled) {
              const centerTargetX = Math.round((c.cardW - orig.w) / 2);
              if (Math.abs(nx - centerTargetX) <= 6) {
                nx = centerTargetX;
                nextGuides.x = cardCoords.x + c.cardW / 2;
              }
            }
            nextItems[id] = { ...(nextItems[id] ?? { x: nx, y: ny }), x: nx, y: ny };
          }
          return { ...c, items: nextItems };
        });
        setGuides(nextGuides);
      } else if (st.kind === "item-resize" && st.itemIds[0]) {
        const id = st.itemIds[0];
        const orig = st.origItems[id];
        if (!orig) return;
        const maxItemW = Math.min(820, canvas.cardW);
        const primaryNw = clamp(snapValX(orig.w + resizeDx), 36, maxItemW);
        const deltaW = primaryNw - orig.w;
        const isAvatarItem = parseCanvasItemKey(id).base === "avatar";
        updateCanvas((c) => {
          const nextItems = { ...c.items };
          for (const itemId of st.itemIds) {
            const cur = nextItems[itemId];
            const itemOrig = st.origItems[itemId];
            if (!cur || !itemOrig) continue;
            const itemBase = parseCanvasItemKey(itemId).base;
            const w =
              itemId === id
                ? primaryNw
                : clamp(Math.round(itemOrig.w + deltaW), 36, Math.min(820, c.cardW));
            nextItems[itemId] = {
              ...cur,
              w,
              ...(fromLeft ? { x: itemOrig.x + itemOrig.w - w } : {}),
              // Resized link groups keep their exact width (chips wrap) instead of
              // auto-fitting to `max-content` and ignoring the dragged edge.
              ...(itemBase === "links"
                ? { style: { ...(cur.style ?? {}), linksFixedWidth: true } }
                : {}),
              ...(itemBase === "avatar" ? { h: clamp(w, 40, 220) } : {}),
            };
          }
          return { ...c, items: nextItems };
        });
        if (
          aligned?.guideX !== undefined &&
          Math.abs((fromLeft ? startRect.right - primaryNw * dragScale : startRect.left + primaryNw * dragScale) - aligned.guideX) <= edgeTolerance
        ) {
          resizeGuideX = aligned.guideX;
        }
        if (isAvatarItem) {
          // Avatar height follows width, so its bottom edge guide is derived
          // from the snapped size instead of the vertical pointer delta.
          resizeGuideY = findResizeGuideY(
            startRect.top + clamp(primaryNw, 40, 220) * dragScale
          );
        }
      }
      if (isResizeDrag) {
        setGuides({
          x: resizeGuideX === undefined ? undefined : (resizeGuideX - stageOriginX) / dragScale,
          y: resizeGuideY === undefined ? undefined : (resizeGuideY - stageOriginY) / dragScale,
        });
      } else if (aligned && hasStage && (aligned.guideX !== undefined || aligned.guideY !== undefined)) {
        setGuides({
          x: aligned.guideX === undefined ? undefined : (aligned.guideX - stageOriginX) / stageScale,
          y: aligned.guideY === undefined ? undefined : (aligned.guideY - stageOriginY) / stageScale,
        });
      } else if (st.kind === "music-move") {
        setGuides({});
      }
    };

    const pointerFrames = trackPointerFrame(pointerId, onMove);
    const onUp = (event: Event) => {
      if (event instanceof PointerEvent && event.pointerId !== pointerId) return;
      const commit = event.type !== "pointercancel";
      pointerFrames.finish(commit);
      const finishedCanvas = canvasDraftRef.current;
      canvasDraftRef.current = null;
      setCanvasDraft(null);
      dragStateRef.current = null;
      inDragRef.current = false;
      if (commit && finishedCanvas) {
        pushUndoSnapshot(dragStartSnap, false);
        rawPatch((profile) => {
          let nextProfile = profile;
          let nextCanvas = finishedCanvas;
          if (kind === "widget-resize" && (targetId === "mc_character" || targetId === "roblox_character")) {
            const pKey = targetId === "mc_character" ? "minecraft" : "roblox";
            const ratio = targetId === "mc_character" ? 0.68 : 0.85;
            const wl = finishedCanvas.widgetLayouts?.[targetId];
            const existingCard = profile.widgets?.platformCards?.[pKey];
            if (wl?.w && existingCard) {
              const nextCharSize = clamp(Math.round(wl.w / ratio), 80, 420);
              nextProfile = {
                ...profile,
                widgets: {
                  ...profile.widgets,
                  platformCards: {
                    ...profile.widgets.platformCards,
                    [pKey]: { ...existingCard, characterSize: nextCharSize },
                  },
                },
              };
              const { w: _ignoredW, ...restWl } = wl;
              nextCanvas = {
                ...finishedCanvas,
                widgetLayouts: {
                  ...(finishedCanvas.widgetLayouts ?? {}),
                  [targetId]: restWl,
                },
              };
            }
          }
          return {
            ...nextProfile,
            designBaseline: nextProfile.designBaseline ?? designPresentationSchema.parse(nextProfile),
            customCanvas: { ...nextCanvas, enabled: true, designId: "custom" },
          };
        });
      }
      setDraggingContainerIds([]);
      setGuides({});
      if (event.type === "pointerup" && targetKey) {
        setBackgroundSelected(false);
        const nextIds = !hasMoved && toggleOnClick
          ? activeIds.filter((id) => id !== toggleOnClick)
          : !hasMoved && !extendSelection && !activeIds.includes(targetKey)
            ? [targetKey]
            : activeIds;
        setSelectedIds(nextIds);
        setGearOpen(nextIds.length > 0);
      }
      window.removeEventListener("pointermove", pointerFrames.enqueue);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
      window.removeEventListener("blur", onUp);
    };

    window.addEventListener("pointermove", pointerFrames.enqueue);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    window.addEventListener("blur", onUp);
  };

  /** Move the whole current selection by exactly dx/dy canvas pixels (per arrow click). */
  /** Select one element and open its sidebar. */
  const openInspector = (id: SelectionId) => {
    if (!editing) return;
    setBackgroundSelected(false);
    setSelectedIds([id]);
    setGearOpen(true);
  };

  const measureLinkChipWidths = (): Record<string, number> => {
    const app = config.appearance;
    const tileSize = app.socialSize ?? 38;
    const isPill = (app.socialStyle ?? "glass-icon") === "glass-pill";
    const widths: Record<string, number> = {};
    const root = stageElRef.current;
    const scale = stageScale > 0.05 ? stageScale : 1;
    for (const s of visibleSocials) {
      let chipW = tileSize;
      const el = root?.querySelector<HTMLElement>(`[data-social-link="${s.id}"]`);
      if (el) {
        const measured = el.getBoundingClientRect().width / scale;
        if (Number.isFinite(measured) && measured > 0) chipW = Math.ceil(measured);
      } else if (isPill) {
        const platformName = SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.name;
        const linkName = platformName || s.label || s.platform;
        const iconPx = Math.max(14, Math.round(tileSize * 0.44));
        chipW = Math.ceil(24 + iconPx + 6 + linkName.length * 6.4 + 2);
      }
      widths[s.id] = Math.max(tileSize, chipW);
    }
    return widths;
  };

  const linkAlignMode = (): "left" | "center" | "right" => {
    const align = config.appearance.socialAlign;
    return align === "center" ? "center" : align === "right" ? "right" : "left";
  };

  const elementEntries = useMemo(() => {
    const list: { id: string; label: string }[] = [
      { id: "avatar", label: "Avatar" },
      { id: "name", label: "Display name" },
    ];
    if (config.appearance.showShareButton) list.push({ id: "share", label: "Share profile" });
    if (visibleBadges.length > 0) list.push({ id: "badges", label: "Badges" });
    if (config.profile.bio.trim().length > 0 || selectedIds.includes("bio")) list.push({ id: "bio", label: "Bio" });
    if (config.profile.showViewCounter) list.push({ id: "views", label: "Views" });
    if (visibleSocials.length > 0) {
      if (canvas.linksGrouped && linkLayout.grouped.length > 0) {
        list.push({ id: "links", label: `Links (${linkLayout.grouped.length})` });
      }
      linkLayout.separated.forEach((s) => {
        list.push({ id: `link:${s.id}`, label: s.label || s.platform });
      });
    }
    const baseLabels: Record<string, string> = {
      name: "Display name",
      badges: "Badges",
      bio: "Bio",
      views: "Views",
      links: "Links",
      link: "Link",
    };
    for (const key of Object.keys(canvas.items)) {
      const info = parseCanvasItemKey(key);
      if (info.variantId === null || info.base === "avatar" || info.base === "unknown") continue;
      const baseLabel =
        info.base === "link"
          ? socialDisplayName(info.socialId)
          : baseLabels[info.base] ?? info.base;
      list.push({ id: key, label: `${baseLabel} · ${info.variantId}` });
    }
    return list;
  }, [
    visibleBadges.length,
    config.profile.bio,
    selectedIds,
    config.profile.showViewCounter,
    config.appearance.showShareButton,
    visibleSocials,
    canvas.linksGrouped,
    canvas.items,
    linkLayout,
  ]);

  const separateAllLinks = () => {
    const widths = measureLinkChipWidths();
    const tileSize = config.appearance.socialSize ?? 38;
    const tileGap = config.appearance.socialGap ?? 10;
    const align = linkAlignMode();
    updateCanvas((c) => {
      const nextItems = { ...c.items };
      const groupBox = c.items.links ?? { x: 90, y: 246, w: 320, z: 5 };
      const separatedBefore = new Set(c.linksGrouped ? c.separatedLinkIds ?? [] : []);
      const newlySeparated = visibleSocials.filter((s) => !separatedBefore.has(s.id));
      const slots = buildLinkFlowSlots(
        groupBox,
        newlySeparated,
        widths,
        tileSize,
        tileGap,
        align,
        c.cardW,
        c.cardH
      );
      visibleSocials.forEach((s) => {
        const key = `link:${s.id}`;
        const prev = nextItems[key];
        const chipW = Math.max(tileSize, Math.ceil(widths[s.id] ?? tileSize));
        if (c.linksGrouped && separatedBefore.has(s.id) && prev) {
          nextItems[key] = { ...prev, w: chipW, hidden: false, style: prev.style ?? groupBox.style };
          return;
        }
        nextItems[key] = {
          ...(prev ?? {}),
          ...slots[s.id],
          w: chipW,
          hidden: false,
          style: prev?.style ?? groupBox.style,
        };
      });
      return { ...c, linksGrouped: false, separatedLinkIds: [], items: nextItems };
    });
    setSelectedIds([]);
  };

  const groupAllLinks = (selectGroup = false) => {
    const widths = measureLinkChipWidths();
    const tileSize = config.appearance.socialSize ?? 38;
    const tileGap = config.appearance.socialGap ?? 10;
    const singleRowW = Math.ceil(
      visibleSocials.reduce((sum, s) => sum + Math.max(tileSize, Math.ceil(widths[s.id] ?? tileSize)), 0) +
        Math.max(0, visibleSocials.length - 1) * tileGap +
        16
    );
    updateCanvas((c) => {
      const nextItems = { ...c.items };
      const existingLinks = nextItems.links;
      if (!existingLinks) {
        const positions = visibleSocials
          .map((s) => nextItems[`link:${s.id}`])
          .filter((it): it is CustomCanvasItem => Boolean(it));
        if (positions.length > 0) {
          const minX = Math.min(...positions.map((p) => p.x));
          const maxX = Math.max(...positions.map((p) => p.x + (p.w ?? tileSize)));
          const minY = Math.min(...positions.map((p) => p.y));
          const neededW = Math.max(maxX - minX + 16, singleRowW);
          nextItems.links = {
            x: clamp(Math.round(minX - 8), -40, c.cardW - 40),
            y: clamp(Math.round(minY - 6), -20, c.cardH - 20),
            w: clamp(Math.round(neededW), tileSize + 16, c.cardW),
            z: 5,
          };
        }
      } else {
        nextItems.links = {
          ...existingLinks,
          hidden: false,
          // Re-expand a compact single-link group so regrouping everyone does not stack pills.
          w: clamp(Math.max(existingLinks.w ?? 320, singleRowW), tileSize + 16, Math.max(tileSize + 16, c.cardW - 8)),
        };
      }
      return { ...c, linksGrouped: true, separatedLinkIds: [], items: nextItems };
    });
    setSelectedIds(selectGroup ? ["links"] : []);
  };

  const setLinkSeparated = (socialId: string) => {
    if (!canvas.linksGrouped) return;
    const currentlySeparated = separatedLinkSet.has(socialId);
    if (currentlySeparated) {
      updateCanvas((c) => ({
        ...c,
        separatedLinkIds: (c.separatedLinkIds ?? []).filter((id) => id !== socialId),
      }));
      return;
    }
    const nextSeparated = Array.from(new Set([...linkLayout.separated.map((s) => s.id), socialId]));
    const remaining = visibleSocials.filter((s) => !nextSeparated.includes(s.id));
    if (remaining.length === 0) {
      // Last link left the group: switch to regular all-separated state.
      separateAllLinks();
      setSelectedIds([`link:${socialId}`]);
      return;
    }
    const widths = measureLinkChipWidths();
    const tileSize = config.appearance.socialSize ?? 38;
    const tileGap = config.appearance.socialGap ?? 10;
    const align = linkAlignMode();
    updateCanvas((c) => {
      const nextItems = { ...c.items };
      const groupBox = c.items.links ?? { x: 90, y: 246, w: 320, z: 5 };
      const boxW = groupBox.w ?? 320;
      const prev = nextItems[`link:${socialId}`];
      const chipW = Math.max(tileSize, Math.ceil(widths[socialId] ?? tileSize));
      const groupHeight = Math.max(tileSize + 12, linkGroupHeight(remaining, widths, tileSize, tileGap, boxW));
      const groupRect = { x: groupBox.x, y: groupBox.y, w: boxW, h: groupHeight };
      const separatedBefore = new Set(c.linksGrouped ? c.separatedLinkIds ?? [] : []);
      const obstacles = visibleSocials
        .filter((s) => s.id !== socialId && separatedBefore.has(s.id))
        .map((s) => nextItems[`link:${s.id}`])
        .filter((it): it is CustomCanvasItem => Boolean(it && !it.hidden));
      const prevRect = prev
        ? { x: prev.x, y: prev.y, w: Math.max(tileSize, chipW), h: prev.h ?? tileSize }
        : null;
      const canReusePrev =
        prevRect !== null &&
        !linkRectsOverlap(prevRect, groupRect, 6) &&
        !obstacles.some((it) =>
          linkRectsOverlap(
            prevRect,
            { x: it.x, y: it.y, w: Math.max(tileSize, it.w ?? tileSize), h: it.h ?? tileSize }
          )
        );
      const position = canReusePrev
        ? { x: prev!.x, y: prev!.y }
        : findDetachedLinkPosition(
            groupBox,
            groupHeight,
            obstacles,
            chipW,
            tileSize,
            tileGap,
            align,
            c.cardW,
            c.cardH
          );
      nextItems[`link:${socialId}`] = {
        ...(prev ?? {}),
        ...position,
        w: chipW,
        h: tileSize,
        hidden: false,
        style: prev?.style ?? groupBox.style,
      };
      return {
        ...c,
        separatedLinkIds: nextSeparated,
        items: nextItems,
      };
    });
  };

  const reattachLinkToGroup = (socialId: string) => {
    const widths = measureLinkChipWidths();
    const tileSize = config.appearance.socialSize ?? 38;
    const chipW = Math.max(tileSize, Math.ceil(widths[socialId] ?? tileSize));
    updateCanvas((c) => {
      const nextItems = { ...c.items };
      const prev = c.items[`link:${socialId}`];
      const groupBox = c.items.links ?? { x: 90, y: 246, w: 320, z: 5 };
      if (!c.linksGrouped) {
        // Form a compact group around the link's current spot so the other separated links keep their layout.
        const groupX = clamp(Math.round((prev?.x ?? groupBox.x + 8) - 8), -40, c.cardW - chipW - 16);
        const groupY = clamp(Math.round((prev?.y ?? groupBox.y + 6) - 6), -20, c.cardH - 20);
        nextItems.links = {
          ...groupBox,
          x: groupX,
          y: groupY,
          w: chipW + 16,
          hidden: false,
        };
        nextItems[`link:${socialId}`] = {
          ...(prev ?? { x: groupX + 8, y: groupY + 6 }),
          w: chipW,
          hidden: false,
        };
        return {
          ...c,
          linksGrouped: true,
          separatedLinkIds: visibleSocials.filter((s) => s.id !== socialId).map((s) => s.id),
          items: nextItems,
        };
      }
      nextItems.links = { ...groupBox, hidden: false };
      nextItems[`link:${socialId}`] = {
        ...(prev ?? { x: groupBox.x, y: groupBox.y }),
        w: chipW,
        hidden: false,
      };
      return {
        ...c,
        separatedLinkIds: (c.separatedLinkIds ?? []).filter((id) => id !== socialId),
        items: nextItems,
      };
    });
    setSelectedIds(["links"]);
  };

  // Exact same card surface math as ProfileExperience.tsx
  const appearance = config.appearance;
  const cardRgb = hexToRgbTriplet(appearance.cardColor, "12, 13, 22");
  const isTransparent = appearance.glassOpacity <= 0.01;
  const borderStyleMode = appearance.borderStyle ?? "subtle";
  const cardSurface = appearance.cardSurface;
  const cardBorder =
    borderStyleMode === "none" ||
    borderStyleMode === "beam" ||
    (borderStyleMode === "subtle" && appearance.borderOpacity <= 0.005)
      ? "none"
      : borderStyleMode === "glow"
        ? `1px solid ${appearance.accentColor}77`
        : borderStyleMode === "gradient"
          ? `1px solid ${appearance.accentColor}55`
          : `1px solid rgba(255, 255, 255, ${appearance.borderOpacity})`;
  const resolvedCardBorder = (() => {
    if (!cardSurface) return cardBorder;
    if (cardBorder === "none" || cardSurface.borderWidth <= 0) return "none";
    return cardBorder.replace(/^1px/, `${Math.min(6, Math.max(0, cardSurface.borderWidth))}px`);
  })();
  const cardGlowHex = normalizeGlowColor(appearance.cardGlowColor || appearance.accentColor);
  const cardHasGlow =
    appearance.cardGlow || borderStyleMode === "glow" || borderStyleMode === "beam";
  let cardShadow = cardHasGlow
    ? `inset 0 1px 0 rgba(255,255,255,0.09), 0 24px 70px -16px rgba(0,0,0,0.82), 0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55`
    : isTransparent
      ? "none"
      : `inset 0 1px 0 rgba(255,255,255,0.07), 0 24px 70px -16px rgba(0,0,0,0.82)`;
  if (cardSurface) {
    const shadowRgb = hexToRgbTriplet(cardSurface.shadowColor, "0, 0, 0");
    cardShadow = `inset 0 1px 0 rgba(255,255,255,0.08), 0 24px ${cardSurface.shadowBlur}px -16px rgba(${shadowRgb}, ${cardSurface.shadowOpacity})${
      cardHasGlow ? `, 0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` : ""
    }`;
  }
  const cardMotionClass =
    !editing && appearance.cardMotion && appearance.cardMotion !== "none"
      ? `dl-card-motion dl-card-motion-${appearance.cardMotion}`
      : "";
  const cardSurfaceStyle: React.CSSProperties = {
    background: isTransparent
      ? "transparent"
      : `linear-gradient(165deg, rgba(${cardRgb}, ${appearance.glassOpacity}) 0%, rgba(${cardRgb}, ${Math.min(0.98, appearance.glassOpacity + Math.min(0.14, appearance.glassOpacity * 0.35))}) 100%)`,
    backdropFilter:
      appearance.glassBlur > 0 ? `blur(${appearance.glassBlur}px) saturate(145%)` : "none",
    WebkitBackdropFilter:
      appearance.glassBlur > 0 ? `blur(${appearance.glassBlur}px) saturate(145%)` : "none",
    border: resolvedCardBorder,
    borderRadius: `${appearance.borderRadius}px`,
    boxShadow: cardShadow,
    ...(cardHasGlow ? { "--dl-glow-only": `0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` } : {}),
    color: appearance.textColor,
    fontFamily: getProfileFontCss(appearance.fontFamily),
  };

  const shareButtonMode =
    appearance.shareButtonBgMode ??
    (appearance.shareButtonBackground === false ? "none" : "glass");
  const shareButtonSurfaceStyle: React.CSSProperties = (() => {
    if (shareButtonMode === "theme") {
      return {
        background: cardSurfaceStyle.background,
        backdropFilter: cardSurfaceStyle.backdropFilter,
        WebkitBackdropFilter: cardSurfaceStyle.WebkitBackdropFilter,
        border: cardSurfaceStyle.border,
        borderRadius: cardSurfaceStyle.borderRadius,
        boxShadow: cardSurfaceStyle.boxShadow,
      };
    }
    if (shareButtonMode === "glass") {
      return {
        background: `rgba(${cardRgb}, ${Math.max(0.85, appearance.glassOpacity)})`,
        border: (appearance.shareButtonBorder ?? true)
          ? "1px solid rgba(255, 255, 255, 0.1)"
          : "none",
        borderRadius: "9999px",
      };
    }
    if (shareButtonMode !== "custom") {
      return { border: "1px solid transparent", borderRadius: "9999px" };
    }
    const accent = appearance.accentColor;
    const rgb = hexToRgbTriplet(
      appearance.shareButtonBgColor ?? appearance.cardColor,
      cardRgb
    );
    const opacity = clamp(
      (appearance.shareButtonBgOpacity ?? Math.round(appearance.glassOpacity * 100)) / 100,
      0,
      1
    );
    const blur = appearance.shareButtonBgBlur ?? appearance.glassBlur;
    const radius = appearance.shareButtonRadius ?? appearance.borderRadius;
    const borderStyle =
      appearance.shareButtonBorderStyle ??
      (appearance.shareButtonBorder === false ? "none" : (appearance.borderStyle ?? "subtle"));
    const borderOpacity = clamp(
      (appearance.shareButtonBorderOpacity ?? Math.round(appearance.borderOpacity * 100)) / 100,
      0,
      0.5
    );
    const glow = appearance.shareButtonGlow ?? appearance.cardGlow;
    const transparent = opacity <= 0.01;
    const background = transparent
      ? "transparent"
      : `linear-gradient(165deg, rgba(${rgb}, ${opacity}) 0%, rgba(${rgb}, ${Math.min(0.98, opacity + Math.min(0.14, opacity * 0.35))}) 100%)`;
    const border =
      borderStyle === "none" || (borderStyle === "subtle" && borderOpacity <= 0.005)
        ? "none"
        : borderStyle === "glow" || borderStyle === "beam"
          ? `1px solid ${accent}77`
          : borderStyle === "gradient"
            ? `1px solid ${accent}55`
            : `1px solid rgba(255, 255, 255, ${borderOpacity})`;
    const boxShadow =
      transparent && !glow && borderStyle !== "glow" && borderStyle !== "beam"
        ? "none"
        : glow || borderStyle === "glow" || borderStyle === "beam"
          ? `inset 0 1px 0 rgba(255,255,255,0.09), 0 24px 70px -16px rgba(0,0,0,0.82), 0 0 12px 1px ${normalizeGlowColor(accent)}aa, 0 0 28px 2px ${normalizeGlowColor(accent)}66`
          : `inset 0 1px 0 rgba(255,255,255,0.07), 0 24px 70px -16px rgba(0,0,0,0.82)`;
    const backdrop =
      blur <= 0 ? "none" : `blur(${blur}px) saturate(145%)`;
    return {
      background,
      backdropFilter: backdrop,
      WebkitBackdropFilter: backdrop,
      border,
      borderRadius: `${radius}px`,
      boxShadow,
    };
  })();

  const activeMusicStyle = config.music.playerStyle ?? "dock";
  const activeStyleCfg = config.music.styleSettings?.[activeMusicStyle];
  const musicRadiusOverride = activeStyleCfg?.radius ?? config.music.style?.radius;
  const musicCoverArtActive =
    Boolean(config.music.coverArtBg) || (config.music.accentSource ?? "theme") === "cover";
  const musicSurfaceOverride = useMemo<React.CSSProperties | undefined>(() => {
    if (!musicCoverArtActive && config.music.style?.matchMain === false) {
      return resolveContainerStyle({ matchMain: true, ...config.music.style, radius: musicRadiusOverride }, appearance, appearance.accentColor).surface;
    }
    if (musicCoverArtActive) {
      if (config.music.style) return resolveContainerStyle({ matchMain: true, ...config.music.style, radius: musicRadiusOverride }, appearance, appearance.accentColor).surface;
      if (musicRadiusOverride === undefined) return undefined;
      return { borderRadius: `${musicRadiusOverride}px` };
    }
    return {
      background: cardSurfaceStyle.background,
      backdropFilter: cardSurfaceStyle.backdropFilter,
      WebkitBackdropFilter: cardSurfaceStyle.WebkitBackdropFilter,
      border: cardSurfaceStyle.border,
      borderRadius:
        musicRadiusOverride !== undefined
          ? `${musicRadiusOverride}px`
          : cardSurfaceStyle.borderRadius,
      boxShadow: config.music.style?.glowOverride === undefined && !config.music.style?.glowColor ? cardSurfaceStyle.boxShadow : resolveContainerStyle({ matchMain: true, glowOverride: config.music.style.glowOverride, glowColor: config.music.style.glowColor }, appearance, appearance.accentColor).surface.boxShadow,
      color: appearance.textColor,
      fontFamily: getProfileFontCss(config.music.style?.fontFamily ?? appearance.fontFamily),
      "--dl-glow-only": config.music.style?.glowOverride === undefined && !config.music.style?.glowColor ? (cardHasGlow ? `0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` : undefined) : resolveContainerStyle({ matchMain: true, glowOverride: config.music.style.glowOverride, glowColor: config.music.style.glowColor }, appearance, appearance.accentColor).glowShadow,
      "--dl-c-text": appearance.textColor,
    } as React.CSSProperties;
  }, [musicCoverArtActive, musicRadiusOverride, cardSurfaceStyle, appearance, config.music.style]);

  // Selection ring must trace the actual music surface radius (dock/pill/full) so the highlight hugs its corners
  const musicShellRadius = (() => {
    const overrideRadius = musicSurfaceOverride?.borderRadius;
    if (overrideRadius !== undefined && overrideRadius !== null) {
      return typeof overrideRadius === "number" ? `${overrideRadius}px` : String(overrideRadius);
    }
    if (
      activeMusicStyle === "controls-only" ||
      activeMusicStyle === "marquee" ||
      activeMusicStyle === "volume-only"
    ) {
      return "9999px";
    }
    if (activeMusicStyle === "lyrics") return "20px";
    return "22px";
  })();

  const discordAvatar = discordAvatarUrl && isSafeMediaUrl(discordAvatarUrl) ? discordAvatarUrl.trim() : "";
  const avatarSrc = discordVerified && config.discord.enabled && config.discord.useDiscordAvatar
    ? (discordPresence?.ok && discordPresence.avatarUrl) || discordAvatar || config.profile.avatarUrl
    : config.profile.avatarUrl;
  const avatarDecoration = discordVerified && config.discord.enabled && config.discord.useDiscordAvatar && config.discord.showAvatarDecoration && discordPresence?.ok && discordPresence.avatarDecorationUrl && isSafeMediaUrl(discordPresence.avatarDecorationUrl) ? discordPresence.avatarDecorationUrl : undefined;
  const avatarShapeCls =
    appearance.avatarShape === "square"
      ? "rounded-xl"
      : appearance.avatarShape === "rounded"
        ? "rounded-2xl"
        : "rounded-full";

  // Load any custom Google fonts used by profile or items
  const fontsToLoad = useMemo(() => {
    const set = new Set<string>();
    if (appearance.fontFamily) set.add(appearance.fontFamily);
    if (appearance.nameFontFamily) set.add(appearance.nameFontFamily);
    if (config.music.style?.fontFamily) set.add(config.music.style.fontFamily);
    const lyricsCfg = config.music.styleSettings?.lyrics;
    if (lyricsCfg?.lyricsFontFamily) set.add(lyricsCfg.lyricsFontFamily);
    if (lyricsCfg?.lyricsTitleFontFamily) set.add(lyricsCfg.lyricsTitleFontFamily);
    if (lyricsCfg?.lyricsArtistFontFamily) set.add(lyricsCfg.lyricsArtistFontFamily);
    Object.values(canvas.items).forEach((it) => {
      if (it.style?.fontFamily) set.add(it.style.fontFamily);
    });
    return Array.from(set);
  }, [appearance.fontFamily, appearance.nameFontFamily, canvas.items, config.music.styleSettings?.lyrics, config.music.style?.fontFamily]);

  const renderElementContent = (id: string, item: CustomCanvasItem) => {
    const keyInfo = parseCanvasItemKey(id);
    const keyBase = keyInfo.base;
    const isVariant = keyInfo.variantId !== null;
    const customColor = item.style?.textColor || appearance.textColor;

    if (id === "share") {
      const size = appearance.shareButtonIconSize ?? 12;
      return <span className="inline-flex p-1.5" style={{ ...shareButtonSurfaceStyle, color: appearance.shareButtonIconColor ?? "#E4E4E7" }}>
        <Share2 size={size} />
      </span>;
    }
    if (keyBase === "avatar") {
      const dim = item.w ?? 88;
      const ringMode = appearance.avatarRing ?? "solid";
      const ringColor = appearance.avatarRingColor || appearance.accentColor;
      const ringColorB = appearance.avatarRingColorB || appearance.secondaryAccent;
      const ringPx = Math.max(0, Math.min(8, appearance.avatarRingThickness ?? 2));
      const hasRing = ringMode !== "none" && ringPx > 0;
      const sweep = `conic-gradient(from 0deg, ${ringColor}, ${ringColorB}, transparent, ${ringColor})`;
      const glowOn = item.style?.glow ?? false;
      const avatarGlowHex = normalizeGlowColor(item.style?.glowColor || ringColor);
      const glowShadow = glowOn ? `0 0 18px -4px ${avatarGlowHex}88` : "none";
      const customBorderOp = item.style?.borderOpacity;
      const customAvatarBorder =
        customBorderOp !== undefined
          ? customBorderOp > 0
            ? `1px solid rgba(255,255,255,${customBorderOp})`
            : "none"
          : "1px solid rgba(255,255,255,0.14)";
      const isCircleShape = (appearance.avatarShape ?? "circle") === "circle";
      const statusDotColors: Record<string, string> = {
        online: "#23A55A",
        idle: "#F0B232",
        dnd: "#F23F43",
        offline: "#80848E",
      };
      const statusDot = discordPresence?.ok ? discordPresence.status : "none";
      const showStatusDot =
        discordVerified &&
        Boolean(config.discord.enabled) &&
        Boolean(config.discord.syncStatusDot) &&
        statusDot !== "none" &&
        Boolean(statusDotColors[statusDot]);

      const face = avatarSrc ? (
        <img
          src={avatarSrc}
          alt=""
          draggable={false}
          className="w-full h-full object-cover pointer-events-none"
        />
      ) : (
        <span className="text-xl font-semibold text-white">
          {(config.profile.displayName || "U").slice(0, 1).toUpperCase()}
        </span>
      );

      return (
        <div className="relative shrink-0" style={{ width: dim, height: dim }}>
          {ringMode === "spin-gradient" && hasRing ? (
            <div
              className={`pointer-events-none absolute ${avatarShapeCls} overflow-hidden`}
              style={{ inset: `-${ringPx}px`, boxShadow: glowShadow }}
            >
              <div
                className="absolute -inset-[45%] animate-[spin_6s_linear_infinite]"
                style={{ background: sweep }}
              />
            </div>
          ) : ringMode === "spin-aura" && hasRing ? (
            <>
              <div
                className={`pointer-events-none absolute ${avatarShapeCls} animate-[spin_6s_linear_infinite] ${
                  isCircleShape ? "opacity-75 blur-lg" : "opacity-60 blur-md"
                }`}
                style={{ inset: `-${ringPx + (isCircleShape ? 6 : 3)}px`, background: sweep }}
              />
              <div
                className={`pointer-events-none absolute ${avatarShapeCls} animate-[spin_6s_linear_infinite]`}
                style={{ inset: `-${ringPx + (isCircleShape ? 2 : 1)}px`, background: sweep }}
              />
            </>
          ) : null}

          {ringMode === "spin-gradient" && hasRing ? (
            <div
              className={`relative z-10 w-full h-full ${avatarShapeCls} overflow-hidden bg-[#0b0c14] flex items-center justify-center`}
            >
              {face}
            </div>
          ) : ringMode === "spin-aura" && hasRing ? (
            <div
              className={`relative z-10 w-full h-full ${avatarShapeCls} overflow-hidden bg-[#0b0c14] flex items-center justify-center`}
              style={{ boxShadow: glowShadow }}
            >
              {face}
            </div>
          ) : (
            <div
              className={`relative z-10 w-full h-full ${avatarShapeCls} overflow-hidden bg-white/[0.06] flex items-center justify-center ${
                ringMode === "pulse" && hasRing ? "animate-pulse" : ""
              }`}
              style={{
                border: hasRing ? `${ringPx}px solid ${ringColor}` : customAvatarBorder,
                boxShadow: glowShadow,
              }}
            >
              {face}
            </div>
          )}

          {hasRing && customBorderOp !== undefined && customBorderOp > 0 && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 z-[15] ${avatarShapeCls}`}
              style={{ border: `1px solid rgba(255,255,255,${customBorderOp})` }}
            />
          )}

          {avatarDecoration && <img src={avatarDecoration} alt="" aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[120%] w-[120%] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain" />}
          {showStatusDot && (
            <span
              className="absolute bottom-0.5 right-0.5 z-20 w-4 h-4 rounded-full border-2 border-[#0b0c14]"
              style={{ backgroundColor: statusDotColors[statusDot] }}
            />
          )}
        </div>
      );
    }

    if (keyBase === "name") {
      const fontId = item.style?.fontFamily || appearance.nameFontFamily || appearance.fontFamily;
      const nameEffect = item.style?.usernameEffect ?? appearance.usernameEffect ?? "none";
      const glowOn = item.style?.glow ?? nameEffect === "glow";
      const nameGlowHex = normalizeGlowColor(item.style?.glowColor || appearance.accentColor);
      const fontSizePx = item.style?.nameFontSize ?? appearance.nameFontSize ?? 24;
      const isShimmer = nameEffect === "shimmer";
      const isTypewriter = nameEffect === "typewriter";
      const vColor = appearance.verifiedColor || "#FFFFFF";
      const vGlow = appearance.verifiedGlow !== false;
      const verifiedMark =
        hasVisibleVerified && (verifiedPos === "left" || verifiedPos === "right") ? (
          <span
            title="Verified"
            className="inline-flex items-center justify-center shrink-0"
            style={{
              color: vColor,
              filter: vGlow ? `drop-shadow(0 0 10px ${vColor}aa)` : "none",
            }}
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="w-[22px] h-[22px]" aria-label="Verified">
              <path d="m8.6 22.5-1.9-3.2-3.6-.8.35-3.7L1 12l2.45-2.8-.35-3.7 3.6-.8 1.9-3.2L12 2.95l3.4-1.45 1.9 3.2 3.6.8-.35 3.7L23 12l-2.45 2.8.35 3.7-3.6.8-1.9 3.2-3.4-1.45zm2.35-6.95L16.6 9.9l-1.4-1.45-4.25 4.25-2.15-2.1L7.4 12z" />
            </svg>
          </span>
        ) : null;
      return (
        <div
          className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-center font-bold leading-tight whitespace-nowrap overflow-visible"
          style={{
            color: customColor,
            fontFamily: getProfileFontCss(fontId),
            fontSize: `${fontSizePx}px`,
            textShadow: glowOn && !isShimmer ? `0 0 12px ${nameGlowHex}cc, 0 0 24px ${nameGlowHex}88` : "none",
            filter: glowOn && isShimmer ? `drop-shadow(0 0 8px ${nameGlowHex}cc)` : undefined,
          }}
        >
          {verifiedPos === "left" && verifiedMark}
          {isShimmer ? (
            <span
              className="dl-text-shimmer"
              style={{
                backgroundImage: `linear-gradient(90deg, ${customColor} 0%, ${appearance.accentColor} 45%, ${appearance.secondaryAccent} 55%, ${customColor} 100%)`,
              }}
            >
              {config.profile.displayName || config.profile.username}
            </span>
          ) : isTypewriter ? (
            <TypewriterText
              text={config.profile.displayName || config.profile.username}
              active
              cursorColor={appearance.accentColor}
            />
          ) : (
            <span>{config.profile.displayName || config.profile.username}</span>
          )}
          {verifiedPos === "right" && verifiedMark}
        </div>
      );
    }

    if (keyBase === "badges") {
      const itemBadges = selectBadgesForItem(item, visibleBadges);
      if (itemBadges.length === 0) return null;
      const originalColor = item.style?.textColor === "original";
      const badgeShimmerOn = item.style?.badgeShimmer ?? appearance.badgeShimmer;
      const shimmerCls = badgeShimmerOn ? "dl-badge-shimmer" : "";
      const badgeOverflowMode = item.style?.badgeOverflow ?? appearance.badgeOverflow ?? "wrap";
      const badgeVisibleCount = item.style?.badgeVisibleCount ?? appearance.badgeVisibleCount ?? 6;
      const showAll = badgeVisibleCount === 0;
      const isMarquee = badgeOverflowMode === "marquee" && itemBadges.length > 1;
      const visibleSlots = showAll
        ? itemBadges.length
        : Math.max(2, badgeVisibleCount);
      const badgeColumns = item.style?.columns ?? 0;
      const badgeGlow = item.style?.glow ? `drop-shadow(0 0 8px ${normalizeGlowColor(item.style.glowColor || appearance.accentColor)}dd)` : undefined;
      const renderOne = (b: (typeof itemBadges)[number], keyStr: string) =>
        b.iconUrl ? (
          <span key={keyStr} style={{ filter: badgeGlow }} className={`inline-flex items-center justify-center shrink-0 ${shimmerCls}`}>
            <img
              src={b.iconUrl}
              alt={b.name}
              draggable={false}
              className={`w-5 h-5 object-contain pointer-events-none ${
                !originalColor ? "grayscale brightness-125 contrast-125" : ""
              } ${
                b.id === "official-donor" && appearance.donatorAnimated !== false
                  ? "animate-pulse"
                  : ""
              }`}
            />
          </span>
        ) : (
          <span
            key={keyStr}
            className={`inline-flex items-center justify-center shrink-0 ${shimmerCls}`}
            style={{ color: originalColor ? b.color || "#FFFFFF" : "#FFFFFF", filter: badgeGlow }}
          >
            <BadgeVectorIcon name={b.iconName} className="w-4 h-4" />
          </span>
        );

      if (isMarquee) {
        const reps = Math.max(1, Math.ceil((showAll ? 16 : visibleSlots + 2) / itemBadges.length));
        const half = Array.from({ length: reps }, () => itemBadges).flat();
        return (
          <div
            className="overflow-hidden py-1.5 px-2 dl-badge-marquee-mask mx-auto"
            style={{
              width: showAll ? "100%" : undefined,
              maxWidth: showAll ? "100%" : `${visibleSlots * 30}px`,
            }}
          >
            <div
              className="dl-badge-marquee-track"
              style={{ animationDuration: `${Math.max(8, half.length * 1.5)}s` }}
            >
              {half.map((b, i) => renderOne(b, `m1-${b.id}-${i}`))}
              {half.map((b, i) => renderOne(b, `m2-${b.id}-${i}`))}
            </div>
          </div>
        );
      }

      const displayed = showAll ? itemBadges : itemBadges.slice(0, visibleSlots);
      return (
        <div
          className={`items-center justify-center gap-1.5 px-2.5 py-1.5 ${
            badgeColumns > 0 ? "grid" : "flex flex-wrap"
          }`}
          style={
            badgeColumns > 0
              ? { gridTemplateColumns: `repeat(${badgeColumns}, minmax(0, 1fr))` }
              : undefined
          }
        >
          {displayed.map((b) => renderOne(b, b.id))}
        </div>
      );
    }

    if (keyBase === "bio") {
      const fontId = item.style?.fontFamily || appearance.fontFamily;
      const glowOn = item.style?.glow ?? false;
      const bioGlowHex = normalizeGlowColor(item.style?.glowColor || customColor);
      const bioFontSizePx = item.style?.bioFontSize ?? appearance.bioFontSize ?? 13.5;
      const bioAlignRaw = item.style?.bioAlign ?? appearance.bioAlign ?? "auto";
      const bioAlign: "left" | "center" | "right" =
        bioAlignRaw === "left" || bioAlignRaw === "right" ? bioAlignRaw : "center";
      const bioAnimation = item.style?.bioAnimation ?? config.profile.bioAnimation;
      const bioSpeedMs = item.style?.bioSpeedMs ?? config.profile.bioSpeedMs;
      const bioColumns = item.style?.columns ?? 0;
      return (
        <div
          className="px-2.5 py-1.5 leading-relaxed break-words"
          style={{
            color: customColor,
            fontFamily: getProfileFontCss(fontId),
            fontSize: `${bioFontSizePx}px`,
            lineHeight: 1.625,
            textAlign: bioAlign,
            textShadow: glowOn ? `0 0 10px ${bioGlowHex}88` : "none",
            ...(bioColumns > 0 ? { columnCount: bioColumns, columnGap: "16px" } : {}),
          }}
        >
          <AnimatedBioText
            bio={config.profile.bio}
            animation={bioAnimation}
            speedMs={bioSpeedMs}
            accentColor={appearance.accentColor}
          />
        </div>
      );
    }

    if (keyBase === "views") {
      const glowOn = item.style?.glow ?? false;
      const viewsGlowHex = normalizeGlowColor(item.style?.glowColor || customColor);
      const vcStyle = item.style?.viewCounterStyle ?? config.profile.viewCounterStyle ?? "glass";
      const vcShowIcon = item.style?.viewCounterShowIcon ?? config.profile.viewCounterShowIcon ?? true;
      const vcCompact = item.style?.viewCounterCompact ?? config.profile.viewCounterCompact ?? false;
      const vcLabel = item.style?.viewCounterLabel ?? config.profile.viewCounterLabel ?? "";
      const vcTextColor =
        (item.style?.viewCounterTextColor ||
          (item.style?.textColor && item.style.textColor !== "original" ? item.style.textColor : "") ||
          config.profile.viewCounterTextColor ||
          "").trim() || undefined;
      const vcIconColor =
        (item.style?.viewCounterIconColor || config.profile.viewCounterIconColor || "").trim() || undefined;
      const rawViews = (config.profile.baseViews ?? 0) + totalViews;
      const vcText = vcCompact
        ? Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(rawViews)
        : rawViews.toLocaleString();
      const themedGlass =
        vcStyle === "themed"
          ? buildSocialGlass(appearance, {
              themedSurface: cardSurfaceStyle,
              inheritGlow: glowOn,
              variant: "pill",
              finish: "themed",
              glow: glowOn,
              glowColor: viewsGlowHex,
            })
          : null;
      const vcClass =
        vcStyle === "themed"
          ? "relative overflow-hidden rounded-full border px-3 py-1"
          : vcStyle === "solid"
            ? "rounded-full bg-white text-black border border-transparent px-3 py-1 font-semibold"
            : vcStyle === "minimal"
              ? "border border-transparent px-1 py-1"
              : vcStyle === "pill"
                ? "rounded-full bg-white/[0.06] border border-white/[0.12] px-3 py-1"
                : "rounded-lg bg-white/[0.03] border border-white/[0.06] px-2.5 py-1";
      return (
        <div
          data-dl-depth-surface={vcStyle === "themed" ? true : undefined}
          data-dl-glow={vcStyle === "themed" && Boolean(themedGlass?.glowShadow) ? true : undefined}
          className={`inline-flex items-center gap-1.5 font-mono text-[11px] leading-4 whitespace-nowrap tabular-nums ${vcClass}`}
          style={{
            ...(themedGlass ? themedGlass.style : {}),
            color: vcTextColor ?? (vcStyle === "solid" ? "#000000" : customColor),
            textShadow: glowOn ? `0 0 10px ${viewsGlowHex}88` : "none",
          }}
        >
          {vcStyle === "themed" && borderStyleMode === "beam" && (
            <SocialSurfaceBeam accent={appearance.accentColor} secondary={appearance.secondaryAccent} />
          )}
          {vcShowIcon && (
            <Eye
              className="relative w-3.5 h-3.5 opacity-90 shrink-0"
              style={{
                color:
                  vcIconColor ??
                  (vcStyle === "solid" ? "#000000" : vcTextColor || customColor),
              }}
            />
          )}
          <span className="relative">{vcText}</span>
          {vcLabel.trim() && (
            <span className="relative opacity-70">{vcLabel.trim()}</span>
          )}
        </div>
      );
    }

    if (keyBase === "links" || keyBase === "link") {
      const isGroup = keyBase === "links";
      if (isGroup && !isVariant && !canvas.linksGrouped) return null;
      const groupLinks = selectLinksForItem(item, visibleSocials, linkLayout.grouped);
      let singleSocial: (typeof visibleSocials)[number] | undefined;
      if (isGroup) {
        if (groupLinks.length === 0) return null;
      } else {
        singleSocial = visibleSocials.find((s) => s.id === keyInfo.socialId);
        if (!singleSocial) return null;
        if (!isVariant && !linkLayout.separated.some((s) => s.id === keyInfo.socialId)) return null;
      }
      const glowOn = item.style?.glow ?? false;
      const hoverFx = item.style?.buttonHoverEffect ?? appearance.buttonHoverEffect ?? "lift";
      const socialStyle = item.style?.socialStyle ?? appearance.socialStyle ?? "glass-icon";
      const iconTheme =
        item.style?.socialIconTheme ??
        appearance.socialIconTheme ??
        (appearance.monochromeSocials ? "custom" : "platform");
      const coloredIcons = iconTheme === "platform" && !item.style?.textColor;
      const iconColor =
        item.style?.textColor ||
        (iconTheme === "theme"
          ? appearance.accentColor
          : appearance.socialIconColor || appearance.iconColor || appearance.textColor);
      const linkTextColor = resolveSocialTextColor(
        iconTheme,
        item.style?.socialTextColor ?? appearance.socialTextColor,
        appearance.textColor || "#F4F4F8"
      );
      const tileSize = item.style?.socialSize ?? appearance.socialSize ?? 38;
      const tileRadius = item.style?.socialRadius ?? appearance.socialRadius ?? 12;
      const tileGap = item.style?.socialGap ?? appearance.socialGap ?? 10;
      const iconPx = Math.max(14, Math.round(tileSize * 0.44));
      const isMinimal = socialStyle === "minimal";
      const isPill = socialStyle === "glass-pill";
      const linkGlowHex = normalizeGlowColor(item.style?.glowColor || iconColor);
      const glass = isMinimal
        ? null
        : buildSocialGlass(appearance, {
            themedSurface: cardSurfaceStyle,
            inheritGlow: item.style?.glow,
            variant: isPill ? "pill" : "icon",
            finish: item.style?.socialButtonFinish ?? appearance.socialButtonFinish ?? "glass",
            glow: glowOn || hoverFx === "glow",
            glowColor: linkGlowHex,
          });
      const glassSurface: React.CSSProperties = glass ? glass.style : {};
      const isShimmer = Boolean(glass?.shimmer);
      const socialAlignRaw = item.style?.socialAlign ?? appearance.socialAlign ?? "left";
      const socialAlign: "left" | "center" | "right" =
        socialAlignRaw === "center"
          ? "center"
          : socialAlignRaw === "right"
            ? "right"
            : "left";
      const alignCls =
        socialAlign === "center" ? "justify-center" : socialAlign === "right" ? "justify-end" : "justify-start";
      const hoverCls =
        hoverFx === "scale"
          ? "hover:scale-110 active:scale-95"
          : hoverFx === "glow"
            ? "hover:brightness-125 active:scale-95"
            : hoverFx === "magnetic"
              ? "hover:scale-105 hover:-translate-y-0.5 active:scale-95"
              : "hover:-translate-y-0.5 active:scale-95";

      const renderSocialChip = (s: (typeof visibleSocials)[number]) => {
        const platformName = SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.name;
        const linkName = platformName || s.label || s.platform;
        return (
          <span
            key={s.id}
            data-dl-depth-surface
            data-dl-glow={Boolean(glass?.glowShadow || (isMinimal && (glowOn || hoverFx === "glow"))) || undefined}
            data-social-link={s.id}
            data-social-finish={item.style?.socialButtonFinish ?? appearance.socialButtonFinish ?? "glass"}
            onMouseMove={(e) => {
              if (hoverFx !== "magnetic") return;
              const r = e.currentTarget.getBoundingClientRect();
              const dx = (e.clientX - r.left - r.width / 2) * 0.28;
              const dy = (e.clientY - r.top - r.height / 2) * 0.28;
              e.currentTarget.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
            }}
            onMouseLeave={(e) => {
              if (hoverFx === "magnetic") e.currentTarget.style.transform = "";
            }}
            className={`relative overflow-hidden inline-flex items-center ${
              isPill ? `gap-1.5 px-3 ${alignCls}` : "justify-center"
            } transition-[transform,filter] duration-200 ease-out ${
              isMinimal ? "" : "border"
            } ${
              isMinimal ? "hover:bg-white/10" : hoverFx === "glow" ? "" : "hover:brightness-110"
            } ${hoverCls} ${isShimmer ? "dl-social-shimmer" : ""}`}
            style={{
              ...glassSurface,
              width: isPill ? undefined : tileSize,
              height: tileSize,
              borderRadius: glassSurface.borderRadius ?? (isPill ? 9999 : tileRadius),
              color: coloredIcons ? undefined : iconColor,
              ...(isMinimal
                ? {
                    boxShadow:
                      glowOn || hoverFx === "glow" ? `0 0 16px 2px ${linkGlowHex}99` : "none",
                    ...(glowOn || hoverFx === "glow" ? { "--dl-glow-only": `0 0 16px 2px ${linkGlowHex}99` } : {}),
                  }
                : {}),
            }}
          >
            {glass && (item.style?.socialButtonFinish ?? appearance.socialButtonFinish ?? "glass") === "themed" && borderStyleMode === "beam" && <SocialSurfaceBeam accent={appearance.accentColor} secondary={appearance.secondaryAccent} />}
            {glass && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{ borderRadius: "inherit", ...glass.sheenStyle }}
              />
            )}
            <span
              className={`relative inline-flex items-center justify-center shrink-0 ${
                isShimmer ? "dl-badge-shimmer" : ""
              }`}
              style={{
                width: iconPx,
                height: iconPx,
                filter: glowOn ? `drop-shadow(0 0 8px ${linkGlowHex}aa)` : "none",
              }}
            >
              <SocialPlatformIcon platform={s.platform} colored={coloredIcons} className="w-full h-full" />
            </span>
            {isPill && (
              <span className="relative text-xs font-medium whitespace-nowrap" style={{ color: linkTextColor }}>
                {linkName}
              </span>
            )}
          </span>
        );
      };

      if (isGroup) {
        return (
          <div
            className={`flex flex-wrap items-center ${alignCls} px-2 py-1.5`}
            style={{ gap: `${tileGap}px` }}
          >
            {groupLinks.map((s) => renderSocialChip(s))}
          </div>
        );
      }

      if (!singleSocial) return null;
      return renderSocialChip(singleSocial);
    }

    return null;
  };

  type WidgetPlacementSlot = "top" | "bottom" | "bottom-split" | "above";
  const WIDGET_LABELS: Record<string, string> = {
    discord_server: "Discord Server",
    discord_presence: "Discord Presence",
    clock: "Clock & Timezone",
    quote: "Quote",
    countdown: "Countdown",
    visualizer: "Audio Visualizer",
    milestone: "Goal Tracker",
    github: "GitHub",
    youtube: "YouTube",
    twitch: "Twitch",
    steam: "Steam",
    roblox: "Roblox",
    roblox_character: "Roblox Character",
    valorant: "Valorant",
    minecraft: "NameMC",
    mc_character: "NameMC 3D Character",
    lastfm: "Last.fm",
  };

  type WidgetAnchorId =
    | "free"
    | "above-container"
    | "below-container"
    | "left-of-card"
    | "right-of-card"
    | "top-left"
    | "top-center"
    | "top-right"
    | "bottom-left"
    | "bottom-center"
    | "bottom-right";

  const WIDGET_ANCHORS: { id: WidgetAnchorId; label: string }[] = [
    { id: "free", label: "Free" },
    { id: "above-container", label: "Above card" },
    { id: "below-container", label: "Below card" },
    { id: "top-left", label: "Top left" },
    { id: "top-center", label: "Top center" },
    { id: "top-right", label: "Top right" },
    { id: "bottom-left", label: "Bottom left" },
    { id: "bottom-center", label: "Bottom center" },
    { id: "bottom-right", label: "Bottom right" },
  ];

  const resolveWidgetCornerStyle = (
    anchor: WidgetAnchorId,
    x: number,
    y: number,
    w: number
  ): React.CSSProperties => {
    const pad = 20;
    switch (anchor) {
      case "top-left":
        return { position: "absolute", left: pad, top: pad, width: w };
      case "top-center":
        return { position: "absolute", left: "50%", top: pad, width: w, transform: "translateX(-50%)" };
      case "top-right":
        return { position: "absolute", right: pad, top: pad, width: w };
      case "bottom-left":
        return { position: "absolute", left: pad, bottom: pad, width: w };
      case "bottom-center":
        return { position: "absolute", left: "50%", bottom: pad, width: w, transform: "translateX(-50%)" };
      case "bottom-right":
        return { position: "absolute", right: pad, bottom: pad, width: w };
      default:
        return { position: "absolute", left: x, top: y, width: w };
    }
  };

  const getWidgetEffectiveAnchor = (id: string, defaultSlot: WidgetPlacementSlot): WidgetAnchorId => {
    const wl = canvas.widgetLayouts?.[id];
    if (wl?.anchor) return wl.anchor;
    return defaultSlot === "above" || defaultSlot === "top" ? "above-container" : "below-container";
  };

  // Match the widget selection ring radius to the widget's own rendered surface radius
  const widgetShellRadius = (id: string): string => {
    const st = config.widgets?.styles?.[id];
    if (st) {
      const resolved = resolveContainerStyle(st, appearance, appearance.accentColor);
      const br = resolved?.surface?.borderRadius;
      if (br !== undefined && br !== null) return typeof br === "number" ? `${br}px` : String(br);
    }
    return id === "discord_server" ? "26px" : "16px";
  };

  const selectionOutline = (
    active: boolean,
    opts?: { width?: number; activeColor?: string; hoverColor?: string; hover?: boolean }
  ) => {
    const hoverable = !active && opts?.hover !== false;
    return (
      <span
        aria-hidden="true"
        className="dl-select-outline"
        data-on={active ? "true" : undefined}
        data-hover={hoverable ? "true" : undefined}
        style={
          {
            "--dl-outline-w": `${opts?.width ?? 1}px`,
            "--dl-outline-c": active
              ? opts?.activeColor ?? "rgba(255, 255, 255, 0.8)"
              : opts?.hoverColor ?? "rgba(255, 255, 255, 0.3)",
          } as React.CSSProperties
        }
      />
    );
  };

  const renderDraggableWidgetShell = (
    id: string,
    innerNode: React.ReactNode,
    customWidth?: number
  ) => {
    const widgetSelectionId = `widget:${id}`;
    const isSel = primarySelection === widgetSelectionId;
    const isSelectedAny = selectedIds.includes(widgetSelectionId);
    const layout = canvas.widgetLayouts?.[id];
    const scale = layout?.scale ?? 1;
    return (
      <div
        key={`drag-w-${id}`}
        data-custom-widget-box={id}
        data-align-box
        onPointerDown={(e) => startDrag(e, "widget-move", id)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          openInspector(widgetSelectionId);
        }}
        style={{
          ...(customWidth ? { width: customWidth } : {}),
          ...canvasTransformStyle(canvas.containerTransforms?.[widgetSelectionId]),
          borderRadius: `${parseFloat(widgetShellRadius(id)) * scale}px`,
        }}
        className="group relative w-full cursor-move select-none rounded-2xl"
      >
        {selectionOutline(isSelectedAny)}
        <div className={editing ? "pointer-events-none" : undefined}
          style={layout?.scale && layout.w ? { zoom: scale, width: layout.w / scale } : undefined}>
          {innerNode}
        </div>
        {isSel && (
          <>
            {deleteButton(`widget:${id}`)}
            {transformControls(widgetSelectionId)}
            <div aria-label="Scale widget proportionally" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", id, "n")} className="absolute -top-1.5 left-1/2 z-30 h-3 w-9 -translate-x-1/2 cursor-ns-resize touch-none rounded-full bg-white/80" />
            <div aria-label="Resize from left" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", id, "w")} className="absolute top-1/2 -left-1.5 z-30 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />
                <div
              onPointerDown={(e) => startDrag(e, "widget-resize", id, "e")}
              className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-2.5 h-8 rounded-full bg-white/80 cursor-ew-resize z-30"
            />
          </>
        )}
      </div>
    );
  };

  const allActiveCanvasWidgets = (() => {
    const entries: { id: string; slot: WidgetPlacementSlot; node: React.ReactNode }[] = [];
    const widgetOrder = config.widgets?.order ?? [];
    const getSlot = (id: string): WidgetPlacementSlot =>
      (config.widgets?.placement?.[id] as WidgetPlacementSlot | undefined) ?? "bottom";
    const resolvedFor = (id: string) => {
      const st = config.widgets?.styles?.[id];
      return st ? resolveContainerStyle(st, appearance, appearance.accentColor) : null;
    };
    const wrap = (id: string, key: string, node: React.ReactElement) => {
      const st = config.widgets?.styles?.[id];
      if (!st) return React.cloneElement(node, { key });
      const resolved = resolvedFor(id);
      return (
        <StyledContainer
          key={`${key}-${resolved?.entryAnimation ?? "static"}`}
          style={st}
          appearance={appearance}
          accent={appearance.accentColor}
          className="w-full"
          tiltDisabled={editing}
        >
          {node}
        </StyledContainer>
      );
    };

    if (discordVerified && config.discord.enabled && config.discord.showCard !== false && discordPresence?.ok && ((config.discord.showSpotify && discordPresence.spotify) || (config.discord.showActivities && discordPresence.activity))) {
      entries.push({
        id: "discord_presence",
        slot: getSlot("discord_presence"),
        node: wrap("discord_presence", "cw-discord-presence", <LiveActivityStrip presence={discordPresence} discordConfig={config.discord} accentColor={resolvedFor("discord_presence")?.accentColor ?? appearance.accentColor} previewMode />),
      });
    }

    if (
      config.discord?.serverInvite &&
      (config.widgets?.discordServerEnabled ?? true)
    ) {
      entries.push({
        id: "discord_server",
        slot: getSlot("discord_server"),
        node: wrap(
          "discord_server",
          "cw-discord-server",
          <DiscordServerCard
            inviteCode={config.discord.serverInvite}
            accentColor={resolvedFor("discord_server")?.accentColor ?? appearance.accentColor}
            layout={config.widgets?.discordServerLayout ?? "compact"}
            showDescription={Boolean(config.widgets?.discordServerShowDescription)}
            showBanner={config.widgets?.discordServerShowBanner ?? true}
            buttonLabel={config.widgets?.discordServerButtonLabel || "Join"}
            buttonPosition={config.widgets?.discordServerButtonPosition ?? 0}
            actionDisplay={config.widgets?.discordServerActionDisplay ?? "button"}
            showStats={config.widgets?.discordServerShowStats ?? true}
            showOnline={config.widgets?.discordServerShowOnline ?? true}
            showMembers={config.widgets?.discordServerShowMembers ?? true}
            showIcon={config.widgets?.discordServerShowIcon ?? true}
            showName={config.widgets?.discordServerShowName ?? true}
            bgColor={config.widgets?.discordServerBgColor || "#0A0A0D"}
            textColor={
              resolvedFor("discord_server")?.textColor ??
              (config.widgets?.discordServerTextColor || "#FFFFFF")
            }
            buttonColor={config.widgets?.discordServerButtonColor || "#FFFFFF"}
            buttonTextColor={config.widgets?.discordServerButtonTextColor || "#000000"}
            opacity={config.widgets?.discordServerOpacity ?? 0.6}
            contrast={config.widgets?.discordServerContrast ?? 100}
            borderOpacity={config.widgets?.discordServerBorderOpacity ?? 0.12}
          />
        ),
      });
    }

    if (config.profile.showClock) {
      entries.push({
        id: "clock",
        slot: getSlot("clock"),
        node: wrap(
          "clock",
          "cw-clock",
          <LiveClockWidget
            profile={config.profile}
            accentColor={resolvedFor("clock")?.accentColor ?? appearance.accentColor}
          />
        ),
      });
    }

    if (config.widgets?.quote?.enabled) {
      entries.push({
        id: "quote",
        slot: getSlot("quote"),
        node: wrap("quote", "cw-quote", <QuoteNoteWidget config={config.widgets.quote} />),
      });
    }

    if (config.widgets?.countdown?.enabled) {
      entries.push({
        id: "countdown",
        slot: getSlot("countdown"),
        node: wrap("countdown", "cw-countdown", <CountdownWidget config={config.widgets.countdown} />),
      });
    }

    if (config.widgets?.visualizer?.enabled) {
      entries.push({
        id: "visualizer",
        slot: getSlot("visualizer"),
        node: wrap(
          "visualizer",
          "cw-visualizer",
          <VisualizerWidget
            title={config.widgets.visualizer.title || "Now Vibing"}
            barsStyle={config.widgets.visualizer.barsStyle ?? "bars"}
            color={
              resolvedFor("visualizer")?.accentColor ??
              (config.widgets.visualizer.color || appearance.accentColor)
            }
          />
        ),
      });
    }

    if (config.widgets?.milestone?.enabled) {
      const ms = config.widgets.milestone;
      const goal = Math.max(10, ms.goalViews || 1000);
      const current =
        ms.platform && ms.platform !== "views"
          ? (ms.currentCount ?? 0)
          : (config.profile.baseViews ?? 0) + totalViews;
      entries.push({
        id: "milestone",
        slot: getSlot("milestone"),
        node: wrap(
          "milestone",
          "cw-milestone",
          <MilestoneWidget
            label={ms.label || "Goal Tracker"}
            platform={ms.platform}
            current={current}
            goal={goal}
            color={resolvedFor("milestone")?.accentColor ?? (ms.color || appearance.accentColor)}
            cardStyle={ms.cardStyle ?? "default"}
            showLabel={ms.showLabel !== false}
            showCounts={ms.showCounts !== false}
            showProgress={ms.showProgress !== false}
          />
        ),
      });
    }

    if (config.widgets?.platformCards) {
      Object.entries(config.widgets.platformCards).forEach(([pKey, card]) => {
        if (!card?.enabled) return;
        entries.push({
          id: pKey,
          slot: pKey === "minecraft" ? "bottom" : getSlot(pKey),
          node: wrap(
            pKey,
            `cw-plat-${pKey}`,
            <PlatformCardWidget platformKey={pKey} card={card} previewMode />
          ),
        });
      });
    }

    if (widgetOrder.length > 0) {
      entries.sort((a, b) => {
        const ai = widgetOrder.indexOf(a.id);
        const bi = widgetOrder.indexOf(b.id);
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      });
    }
    return entries;
  })();

  const stackedAboveWidgets = allActiveCanvasWidgets.filter(
    (w) => getWidgetEffectiveAnchor(w.id, w.slot) === "above-container"
  );
  const stackedBelowWidgets = allActiveCanvasWidgets.filter(
    (w) => getWidgetEffectiveAnchor(w.id, w.slot) === "below-container"
  );
  const freePositionedWidgets = allActiveCanvasWidgets.filter((w) => {
    const a = getWidgetEffectiveAnchor(w.id, w.slot);
    return a !== "above-container" && a !== "below-container";
  });
  const canvasAboveWidgetOffset =
    musicVisible && canvas.musicAnchor === "above-container" ? musicGap + 104 : 12;
  const canvasBelowWidgetOffset =
    musicVisible && canvas.musicAnchor === "below-container"
      ? canvas.cardH + musicGap + 104
      : canvas.cardH + 12;

  const usingPresetInspector = showingNamedDesign && Boolean(presetSelection) && presetSelection !== "card";
  const mobileItemId = (id: string) => {
    if (id === "widget:mc_character" || id === "widget:roblox_character") return id.slice(7);
    if (id === "card" || id === "music" || id.startsWith("widget:")) return id;
    return `item:${id}`;
  };
  const inspectorSelection = usingPresetInspector ? presetSelection : primarySelection;
  const robloxInspectorHandle = inspectorSelection === "widget:roblox"
    ? config.widgets.platformCards?.roblox?.handle.trim() ?? ""
    : "";
  const [robloxInspectorStats, setRobloxInspectorStats] = useState<{
    handle: string;
    data: Awaited<ReturnType<typeof loadPlatformStats>>;
  } | null>(null);
  useEffect(() => {
    if (!robloxInspectorHandle) return;
    let active = true;
    void loadPlatformStats("roblox", robloxInspectorHandle).then((data) => {
      if (active) setRobloxInspectorStats({ handle: robloxInspectorHandle, data });
    });
    return () => { active = false; };
  }, [robloxInspectorHandle]);
  const robloxVisibleStats = robloxInspectorStats?.handle === robloxInspectorHandle
    ? robloxInspectorStats.data
    : null;
  const inspectorStyle = (id: string): CustomCanvasItem | undefined => {
    if (!usingPresetInspector) return canvas.items[id];
    const geometry = presetOffsetFor(id);
    const desktop = config.customCanvas?.presetOffsets?.[appearance.layout];
    const effective = deviceView === "mobile" ? mergeMobilePresetEntries(desktop, { [id]: geometry })?.[id] ?? geometry : geometry;
    const bounds = presetBoxes[id];
    return { x: geometry.x, y: geometry.y, w: geometry.width ?? bounds?.w, h: geometry.height, style: effective.style, hidden: geometry.hidden };
  };
  const updateInspectorItem = (id: string, updater: (item: CustomCanvasItem) => CustomCanvasItem, coalesce = true) => {
    if (!usingPresetInspector) {
      updateItem(id, updater, coalesce);
      return;
    }
    patch((profile) => {
      const geometry = profile.customCanvas?.[presetGeometryKey]?.[profile.appearance.layout]?.[id] ?? { x: 0, y: 0 };
      const desktopStyle = profile.customCanvas?.presetOffsets?.[profile.appearance.layout]?.[id]?.style;
      const effectiveStyle = deviceView === "mobile" ? { ...desktopStyle, ...geometry.style } : geometry.style;
      const changed = updater({ x: geometry.x, y: geometry.y, w: geometry.width, h: geometry.height, style: effectiveStyle, hidden: geometry.hidden });
      const style = deviceView === "mobile" ? updateMobileStyleOverrides(desktopStyle, geometry.style, changed.style) : changed.style;
      return withPresetGeometry(profile, {
        [id]: { ...geometry, x: changed.x, y: changed.y, width: changed.w, height: changed.h, style, hidden: changed.hidden },
      });
    }, coalesce);
  };
  const selectedItem = inspectorSelection && inspectorSelection !== "card" && inspectorSelection !== "music"
    ? inspectorStyle(inspectorSelection) : undefined;
  const selectionKeyInfo = inspectorSelection ? parseCanvasItemKey(inspectorSelection) : null;
  const selectionBase = selectionKeyInfo?.base ?? "unknown";
  const selStyle = selectedItem?.style;
  const setSelStyle = (style: Partial<NonNullable<CustomCanvasItem["style"]>>) => {
    if (!inspectorSelection || selectionBase === "unknown") return;
    updateInspectorItem(inspectorSelection, (item) => ({ ...item, style: { ...item.style, ...style } }));
  };
  const [presetPicker, setPresetPicker] = useState<"badges" | "links" | null>(null);
  const openInspectorPicker = (id: string, kind: "badges" | "links") => {
    if (usingPresetInspector) setPresetPicker((current) => current === kind ? null : kind);
    else openPickerFor(id, kind);
  };

  const selBadgeOverflow = selStyle?.badgeOverflow ?? appearance.badgeOverflow ?? "wrap";
  const selBadgeVisibleCount = selStyle?.badgeVisibleCount ?? appearance.badgeVisibleCount ?? 6;
  const selBadgeShimmer = selStyle?.badgeShimmer ?? appearance.badgeShimmer;
  const selBadgeColumns = selStyle?.columns ?? 0;
  const selBioFontSize = selStyle?.bioFontSize ?? appearance.bioFontSize ?? 13.5;
  const selBioAlign = selStyle?.bioAlign ?? appearance.bioAlign ?? "auto";
  const selBioAnimation = selStyle?.bioAnimation ?? config.profile.bioAnimation ?? "static";
  const selBioSpeedMs = selStyle?.bioSpeedMs ?? config.profile.bioSpeedMs ?? 2800;
  const selBioColumns = selStyle?.columns ?? 0;
  const selNameFontSize = selStyle?.nameFontSize ?? appearance.nameFontSize ?? 24;
  const selNameEffect = selStyle?.usernameEffect ?? appearance.usernameEffect ?? "none";
  const selVcStyle = selStyle?.viewCounterStyle ?? config.profile.viewCounterStyle ?? "glass";
  const selVcShowIcon = selStyle?.viewCounterShowIcon ?? config.profile.viewCounterShowIcon ?? true;
  const selVcCompact = selStyle?.viewCounterCompact ?? config.profile.viewCounterCompact ?? false;
  const selVcLabel = selStyle?.viewCounterLabel ?? config.profile.viewCounterLabel ?? "";
  const selVcIconColor =
    selStyle?.viewCounterIconColor ?? config.profile.viewCounterIconColor ?? appearance.accentColor ?? "#FFFFFF";
  const selVcTextColor =
    selStyle?.viewCounterTextColor ??
    (selStyle?.textColor && selStyle.textColor !== "original" ? selStyle.textColor : undefined) ??
    config.profile.viewCounterTextColor ??
    appearance.textColor ??
    "#FFFFFF";
  const selSocialStyle = selStyle?.socialStyle ?? appearance.socialStyle ?? "glass-icon";
  const selSocialFinish = selStyle?.socialButtonFinish ?? appearance.socialButtonFinish ?? "glass";
  const selSocialIconTheme =
    selStyle?.socialIconTheme ??
    appearance.socialIconTheme ??
    (appearance.monochromeSocials ? "custom" : "platform");
  const selSocialSize = clamp(selStyle?.socialSize ?? appearance.socialSize ?? 38, 20, 64);
  const selSocialRadius = clamp(selStyle?.socialRadius ?? appearance.socialRadius ?? 12, 6, 64);
  const selSocialGap = clamp(selStyle?.socialGap ?? appearance.socialGap ?? 10, 2, 24);
  const selSocialAlign = selStyle?.socialAlign ?? appearance.socialAlign ?? "left";
  const selHoverEffect = selStyle?.buttonHoverEffect ?? appearance.buttonHoverEffect ?? "lift";

  const transformValue = (id: string) => {
    if (!showingNamedDesign) {
      return canvas.items[id]?.style ?? canvas.containerTransforms?.[id];
    }
    const desktop = config.customCanvas?.presetOffsets?.[appearance.layout]?.[id]?.style;
    return deviceView === "mobile" ? { ...desktop, ...presetOffsetFor(id).style } : desktop;
  };
  const setTransform = (id: string, values: { rotation?: number; scale?: number }) => {
    if (showingNamedDesign) {
      patch((profile) => {
        const offset = profile.customCanvas?.[presetGeometryKey]?.[profile.appearance.layout]?.[id] ?? { x: 0, y: 0 };
        return withPresetGeometry(profile, { [id]: { ...offset, style: { ...offset.style, ...values } } });
      }, false);
    } else if (id === "card" || id === "music" || id.startsWith("widget:")) {
      updateCanvas((current) => ({
        ...current, containerTransforms: {
          ...current.containerTransforms,
          [id]: { ...current.containerTransforms?.[id], ...values },
        },
      }), false);
    } else {
      updateItem(id, (item) => ({ ...item, style: { ...item.style, ...values } }), false);
    }
  };
  const transformControls = (id: string) => {
    const current = transformValue(id);
    const rotation = current?.rotation ?? 0;
    const scale = current?.scale ?? 1;
    const wrapAngle = (degrees: number) => ((((Math.round(degrees) + 180) % 360) + 360) % 360) - 180;
    const controls = [
      { mode: "scale", label: "Scale", icon: Scaling, corner: "-left-3 -top-3", step: 0.1 },
      { mode: "rotate", label: "Rotate clockwise", icon: RotateCw, corner: "-right-3 -top-3", step: 15 },
      { mode: "rotate", label: "Rotate counterclockwise", icon: RotateCcw, corner: "-right-3 -bottom-3", step: -15 },
    ] as const;
    return controls.map(({ mode, label, icon: Icon, corner, step }) => {
      const stepTransform = (reverse: boolean) => mode === "scale"
        ? { scale: clamp(Math.round((scale + step * (reverse ? -1 : 1)) * 100) / 100, 0.5, 2.2) }
        : { rotation: wrapAngle(rotation + step * (reverse ? -1 : 1)) };
      return (
        <button
          key={label}
          type="button"
          data-preset-ui
          aria-label={label}
          title={mode === "scale" ? "Drag to scale · Shift-click to shrink" : "Drag to rotate"}
          className={`absolute z-50 grid h-6 w-6 touch-none place-items-center rounded-full bg-white text-black shadow-lg focus-visible:ring-2 focus-visible:ring-white/70 ${corner} ${mode === "scale" ? "cursor-nwse-resize" : "cursor-grab active:cursor-grabbing"}`}
          onClick={(event) => {
            event.stopPropagation();
            if (event.detail === 0) setTransform(id, stepTransform(event.shiftKey));
          }}
          onDoubleClick={(event) => event.stopPropagation()}
          onPointerDown={(event) => {
            event.stopPropagation();
            if (event.button !== 0) return;
            const button = event.currentTarget;
            const element = showingNamedDesign
              ? Array.from(presetStageRef.current?.querySelectorAll<HTMLElement>("[data-preset-container]") ?? [])
                  .find((node) => node.dataset.presetContainer === id)
              : button.closest<HTMLElement>("[data-align-box], [data-mobile-align]");
            if (!element) return;
            const { pointerId, clientX, clientY, shiftKey } = event;
            const rect = element.getBoundingClientRect();
            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;
            const startAngle = Math.atan2(clientY - centerY, clientX - centerX);
            const startDistance = Math.max(8, Math.hypot(clientX - centerX, clientY - centerY));
            const originalRotate = element.style.rotate;
            const originalScale = element.style.scale;
            let next: { rotation?: number; scale?: number } | undefined;
            let committed = false;
            const move = (pointer: PointerEvent) => {
              if (pointer.pointerId !== pointerId) return;
              if (!next && Math.hypot(pointer.clientX - clientX, pointer.clientY - clientY) < 3) return;
              const x = pointer.clientX - centerX;
              const y = pointer.clientY - centerY;
              next = mode === "scale"
                ? { scale: clamp(Math.round(scale * Math.hypot(x, y) / startDistance * 100) / 100, 0.5, 2.2) }
                : { rotation: wrapAngle(rotation + (Math.atan2(y, x) - startAngle) * 180 / Math.PI) };
              if (next.rotation !== undefined) element.style.rotate = `${next.rotation}deg`;
              if (next.scale !== undefined) element.style.scale = String(next.scale);
            };
            const up = (pointer: PointerEvent) => {
              if (pointer.pointerId !== pointerId) return;
              move(pointer);
              committed = true;
              setTransform(id, next ?? stepTransform(shiftKey));
            };
            const cleanup = () => {
              button.removeEventListener("pointermove", move);
              button.removeEventListener("pointerup", up);
              if (!committed) {
                element.style.rotate = originalRotate;
                element.style.scale = originalScale;
              }
            };
            button.addEventListener("pointermove", move);
            button.addEventListener("pointerup", up);
            button.addEventListener("lostpointercapture", cleanup, { once: true });
            button.setPointerCapture(pointerId);
          }}
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      );
    });
  };

  const pickerNode =
    pickerTarget && canvas.items[pickerTarget.id]
      ? (() => {
          const targetItem = canvas.items[pickerTarget.id];
          const selected =
            pickerTarget.kind === "badges"
              ? targetItem.style?.badgeIds ?? visibleBadges.map((b) => b.id)
              : targetItem.style?.linkIds ?? linkLayout.grouped.map((s) => s.id);
          return (
            <CanvasItemPicker
              title={pickerTarget.kind === "badges" ? "Badges" : "Links"}
              items={pickerTarget.kind === "badges" ? badgePickerItems : linkPickerItems}
              selectedIds={selected}
              onToggle={(optionId) => togglePickerItem(pickerTarget.id, pickerTarget.kind, optionId)}
              onClose={() => setPickerTarget(null)}
              layout={pickerTarget.kind === "badges" ? "grid" : "list"}
            />
          );
        })()
      : null;

  const effectColorField = (label: string, value: string, onChange: (color: string) => void) => (
    <ColorRow label={label} value={value} onChange={onChange} />
  );
  const setBackgroundEffect = (values: Partial<ProfileConfig["background"]>) =>
    patch((profile) => ({ ...profile, background: { ...profile.background, ...values } }));
  const setEffectAppearance = (values: Partial<ProfileConfig["appearance"]>) =>
    patch((profile) => ({ ...profile, appearance: { ...profile.appearance, ...values } }));

  const shareButtonValues = shareButtonValuesFromAppearance(appearance);
  const viewCounterValues = {
    show: config.profile.showViewCounter,
    style: selVcStyle,
    showIcon: selVcShowIcon,
    compact: selVcCompact,
    label: selVcLabel,
    position: config.profile.viewCounterPosition ?? "footer",
    iconColor: selVcIconColor,
    textColor: selVcTextColor,
    baseViews: config.profile.baseViews,
    viewCountMode: config.profile.viewCountMode ?? "per-ip",
  };
  const clearShareViewsSelection = () => {
    if (usingPresetInspector) {
      setPresetSelection(null);
      setPresetInspectorOpen(false);
      setPresetPicker(null);
    } else {
      setSelectedIds([]);
      setGearOpen(false);
    }
  };
  const handleShareButtonChange = (values: ShareButtonPatch) => {
    patch((profile) => ({
      ...profile,
      appearance: applyShareButtonPatch(profile.appearance, values),
    }));
    if (values.show === false) clearShareViewsSelection();
  };
  const handleViewCounterChange = (values: ViewCounterPatch) => {
    const stylePatch: Partial<NonNullable<CustomCanvasItem["style"]>> = {};
    if (values.style !== undefined) stylePatch.viewCounterStyle = values.style;
    if (values.showIcon !== undefined) stylePatch.viewCounterShowIcon = values.showIcon;
    if (values.compact !== undefined) stylePatch.viewCounterCompact = values.compact;
    if (values.label !== undefined) stylePatch.viewCounterLabel = values.label.slice(0, 24);
    if (values.iconColor !== undefined) stylePatch.viewCounterIconColor = values.iconColor;
    if (values.textColor !== undefined) {
      stylePatch.viewCounterTextColor = values.textColor;
      stylePatch.textColor = values.textColor;
    }
    if (Object.keys(stylePatch).length > 0) setSelStyle(stylePatch);
    const profilePatch: ViewCounterPatch = {};
    if (values.show !== undefined) profilePatch.show = values.show;
    if (values.position !== undefined) profilePatch.position = values.position;
    if (values.iconColor !== undefined) profilePatch.iconColor = values.iconColor;
    if (values.textColor !== undefined) profilePatch.textColor = values.textColor;
    if (isOwner && values.baseViews !== undefined) profilePatch.baseViews = values.baseViews;
    if (isOwner && values.viewCountMode !== undefined) {
      profilePatch.viewCountMode = values.viewCountMode;
    }
    if (Object.keys(profilePatch).length > 0) {
      patch((profile) => ({
        ...profile,
        profile: applyViewCounterProfilePatch(profile.profile, profilePatch),
      }));
    }
    if (values.show === false) clearShareViewsSelection();
  };
  const ownerTrackingSummary = (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 font-mono text-[11px] leading-relaxed text-zinc-400 break-words">
      Base ({config.profile.baseViews ?? 236}) + Real IPs ({totalViews}) ={" "}
      <span className="font-medium text-white">
        {((config.profile.baseViews ?? 236) + totalViews).toLocaleString()}
      </span>
    </div>
  );
  const lyricsLinesSaved = Math.max(
    0,
    Math.round(config.music.styleSettings?.lyrics?.lyricsVisibleLines ?? 3)
  );
  const lyricsLinesMax =
    lyricLineCount !== null && lyricLineCount > 0 ? lyricLineCount : Math.max(9, lyricsLinesSaved);
  const lyricsLinesValue = clamp(lyricsLinesSaved, 0, lyricsLinesMax);
  const lyricsCfg = config.music.styleSettings?.lyrics ?? {};
  const lyricsSurfaceOptions = [{ value: "card", label: "Card" }, { value: "custom", label: "Custom" }, { value: "none", label: "None" }];
  const updateLyricsStyle = (updates: Partial<NonNullable<NonNullable<ProfileConfig["music"]["styleSettings"]>["lyrics"]>>) => patch((profile) => ({ ...profile, music: { ...profile.music, styleSettings: { ...profile.music.styleSettings, lyrics: { ...profile.music.styleSettings?.lyrics, ...updates } } } }));
  const lyricsSettings = (
    <section
      className="dl-card"
      data-sidebar-group
      data-sidebar-category={showingNamedDesign && presetSelection === "card" ? "player" : "appearance"}
    >
      <h3 className="dl-card-title">Lyrics</h3>
      <div className="space-y-3">
        <MiniSlider
          label="Visible lyric lines"
          value={lyricsLinesValue}
          min={0}
          max={lyricsLinesMax}
          display={`${lyricsLinesValue} / ${lyricsLinesMax}`}
          onChange={(count) =>
            patch((profile) => ({
              ...profile,
              music: {
                ...profile.music,
                styleSettings: {
                  ...profile.music.styleSettings,
                  lyrics: { ...profile.music.styleSettings?.lyrics, lyricsVisibleLines: count },
                },
              },
            }))
          }
        />
        <WidgetDesignSelect
          label="Lyrics animation"
          value={lyricsCfg.lyricsAnimation ?? "smooth"}
          options={[
            { value: "none", label: "None" },
            { value: "smooth", label: "Smooth" },
            { value: "blur", label: "Blur focus" },
            { value: "slide", label: "Slide" },
            { value: "karaoke", label: "Karaoke" },
          ]}
          onChange={(v) =>
            updateLyricsStyle({
              lyricsAnimation: v as "none" | "smooth" | "blur" | "slide" | "karaoke",
            })
          }
        />
        <WidgetToggle
          label="Lyrics glow"
          checked={lyricsCfg.lyricsGlow ?? false}
          onChange={(v) => updateLyricsStyle({ lyricsGlow: v })}
        />
        {(lyricsCfg.lyricsGlow ?? false) && (
          <div className="dl-well">
            <ColorRow
              label="Glow color"
              value={lyricsCfg.lyricsGlowColor ?? "#FFFFFF"}
              onChange={(v) => updateLyricsStyle({ lyricsGlowColor: v })}
            />
            <MiniSlider
              label="Glow intensity"
              value={Math.round((lyricsCfg.lyricsGlowIntensity ?? 1) * 100)}
              min={20}
              max={200}
              display={`${Math.round((lyricsCfg.lyricsGlowIntensity ?? 1) * 100)}%`}
              onChange={(v) => updateLyricsStyle({ lyricsGlowIntensity: v / 100 })}
            />
          </div>
        )}
        <details className="dl-fold">
          <summary>Lyrics player</summary>
          <div className="space-y-3">
            <WidgetToggle label="Player bar" checked={lyricsCfg.showLyricsBar ?? true} onChange={(v) => updateLyricsStyle({ showLyricsBar: v, showLyricsBottom: false })} />
            {(lyricsCfg.showLyricsBar ?? true) && <>
              <WidgetDesignSelect label="Bar surface" value={lyricsCfg.lyricsBarMode ?? "custom"} options={lyricsSurfaceOptions} onChange={(v) => updateLyricsStyle({ lyricsBarMode: v as "card" | "custom" | "none", showLyricsBottom: false })} />
              {(lyricsCfg.lyricsBarMode ?? "custom") === "custom" && (
                <div className="dl-well">
                  <ColorRow label="Bar color" value={lyricsCfg.lyricsBarColor ?? "#000000"} onChange={(v) => updateLyricsStyle({ lyricsBarColor: v, showLyricsBottom: false })} />
                  <MiniSlider label="Bar opacity" value={Math.round((lyricsCfg.lyricsBarOpacity ?? 0.25)*100)} min={0} max={100} display={`${Math.round((lyricsCfg.lyricsBarOpacity ?? 0.25)*100)}%`} onChange={(v) => updateLyricsStyle({ lyricsBarOpacity: v/100, showLyricsBottom: false })} />
                  <MiniSlider label="Bar blur" value={lyricsCfg.lyricsBarBlur ?? 0} min={0} max={40} display={`${lyricsCfg.lyricsBarBlur ?? 0}px`} onChange={(v) => updateLyricsStyle({ lyricsBarBlur: v, showLyricsBottom: false })} />
                </div>
              )}
              <WidgetToggle label="Bar border" checked={lyricsCfg.lyricsBarBorder ?? false} onChange={(v) => updateLyricsStyle({ lyricsBarBorder: v })} />
              {(lyricsCfg.lyricsBarBorder ?? false) && (
                <div className="dl-well">
                  <ColorRow label="Border color" value={lyricsCfg.lyricsBarBorderColor ?? "#FFFFFF"} onChange={(v) => updateLyricsStyle({ lyricsBarBorderColor: v })} />
                  <MiniSlider label="Border opacity" value={Math.round((lyricsCfg.lyricsBarBorderOpacity ?? 0.16)*100)} min={0} max={100} display={`${Math.round((lyricsCfg.lyricsBarBorderOpacity ?? 0.16)*100)}%`} onChange={(v) => updateLyricsStyle({ lyricsBarBorderOpacity: v/100 })} />
                  <MiniSlider label="Border width" value={lyricsCfg.lyricsBarBorderWidth ?? 1} min={1} max={4} display={`${lyricsCfg.lyricsBarBorderWidth ?? 1}px`} onChange={(v) => updateLyricsStyle({ lyricsBarBorderWidth: v })} />
                </div>
              )}
              <MiniSlider label="Bar height" value={lyricsCfg.lyricsBarHeight ?? 56} min={40} max={96} display={`${lyricsCfg.lyricsBarHeight ?? 56}px`} onChange={(v) => updateLyricsStyle({ lyricsBarHeight: v })} />
            </>}
            <WidgetToggle label="Playback bar" checked={lyricsCfg.lyricsTopProgress ?? false} onChange={(v) => updateLyricsStyle({ lyricsTopProgress: v })} />
            {(lyricsCfg.lyricsTopProgress ?? false) && (
              <div className="dl-well">
                <ColorRow label="Progress color" value={lyricsCfg.lyricsTopProgressColor ?? "#FFFFFF"} onChange={(v) => updateLyricsStyle({ lyricsTopProgressColor: v })} />
              </div>
            )}
            <WidgetToggle label="Show cover" checked={!(lyricsCfg.hideLyricsCover ?? false)} onChange={(v) => updateLyricsStyle({ hideLyricsCover: !v })} />
            <WidgetToggle label="Show title & artist" checked={!(lyricsCfg.hideLyricsInfo ?? false)} onChange={(v) => updateLyricsStyle({ hideLyricsInfo: !v })} />
            <WidgetToggle label="Play button" checked={!(lyricsCfg.hideLyricsPlay ?? false)} onChange={(v) => updateLyricsStyle({ hideLyricsPlay: !v })} />
            <WidgetToggle label="Show time" checked={!(lyricsCfg.hideLyricsTime ?? false)} onChange={(v) => updateLyricsStyle({ hideLyricsTime: !v })} />
            <WidgetToggle label="Track buttons" checked={!(lyricsCfg.hideLyricsNav ?? false)} onChange={(v) => updateLyricsStyle({ hideLyricsNav: !v })} />
            <div className="space-y-3">
              {([ ["lyricsFontFamily", "Lyrics font"], ["lyricsArtistFontFamily", "Artist font"], ["lyricsTitleFontFamily", "Title font"] ] as const).map(([key, label]) => (
                <div key={key} className="dl-field">
                  <span className="dl-field-label">{label}</span>
                  <StudioSelect value={lyricsCfg[key] ?? ""} onChange={(value) => updateLyricsStyle({ [key]: value || undefined })} options={[{ value:"", label:"Profile font" }, ...PROFILE_FONTS.map((font) => ({ value:font.id, label:font.label, fontFamily:font.css }))]} className="dl-select-trigger" />
                </div>
              ))}
            </div>
          </div>
        </details>
      </div>
    </section>
  );

  const inspector = (usingPresetInspector ? presetInspectorOpen : !showingNamedDesign && gearOpen) && inspectorSelection ? (
              <div className="dl-inspector-body">
                {/* CARD INSPECTOR */}
                {inspectorSelection === "card" && (
                  <div className="space-y-3">
                    {!usingPresetInspector && (
                      <section className="dl-card" data-sidebar-group data-sidebar-category="layout">
                        <h3 className="dl-card-title">Position anchor</h3>
                        <div className="dl-choice-grid" role="group" aria-label="Position anchor">
                          {CUSTOM_ANCHORS.map((a) => (
                            <button
                              key={a.id}
                              type="button"
                              aria-pressed={canvas.cardAnchor === a.id}
                              onClick={() =>
                                updateCanvas((c) => {
                                  const coords = resolveAnchorCoords(a.id, c.cardW, c.cardH, c.cardX, c.cardY);
                                  return { ...c, cardAnchor: a.id, cardX: coords.x, cardY: coords.y };
                                })
                              }
                              className="dl-choice"
                            >
                              {a.label}
                            </button>
                          ))}
                        </div>
                      </section>
                    )}

                    <PresetAppearanceControls appearance={appearance} patch={patch} context="custom" />
                    <CardPaletteControls appearance={appearance} patch={patch} showThemePresets={canEditOwnerExtras} />
                    <CardBannerControls config={config} patch={patch} apiBase={apiBase} onUploaded={onUploaded} />
                    <CardExtrasControls
                      config={config}
                      patch={patch}
                      discordVerified={discordVerified}
                      discordUsername={discordUsername}
                      discordInGuild={discordInGuild}
                      onConnectDiscord={onConnectDiscord}
                    />
                    <CardInteractionControls appearance={appearance} patch={patch} />
                  </div>
                )}

                {/* MUSIC INSPECTOR */}
                {inspectorSelection === "music" && (
                  <div className="space-y-3">
                    {(activeMusicStyle === "lyrics" || activeDesign === "lyrics-card") && lyricsSettings}

                    <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                      <h3 className="dl-card-title">Player display</h3>
                      <div className="space-y-1.5">
                        {(
                          [
                            { key: "showVisualizer", label: "Visualizer" },
                            { key: "showPlaylistHeader", label: "Playlist header" },
                            { key: "showScrubber", label: "Seek bar" },
                            { key: "startCollapsed", label: "Start collapsed" },
                          ] as const
                        ).map(({ key, label }) => (
                          <WidgetToggle
                            key={key}
                            label={label}
                            checked={activeStyleCfg?.[key] ?? config.music[key] ?? (key !== "startCollapsed")}
                            onChange={(v) =>
                              patch((p) => ({
                                ...p,
                                music: {
                                  ...p.music,
                                  [key]: v,
                                  styleSettings: {
                                    ...(p.music.styleSettings ?? {}),
                                    [activeMusicStyle]: {
                                      ...(p.music.styleSettings?.[activeMusicStyle] ?? {}),
                                      [key]: v,
                                    },
                                  },
                                },
                              }))
                            }
                          />
                        ))}
                        <WidgetToggle
                          label="Volume button"
                          checked={!config.music.hideVolumeButton}
                          onChange={(v) =>
                            patch((p) => ({
                              ...p,
                              music: { ...p.music, hideVolumeButton: !v },
                            }))
                          }
                        />
                      </div>
                    </section>

                    {(!usingPresetInspector || canvas.musicAnchor === "above-container" || canvas.musicAnchor === "below-container") && (
                      <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                        <h3 className="dl-card-title">Position</h3>
                        <div className="space-y-3">
                          {!usingPresetInspector && (
                            <div className="dl-choice-grid" role="group" aria-label="Music position anchor">
                              {CUSTOM_MUSIC_ANCHORS.map((a) => (
                                <button
                                  key={a.id}
                                  type="button"
                                  aria-pressed={canvas.musicAnchor === a.id}
                                  onClick={() =>
                                    updateCanvas((c) => {
                                      const cCoords = resolveAnchorCoords(
                                        c.cardAnchor,
                                        c.cardW,
                                        c.cardH,
                                        c.cardX,
                                        c.cardY
                                      );
                                      const coords = resolveMusicAnchorCoords(
                                        a.id,
                                        300,
                                        84,
                                        c.musicX,
                                        c.musicY,
                                        { x: cCoords.x, y: cCoords.y, w: c.cardW, h: c.cardH },
                                        musicGap
                                      );
                                      return { ...c, musicAnchor: a.id, musicX: coords.x, musicY: coords.y };
                                    })
                                  }
                                  className="dl-choice"
                                >
                                  {a.label}
                                </button>
                              ))}
                            </div>
                          )}
                          {(canvas.musicAnchor === "above-container" ||
                            canvas.musicAnchor === "below-container") && (
                            <MiniSlider
                              label="Player spacing"
                              value={musicGap}
                              min={0}
                              max={120}
                              step={2}
                              display={`${musicGap}px`}
                              onChange={(g) =>
                                patch((p) => ({
                                  ...p,
                                  music: {
                                    ...p.music,
                                    playerGap: g,
                                    styleSettings: {
                                      ...(p.music.styleSettings ?? {}),
                                      [activeMusicStyle]: {
                                        ...(p.music.styleSettings?.[activeMusicStyle] ?? {}),
                                        playerGap: g,
                                      },
                                    },
                                  },
                                }))
                              }
                            />
                          )}
                        </div>
                      </section>
                    )}

                    <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                      <h3 className="dl-card-title">Player theme</h3>
                      <div className="space-y-3">
                        <div className="dl-choice-grid" role="group" aria-label="Player surface">
                          {(["theme", "cover"] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              aria-pressed={(musicCoverArtActive ? "cover" : "theme") === m}
                              onClick={() =>
                                patch((p) => ({
                                  ...p,
                                  music: {
                                    ...p.music,
                                    coverArtBg: m === "cover",
                                    accentSource: m,
                                  },
                                }))
                              }
                              className="dl-choice"
                            >
                              {m === "theme" ? "Theme" : "Cover art"}
                            </button>
                          ))}
                        </div>
                        {!musicCoverArtActive && (
                          <div className="dl-well">
                            {(
                              [
                                ["playButtonColor", "Play button"],
                                ["progressBarColor", "Progress bar"],
                              ] as const
                            ).map(([key, label]) => (
                              <ColorRow
                                key={key}
                                label={label}
                                value={
                                  config.music.style?.[key] ||
                                  config.music.style?.accentColor ||
                                  appearance.accentColor
                                }
                                onReset={
                                  config.music.style?.[key]
                                    ? () =>
                                        patch((p) => ({
                                          ...p,
                                          music: {
                                            ...p.music,
                                            style: { matchMain: true, ...p.music.style, [key]: undefined },
                                          },
                                        }))
                                    : undefined
                                }
                                onChange={(color) =>
                                  patch((p) => ({
                                    ...p,
                                    music: {
                                      ...p.music,
                                      style: { matchMain: true, ...p.music.style, [key]: color },
                                    },
                                  }))
                                }
                                title={label}
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </section>

                    {activeDesign !== "lyrics-card" ? (
                      <WidgetContainerPanel
                        value={{
                          matchMain: true,
                          ...config.music.style,
                          ...(musicRadiusOverride !== undefined ? { radius: musicRadiusOverride } : {}),
                        }}
                        appearance={appearance}
                        accent={appearance.accentColor}
                        showMedia={false}
                        onChange={(next) =>
                          patch((p) => ({
                            ...p,
                            music: {
                              ...p.music,
                              style: next,
                              styleSettings: {
                                ...p.music.styleSettings,
                                [activeMusicStyle]: {
                                  ...p.music.styleSettings?.[activeMusicStyle],
                                  radius: next.radius,
                                },
                              },
                            },
                          }))
                        }
                      />
                    ) : (
                      <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                        <h3 className="dl-card-title">Container</h3>
                        <p className="text-[11px] leading-relaxed text-zinc-400">
                          Lyrics use the main card surface. Adjust the player bar and strip above.
                        </p>
                      </section>
                    )}
                  </div>
                )}

                {/* WIDGET INSPECTOR */}
                {inspectorSelection.startsWith("widget:") && (() => {
                  const wId = inspectorSelection.slice(7);

                  if (wId === "mc_character" || wId === "roblox_character") {
                    const isRoblox = wId === "roblox_character";
                    const pKey = isRoblox ? "roblox" : "minecraft";
                    const charCard = config.widgets?.platformCards?.[pKey];
                    const charLayout = canvas.widgetLayouts?.[wId];
                    const defaultAnchor =
                      (charCard?.characterSide ?? (isRoblox ? "left" : "right")) === "left"
                        ? "left-of-card"
                        : "right-of-card";
                    const presetCharOff = usingPresetInspector
                      ? config.customCanvas?.[presetGeometryKey]?.[appearance.layout]?.[`widget:${wId}`]
                      : undefined;
                    const curAnchor = usingPresetInspector
                      ? presetCharOff && (presetCharOff.x !== 0 || presetCharOff.y !== 0)
                        ? "free"
                        : defaultAnchor
                      : (charLayout?.anchor ?? defaultAnchor);
                    const curYaw =
                      charCard?.characterYaw ??
                      (isRoblox ? 0 : curAnchor === "left-of-card" ? 26 : -26);
                    const curSize = charCard?.characterSize ?? (isRoblox ? 200 : 190);
                    const interactive3D = charCard?.characterInteractive3D ?? true;
                    const patchChar = (
                      updates: Partial<
                        NonNullable<
                          NonNullable<ProfileConfig["widgets"]>["platformCards"]
                        >["minecraft"]
                      >
                    ) => {
                      if (!charCard) return;
                      patch((p) => ({
                        ...p,
                        widgets: {
                          ...p.widgets,
                          platformCards: {
                            ...(p.widgets?.platformCards ?? {}),
                            [pKey]: {
                              ...charCard,
                              ...updates,
                            },
                          },
                        },
                      }));
                    };

                    return (
                      <div className="space-y-3">
                        {!isRoblox && charCard && (
                          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                            <h3 className="dl-card-title">NameMC</h3>
                            <label className="dl-field">
                              <span className="dl-field-label">Minecraft username</span>
                              <input
                                maxLength={32}
                                type="text"
                                placeholder="e.g. Notch"
                                value={charCard.handle}
                                onChange={(e) =>
                                  patchChar({
                                    handle: e.target.value,
                                    displayName: "",
                                    url: "",
                                    subtitle: "",
                                    statsText: "",
                                  })
                                }
                                className="dl-glass-btn w-full text-white outline-none"
                              />
                            </label>
                          </section>
                        )}
                        <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                          <h3 className="dl-card-title">Position &amp; size</h3>
                          <div className="space-y-3">
                            <div className="dl-field">
                              <span className="dl-field-label">Anchor</span>
                              <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Character position">
                                {(
                                  [
                                    { id: "left-of-card", label: "Left" },
                                    { id: "right-of-card", label: "Right" },
                                    { id: "free", label: "Free" },
                                  ] as const
                                ).map((a) => (
                                  <button
                                    key={a.id}
                                    type="button"
                                    aria-pressed={curAnchor === a.id}
                                    onClick={() => {
                                      if (usingPresetInspector) {
                                        if (a.id === "left-of-card" || a.id === "right-of-card") {
                                          const side = a.id === "left-of-card" ? "left" : "right";
                                          patch((p) => {
                                            const existingCard = p.widgets?.platformCards?.[pKey];
                                            const withSide = existingCard
                                              ? {
                                                  ...p,
                                                  widgets: {
                                                    ...p.widgets,
                                                    platformCards: {
                                                      ...p.widgets.platformCards,
                                                      [pKey]: { ...existingCard, characterSide: side },
                                                    },
                                                  },
                                                }
                                              : p;
                                            const curOff = withSide.customCanvas?.[presetGeometryKey]?.[withSide.appearance.layout]?.[`widget:${wId}`];
                                            return withPresetGeometry(withSide, {
                                              [`widget:${wId}`]: { ...(curOff ?? {}), x: 0, y: 0 },
                                            });
                                          }, false);
                                        }
                                      } else {
                                        updateCanvas((c) => ({
                                          ...c,
                                          widgetLayouts: {
                                            ...(c.widgetLayouts ?? {}),
                                            [wId]: {
                                              anchor: a.id,
                                              x: c.widgetLayouts?.[wId]?.x ?? cardCoords.x + c.cardW + 14,
                                              y: c.widgetLayouts?.[wId]?.y ?? cardCoords.y + 40,
                                            },
                                          },
                                        }));
                                        if (a.id === "left-of-card" || a.id === "right-of-card") {
                                          patchChar({
                                            characterSide: a.id === "left-of-card" ? "left" : "right",
                                          });
                                        }
                                      }
                                    }}
                                    className="dl-choice"
                                  >
                                    {a.label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            <MiniSlider
                              label="Size"
                              value={clamp(curSize, 80, 420)}
                              min={80}
                              max={420}
                              step={4}
                              display={`${clamp(curSize, 80, 420)}px`}
                              onChange={(sz) => patchChar({ characterSize: sz })}
                            />
                          </div>
                        </section>

                        {!isRoblox && (
                          <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                            <h3 className="dl-card-title">Pose &amp; 3D</h3>
                            <div className="space-y-3">
                              <div className="dl-field">
                                <span className="dl-field-label">Look direction</span>
                                <div className="dl-choice-grid" data-cols="4" role="group" aria-label="Look direction">
                                  {(
                                    [
                                      { deg: -32, label: "Left" },
                                      { deg: 0, label: "Front" },
                                      { deg: 32, label: "Right" },
                                      { deg: 180, label: "Back" },
                                    ] as const
                                  ).map((d) => (
                                    <button
                                      key={d.label}
                                      type="button"
                                      aria-pressed={Math.abs(curYaw - d.deg) <= 10}
                                      onClick={() => patchChar({ characterYaw: d.deg })}
                                      className="dl-choice"
                                    >
                                      {d.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <MiniSlider
                                label="Angle"
                                value={Math.round(curYaw)}
                                min={-180}
                                max={180}
                                step={4}
                                display={`${Math.round(curYaw)}°`}
                                onChange={(deg) => patchChar({ characterYaw: deg })}
                              />
                              <WidgetToggle
                                label="Interactive 3D"
                                checked={interactive3D}
                                onChange={(v) => patchChar({ characterInteractive3D: v })}
                              />
                            </div>
                          </section>
                        )}
                      </div>
                    );
                  }

                  const wEntry = allActiveCanvasWidgets.find((w) => w.id === wId);
                  const curAnchor = wEntry
                    ? getWidgetEffectiveAnchor(wId, wEntry.slot)
                    : (canvas.widgetLayouts?.[wId]?.anchor ?? "below-container");
                  const robloxCard =
                    wId === "roblox" ? config.widgets?.platformCards?.roblox : undefined;
                  const platformCardKey = (PLATFORM_CARD_WIDGET_KEYS as readonly string[]).includes(wId)
                    ? (wId as PlatformCardWidgetKey)
                    : null;
                  const platformCard = platformCardKey
                    ? config.widgets?.platformCards?.[platformCardKey]
                    : undefined;
                  const isRobloxCard = platformCardKey === "roblox";
                  const isMinecraftCard = platformCardKey === "minecraft";
                  const hasFollowerStats = Boolean(
                    platformCardKey && ["github", "youtube", "twitch", "roblox"].includes(platformCardKey)
                  );
                  const liveRobloxCounts = isRobloxCard && platformCard?.autoSyncStats !== false;
                  const robloxDetailsOn = platformCard?.showRobloxDetails !== false;
                  const patchPlatformCard = (
                    updates: Partial<NonNullable<typeof platformCard>>
                  ) => {
                    if (!platformCardKey || !platformCard) return;
                    patch((p) => ({
                      ...p,
                      widgets: {
                        ...p.widgets,
                        platformCards: {
                          ...(p.widgets?.platformCards ?? {}),
                          [platformCardKey]: {
                            ...(p.widgets?.platformCards?.[platformCardKey] ?? platformCard),
                            ...updates,
                          },
                        },
                      },
                    }));
                  };
                  const platformActionMode = platformCard?.actionDisplay ?? "icon";
                  const platformButton = platformCard
                    ? resolvePlatformCardButton(platformCard)
                    : null;
                  const platformBorderOn = platformCard
                    ? platformCard.buttonBorder ?? (platformButton?.surface === "card")
                    : false;

                  return (
                    <div className="space-y-3">
                      {platformCardKey && platformCard && platformButton && (
                        <>
                          {isMinecraftCard ? (
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">NameMC</h3>
                              <div className="space-y-3">
                                <label className="dl-field">
                                  <span className="dl-field-label">Minecraft username</span>
                                  <input
                                    maxLength={32}
                                    type="text"
                                    placeholder="e.g. Notch"
                                    value={platformCard.handle}
                                    onChange={(e) =>
                                      patchPlatformCard({
                                        handle: e.target.value,
                                        displayName: "",
                                        url: "",
                                        subtitle: "",
                                        statsText: "",
                                      })
                                    }
                                    className="dl-glass-btn w-full text-white outline-none"
                                  />
                                </label>
                                <div className="dl-field">
                                  <span className="dl-field-label">Profile icon</span>
                                  <StudioSelect
                                    value={platformCard.avatarIconStyle ?? "face"}
                                    onChange={(v) =>
                                      patchPlatformCard({
                                        avatarIconStyle: v as "face" | "head" | "body" | "logo",
                                      })
                                    }
                                    options={[
                                      { value: "face", label: "Face" },
                                      { value: "head", label: "3D head" },
                                      { value: "body", label: "3D body" },
                                      { value: "logo", label: "NameMC logo" },
                                    ]}
                                    className="dl-select-trigger"
                                  />
                                </div>
                                <WidgetToggle
                                  label="3D Minecraft character"
                                  checked={platformCard.showCharacter ?? true}
                                  onChange={(v) => patchPlatformCard({ showCharacter: v })}
                                />
                              </div>
                            </section>
                          ) : (
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Profile details</h3>
                              <div className="space-y-2.5">
                                {(
                                  [
                                    ["handle", "Handle", 100],
                                    ["displayName", "Display name", 64],
                                    ["subtitle", "Subtitle", 80],
                                    ["statsText", "Stats text", 80],
                                    ["buttonLabel", "Button text", 24],
                                    ["url", "Profile URL", 300],
                                  ] as const
                                ).map(([key, label, max]) => (
                                  <label key={key} className="dl-field">
                                    <span className="dl-field-label">{label}</span>
                                    <input
                                      maxLength={max}
                                      type={key === "url" ? "url" : "text"}
                                      value={platformCard[key]}
                                      onChange={(e) => patchPlatformCard({ [key]: e.target.value })}
                                      className="dl-glass-btn w-full text-white outline-none"
                                    />
                                  </label>
                                ))}
                              </div>
                            </section>
                          )}

                          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                            <h3 className="dl-card-title">Visible data</h3>
                            <div className="grid grid-cols-2 gap-1">
                              <WidgetToggle
                                variant="checkbox"
                                label="Avatar"
                                checked={platformCard.showAvatar !== false}
                                onChange={(v) => patchPlatformCard({ showAvatar: v })}
                              />
                              <WidgetToggle
                                variant="checkbox"
                                label="Name"
                                checked={platformCard.showName !== false}
                                onChange={(v) => patchPlatformCard({ showName: v })}
                              />
                              {!isMinecraftCard && (!isRobloxCard || platformCard.subtitle.trim()) && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Subtitle"
                                  checked={platformCard.showSubtitle !== false}
                                  onChange={(v) => patchPlatformCard({ showSubtitle: v })}
                                />
                              )}
                              {!isMinecraftCard && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="@handle"
                                  checked={platformCard.showIdentity}
                                  onChange={(v) => patchPlatformCard({ showIdentity: v })}
                                />
                              )}
                              {!isMinecraftCard && (!isRobloxCard || (!liveRobloxCounts && platformCard.statsText.trim())) && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Stats line"
                                  checked={platformCard.showStats}
                                  onChange={(v) =>
                                    patchPlatformCard(
                                      isRobloxCard && v
                                        ? { showStats: true, showFollowers: true }
                                        : { showStats: v }
                                    )
                                  }
                                />
                              )}
                              {hasFollowerStats && (!isRobloxCard || (liveRobloxCounts && robloxVisibleStats?.count !== undefined)) && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label={platformCardKey === "roblox" ? "Followers" : "Followers / subs"}
                                  checked={(!isRobloxCard || platformCard.showStats) && platformCard.showFollowers !== false}
                                  onChange={(v) =>
                                    patchPlatformCard(
                                      isRobloxCard && v
                                        ? { showFollowers: true, showStats: true }
                                        : { showFollowers: v }
                                    )
                                  }
                                />
                              )}
                              {(["github", "youtube"].includes(platformCardKey) ||
                                (liveRobloxCounts && robloxVisibleStats?.secondaryCount !== undefined)) && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label={platformSecondaryStatLabel(platformCardKey)}
                                  checked={(!isRobloxCard || platformCard.showStats) && platformCard.showFriends !== false}
                                  onChange={(v) =>
                                    patchPlatformCard(
                                      isRobloxCard && v
                                        ? { showFriends: true, showStats: true }
                                        : { showFriends: v }
                                    )
                                  }
                                />
                              )}
                              {(platformCardKey === "youtube" || robloxVisibleStats?.createdAt) && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Joined date"
                                  checked={(!isRobloxCard || robloxDetailsOn) && platformCard.showJoined !== false}
                                  onChange={(v) =>
                                    patchPlatformCard(
                                      isRobloxCard && v
                                        ? { showJoined: true, showRobloxDetails: true }
                                        : { showJoined: v }
                                    )
                                  }
                                />
                              )}
                              {(platformCardKey === "youtube" || robloxVisibleStats?.description?.trim()) && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Description"
                                  checked={(!isRobloxCard || robloxDetailsOn) && platformCard.showDescription !== false}
                                  onChange={(v) =>
                                    patchPlatformCard(
                                      isRobloxCard && v
                                        ? { showDescription: true, showRobloxDetails: true }
                                        : { showDescription: v }
                                    )
                                  }
                                />
                              )}
                              {isRobloxCard && robloxVisibleStats?.followingCount !== undefined && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Following"
                                  checked={robloxDetailsOn && platformCard.showFollowing !== false}
                                  onChange={(v) =>
                                    patchPlatformCard(
                                      v
                                        ? { showFollowing: true, showRobloxDetails: true }
                                        : { showFollowing: false }
                                    )
                                  }
                                />
                              )}
                              {isRobloxCard && robloxVisibleStats?.verified && platformCard.showName !== false && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Verified"
                                  checked={robloxDetailsOn && platformCard.showVerified !== false}
                                  onChange={(v) =>
                                    patchPlatformCard(
                                      v
                                        ? { showVerified: true, showRobloxDetails: true }
                                        : { showVerified: false }
                                    )
                                  }
                                />
                              )}
                              {platformActionMode === "button" && (
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Action button"
                                  checked={platformCard.showButton}
                                  onChange={(v) => patchPlatformCard({ showButton: v })}
                                />
                              )}
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                            <h3 className="dl-card-title">Card layout &amp; action</h3>
                            <div className="space-y-3">
                              <WidgetDesignSelect
                                value={platformCard.cardStyle ?? "default"}
                                options={[
                                  { value: "default", label: "Default card" },
                                  { value: "minimal", label: "Minimal row" },
                                  { value: "anchor", label: "Slim bar" },
                                ]}
                                onChange={(v) =>
                                  patchPlatformCard({
                                    cardStyle: v as "default" | "minimal" | "anchor",
                                  })
                                }
                              />
                              <div className="dl-field">
                                <span className="dl-field-label">Action</span>
                                <div className="dl-choice-grid" role="group" aria-label="Card action display">
                                  {(["button", "icon"] as const).map((mode) => (
                                    <button
                                      key={mode}
                                      type="button"
                                      aria-pressed={platformActionMode === mode}
                                      onClick={() => patchPlatformCard({ actionDisplay: mode })}
                                      className="dl-choice"
                                    >
                                      {mode === "button" ? "Button" : "Arrow icon"}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              {platformActionMode === "button" && platformCard.showButton && (
                                <details className="dl-fold">
                                  <summary>Button style</summary>
                                  <div className="space-y-3">
                                    <div className="dl-field">
                                      <span className="dl-field-label">Surface</span>
                                      <div role="group" aria-label="Button surface" className="dl-choice-grid">
                                        {(["solid", "card"] as const).map((mode) => (
                                          <button
                                            key={mode}
                                            type="button"
                                            aria-pressed={platformButton.surface === mode}
                                            onClick={() => patchPlatformCard({ buttonSurface: mode })}
                                            className="dl-choice"
                                          >
                                            {mode === "solid" ? "Solid" : "Card surface"}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                    <ColorRow
                                      label="Button color"
                                      value={platformButton.color}
                                      onChange={(hex) => patchPlatformCard({ buttonColor: hex })}
                                      title="Button color"
                                    />
                                    <MiniSlider
                                      label="Button opacity"
                                      min={0}
                                      max={100}
                                      value={Math.round(platformButton.opacity * 100)}
                                      display={`${Math.round(platformButton.opacity * 100)}%`}
                                      onChange={(v) => patchPlatformCard({ buttonOpacity: v / 100 })}
                                    />
                                    <MiniSlider
                                      label="Button blur"
                                      min={0}
                                      max={24}
                                      value={Math.min(24, Math.round(platformButton.blur))}
                                      display={`${Math.round(platformButton.blur)}px`}
                                      onChange={(v) => patchPlatformCard({ buttonBlur: v })}
                                    />
                                    <WidgetToggle
                                      label="Button border"
                                      checked={platformBorderOn}
                                      onChange={(v) =>
                                        patchPlatformCard(
                                          v && (platformCard.buttonBorderWidth ?? 1) <= 0
                                            ? { buttonBorder: true, buttonBorderWidth: 1 }
                                            : { buttonBorder: v }
                                        )
                                      }
                                    />
                                    {platformBorderOn && (
                                      <div className="dl-well">
                                        <ColorRow
                                          label="Border color"
                                          value={platformButton.borderColor}
                                          onChange={(hex) => patchPlatformCard({ buttonBorderColor: hex })}
                                          title="Button border color"
                                        />
                                        <MiniSlider
                                          label="Border opacity"
                                          min={0}
                                          max={100}
                                          value={Math.round(platformButton.borderOpacity * 100)}
                                          display={`${Math.round(platformButton.borderOpacity * 100)}%`}
                                          onChange={(v) => patchPlatformCard({ buttonBorderOpacity: v / 100 })}
                                        />
                                        <MiniSlider
                                          label="Border width"
                                          min={0.5}
                                          max={4}
                                          step={0.5}
                                          value={Math.max(0.5, platformButton.borderWidth)}
                                          display={`${Math.max(0.5, platformButton.borderWidth)}px`}
                                          onChange={(v) => patchPlatformCard({ buttonBorderWidth: v })}
                                        />
                                      </div>
                                    )}
                                  </div>
                                </details>
                              )}
                            </div>
                          </section>
                        </>
                      )}

                      {wId === "discord_presence" && (
                        <>
                          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                            <h3 className="dl-card-title">Discord presence</h3>
                            <div className="space-y-2.5">
                              {!discordVerified ? (
                                <div className="dl-well">
                                  <p className="text-[11px] leading-relaxed text-zinc-400">
                                    Connect Discord in Settings to sync live presence, avatar and decoration.
                                  </p>
                                  {onConnectDiscord && (
                                    <button
                                      type="button"
                                      onClick={onConnectDiscord}
                                      className="dl-action-btn"
                                    >
                                      Open Discord Settings
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <div className="dl-well">
                                  <div className="flex items-center justify-between gap-2 text-[11px]">
                                    <span className="truncate font-medium text-white">
                                      {discordUsername ? `@${discordUsername}` : "Discord account"}
                                    </span>
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-300">
                                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                      Linked
                                    </span>
                                  </div>
                                  {discordInGuild === false && (
                                    <p className="text-[10.5px] leading-snug text-amber-200/85">
                                      Join the DEATHLOG Discord server to sync live presence.
                                    </p>
                                  )}
                                </div>
                              )}
                              <WidgetToggle
                                label="Show Discord on profile"
                                checked={config.discord.enabled}
                                onChange={(v) =>
                                  patch((p) => ({ ...p, discord: { ...p.discord, enabled: v } }))
                                }
                              />
                              <WidgetToggle
                                label="Show live activity card"
                                checked={config.discord.showCard}
                                onChange={(v) =>
                                  patch((p) => ({ ...p, discord: { ...p.discord, showCard: v } }))
                                }
                              />
                              <WidgetToggle
                                label="Games &amp; apps (Rich Presence)"
                                checked={config.discord.showActivities}
                                onChange={(v) =>
                                  patch((p) => ({ ...p, discord: { ...p.discord, showActivities: v } }))
                                }
                              />
                              <WidgetToggle
                                label="Spotify now playing"
                                checked={config.discord.showSpotify}
                                onChange={(v) =>
                                  patch((p) => ({ ...p, discord: { ...p.discord, showSpotify: v } }))
                                }
                              />
                            </div>
                          </section>

                          {config.discord.showSpotify && (
                            <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                              <h3 className="dl-card-title">Spotify card</h3>
                              <div className="space-y-3">
                                <div className="dl-field">
                                  <span className="dl-field-label">Style</span>
                                  <div className="dl-choice-grid" role="group" aria-label="Spotify style">
                                    {(
                                      [
                                        { id: "glass", label: "Glass" },
                                        { id: "banner", label: "Banner" },
                                        { id: "vinyl", label: "Vinyl" },
                                        { id: "minimal", label: "Minimal" },
                                      ] as const
                                    ).map((st) => (
                                      <button
                                        key={st.id}
                                        type="button"
                                        aria-pressed={config.discord.spotifyStyle === st.id}
                                        onClick={() =>
                                          patch((p) => ({
                                            ...p,
                                            discord: { ...p.discord, spotifyStyle: st.id },
                                          }))
                                        }
                                        className="dl-choice"
                                      >
                                        {st.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <label className="dl-field">
                                  <span className="dl-field-label">Header text</span>
                                  <input
                                    maxLength={40}
                                    value={config.discord.spotifyLabel}
                                    placeholder="Listening to Spotify"
                                    onChange={(e) =>
                                      patch((p) => ({
                                        ...p,
                                        discord: { ...p.discord, spotifyLabel: e.target.value },
                                      }))
                                    }
                                    className="dl-glass-btn w-full text-white outline-none"
                                  />
                                </label>
                                <ColorRow
                                  label="Spotify accent"
                                  value={config.discord.spotifyColor}
                                  onChange={(v) =>
                                    patch((p) => ({ ...p, discord: { ...p.discord, spotifyColor: v } }))
                                  }
                                  title="Spotify accent"
                                />
                                <div className="space-y-1">
                                  <WidgetToggle
                                    label="Album cover art"
                                    checked={config.discord.spotifyShowCover}
                                    onChange={(v) =>
                                      patch((p) => ({ ...p, discord: { ...p.discord, spotifyShowCover: v } }))
                                    }
                                  />
                                  <WidgetToggle
                                    label="Progress bar &amp; time"
                                    checked={config.discord.spotifyShowProgress}
                                    onChange={(v) =>
                                      patch((p) => ({ ...p, discord: { ...p.discord, spotifyShowProgress: v } }))
                                    }
                                  />
                                  <WidgetToggle
                                    label="Animated equalizer"
                                    checked={config.discord.spotifyShowEqualizer}
                                    onChange={(v) =>
                                      patch((p) => ({ ...p, discord: { ...p.discord, spotifyShowEqualizer: v } }))
                                    }
                                  />
                                  <WidgetToggle
                                    label="Click to open in Spotify"
                                    checked={config.discord.spotifyClickable}
                                    onChange={(v) =>
                                      patch((p) => ({ ...p, discord: { ...p.discord, spotifyClickable: v } }))
                                    }
                                  />
                                  <WidgetToggle
                                    label="Match profile accent to cover"
                                    checked={config.discord.spotifyColorSync}
                                    onChange={(v) =>
                                      patch((p) => ({ ...p, discord: { ...p.discord, spotifyColorSync: v } }))
                                    }
                                  />
                                </div>
                              </div>
                            </section>
                          )}
                        </>
                      )}

                      {wId === "discord_server" && (() => {
                        const patchDiscordWidget = (
                          updates: Partial<NonNullable<ProfileConfig["widgets"]>>
                        ) =>
                          patch((p) => ({
                            ...p,
                            widgets: { ...p.widgets, ...updates },
                          }));
                        const joinPos = clamp(
                          config.widgets?.discordServerButtonPosition ?? 0,
                          0,
                          100
                        );
                        const joinLabel =
                          joinPos <= 33 ? "Left" : joinPos >= 67 ? "Right" : "Center";
                        return (
                          <>
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Server details</h3>
                              <div className="space-y-2.5">
                                <label className="dl-field">
                                  <span className="dl-field-label">Invite code</span>
                                  <input
                                    key={config.discord.serverInvite}
                                    maxLength={120}
                                    defaultValue={config.discord.serverInvite}
                                    onBlur={(e) => {
                                      const serverInvite = e.target.value.trim();
                                      patch((p) => ({ ...p, discord: { ...p.discord, serverInvite } }));
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") e.currentTarget.blur();
                                    }}
                                    className="dl-glass-btn w-full text-white outline-none"
                                  />
                                </label>
                                <label className="dl-field">
                                  <span className="dl-field-label">Button text</span>
                                  <input
                                    maxLength={24}
                                    value={config.widgets.discordServerButtonLabel ?? "Join"}
                                    onChange={(e) =>
                                      patchDiscordWidget({ discordServerButtonLabel: e.target.value })
                                    }
                                    className="dl-glass-btn w-full text-white outline-none"
                                  />
                                </label>
                              </div>
                            </section>

                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Visible data</h3>
                              <div className="grid grid-cols-2 gap-1">
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Server stats"
                                  checked={config.widgets?.discordServerShowStats ?? true}
                                  onChange={(v) => patchDiscordWidget({ discordServerShowStats: v })}
                                />
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Online"
                                  checked={config.widgets?.discordServerShowOnline ?? true}
                                  onChange={(v) => patchDiscordWidget({ discordServerShowOnline: v })}
                                />
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Members"
                                  checked={config.widgets?.discordServerShowMembers ?? true}
                                  onChange={(v) => patchDiscordWidget({ discordServerShowMembers: v })}
                                />
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Icon"
                                  checked={config.widgets?.discordServerShowIcon ?? true}
                                  onChange={(v) => patchDiscordWidget({ discordServerShowIcon: v })}
                                />
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Name"
                                  checked={config.widgets?.discordServerShowName ?? true}
                                  onChange={(v) => patchDiscordWidget({ discordServerShowName: v })}
                                />
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Description"
                                  checked={Boolean(config.widgets?.discordServerShowDescription)}
                                  onChange={(v) => patchDiscordWidget({ discordServerShowDescription: v })}
                                />
                                <WidgetToggle
                                  variant="checkbox"
                                  label="Banner"
                                  checked={config.widgets?.discordServerShowBanner ?? true}
                                  onChange={(v) => patchDiscordWidget({ discordServerShowBanner: v })}
                                />
                              </div>
                            </section>

                            <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                              <h3 className="dl-card-title">Card layout</h3>
                              <div className="space-y-3">
                                <WidgetDesignSelect
                                  value={config.widgets?.discordServerLayout ?? "compact"}
                                  options={[
                                    { value: "compact", label: "Compact row" },
                                    { value: "card", label: "Horizontal card" },
                                  ]}
                                  onChange={(v) =>
                                    patchDiscordWidget({ discordServerLayout: v as "compact" | "card" })
                                  }
                                />
                                <div className="dl-field">
                                  <span className="dl-field-label">Action</span>
                                  <div className="dl-choice-grid" role="group" aria-label="Server action display">
                                    {(["button", "icon"] as const).map((mode) => (
                                      <button
                                        key={mode}
                                        type="button"
                                        aria-pressed={
                                          (config.widgets?.discordServerActionDisplay ?? "button") === mode
                                        }
                                        onClick={() =>
                                          patchDiscordWidget({ discordServerActionDisplay: mode })
                                        }
                                        className="dl-choice"
                                      >
                                        {mode === "button" ? "Button" : "Arrow icon"}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                {(config.widgets?.discordServerLayout ?? "compact") === "compact" && (
                                  <MiniSlider
                                    label="Join position"
                                    value={joinPos}
                                    min={0}
                                    max={100}
                                    step={1}
                                    display={joinLabel}
                                    onChange={(v) =>
                                      patchDiscordWidget({ discordServerButtonPosition: v })
                                    }
                                  />
                                )}
                              </div>
                            </section>
                          </>
                        );
                      })()}

                      {wId === "quote" && (() => {
                        const q = config.widgets?.quote;
                        if (!q) return null;
                        const patchQuote = (updates: Partial<typeof q>) =>
                          patch((p) => ({
                            ...p,
                            widgets: {
                              ...p.widgets,
                              quote: { ...p.widgets.quote, ...updates },
                            },
                          }));
                        return (
                          <>
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Quote content</h3>
                              <div className="space-y-2.5">
                                <label className="dl-field">
                                  <span className="dl-field-label">Quote</span>
                                  <textarea
                                    maxLength={180}
                                    value={q.text}
                                    onChange={(e) => patchQuote({ text: e.target.value })}
                                    className="dl-glass-btn min-h-20 w-full text-white outline-none"
                                  />
                                </label>
                                {(
                                  [
                                    { key: "label", label: "Label", max: 32 },
                                    { key: "author", label: "Author", max: 48 },
                                  ] as const
                                ).map(({ key, label, max }) => (
                                  <label key={key} className="dl-field">
                                    <span className="dl-field-label">{label}</span>
                                    <input
                                      maxLength={max}
                                      value={q[key]}
                                      onChange={(e) => patchQuote({ [key]: e.target.value })}
                                      className="dl-glass-btn w-full text-white outline-none"
                                    />
                                  </label>
                                ))}
                                <div className="grid grid-cols-2 gap-1 pt-1">
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Show label"
                                    checked={q.showLabel !== false}
                                    onChange={(v) => patchQuote({ showLabel: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Show author"
                                    checked={q.showAuthor !== false}
                                    onChange={(v) => patchQuote({ showAuthor: v })}
                                  />
                                </div>
                              </div>
                            </section>

                            <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                              <h3 className="dl-card-title">Quote style</h3>
                              <div className="space-y-3">
                                <WidgetDesignSelect
                                  value={q.style ?? "glass"}
                                  options={[
                                    { value: "glass", label: "Glass card" },
                                    { value: "minimal", label: "Minimal line" },
                                    { value: "pill", label: "Pill" },
                                  ]}
                                  onChange={(v) =>
                                    patchQuote({ style: v as "glass" | "minimal" | "pill" })
                                  }
                                />
                                {(q.style ?? "glass") !== "minimal" && (() => {
                                  const style = q.style ?? "glass";
                                  const iconSize = quoteIconSizeFor(style, q.iconSize);
                                  const iconOffsetY = quoteIconOffsetFor(q.iconOffsetY);
                                  return (
                                    <>
                                      <MiniSlider
                                        label="Icon size"
                                        ariaLabel="Quote icon size"
                                        value={iconSize}
                                        min={QUOTE_ICON_MIN_SIZE}
                                        max={QUOTE_ICON_MAX_SIZE}
                                        step={1}
                                        display={`${iconSize}px`}
                                        onChange={(v) => patchQuote({ iconSize: v })}
                                      />
                                      <MiniSlider
                                        label="Icon vertical offset"
                                        ariaLabel="Quote icon vertical position"
                                        value={iconOffsetY}
                                        min={QUOTE_ICON_MIN_OFFSET}
                                        max={QUOTE_ICON_MAX_OFFSET}
                                        step={1}
                                        display={formatQuoteIconOffset(iconOffsetY)}
                                        onChange={(v) => patchQuote({ iconOffsetY: v })}
                                      />
                                    </>
                                  );
                                })()}
                              </div>
                            </section>
                          </>
                        );
                      })()}

                      {wId === "countdown" && (() => {
                        const cd = config.widgets?.countdown;
                        if (!cd) return null;
                        const patchCountdown = (updates: Partial<typeof cd>) =>
                          patch((p) => ({
                            ...p,
                            widgets: {
                              ...p.widgets,
                              countdown: { ...p.widgets.countdown, ...updates },
                            },
                          }));
                        return (
                          <>
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Countdown</h3>
                              <div className="space-y-2.5">
                                {(
                                  [
                                    { key: "title", label: "Title", max: 48 },
                                    { key: "targetDate", label: "Target date", max: 40 },
                                    { key: "completedText", label: "Completed text", max: 48 },
                                  ] as const
                                ).map(({ key, label, max }) => (
                                  <label key={key} className="dl-field">
                                    <span className="dl-field-label">{label}</span>
                                    <input
                                      maxLength={max}
                                      value={cd[key]}
                                      onChange={(e) => patchCountdown({ [key]: e.target.value })}
                                      className="dl-glass-btn w-full text-white outline-none"
                                    />
                                  </label>
                                ))}
                                <div className="grid grid-cols-2 gap-1 pt-1">
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Show title"
                                    checked={cd.showTitle !== false}
                                    onChange={(v) => patchCountdown({ showTitle: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Show date"
                                    checked={cd.showTargetDate !== false}
                                    onChange={(v) => patchCountdown({ showTargetDate: v })}
                                  />
                                </div>
                              </div>
                            </section>
                            <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                              <h3 className="dl-card-title">Countdown style</h3>
                              <WidgetDesignSelect
                                value={cd.style ?? "glass"}
                                options={[
                                  { value: "glass", label: "Glass card" },
                                  { value: "compact", label: "Compact row" },
                                ]}
                                onChange={(v) => patchCountdown({ style: v as "glass" | "compact" })}
                              />
                            </section>
                          </>
                        );
                      })()}

                      {wId === "visualizer" && (() => {
                        const vz = config.widgets?.visualizer;
                        if (!vz) return null;
                        return (
                          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                            <h3 className="dl-card-title">Visualizer</h3>
                            <div className="space-y-3">
                              <label className="dl-field">
                                <span className="dl-field-label">Title</span>
                                <input
                                  maxLength={40}
                                  value={vz.title}
                                  onChange={(e) =>
                                    patch((p) => ({
                                      ...p,
                                      widgets: {
                                        ...p.widgets,
                                        visualizer: { ...(p.widgets.visualizer ?? vz), title: e.target.value },
                                      },
                                    }))
                                  }
                                  className="dl-glass-btn w-full text-white outline-none"
                                />
                              </label>
                              <ColorRow
                                label="Visualizer color"
                                value={vz.color}
                                onChange={(hex) =>
                                  patch((p) => ({
                                    ...p,
                                    widgets: {
                                      ...p.widgets,
                                      visualizer: { ...(p.widgets.visualizer ?? vz), color: hex },
                                    },
                                  }))
                                }
                              />
                              <WidgetDesignSelect
                                label="Style"
                                value={vz.barsStyle ?? "bars"}
                                options={[
                                  { value: "bars", label: "Bars" },
                                  { value: "wave", label: "Wave" },
                                  { value: "pulse", label: "Pulse dots" },
                                ]}
                                onChange={(v) =>
                                  patch((p) => ({
                                    ...p,
                                    widgets: {
                                      ...p.widgets,
                                      visualizer: {
                                        ...(p.widgets?.visualizer ?? vz),
                                        barsStyle: v as "bars" | "wave" | "pulse",
                                      },
                                    },
                                  }))
                                }
                              />
                            </div>
                          </section>
                        );
                      })()}

                      {wId === "milestone" && (() => {
                        const ms = config.widgets?.milestone;
                        if (!ms) return null;
                        const patchMs = (updates: Partial<typeof ms>) =>
                          patch((p) => ({
                            ...p,
                            widgets: { ...p.widgets, milestone: { ...p.widgets.milestone!, ...updates } },
                          }));
                        return (
                          <>
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Goal</h3>
                              <div className="space-y-2.5">
                                <label className="dl-field">
                                  <span className="dl-field-label">Goal label</span>
                                  <input
                                    maxLength={48}
                                    value={ms.label}
                                    onChange={(e) => patchMs({ label: e.target.value })}
                                    className="dl-glass-btn w-full text-white outline-none"
                                  />
                                </label>
                                <WidgetDesignSelect
                                  label="Track"
                                  value={ms.platform ?? "views"}
                                  options={[
                                    { value: "views", label: "Profile views" },
                                    { value: "youtube", label: "YouTube" },
                                    { value: "tiktok", label: "TikTok" },
                                    { value: "instagram", label: "Instagram" },
                                    { value: "twitch", label: "Twitch" },
                                    { value: "github", label: "GitHub" },
                                    { value: "x", label: "X" },
                                    { value: "discord", label: "Discord" },
                                  ]}
                                  onChange={(v) => patchMs({ platform: v as NonNullable<typeof ms.platform> })}
                                />
                                {(ms.platform ?? "views") !== "views" && (
                                  <div className="dl-well">
                                    <label className="dl-field">
                                      <span className="dl-field-label">Handle or invite</span>
                                      <input
                                        maxLength={120}
                                        value={ms.handle ?? ""}
                                        onChange={(e) => patchMs({ handle: e.target.value })}
                                        className="dl-glass-btn w-full text-white outline-none"
                                      />
                                    </label>
                                    <WidgetToggle
                                      label="Live count"
                                      checked={ms.autoSync !== false}
                                      onChange={(autoSync) => patchMs({ autoSync })}
                                    />
                                    <label className="dl-field">
                                      <span className="dl-field-label">Fallback count</span>
                                      <input
                                        type="number"
                                        min={0}
                                        max={100000000}
                                        value={ms.currentCount ?? 0}
                                        onChange={(e) =>
                                          patchMs({
                                            currentCount: Math.min(
                                              100000000,
                                              Math.max(0, Math.floor(Number(e.target.value) || 0))
                                            ),
                                          })
                                        }
                                        className="dl-glass-btn w-full text-white outline-none"
                                      />
                                    </label>
                                  </div>
                                )}
                                <label className="dl-field">
                                  <span className="dl-field-label">Target</span>
                                  <input
                                    type="number"
                                    min={10}
                                    max={100000000}
                                    value={ms.goalViews}
                                    onChange={(e) =>
                                      patchMs({
                                        goalViews: Math.min(
                                          100000000,
                                          Math.max(10, Math.floor(Number(e.target.value) || 10))
                                        ),
                                      })
                                    }
                                    className="dl-glass-btn w-full text-white outline-none"
                                  />
                                </label>
                                <div className="grid grid-cols-2 gap-1 pt-1">
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Label"
                                    checked={ms.showLabel !== false}
                                    onChange={(v) => patchMs({ showLabel: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Counts"
                                    checked={ms.showCounts !== false}
                                    onChange={(v) => patchMs({ showCounts: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Progress bar"
                                    checked={ms.showProgress !== false}
                                    onChange={(v) => patchMs({ showProgress: v })}
                                  />
                                </div>
                              </div>
                            </section>

                            <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                              <h3 className="dl-card-title">Goal style</h3>
                              <div className="space-y-3">
                                <ColorRow
                                  label="Progress color"
                                  value={ms.color}
                                  onChange={(color) => patchMs({ color })}
                                />
                                <WidgetDesignSelect
                                  value={ms.cardStyle ?? "default"}
                                  options={[
                                    { value: "default", label: "Default card" },
                                    { value: "minimal", label: "Minimal" },
                                    { value: "anchor", label: "Slim bar" },
                                  ]}
                                  onChange={(v) =>
                                    patchMs({ cardStyle: v as "default" | "minimal" | "anchor" })
                                  }
                                />
                              </div>
                            </section>
                          </>
                        );
                      })()}

                      {wId === "clock" && (() => {
                        const prof = config.profile;
                        const patchProfile = (updates: Partial<typeof prof>) =>
                          patch((p) => ({ ...p, profile: { ...p.profile, ...updates } }));
                        return (
                          <>
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Location &amp; time</h3>
                              <div className="space-y-2.5">
                                {isOwner && (
                                  <>
                                    <label className="dl-field">
                                      <span className="dl-field-label">Location</span>
                                      <input
                                        maxLength={60}
                                        value={prof.location}
                                        onChange={(e) => patchProfile({ location: e.target.value })}
                                        className="dl-glass-btn w-full text-white outline-none"
                                      />
                                    </label>
                                    <WidgetDesignSelect
                                      label="Quick timezone"
                                      value={
                                        STUDIO_TIMEZONE_PRESETS.some((tz) => tz.value === prof.timezone)
                                          ? prof.timezone
                                          : "__custom__"
                                      }
                                      onChange={(val) => {
                                        if (val !== "__custom__") patchProfile({ timezone: val });
                                      }}
                                      options={[
                                        ...STUDIO_TIMEZONE_PRESETS,
                                        ...(!STUDIO_TIMEZONE_PRESETS.some((tz) => tz.value === prof.timezone)
                                          ? [{ value: "__custom__", label: `Custom (${prof.timezone || "None"})` }]
                                          : []),
                                      ]}
                                    />
                                    <label className="dl-field">
                                      <span className="dl-field-label">Exact IANA timezone</span>
                                      <input
                                        maxLength={60}
                                        value={prof.timezone}
                                        placeholder="Europe/Madrid"
                                        onChange={(e) => patchProfile({ timezone: e.target.value })}
                                        className="dl-glass-btn w-full font-mono text-white outline-none"
                                      />
                                    </label>
                                    <button
                                      type="button"
                                      className="dl-action-btn"
                                      onClick={() => {
                                        try {
                                          const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
                                          if (timezone) {
                                            patchProfile({ timezone, showClock: true });
                                            notify?.(`Timezone set to ${timezone}`);
                                          }
                                        } catch {
                                          notify?.("Could not auto-detect timezone", "err");
                                        }
                                      }}
                                    >
                                      Auto-detect my timezone
                                    </button>
                                  </>
                                )}
                                <div className="dl-field">
                                  <span className="dl-field-label">Time format</span>
                                  <div className="dl-choice-grid" role="group" aria-label="Time format">
                                    {(["24h", "12h"] as const).map((f) => (
                                      <button
                                        key={f}
                                        type="button"
                                        aria-pressed={(prof.clockFormat ?? "24h") === f}
                                        onClick={() => patchProfile({ clockFormat: f })}
                                        className="dl-choice"
                                      >
                                        {f === "24h" ? "24-hour" : "12-hour"}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-1 pt-1">
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Time"
                                    checked={prof.clockShowTime ?? true}
                                    onChange={(v) => patchProfile({ clockShowTime: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Seconds"
                                    checked={Boolean(prof.clockShowSeconds)}
                                    onChange={(v) => patchProfile({ clockShowSeconds: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Date"
                                    checked={Boolean(prof.clockShowDate)}
                                    onChange={(v) => patchProfile({ clockShowDate: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Country"
                                    checked={prof.clockShowCountry ?? true}
                                    onChange={(v) => patchProfile({ clockShowCountry: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="Flag"
                                    checked={prof.clockShowFlag ?? true}
                                    onChange={(v) => patchProfile({ clockShowFlag: v })}
                                  />
                                  <WidgetToggle
                                    variant="checkbox"
                                    label="State"
                                    checked={Boolean(prof.clockShowState)}
                                    onChange={(v) => patchProfile({ clockShowState: v })}
                                  />
                                </div>
                              </div>
                            </section>

                            <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                              <h3 className="dl-card-title">Clock style</h3>
                              <WidgetDesignSelect
                                label="Clock layout"
                                value={prof.clockAnalogMode ?? "left"}
                                options={[
                                  { value: "left", label: "Analog left" },
                                  { value: "right", label: "Analog right" },
                                  { value: "only", label: "Analog only" },
                                  { value: "none", label: "Digital only" },
                                ]}
                                onChange={(v) =>
                                  patchProfile({
                                    clockAnalogMode: v as "none" | "left" | "right" | "only",
                                  })
                                }
                              />
                            </section>
                          </>
                        );
                      })()}

                      {robloxCard && (
                        <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                          <h3 className="dl-card-title">Roblox avatar</h3>
                          <RobloxCardControls
                            compact
                            card={robloxCard}
                            onChange={(updates) =>
                              patch((p) => ({
                                ...p,
                                widgets: {
                                  ...p.widgets,
                                  platformCards: {
                                    ...(p.widgets?.platformCards ?? {}),
                                    roblox: { ...(p.widgets?.platformCards?.roblox ?? robloxCard), ...updates },
                                  },
                                },
                              }))
                            }
                          />
                        </section>
                      )}

                      <WidgetContainerPanel
                        value={config.widgets?.styles?.[wId]}
                        appearance={appearance}
                        accent={appearance.accentColor || "#FFFFFF"}
                        apiBase={apiBase}
                        onUploaded={onUploaded}
                        onChange={(next) =>
                          patch((p) => ({
                            ...p,
                            widgets: {
                              ...p.widgets,
                              styles: { ...(p.widgets?.styles ?? {}), [wId]: next },
                            },
                          }))
                        }
                      />

                      {!usingPresetInspector && (
                        <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                          <h3 className="dl-card-title">Position &amp; width</h3>
                          <div className="space-y-3">
                            <div className="dl-choice-grid" role="group" aria-label="Widget position anchor">
                              {WIDGET_ANCHORS.map((a) => (
                                <button
                                  key={a.id}
                                  type="button"
                                  aria-pressed={curAnchor === a.id}
                                  onClick={() =>
                                    updateCanvas((c) => ({
                                      ...c,
                                      widgetLayouts: {
                                        ...(c.widgetLayouts ?? {}),
                                        [wId]: {
                                          anchor: a.id,
                                          x: c.widgetLayouts?.[wId]?.x ?? cardCoords.x,
                                          y:
                                            c.widgetLayouts?.[wId]?.y ??
                                            cardCoords.y + c.cardH + 12,
                                          w: c.widgetLayouts?.[wId]?.w,
                                        },
                                      },
                                    }))
                                  }
                                  className="dl-choice truncate"
                                >
                                  {a.label}
                                </button>
                              ))}
                            </div>
                            {canvas.widgetLayouts?.[wId]?.w !== undefined && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateCanvas((c) => ({
                                    ...c,
                                    widgetLayouts: {
                                      ...(c.widgetLayouts ?? {}),
                                      [wId]: {
                                        ...(c.widgetLayouts?.[wId] ?? {
                                          anchor: curAnchor,
                                          x: cardCoords.x,
                                          y: cardCoords.y + c.cardH + 12,
                                        }),
                                        w: undefined,
                                      },
                                    },
                                  }))
                                }
                                className="dl-action-btn"
                              >
                                Match card width
                              </button>
                            )}
                          </div>
                        </section>
                      )}
                    </div>
                  );
                })()}

                {inspectorSelection === "share" && (
                  <div className="space-y-3">
                    <ShareButtonControls
                      variant="inspector"
                      value={shareButtonValues}
                      onChange={handleShareButtonChange}
                      showPosition={usingPresetInspector}
                    >
                      <WidgetToggle
                        label="Copy @handle on click"
                        checked={config.appearance.showCopyHandle ?? true}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            appearance: { ...p.appearance, showCopyHandle: v },
                          }))
                        }
                      />
                    </ShareButtonControls>
                  </div>
                )}
                {/* ELEMENT INSPECTOR */}
                {selectedItem && selectionBase !== "unknown" && inspectorSelection !== "share" && inspectorSelection !== "card" && inspectorSelection !== "music" && !inspectorSelection.startsWith("widget:") && (() => {
                  const glowActive =
                    selectedItem.style?.glow ?? (selectionBase === "name" && selNameEffect === "glow");
                  const fallbackGlowColor =
                    selectionBase === "avatar"
                      ? appearance.avatarRingColor || appearance.accentColor
                      : selectionBase === "name" ||
                          selectionBase === "badges" ||
                          (usingPresetInspector && ["bio", "views", "meta"].includes(selectionBase))
                        ? appearance.accentColor
                        : selectionBase === "links" || selectionBase === "link"
                          ? selectedItem.style?.textColor ||
                            appearance.socialIconColor ||
                            appearance.accentColor
                          : selectedItem.style?.textColor && selectedItem.style.textColor !== "original"
                            ? selectedItem.style.textColor
                            : appearance.textColor;
                  const toggleElementGlow = (nextGlow: boolean) => {
                    updateInspectorItem(inspectorSelection, (cur) => ({
                      ...cur,
                      style: {
                        ...(cur.style ?? {}),
                        glow: nextGlow,
                        ...(selectionBase === "name" && !nextGlow && selNameEffect === "glow"
                          ? { usernameEffect: "none" as const }
                          : {}),
                      },
                    }));
                  };
                  const setElementGlowColor = (hex: string) => {
                    updateInspectorItem(inspectorSelection, (cur) => ({
                      ...cur,
                      style: { ...(cur.style ?? {}), glowColor: hex },
                    }));
                  };
                  const renderGlowControls = () => (
                    <div className="space-y-2.5">
                      <WidgetToggle
                        label="Glow"
                        checked={glowActive}
                        onChange={toggleElementGlow}
                      />
                      {glowActive && (
                        <ColorRow
                          label="Glow color"
                          value={selectedItem.style?.glowColor || fallbackGlowColor}
                          onChange={setElementGlowColor}
                          onReset={
                            selectedItem.style?.glowColor
                              ? () =>
                                  updateInspectorItem(inspectorSelection, (cur) => ({
                                    ...cur,
                                    style: { ...(cur.style ?? {}), glowColor: undefined },
                                  }))
                              : undefined
                          }
                        />
                      )}
                    </div>
                  );
                  const renderTextColorRow = () => (
                    <ColorRow
                      label="Text color"
                      value={selectedItem.style?.textColor || appearance.textColor}
                      onChange={(hex) =>
                        updateInspectorItem(inspectorSelection, (cur) => ({
                          ...cur,
                          style: { ...(cur.style ?? {}), textColor: hex },
                        }))
                      }
                      onReset={
                        selectedItem.style?.textColor
                          ? () =>
                              updateInspectorItem(inspectorSelection, (cur) => ({
                                ...cur,
                                style: { ...(cur.style ?? {}), textColor: undefined },
                              }))
                          : undefined
                      }
                    />
                  );
                  const renderFontField = (target: "name" | "bio") => (
                    <div className="dl-field">
                      <div className="flex items-center justify-between gap-2">
                        <span className="dl-field-label">Font</span>
                        {selectedItem.style?.fontFamily && (
                          <button
                            type="button"
                            onClick={() =>
                              updateInspectorItem(inspectorSelection, (cur) => ({
                                ...cur,
                                style: { ...(cur.style ?? {}), fontFamily: undefined },
                              }))
                            }
                            className="text-[10.5px] text-zinc-500 hover:text-white cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <StudioSelect
                        value={
                          selectedItem.style?.fontFamily ||
                          (target === "name"
                            ? appearance.nameFontFamily || appearance.fontFamily
                            : appearance.fontFamily)
                        }
                        onChange={(nextFont) =>
                          updateInspectorItem(inspectorSelection, (cur) => ({
                            ...cur,
                            style: { ...(cur.style ?? {}), fontFamily: nextFont },
                          }))
                        }
                        className="!py-2 !px-3 !text-xs"
                        options={PROFILE_FONTS.map((f) => ({
                          value: f.id,
                          label: `${f.label} (${f.category})`,
                          fontFamily: f.css,
                        }))}
                      />
                    </div>
                  );

                  const nudgeMin = usingPresetInspector ? -400 : -20;
                  const nudgeMax = usingPresetInspector ? 400 : canvas.cardH - 20;

                  return (
                    <div className="space-y-3">
                      {/* AVATAR */}
                      {inspectorSelection === "avatar" && (
                        <>
                          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                            <h3 className="dl-card-title">Avatar &amp; status</h3>
                            <div className="space-y-3">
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
                              {discordVerified && config.discord.enabled && (
                                <div className="dl-well">
                                  <WidgetToggle
                                    label="Use Discord avatar"
                                    checked={config.discord.useDiscordAvatar}
                                    onChange={(v) =>
                                      patch((p) => ({
                                        ...p,
                                        discord: { ...p.discord, useDiscordAvatar: v },
                                      }))
                                    }
                                  />
                                  {config.discord.useDiscordAvatar && (
                                    <WidgetToggle
                                      label="Avatar decoration"
                                      checked={config.discord.showAvatarDecoration}
                                      onChange={(v) =>
                                        patch((p) => ({
                                          ...p,
                                          discord: { ...p.discord, showAvatarDecoration: v },
                                        }))
                                      }
                                    />
                                  )}
                                  <WidgetToggle
                                    label="Sync live status dot"
                                    checked={config.discord.syncStatusDot}
                                    onChange={(v) =>
                                      patch((p) => ({
                                        ...p,
                                        discord: { ...p.discord, syncStatusDot: v },
                                      }))
                                    }
                                  />
                                </div>
                              )}
                              {canEditOwnerExtras && (
                                <>
                                  <label className="dl-field">
                                    <span className="dl-field-label">Status line</span>
                                    <input
                                      maxLength={100}
                                      value={config.profile.statusText}
                                      placeholder="Optional custom status"
                                      onChange={(e) =>
                                        patch((p) => ({
                                          ...p,
                                          profile: { ...p.profile, statusText: e.target.value },
                                        }))
                                      }
                                      className="dl-glass-btn w-full text-white outline-none"
                                    />
                                  </label>
                                  <div className="dl-field">
                                    <span className="dl-field-label">Status indicator</span>
                                    <div
                                      className="dl-choice-grid"
                                      data-cols="3"
                                      role="group"
                                      aria-label="Status indicator"
                                    >
                                      {(
                                        [
                                          { id: "none", label: "None" },
                                          { id: "online", label: "Online" },
                                          { id: "idle", label: "Idle" },
                                          { id: "dnd", label: "DND" },
                                          { id: "offline", label: "Offline" },
                                        ] as const
                                      ).map((st) => (
                                        <button
                                          key={st.id}
                                          type="button"
                                          aria-pressed={config.profile.statusDot === st.id}
                                          onClick={() =>
                                            patch((p) => ({
                                              ...p,
                                              profile: { ...p.profile, statusDot: st.id },
                                            }))
                                          }
                                          className="dl-choice"
                                        >
                                          {st.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                            <h3 className="dl-card-title">Shape &amp; size</h3>
                            <div className="space-y-3">
                              <div className="dl-field">
                                <span className="dl-field-label">Shape</span>
                                <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Avatar shape">
                                  {(["circle", "rounded", "square"] as const).map((sh) => (
                                    <button
                                      key={sh}
                                      type="button"
                                      aria-pressed={appearance.avatarShape === sh}
                                      onClick={() =>
                                        patch((p) => ({
                                          ...p,
                                          appearance: { ...p.appearance, avatarShape: sh },
                                        }))
                                      }
                                      className="dl-choice capitalize"
                                    >
                                      {sh}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <MiniSlider
                                label="Size"
                                value={clamp(selectedItem.w ?? 88, 40, 220)}
                                min={40}
                                max={220}
                                step={2}
                                display={`${Math.round(selectedItem.w ?? 88)}px`}
                                onChange={(v) =>
                                  updateInspectorItem("avatar", (cur) => ({ ...cur, w: v, h: v }))
                                }
                              />
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                            <h3 className="dl-card-title">Ring &amp; glow</h3>
                            <div className="space-y-3">
                              <div className="dl-field">
                                <span className="dl-field-label">Avatar ring</span>
                                <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Avatar ring">
                                  {(
                                    [
                                      { id: "none", label: "None" },
                                      { id: "solid", label: "Solid" },
                                      { id: "pulse", label: "Pulse" },
                                      { id: "spin-gradient", label: "Spin" },
                                      { id: "spin-aura", label: "Aura" },
                                    ] as const
                                  ).map((rm) => (
                                    <button
                                      key={rm.id}
                                      type="button"
                                      aria-pressed={appearance.avatarRing === rm.id}
                                      onClick={() =>
                                        patch((p) => ({
                                          ...p,
                                          appearance: { ...p.appearance, avatarRing: rm.id },
                                        }))
                                      }
                                      className="dl-choice"
                                    >
                                      {rm.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              {appearance.avatarRing !== "none" && (
                                <div className="dl-well">
                                  <ColorRow
                                    label={
                                      appearance.avatarRing === "spin-gradient" ||
                                      appearance.avatarRing === "spin-aura"
                                        ? "Primary ring color"
                                        : "Ring color"
                                    }
                                    value={appearance.avatarRingColor || appearance.accentColor}
                                    onChange={(hex) =>
                                      patch((p) => ({
                                        ...p,
                                        appearance: { ...p.appearance, avatarRingColor: hex },
                                      }))
                                    }
                                  />
                                  {(appearance.avatarRing === "spin-gradient" ||
                                    appearance.avatarRing === "spin-aura") && (
                                    <ColorRow
                                      label="Secondary ring color"
                                      value={appearance.avatarRingColorB || appearance.secondaryAccent}
                                      onChange={(hex) =>
                                        patch((p) => ({
                                          ...p,
                                          appearance: { ...p.appearance, avatarRingColorB: hex },
                                        }))
                                      }
                                    />
                                  )}
                                  <MiniSlider
                                    label="Ring thickness"
                                    value={appearance.avatarRingThickness ?? 2}
                                    min={0}
                                    max={8}
                                    display={`${appearance.avatarRingThickness ?? 2}px`}
                                    onChange={(v) =>
                                      patch((p) => ({
                                        ...p,
                                        appearance: { ...p.appearance, avatarRingThickness: v },
                                      }))
                                    }
                                  />
                                </div>
                              )}
                              {renderGlowControls()}
                            </div>
                          </section>
                        </>
                      )}

                      {/* DISPLAY NAME */}
                      {selectionBase === "name" && (
                        <>
                          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                            <h3 className="dl-card-title">Identity</h3>
                            <div className="space-y-3">
                              <label className="dl-field">
                                <span className="dl-field-label">Display name</span>
                                <input
                                  maxLength={60}
                                  value={config.profile.displayName}
                                  onChange={(e) =>
                                    patch((p) => ({
                                      ...p,
                                      profile: { ...p.profile, displayName: e.target.value },
                                    }))
                                  }
                                  className="dl-glass-btn w-full text-white outline-none"
                                />
                              </label>
                              <WidgetToggle
                                label="Copy @handle on click"
                                checked={appearance.showCopyHandle ?? true}
                                onChange={(showCopyHandle) =>
                                  patch((p) => ({
                                    ...p,
                                    appearance: { ...p.appearance, showCopyHandle },
                                  }))
                                }
                              />
                              {(() => {
                                const verifiedBadge = config.badges.find(
                                  (b) => b.id === "official-verified"
                                );
                                if (!verifiedBadge) return null;
                                return (
                                  <div className="dl-well">
                                    <WidgetToggle
                                      label="Verified badge"
                                      checked={verifiedBadge.visible}
                                      onChange={(visible) =>
                                        patch((p) => ({
                                          ...p,
                                          badges: p.badges.map((b) =>
                                            b.id === "official-verified" ? { ...b, visible } : b
                                          ),
                                        }))
                                      }
                                    />
                                    {verifiedBadge.visible && (
                                      <div className="dl-field">
                                        <span className="dl-field-label">Verified position</span>
                                        <div
                                          className="dl-choice-grid"
                                          data-cols="3"
                                          role="group"
                                          aria-label="Verified position"
                                        >
                                          {(
                                            [
                                              { id: "badges", label: "Badges" },
                                              { id: "left", label: "Left" },
                                              { id: "right", label: "Right" },
                                            ] as const
                                          ).map((vp) => (
                                            <button
                                              key={vp.id}
                                              type="button"
                                              aria-pressed={verifiedPos === vp.id}
                                              onClick={() =>
                                                patch((p) => ({
                                                  ...p,
                                                  appearance: { ...p.appearance, verifiedPosition: vp.id },
                                                }))
                                              }
                                              className="dl-choice"
                                            >
                                              {vp.label}
                                            </button>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })()}
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                            <h3 className="dl-card-title">Typography</h3>
                            <div className="space-y-3">
                              {renderFontField("name")}
                              <MiniSlider
                                label="Font size"
                                value={selNameFontSize}
                                min={16}
                                max={56}
                                display={`${selNameFontSize}px`}
                                onChange={(v) => setSelStyle({ nameFontSize: v })}
                              />
                              {renderTextColorRow()}
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                            <h3 className="dl-card-title">Effect &amp; glow</h3>
                            <div className="space-y-3">
                              <div className="dl-field">
                                <span className="dl-field-label">Name effect</span>
                                <div className="dl-choice-grid" role="group" aria-label="Name effect">
                                  {(["none", "glow", "shimmer", "typewriter"] as const).map((ef) => (
                                    <button
                                      key={ef}
                                      type="button"
                                      aria-pressed={selNameEffect === ef}
                                      onClick={() =>
                                        setSelStyle({
                                          usernameEffect: ef,
                                          ...(ef === "glow"
                                            ? { glow: true }
                                            : ef === "none"
                                              ? { glow: false }
                                              : {}),
                                        })
                                      }
                                      className="dl-choice capitalize"
                                    >
                                      {ef}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              {renderGlowControls()}
                            </div>
                          </section>
                        </>
                      )}

                      {/* BADGES */}
                      {selectionBase === "badges" && (
                        <>
                          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                            <h3 className="dl-card-title">Badges</h3>
                            <div className="space-y-2.5">
                              <button
                                type="button"
                                onClick={() => openInspectorPicker(inspectorSelection || "", "badges")}
                                aria-pressed={
                                  usingPresetInspector
                                    ? presetPicker === "badges"
                                    : pickerTarget?.id === inspectorSelection &&
                                      pickerTarget.kind === "badges"
                                }
                                className="dl-action-btn"
                              >
                                <Layers className="h-3.5 w-3.5" />
                                <span>Choose badges</span>
                              </button>
                              <WidgetToggle
                                label="Show descriptions on hover"
                                checked={appearance.badgeShowDescriptions !== false}
                                onChange={(badgeShowDescriptions) =>
                                  patch((p) => ({
                                    ...p,
                                    appearance: { ...p.appearance, badgeShowDescriptions },
                                  }))
                                }
                              />
                              <WidgetToggle
                                label="Donator pulse"
                                checked={appearance.donatorAnimated !== false}
                                onChange={(donatorAnimated) =>
                                  patch((p) => ({
                                    ...p,
                                    appearance: { ...p.appearance, donatorAnimated },
                                  }))
                                }
                              />
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                            <h3 className="dl-card-title">Layout &amp; color</h3>
                            <div className="space-y-3">
                              <div className="dl-field">
                                <span className="dl-field-label">Color mode</span>
                                <div className="dl-choice-grid" role="group" aria-label="Badge color mode">
                                  {(
                                    [
                                      { id: "mono", label: "Monochrome" },
                                      { id: "original", label: "Original" },
                                    ] as const
                                  ).map((mode) => {
                                    const active =
                                      (selectedItem.style?.textColor === "original" ? "original" : "mono") ===
                                      mode.id;
                                    return (
                                      <button
                                        key={mode.id}
                                        type="button"
                                        aria-pressed={active}
                                        onClick={() =>
                                          setSelStyle({
                                            textColor: mode.id === "original" ? "original" : undefined,
                                          })
                                        }
                                        className="dl-choice"
                                      >
                                        {mode.label}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                              <div className="dl-field">
                                <span className="dl-field-label">Overflow</span>
                                <div className="dl-choice-grid" role="group" aria-label="Badge overflow">
                                  {(
                                    [
                                      { id: "wrap", label: "Wrap" },
                                      { id: "marquee", label: "Marquee" },
                                    ] as const
                                  ).map((ov) => (
                                    <button
                                      key={ov.id}
                                      type="button"
                                      aria-pressed={selBadgeOverflow === ov.id}
                                      onClick={() => setSelStyle({ badgeOverflow: ov.id })}
                                      className="dl-choice"
                                    >
                                      {ov.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <MiniSlider
                                label="Badges visible at once"
                                value={selBadgeVisibleCount}
                                min={0}
                                max={12}
                                display={selBadgeVisibleCount === 0 ? "All" : String(selBadgeVisibleCount)}
                                onChange={(v) => setSelStyle({ badgeVisibleCount: v })}
                              />
                              <MiniSlider
                                label="Badges per row"
                                value={clamp(selBadgeColumns, 0, 6)}
                                min={0}
                                max={6}
                                display={selBadgeColumns === 0 ? "Auto" : `${selBadgeColumns} col`}
                                onChange={(v) => setSelStyle({ columns: v })}
                              />
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                            <h3 className="dl-card-title">Glow &amp; shimmer</h3>
                            <div className="space-y-3">
                              {renderGlowControls()}
                              <WidgetToggle
                                label="Icon shimmer"
                                checked={Boolean(selBadgeShimmer)}
                                onChange={(badgeShimmer) => setSelStyle({ badgeShimmer })}
                              />
                            </div>
                          </section>
                        </>
                      )}

                      {/* BIO */}
                      {selectionBase === "bio" && (
                        <>
                          <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                            <h3 className="dl-card-title">Bio text</h3>
                            <div className="space-y-3">
                              <label className="dl-field">
                                <span className="dl-field-label">Bio</span>
                                <textarea
                                  maxLength={360}
                                  value={config.profile.bio}
                                  onChange={(e) =>
                                    patch((p) => ({ ...p, profile: { ...p.profile, bio: e.target.value } }))
                                  }
                                  className="dl-glass-btn min-h-20 w-full text-white outline-none"
                                />
                              </label>
                              <div className="dl-field">
                                <span className="dl-field-label">Text align</span>
                                <div className="dl-choice-grid" data-cols="4" role="group" aria-label="Bio alignment">
                                  {(
                                    [
                                      { id: "auto", label: "Auto" },
                                      { id: "left", label: "Left" },
                                      { id: "center", label: "Center" },
                                      { id: "right", label: "Right" },
                                    ] as const
                                  ).map((al) => (
                                    <button
                                      key={al.id}
                                      type="button"
                                      aria-pressed={selBioAlign === al.id}
                                      onClick={() => setSelStyle({ bioAlign: al.id })}
                                      className="dl-choice"
                                    >
                                      {al.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              <div className="dl-field">
                                <span className="dl-field-label">Text columns</span>
                                <div className="dl-choice-grid" data-cols="4" role="group" aria-label="Bio columns">
                                  {(
                                    [
                                      { id: 0, label: "Auto" },
                                      { id: 1, label: "1" },
                                      { id: 2, label: "2" },
                                      { id: 3, label: "3" },
                                    ] as const
                                  ).map((col) => (
                                    <button
                                      key={col.id}
                                      type="button"
                                      aria-pressed={selBioColumns === col.id}
                                      onClick={() => setSelStyle({ columns: col.id })}
                                      className="dl-choice"
                                    >
                                      {col.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                            <h3 className="dl-card-title">Typography</h3>
                            <div className="space-y-3">
                              {renderFontField("bio")}
                              <MiniSlider
                                label="Font size"
                                value={selBioFontSize}
                                min={11}
                                max={24}
                                step={0.5}
                                display={`${selBioFontSize}px`}
                                onChange={(v) => setSelStyle({ bioFontSize: v })}
                              />
                              {renderTextColorRow()}
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                            <h3 className="dl-card-title">Animation &amp; glow</h3>
                            <div className="space-y-3">
                              <div className="dl-field">
                                <span className="dl-field-label">Bio animation</span>
                                <div className="dl-choice-grid" role="group" aria-label="Bio animation">
                                  {(
                                    [
                                      { id: "static", label: "Static", premium: false },
                                      { id: "fade", label: "Fade", premium: false },
                                      { id: "typewriter", label: "Type", premium: true },
                                      { id: "slide", label: "Slide", premium: true },
                                    ] as const
                                  )
                                    .filter((ba) => !ba.premium || hasPremium)
                                    .map((ba) => (
                                      <button
                                        key={ba.id}
                                        type="button"
                                        aria-pressed={selBioAnimation === ba.id}
                                        onClick={() => setSelStyle({ bioAnimation: ba.id })}
                                        className="dl-choice"
                                      >
                                        {ba.label}
                                      </button>
                                    ))}
                                </div>
                              </div>
                              {selBioAnimation !== "static" && (
                                <MiniSlider
                                  label="Rotation pause"
                                  value={selBioSpeedMs}
                                  min={1200}
                                  max={8000}
                                  step={200}
                                  display={`${(selBioSpeedMs / 1000).toFixed(1)}s`}
                                  onChange={(v) => setSelStyle({ bioSpeedMs: v })}
                                />
                              )}
                              {renderGlowControls()}
                            </div>
                          </section>
                        </>
                      )}

                      {/* META (Location, Clock, Tags) */}
                      {selectionBase === "meta" && (
                        <>
                          {isOwner && (
                            <>
                              <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                                <h3 className="dl-card-title">Location &amp; clock</h3>
                                <div className="space-y-2.5">
                                  <label className="dl-field">
                                    <span className="dl-field-label">Location</span>
                                    <input
                                      maxLength={60}
                                      value={config.profile.location}
                                      onChange={(e) =>
                                        patch((p) => ({
                                          ...p,
                                          profile: { ...p.profile, location: e.target.value },
                                        }))
                                      }
                                      className="dl-glass-btn w-full text-white outline-none"
                                    />
                                  </label>
                                  <WidgetDesignSelect
                                    label="Quick timezone"
                                    value={
                                      STUDIO_TIMEZONE_PRESETS.some(
                                        (tz) => tz.value === config.profile.timezone
                                      )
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
                                      ...STUDIO_TIMEZONE_PRESETS,
                                      ...(!STUDIO_TIMEZONE_PRESETS.some(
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
                                  <label className="dl-field">
                                    <span className="dl-field-label">Exact IANA timezone</span>
                                    <input
                                      maxLength={60}
                                      value={config.profile.timezone}
                                      placeholder="Europe/Madrid"
                                      onChange={(e) =>
                                        patch((p) => ({
                                          ...p,
                                          profile: { ...p.profile, timezone: e.target.value },
                                        }))
                                      }
                                      className="dl-glass-btn w-full font-mono text-white outline-none"
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    className="dl-action-btn"
                                    onClick={() => {
                                      try {
                                        const timezone =
                                          Intl.DateTimeFormat().resolvedOptions().timeZone;
                                        if (timezone) {
                                          patch((p) => ({
                                            ...p,
                                            profile: { ...p.profile, timezone, showClock: true },
                                          }));
                                          notify?.(`Timezone set to ${timezone}`);
                                        }
                                      } catch {
                                        notify?.("Could not auto-detect timezone", "err");
                                      }
                                    }}
                                  >
                                    Auto-detect my timezone
                                  </button>
                                  <div className="dl-field">
                                    <span className="dl-field-label">Time format</span>
                                    <div className="dl-choice-grid" role="group" aria-label="Time format">
                                      {(["24h", "12h"] as const).map((fmt) => (
                                        <button
                                          key={fmt}
                                          type="button"
                                          aria-pressed={config.profile.clockFormat === fmt}
                                          onClick={() =>
                                            patch((p) => ({
                                              ...p,
                                              profile: { ...p.profile, clockFormat: fmt },
                                            }))
                                          }
                                          className="dl-choice"
                                        >
                                          {fmt === "24h" ? "24-hour" : "12-hour"}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                  <WidgetToggle
                                    label="Show live clock"
                                    checked={config.profile.showClock}
                                    onChange={(showClock) =>
                                      patch((p) => ({ ...p, profile: { ...p.profile, showClock } }))
                                    }
                                  />
                                  <WidgetToggle
                                    label="Show seconds"
                                    checked={config.profile.clockShowSeconds}
                                    onChange={(clockShowSeconds) =>
                                      patch((p) => ({
                                        ...p,
                                        profile: { ...p.profile, clockShowSeconds },
                                      }))
                                    }
                                  />
                                  <WidgetToggle
                                    label="Show date"
                                    checked={config.profile.clockShowDate}
                                    onChange={(clockShowDate) =>
                                      patch((p) => ({
                                        ...p,
                                        profile: { ...p.profile, clockShowDate },
                                      }))
                                    }
                                  />
                                </div>
                              </section>

                              <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                                <h3 className="dl-card-title">Profile tags</h3>
                                <div className="space-y-2.5">
                                  {(config.profile.tags ?? []).length > 0 && (
                                    <div className="flex flex-wrap gap-1.5">
                                      {(config.profile.tags ?? []).map((tag, idx) => (
                                        <span
                                          key={`${tag}-${idx}`}
                                          className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] text-zinc-200"
                                        >
                                          <span>{tag}</span>
                                          <button
                                            type="button"
                                            aria-label={`Remove tag ${tag}`}
                                            onClick={() =>
                                              patch((p) => ({
                                                ...p,
                                                profile: {
                                                  ...p.profile,
                                                  tags: (p.profile.tags ?? []).filter((_, i) => i !== idx),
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
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      maxLength={32}
                                      value={tagDraft}
                                      placeholder="Add tag (max 8)"
                                      onChange={(e) => setTagDraft(e.target.value)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter") {
                                          e.preventDefault();
                                          const clean = tagDraft.trim();
                                          if (!clean || (config.profile.tags ?? []).length >= 8) return;
                                          patch((p) => ({
                                            ...p,
                                            profile: {
                                              ...p.profile,
                                              tags: [...(p.profile.tags ?? []), clean].slice(0, 8),
                                            },
                                          }));
                                          setTagDraft("");
                                        }
                                      }}
                                      className="dl-glass-btn min-w-0 flex-1 text-white outline-none"
                                    />
                                    <button
                                      type="button"
                                      disabled={!tagDraft.trim() || (config.profile.tags ?? []).length >= 8}
                                      onClick={() => {
                                        const clean = tagDraft.trim();
                                        if (!clean || (config.profile.tags ?? []).length >= 8) return;
                                        patch((p) => ({
                                          ...p,
                                          profile: {
                                            ...p.profile,
                                            tags: [...(p.profile.tags ?? []), clean].slice(0, 8),
                                          },
                                        }));
                                        setTagDraft("");
                                      }}
                                      className="dl-action-btn !w-auto px-3 disabled:opacity-40"
                                    >
                                      Add
                                    </button>
                                  </div>
                                </div>
                              </section>
                            </>
                          )}

                          <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                            <h3 className="dl-card-title">Chip style</h3>
                            <div className="space-y-3">
                              <div className="dl-field">
                                <span className="dl-field-label">Style</span>
                                <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Chip style">
                                  {(
                                    [
                                      { id: "glass", label: "Glass" },
                                      { id: "pill", label: "Pill" },
                                      { id: "minimal", label: "Minimal" },
                                    ] as const
                                  ).map((st) => (
                                    <button
                                      key={st.id}
                                      type="button"
                                      aria-pressed={config.profile.metaChipStyle === st.id}
                                      onClick={() =>
                                        patch((p) => ({
                                          ...p,
                                          profile: { ...p.profile, metaChipStyle: st.id },
                                        }))
                                      }
                                      className="dl-choice"
                                    >
                                      {st.label}
                                    </button>
                                  ))}
                                </div>
                              </div>
                              {renderTextColorRow()}
                            </div>
                          </section>

                          <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                            <h3 className="dl-card-title">Glow</h3>
                            {renderGlowControls()}
                          </section>
                        </>
                      )}

                      {/* VIEWS */}
                      {selectionBase === "views" && (
                        <>
                          <ViewCounterControls
                            variant="inspector"
                            value={viewCounterValues}
                            onChange={handleViewCounterChange}
                            showPosition={usingPresetInspector}
                            isOwner={isOwner}
                            ownerSummary={ownerTrackingSummary}
                          />
                          <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                            <h3 className="dl-card-title">Glow</h3>
                            {renderGlowControls()}
                          </section>
                        </>
                      )}

                      {/* LINKS / SINGLE LINK */}
                      {(selectionBase === "links" || selectionBase === "link") && (() => {
                        const currentTheme = selSocialIconTheme;
                        const activeIconColor =
                          selectedItem.style?.textColor ||
                          (currentTheme === "theme"
                            ? appearance.accentColor
                            : appearance.socialIconColor) ||
                          appearance.iconColor ||
                          appearance.textColor;
                        const activeTextColor = resolveSocialTextColor(
                          currentTheme,
                          selectedItem.style?.socialTextColor ?? appearance.socialTextColor,
                          appearance.textColor || "#F4F4F8"
                        );
                        return (
                          <>
                            <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                              <h3 className="dl-card-title">Links</h3>
                              <div className="space-y-2.5">
                                {selectionBase === "links" && (
                                  <button
                                    type="button"
                                    onClick={() => openInspectorPicker(inspectorSelection || "", "links")}
                                    aria-pressed={
                                      usingPresetInspector
                                        ? presetPicker === "links"
                                        : pickerTarget?.id === inspectorSelection &&
                                          pickerTarget.kind === "links"
                                    }
                                    className="dl-action-btn"
                                  >
                                    <Layers className="h-3.5 w-3.5" />
                                    <span>Choose links</span>
                                  </button>
                                )}
                                {usingPresetInspector && visibleSocials.length > 1 && (
                                  <button
                                    type="button"
                                    className="dl-action-btn"
                                    onClick={togglePresetLinkGrouping}
                                  >
                                    {config.customCanvas?.presetLinksSeparated?.[appearance.layout] ? (
                                      <>
                                        <Group className="h-3.5 w-3.5" />
                                        <span>Group links</span>
                                      </>
                                    ) : (
                                      <>
                                        <Ungroup className="h-3.5 w-3.5" />
                                        <span>Separate links</span>
                                      </>
                                    )}
                                  </button>
                                )}
                                {!usingPresetInspector &&
                                  selectionBase === "links" &&
                                  !selectionKeyInfo?.variantId &&
                                  visibleSocials.length > 0 && (
                                    <div className="space-y-2">
                                      <span className="dl-field-label">Links in group</span>
                                      <div className="space-y-1.5">
                                        {visibleSocials.map((s) => {
                                          const separated = separatedLinkSet.has(s.id);
                                          const platformName = SOCIAL_PLATFORMS.find(
                                            (p) => p.id === s.platform
                                          )?.name;
                                          return (
                                            <div
                                              key={s.id}
                                              className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.06] bg-white/[0.025] px-2.5 py-1.5"
                                            >
                                              <span
                                                className={`flex items-center gap-1.5 min-w-0 text-[11.5px] ${
                                                  separated ? "text-zinc-500" : "text-zinc-200"
                                                }`}
                                              >
                                                <SocialPlatformIcon
                                                  platform={s.platform}
                                                  colored={false}
                                                  className="w-3.5 h-3.5 shrink-0"
                                                />
                                                <span className="truncate">
                                                  {platformName || s.label || s.platform}
                                                </span>
                                              </span>
                                              <button
                                                type="button"
                                                onClick={() => setLinkSeparated(s.id)}
                                                className="dl-action-btn !w-auto !py-1 !px-2 !text-[10.5px]"
                                                title={
                                                  separated
                                                    ? "Move back into the group"
                                                    : "Separate only this link from the group"
                                                }
                                              >
                                                {separated ? (
                                                  <Group className="w-3 h-3" />
                                                ) : (
                                                  <Ungroup className="w-3 h-3" />
                                                )}
                                                <span>{separated ? "In group" : "Separate"}</span>
                                              </button>
                                            </div>
                                          );
                                        })}
                                      </div>
                                      {visibleSocials.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() =>
                                            linkLayout.separated.length > 0
                                              ? groupAllLinks(true)
                                              : separateAllLinks()
                                          }
                                          className="dl-action-btn"
                                        >
                                          {linkLayout.separated.length > 0 ? (
                                            <>
                                              <Group className="w-3.5 h-3.5" />
                                              <span>Group all links</span>
                                            </>
                                          ) : (
                                            <>
                                              <Ungroup className="w-3.5 h-3.5" />
                                              <span>Separate all links</span>
                                            </>
                                          )}
                                        </button>
                                      )}
                                    </div>
                                  )}
                                {!usingPresetInspector &&
                                  selectionBase === "link" &&
                                  !selectionKeyInfo?.variantId && (
                                    <button
                                      type="button"
                                      onClick={() => reattachLinkToGroup(inspectorSelection.slice(5))}
                                      className="dl-action-btn"
                                    >
                                      <Group className="w-3.5 h-3.5" />
                                      <span>Move into group</span>
                                    </button>
                                  )}
                              </div>
                            </section>

                            <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                              <h3 className="dl-card-title">Style &amp; colors</h3>
                              <div className="space-y-3">
                                <div className="dl-field">
                                  <span className="dl-field-label">Link style</span>
                                  <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Link style">
                                    {(
                                      [
                                        { id: "glass-icon", label: "Icons" },
                                        { id: "glass-pill", label: "Pills" },
                                        { id: "minimal", label: "Minimal" },
                                      ] as const
                                    ).map((st) => (
                                      <button
                                        key={st.id}
                                        type="button"
                                        aria-pressed={selSocialStyle === st.id}
                                        onClick={() => setSelStyle({ socialStyle: st.id })}
                                        className="dl-choice"
                                      >
                                        {st.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                {selSocialStyle !== "minimal" && (
                                  <div className="dl-field">
                                    <span className="dl-field-label">Button finish</span>
                                    <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Button finish">
                                      {(
                                        [
                                          { id: "glass", label: "Glass" },
                                          { id: "shimmer", label: "Shimmer" },
                                          { id: "themed", label: "Themed" },
                                        ] as const
                                      ).map((fin) => (
                                        <button
                                          key={fin.id}
                                          type="button"
                                          aria-pressed={selSocialFinish === fin.id}
                                          onClick={() => setSelStyle({ socialButtonFinish: fin.id })}
                                          className="dl-choice"
                                        >
                                          {fin.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                <div className="dl-field">
                                  <span className="dl-field-label">Icon color mode</span>
                                  <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Icon color mode">
                                    {(
                                      [
                                        { id: "platform", label: "Platform" },
                                        { id: "theme", label: "Theme" },
                                        { id: "custom", label: "Custom" },
                                      ] as const
                                    ).map((tm) => (
                                      <button
                                        key={tm.id}
                                        type="button"
                                        aria-pressed={currentTheme === tm.id}
                                        onClick={() =>
                                          setSelStyle({
                                            socialIconTheme: tm.id,
                                            ...(tm.id !== "custom" ? { textColor: undefined } : {}),
                                          })
                                        }
                                        className="dl-choice"
                                      >
                                        {tm.label}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                                {(currentTheme === "custom" || currentTheme === "theme") && (
                                  <ColorRow
                                    label="Icon color"
                                    value={activeIconColor}
                                    onChange={(hex) => setSelStyle({ textColor: hex })}
                                  />
                                )}
                                <ColorRow
                                  label="Text color"
                                  value={activeTextColor}
                                  onChange={(hex) => setSelStyle({ socialTextColor: hex })}
                                />
                                <MiniSlider
                                  label="Icon size"
                                  value={selSocialSize}
                                  min={20}
                                  max={64}
                                  display={`${selSocialSize}px`}
                                  onChange={(v) => setSelStyle({ socialSize: v })}
                                />
                                {selSocialStyle === "glass-icon" && (
                                  <MiniSlider
                                    label="Icon radius"
                                    value={selSocialRadius}
                                    min={6}
                                    max={64}
                                    display={`${selSocialRadius}px`}
                                    onChange={(v) => setSelStyle({ socialRadius: v })}
                                  />
                                )}
                                {selectionBase === "links" && (
                                  <MiniSlider
                                    label="Icon gap"
                                    value={selSocialGap}
                                    min={2}
                                    max={24}
                                    display={`${selSocialGap}px`}
                                    onChange={(v) => setSelStyle({ socialGap: v })}
                                  />
                                )}
                                {visibleSocials.length > 0 && (
                                  <div className="dl-field">
                                    <span className="dl-field-label">Alignment</span>
                                    <div className="dl-choice-grid" data-cols="3" role="group" aria-label="Link alignment">
                                      {(
                                        [
                                          { id: "left", label: "Left" },
                                          { id: "center", label: "Center" },
                                          { id: "right", label: "Right" },
                                        ] as const
                                      ).map((al) => (
                                        <button
                                          key={al.id}
                                          type="button"
                                          aria-pressed={selSocialAlign === al.id}
                                          onClick={() => setSelStyle({ socialAlign: al.id })}
                                          className="dl-choice"
                                        >
                                          {al.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </section>

                            <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                              <h3 className="dl-card-title">Hover &amp; glow</h3>
                              <div className="space-y-3">
                                {visibleSocials.length > 0 && (
                                  <div className="dl-field">
                                    <span className="dl-field-label">Hover physics</span>
                                    <div className="dl-choice-grid" data-cols="4" role="group" aria-label="Hover physics">
                                      {(
                                        [
                                          { id: "lift", label: "Lift" },
                                          { id: "scale", label: "Pop" },
                                          { id: "glow", label: "Glow" },
                                          { id: "magnetic", label: "Magnet" },
                                        ] as const
                                      ).map((hx) => (
                                        <button
                                          key={hx.id}
                                          type="button"
                                          aria-pressed={selHoverEffect === hx.id}
                                          onClick={() => setSelStyle({ buttonHoverEffect: hx.id })}
                                          className="dl-choice"
                                        >
                                          {hx.label}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                )}
                                {selSocialStyle !== "minimal" && selSocialFinish === "themed" ? (
                                  <WidgetToggle
                                    label="Inherit card glow"
                                    checked={selectedItem.style?.glow !== false}
                                    onChange={(glow) => setSelStyle({ glow })}
                                  />
                                ) : (
                                  renderGlowControls()
                                )}
                              </div>
                            </section>
                          </>
                        );
                      })()}

                      {/* BOX BACKDROP (non-avatar elements) */}
                      {selectionBase !== "avatar" && (
                        <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                          <details className="dl-fold">
                            <summary>Box backdrop</summary>
                            <div className="space-y-3">
                              <ColorRow
                                label="Box color"
                                value={selectedItem.style?.bgColor || "#0b0b0f"}
                                onChange={(hex) =>
                                  updateInspectorItem(inspectorSelection, (cur) => ({
                                    ...cur,
                                    style: {
                                      ...(cur.style ?? {}),
                                      bgColor: hex,
                                      bgOpacity: cur.style?.bgOpacity ?? 0.45,
                                    },
                                  }))
                                }
                              />
                              <MiniSlider
                                label="Background opacity"
                                value={Math.round((selectedItem.style?.bgOpacity ?? 0) * 100)}
                                min={0}
                                max={100}
                                display={`${Math.round((selectedItem.style?.bgOpacity ?? 0) * 100)}%`}
                                onChange={(v) =>
                                  updateInspectorItem(inspectorSelection, (cur) => ({
                                    ...cur,
                                    style: { ...(cur.style ?? {}), bgOpacity: v / 100 },
                                  }))
                                }
                              />
                              <MiniSlider
                                label="Border opacity"
                                value={Math.round((selectedItem.style?.borderOpacity ?? 0) * 100)}
                                min={0}
                                max={100}
                                display={`${Math.round((selectedItem.style?.borderOpacity ?? 0) * 100)}%`}
                                onChange={(v) =>
                                  updateInspectorItem(inspectorSelection, (cur) => ({
                                    ...cur,
                                    style: { ...(cur.style ?? {}), borderOpacity: v / 100 },
                                  }))
                                }
                              />
                              <MiniSlider
                                label="Corner radius"
                                value={selectedItem.style?.radius ?? 12}
                                min={0}
                                max={40}
                                display={`${selectedItem.style?.radius ?? 12}px`}
                                onChange={(v) =>
                                  updateInspectorItem(inspectorSelection, (cur) => ({
                                    ...cur,
                                    style: { ...(cur.style ?? {}), radius: v },
                                  }))
                                }
                              />
                            </div>
                          </details>
                        </section>
                      )}

                      {/* POSITION & VISIBILITY */}
                      <section className="dl-card" data-sidebar-group data-sidebar-category="info">
                        <h3 className="dl-card-title">Position &amp; visibility</h3>
                        <div className="space-y-2">
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                const step = snapEnabled ? 4 : 2;
                                updateInspectorItem(inspectorSelection, (cur) => ({
                                  ...cur,
                                  y: clamp(cur.y - step, nudgeMin, nudgeMax),
                                }));
                              }}
                              className="dl-action-btn"
                              title="Move up"
                            >
                              <ArrowUp className="h-3.5 w-3.5" />
                              <span>Nudge up</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const step = snapEnabled ? 4 : 2;
                                updateInspectorItem(inspectorSelection, (cur) => ({
                                  ...cur,
                                  y: clamp(cur.y + step, nudgeMin, nudgeMax),
                                }));
                              }}
                              className="dl-action-btn"
                              title="Move down"
                            >
                              <ArrowDown className="h-3.5 w-3.5" />
                              <span>Nudge down</span>
                            </button>
                          </div>
                          {usingPresetInspector && (selectedItem.x !== 0 || selectedItem.y !== 0) && (
                            <button
                              type="button"
                              onClick={() =>
                                updateInspectorItem(inspectorSelection, (cur) => ({
                                  ...cur,
                                  x: 0,
                                  y: 0,
                                }))
                              }
                              className="dl-action-btn"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reset position</span>
                            </button>
                          )}
                          {selectionBase !== "avatar" &&
                            !(selectionBase === "name" && !selectionKeyInfo?.variantId) && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (usingPresetInspector) {
                                    hidePresetElement(inspectorSelection);
                                  } else {
                                    updateInspectorItem(
                                      inspectorSelection,
                                      (cur) => ({ ...cur, hidden: true }),
                                      false
                                    );
                                    setSelectedIds([]);
                                    setGearOpen(false);
                                  }
                                }}
                                className="dl-action-btn dl-action-btn-danger"
                              >
                                <EyeOff className="h-3.5 w-3.5" />
                                <span>Hide element</span>
                              </button>
                            )}
                        </div>
                      </section>
                    </div>
                  );
                })()}
              </div>
            ) : null;

  // Floating selection chrome for a named-preset container in the live preview:
  // outline and controls for positioning.
  const presetFloatingLayer = (() => {
    if (!editing || !showingNamedDesign) return null;
    const selection = presetSelection;
    if (!selection || !presetBox) return null;
    const box = presetBox;
    const stageW = presetStageW > 0 ? presetStageW : 900;
    return (
      <>
        {Object.entries(presetBoxes).map(([id, bounds]) => (
          <div key={id} aria-hidden="true" className="pointer-events-none absolute z-40" style={{ left: bounds.x, top: bounds.y, width: bounds.w, height: bounds.h, borderRadius: bounds.radius }}>
            {selectionOutline(true)}
          </div>
        ))}
        {(["left", "right", "top", "bottom"] as const).filter((edge) =>
          edge === "left" || edge === "right" ? getPresetResizeAxes(selection).width
            : getPresetResizeAxes(selection).height || (edge === "top" && getPresetResizeAxes(selection).proportional)
        ).map((edge) => {
          const horizontal = edge === "left" || edge === "right";
          return (
          <div key={edge} data-preset-ui role="separator" aria-label={`Resize from ${edge}`}
            onPointerDown={(event) => startPresetGesture(event, selection, edge)}
            className={`absolute z-50 touch-none rounded-full bg-white/80 ${horizontal ? "h-8 w-3 cursor-ew-resize" : "h-3 w-9 cursor-ns-resize"}`}
            style={{
              left: clamp(horizontal ? box.x + (edge === "right" ? box.w : 0) - 6 : box.x + box.w / 2 - 18, 0, Math.max(0, stageW - (horizontal ? 12 : 36))),
              top: clamp(horizontal ? box.y + box.h / 2 - 16 : (edge === "top" ? box.y : box.y + box.h) - 6, 0, Math.max(0, presetStageH - (horizontal ? 32 : 12))),
            }}
          />
          );
        })}
        {(() => {
          const isSmallBox = box.w < 78 || box.h < 42;
          const padX = isSmallBox ? 14 : 0;
          const padY = isSmallBox ? 12 : 0;
          const ctrlLeft = clamp(box.x - padX, 12, Math.max(12, stageW - 24));
          const ctrlTop = clamp(box.y - padY, 12, Math.max(12, presetStageH - 24));
          const ctrlW = Math.max(24, Math.min(box.w + padX * 2, stageW - ctrlLeft - 12));
          const ctrlH = Math.max(24, Math.min(box.h + padY * 2, presetStageH - ctrlTop - 12));
          return (
            <>
              <div
                className="pointer-events-none absolute z-50 [&>button]:pointer-events-auto"
                style={{ left: ctrlLeft, top: ctrlTop, width: ctrlW, height: ctrlH }}
              >
                {transformControls(selection)}
              </div>
              {selection !== "card" && selection !== "avatar" && selection !== "name" && (
                <button
                  type="button"
                  data-preset-ui
                  aria-label="Remove element"
                  className="absolute z-50 flex h-6 w-6 items-center justify-center rounded-full bg-white text-black shadow-lg"
                  style={{
                    left: Math.max(0, ctrlLeft - 12),
                    top: clamp(ctrlTop + ctrlH - 12, 0, Math.max(0, presetStageH - 24)),
                  }}
                  onClick={() => hidePresetElement(selection)}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </>
          );
        })()}
      </>
    );
  })();

  const namedCardInspector = showingNamedDesign && presetInspectorOpen && presetSelection === "card" ? (
    <div className="dl-inspector-body">
      <PresetAppearanceControls appearance={appearance} patch={patch} />
      <CardPaletteControls appearance={appearance} patch={patch} showThemePresets={canEditOwnerExtras} />
      <CardInteractionControls appearance={appearance} patch={patch} />
      <CardExtrasControls
        config={config}
        patch={patch}
        discordVerified={discordVerified}
        discordUsername={discordUsername}
        discordInGuild={discordInGuild}
        onConnectDiscord={onConnectDiscord}
      />
      {activeDesign === "lyrics-card" && lyricsSettings}
      <PresetCardDetails config={config} patch={patch} apiBase={apiBase} onUploaded={onUploaded} isOwner={isOwner} />
    </div>
  ) : null;

  const sidebarContextKey = backgroundSelected ? "background" : (showingNamedDesign ? presetSelection : primarySelection) ?? "empty";
  const sidebarTitle = backgroundSelected
    ? "Background"
    : showingNamedDesign && presetSelection === "card"
      ? "Main card"
      : inspectorSelection === "card"
        ? "Main card"
        : inspectorSelection === "music"
          ? "Music player"
          : inspectorSelection?.startsWith("widget:")
            ? WIDGET_LABELS[inspectorSelection.slice(7)] ?? inspectorSelection.slice(7)
            : (inspectorSelection && elementEntries.find((e) => e.id === inspectorSelection)?.label) || "Editor settings";

  return (
    <div className="dl-iface w-full max-w-[1800px] mx-auto h-full flex flex-col gap-3 min-h-0">
      {fontsToLoad.map((fid) => (
        <ProfileFontLoader key={fid} fontId={fid} />
      ))}

      {/* Quiet Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="font-brand text-2xl font-semibold tracking-tight text-white leading-none">
            Custom
          </h2>
          <div className="flex items-center gap-2 min-w-0">
            <span className="hidden sm:inline text-xs text-zinc-500">Design</span>
            <div className="w-[148px]">
              <StudioSelect
                value={activeDesign}
                onChange={handleSelectDesign}
                options={CARD_DESIGNS}
                className="!h-9 !rounded-xl !px-3 !py-0 !text-xs"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <div className="dl-studio-subcard inline-flex h-9 items-center gap-1 rounded-xl p-1" aria-label="Preview device">
            <button type="button" onClick={() => setDeviceView("desktop")} aria-pressed={deviceView === "desktop"} className={`inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs ${deviceView === "desktop" ? "bg-white text-black" : "text-zinc-300 hover:text-white"}`}><Monitor className="h-3.5 w-3.5" /> PC</button>
            <button type="button" onClick={() => setDeviceView("mobile")} aria-pressed={deviceView === "mobile"} className={`inline-flex h-full items-center gap-1.5 rounded-lg px-2.5 text-xs ${deviceView === "mobile" ? "bg-white text-black" : "text-zinc-300 hover:text-white"}`}><Smartphone className="h-3.5 w-3.5" /> Mobile</button>
          </div>
          <div className="dl-studio-subcard inline-flex h-9 items-center gap-1 rounded-xl p-1" role="group" aria-label="Preview interaction mode">
            {(["edit", "test"] as const).map((mode) => <button key={mode} type="button" aria-pressed={previewInteraction === mode} onClick={() => { setPreviewInteraction(mode); setBackgroundSelected(false); setSelectedIds([]); setPresetSelection(null); setGearOpen(false); setPresetInspectorOpen(false); }} className={`h-full rounded-lg px-3 text-xs ${previewInteraction === mode ? "bg-white text-black" : "text-zinc-300 hover:text-white"}`}>{mode === "edit" ? "Edit" : "Test"}</button>)}
          </div>
          {editing && (
            <button type="button" onClick={handleResetDesign} className="dl-studio-subcard inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs text-zinc-200 hover:text-white">
              <RotateCcw className="h-3.5 w-3.5" /> Reset design
            </button>
          )}
          {showingNamedDesign && editing && <>
            {cardGeometry && (cardGeometry.x !== 0 || cardGeometry.y !== 0 || cardGeometry.hidden) && (
              <button type="button" onClick={resetPresetCardPosition} className="dl-studio-subcard inline-flex h-9 items-center gap-2 rounded-xl px-3 text-xs text-zinc-200 hover:text-white">
                <RotateCcw className="h-3.5 w-3.5" /> Center card
              </button>
            )}
            {deviceView === "mobile" && <button type="button" aria-pressed={presetMultiSelect} onClick={() => setPresetMultiSelect((active) => !active)} className={`h-9 rounded-xl px-3 text-xs ${presetMultiSelect ? "bg-white text-black" : "dl-studio-subcard text-zinc-200"}`}>Multi-select</button>}
            <div className="dl-studio-subcard inline-flex h-9 items-center rounded-xl p-1"><button type="button" aria-label="Undo" title="Undo (Ctrl+Z)" disabled={!historyState.canUndo} onClick={handleUndo} className="rounded-lg p-2 text-zinc-300 disabled:opacity-40"><Undo2 className="h-3.5 w-3.5" /></button><button type="button" aria-label="Redo" title="Redo (Ctrl+Y)" disabled={!historyState.canRedo} onClick={handleRedo} className="rounded-lg p-2 text-zinc-300 disabled:opacity-40"><Redo2 className="h-3.5 w-3.5" /></button></div>
          </>}
          {deviceView === "desktop" && !showingNamedDesign && (<>
          <button
            type="button"
            onClick={() => setElementsDrawerOpen((v) => !v)}
            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-xl text-xs font-medium transition cursor-pointer ${
              elementsDrawerOpen
                ? "bg-white text-black"
                : "dl-studio-subcard text-zinc-200 hover:text-white"
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Elements</span>
          </button>

          <div className="dl-studio-subcard inline-flex items-center h-9 rounded-xl p-0.5 gap-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!historyState.canUndo}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className={`inline-flex items-center justify-center w-8 h-full rounded-[10px] transition ${
                historyState.canUndo
                  ? "text-zinc-200 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                  : "text-zinc-600 opacity-45 cursor-not-allowed"
              }`}
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!historyState.canRedo}
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
              className={`inline-flex items-center justify-center w-8 h-full rounded-[10px] transition ${
                historyState.canRedo
                  ? "text-zinc-200 hover:text-white hover:bg-white/[0.08] cursor-pointer"
                  : "text-zinc-600 opacity-45 cursor-not-allowed"
              }`}
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>
          </>)}
          {!autoSave && dirty && onSave && (
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed disabled:active:scale-100 transition duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
              title="Save changes to your draft"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" strokeWidth={1.5} />
              ) : (
                <Save className="w-4 h-4" strokeWidth={1.5} />
              )}
              <span>{saving ? "Saving..." : "Save"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Canvas Stage Container — matches /interface card color */}
      <div
        className="relative flex flex-1 min-h-[540px] ios-card dl-iface-panel overflow-hidden"
        data-dl-canvas-editing={editing || undefined}
        onPointerMove={cancelBackgroundDrag}
        onPointerCancel={() => { backgroundPress.current = null; }}
      >
        {deviceView === "desktop" ? (
          showingNamedDesign ? (() => {
            const desktopRefW = 1080;
            const desktopScale = presetStageW > 0 && presetStageW < desktopRefW
              ? Math.max(0.45, presetStageW / desktopRefW)
              : 1;
            return (
              <div data-background-selected={backgroundSelected && editing || undefined} className="dl-no-scrollbar relative flex-1 min-w-0 overflow-y-auto overflow-x-hidden bg-transparent">
                <div
                  ref={presetStageRef}
                  onPointerDown={handlePresetPointerDown}
                  onPointerUp={finishBackgroundPress}
                  onDoubleClick={handlePresetDoubleClick}
                  onClickCapture={preventPresetNavigation}
                  className="relative mx-auto flex min-h-full w-full select-none justify-center"
                >
                  <div className="pointer-events-none absolute inset-0 z-0 isolate overflow-hidden">
                    <BackgroundCanvas background={config.background} accentColor={config.appearance.accentColor} secondaryAccent={config.appearance.secondaryAccent} contained />
                    <ProfileShaderLayer shader={config.appearance.profileShader ?? "none"} accentColor={config.appearance.accentColor} contained />
                    <ProfileOverlayFx effect={config.appearance.overlayEffect ?? "none"} opacity={appearance.overlayOpacity ?? 0.7} accentColor={appearance.overlayColor || appearance.accentColor} secondaryColor={appearance.overlaySecondaryColor || (appearance.overlayEffect === "grid" ? appearance.overlayColor || appearance.accentColor : undefined)} gridSpacing={appearance.overlayGridSpacing} contained />
                  </div>
                  <div
                    className="relative z-10 flex min-h-full shrink-0 justify-center"
                    style={
                      desktopScale < 1
                        ? {
                            width: desktopRefW,
                            minWidth: desktopRefW,
                            transform: `scale(${desktopScale})`,
                            transformOrigin: "top center",
                          }
                        : { width: "100%" }
                    }
                  >
                    <ProfileExperience
                      config={presetPreviewConfig}
                      totalViews={totalViews}
                      previewMode
                      fullScreenPreview
                      presetOverflowVisible
                      renderBackground={false}
                      presetEdit={editing}
                      disableContainerTilt={editing}
                      presetSelected={presetSelection}
                      presetDraggingId={presetDraggingId}
                      discordVerified={discordVerified}
                      discordAvatarUrl={discordAvatarUrl}
                      previewApiBase={apiBase}
                      onLyricsLineCountChange={setLyricLineCount}
                    />
                  </div>
                  {presetGuides.x !== undefined && <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-[55] w-px bg-white/60" style={{left:presetGuides.x}} />}
                  {presetGuides.y !== undefined && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-[55] h-px bg-white/60" style={{top:presetGuides.y}} />}
                  {presetFloatingLayer}
                </div>
              </div>
            );
          })() : (<>
        {elementsDrawerOpen && (
          <aside className="absolute inset-y-0 left-0 w-60 sm:relative shrink-0 border-r border-white/[0.11] bg-black/88 backdrop-blur-2xl p-3.5 flex flex-col gap-3 z-20 overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-white">Configured elements</span>
              <button
                type="button"
                onClick={() => setElementsDrawerOpen(false)}
                className="p-1 rounded-lg text-zinc-500 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <p className="text-[11px] text-zinc-500 leading-relaxed">
              Show, hide, or select items already configured in Custom, Links, or Music.
            </p>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSelectedIds(["card"]);
                  setGearOpen(true);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition cursor-pointer ${
                  selectedIds.includes("card")
                    ? "bg-white/10 text-white"
                    : "text-zinc-300 hover:bg-white/[0.04]"
                }`}
              >
                <span>Main card</span>
              </button>

              {elementEntries.map((entry) => {
                const it = canvas.items[entry.id];
                const hidden = Boolean(it?.hidden);
                const selected = selectedIds.includes(entry.id);
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs transition ${
                      selected ? "bg-white/10 text-white" : "text-zinc-300 hover:bg-white/[0.04]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (hidden) updateItem(entry.id, (c) => ({ ...c, hidden: false }), false);
                        openInspector(entry.id);
                      }}
                      className="flex-1 text-left truncate cursor-pointer"
                    >
                      {entry.label}
                    </button>
                    {(parseCanvasItemKey(entry.id).base !== "avatar" &&
                      !(parseCanvasItemKey(entry.id).base === "name" && !parseCanvasItemKey(entry.id).variantId) ||
                      hidden) && <button
                      type="button"
                      onClick={() => updateItem(entry.id, (c) => ({ ...c, hidden: !c.hidden }), false)}
                      className="p-1 rounded text-zinc-500 hover:text-white cursor-pointer"
                      title={hidden ? "Show element" : "Hide element"}
                    >
                      {hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>}
                  </div>
                );
              })}

              {musicVisible && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedIds(["music"]);
                    setGearOpen(true);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs transition cursor-pointer ${
                    selectedIds.includes("music")
                      ? "bg-white/10 text-white"
                      : "text-zinc-300 hover:bg-white/[0.04]"
                  }`}
                >
                  <span>Music player</span>
                  <span className="font-mono text-[10px] text-zinc-500">{canvas.musicAnchor}</span>
                </button>
              )}
            </div>
          </aside>
        )}

        {/* Scaled Virtual Stage Viewport */}
        <div
          ref={viewportRef}
          data-background-selected={backgroundSelected && editing || undefined}
          onPointerDown={startBackgroundPress}
          onPointerUp={finishBackgroundPress}
          className="relative flex-1 min-w-0 flex items-center justify-center overflow-hidden bg-transparent select-none"
        >
          <div
            ref={stageElRef}
            data-no-i18n="true"
            data-dl-no-container-shadows={appearance.hideContainerShadows || undefined}
            data-dl-hide-cursor={hidesNativeCursor(appearance) || undefined}
            style={{
              width: CUSTOM_STAGE_W,
              height: CUSTOM_STAGE_H,
              transform: `scale(${stageScale})`,
              visibility: stageReady ? "visible" : "hidden",
              transformOrigin: "center center",
            }}
            className="relative shrink-0 rounded-2xl overflow-hidden border border-white/[0.1] shadow-2xl bg-black"
          >
            <MouseEffectsLayer mode={appearance.mouseEffect} color={appearance.mouseEffectColor || appearance.accentColor} secondaryColor={appearance.mouseEffectSecondaryColor} size={appearance.mouseEffectSize} opacity={appearance.mouseEffectOpacity} clickRipple={appearance.mouseClickRipple} contained />
            {/* User's Real Background & Shader */}
            <div className="pointer-events-none absolute inset-0 z-0 isolate overflow-hidden">
              <BackgroundCanvas
                background={config.background}
                accentColor={config.appearance.accentColor}
                secondaryAccent={config.appearance.secondaryAccent}
                contained
              />
              {config.appearance.profileShader && config.appearance.profileShader !== "none" && (
                <ProfileShaderLayer
                  shader={config.appearance.profileShader}
                  accentColor={config.appearance.accentColor}
                  contained
                />
              )}
              {config.appearance.overlayEffect && config.appearance.overlayEffect !== "none" && (
                <ProfileOverlayFx
                  effect={config.appearance.overlayEffect}
                  opacity={config.appearance.overlayOpacity ?? 0.7}
                  accentColor={appearance.overlayColor || appearance.accentColor}
                  secondaryColor={appearance.overlaySecondaryColor || (appearance.overlayEffect === "grid" ? appearance.overlayColor || appearance.accentColor : undefined)}
                  gridSpacing={appearance.overlayGridSpacing}
                  contained
                />
              )}
            </div>

            {guides.x !== undefined && (
              <div
                className="pointer-events-none absolute inset-y-0 w-px bg-white/45 z-40"
                style={{ left: guides.x }}
              />
            )}
            {guides.y !== undefined && (
              <div
                className="pointer-events-none absolute inset-x-0 h-px bg-white/45 z-40"
                style={{ top: guides.y }}
              />
            )}

            {/* Stacked Above Widgets (draggable) */}
            {stackedAboveWidgets.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  left: cardCoords.x,
                  top: cardCoords.y - canvasAboveWidgetOffset,
                  width: canvas.cardW,
                  transform: "translateY(-100%)",
                  zIndex: 18,
                }}
                className="flex flex-col gap-3"
              >
                {stackedAboveWidgets.map((w) =>
                  renderDraggableWidgetShell(w.id, w.node, canvas.widgetLayouts?.[w.id]?.w)
                )}
              </div>
            )}

            {/* Main Profile Card Container */}
            <div
              ref={previewBeatRef}
              data-align-box
              data-main-card
              data-dl-depth-surface
              data-dl-glow={cardHasGlow || undefined}
              onPointerDown={(e) => startDrag(e, "card-move")}
              {...customCardTilt.handlers}
              onDoubleClick={(e) => {
                e.stopPropagation();
                openInspector("card");
              }}
              style={{
                ...cardSurfaceStyle,
                ...canvasTransformStyle(canvas.containerTransforms?.card),
                transform: customCardTilt.transform,
                transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
                position: "absolute",
                left: cardCoords.x,
                top: cardCoords.y,
                width: canvas.cardW,
                height: canvas.cardH,
                ["--dl-motion-amp" as string]: String(appearance.cardMotionStrength ?? 0.65),
              }}
              className={`group z-10 cursor-move ${cardMotionClass}`}
            >
              <CardAudioHalo enabled={Boolean(appearance.audioReactive)} accent={appearance.accentColor} strength={appearance.audioReactiveStrength} />
              {selectionOutline(selectedIds.includes("card"), {
                activeColor: "rgba(255, 255, 255, 0.7)",
                hoverColor: "rgba(255, 255, 255, 0.25)",
              })}
              {cardSurface &&
                (cardSurface.backgroundType === "image" || cardSurface.backgroundType === "video") &&
                cardSurface.mediaUrl &&
                isSafeMediaUrl(cardSurface.mediaUrl) && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
                    style={{ borderRadius: "inherit" }}
                  >
                    {cardSurface.backgroundType === "image" ? (
                      <img
                        src={cardSurface.mediaUrl}
                        alt=""
                        className="h-full w-full object-cover"
                        style={{
                          opacity: cardSurface.mediaOpacity,
                          filter:
                            cardSurface.mediaBlur > 0
                              ? `blur(${cardSurface.mediaBlur}px)`
                              : undefined,
                          transform: cardSurface.mediaBlur > 0 ? "scale(1.08)" : undefined,
                        }}
                      />
                    ) : (
                      <video
                        src={cardSurface.mediaUrl}
                        autoPlay
                        muted
                        loop
                        playsInline
                        className="h-full w-full object-cover"
                        style={{
                          opacity: cardSurface.mediaOpacity,
                          filter:
                            cardSurface.mediaBlur > 0
                              ? `blur(${cardSurface.mediaBlur}px)`
                              : undefined,
                          transform: cardSurface.mediaBlur > 0 ? "scale(1.08)" : undefined,
                        }}
                      />
                    )}
                    {cardSurface.mediaDim > 0 && (
                      <div
                        className="absolute inset-0"
                        style={{ background: `rgba(0,0,0,${cardSurface.mediaDim})` }}
                      />
                    )}
                  </div>
                )}
              <CanvasCardBanner profile={config.profile} cardColor={appearance.cardColor} />
              <CanvasInnerSurface surface={cardSurface} />
              {cardSurface && ((cardSurface.surfaceFx && cardSurface.surfaceFx !== "none") || cardSurface.surfaceFxSparkles) && (
                <CardSurfaceFx
                  effect={cardSurface.surfaceFx}
                  opacity={cardSurface.surfaceFxOpacity ?? 0.45}
                  sparkles={Boolean(cardSurface.surfaceFxSparkles)}
                  className="z-0"
                />
              )}
              {borderStyleMode === "beam" && (
                <span
                  aria-hidden="true"
                  className="dl-beam-border"
                  style={{
                    zIndex: 5,
                    background: `conic-gradient(from var(--dl-beam-angle, 0deg), transparent 0deg, transparent 40deg, ${appearance.accentColor} 125deg, ${appearance.secondaryAccent} 205deg, transparent 285deg, transparent 360deg)`,
                  }}
                />
              )}
              {primarySelection === "card" && (
                <>
                  {transformControls("card")}
                  <div aria-label="Resize from left" role="separator" onPointerDown={(e) => startDrag(e, "card-resize", "card", "w")} className="absolute top-1/2 -left-1.5 z-30 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />
                <div
                    onPointerDown={(e) => startDrag(e, "card-resize", "card", "e")}
                    className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-10 rounded-full bg-white/80 cursor-ew-resize z-30"
                  />
                  <div aria-label="Resize card from top" role="separator" onPointerDown={(e) => startDrag(e, "card-resize", "card", "n")} className="absolute left-1/2 -top-1.5 -translate-x-1/2 h-3 w-10 rounded-full bg-white/80 cursor-ns-resize z-30" />
                  <div
                    onPointerDown={(e) => startDrag(e, "card-resize", "card", "s")}
                    className="absolute left-1/2 -bottom-1.5 -translate-x-1/2 h-3 w-10 rounded-full bg-white/80 cursor-ns-resize z-30"
                  />
                  <div
                    onPointerDown={(e) => startDrag(e, "card-resize", "card", "se")}
                    className="absolute -right-1.5 -bottom-1.5 w-3.5 h-3.5 rounded-full bg-white border border-black cursor-nwse-resize z-30 shadow"
                  />
                </>
              )}

              {/* Child Draggable Profile Elements */}
              {elementEntries.map((entry) => {
                const it = canvas.items[entry.id];
                if (!it || it.hidden) return null;
                const keyInfo = parseCanvasItemKey(entry.id);
                const keyBase = keyInfo.base;
                const isSelected = selectedIds.includes(entry.id);
                const isPrimary = primarySelection === entry.id;
                const isAvatar = keyBase === "avatar";
                const itemWrapperStyle = isAvatar ? canvasTransformStyle(it.style) : buildItemBoxStyle(it);
                const ringSocialStyle = it.style?.socialStyle ?? appearance.socialStyle ?? "glass-icon";
                const ringVcStyle = it.style?.viewCounterStyle ?? config.profile.viewCounterStyle ?? "glass";
                // Trace the shape of the highlighted element (tile pill/radius, view counter pill/box)
                const elementRingRadius: React.CSSProperties =
                  keyBase === "link" || keyBase === "links"
                    ? {
                        borderRadius:
                          ringSocialStyle === "glass-pill"
                            ? 9999
                            : ringSocialStyle === "minimal"
                              ? 10
                              : it.style?.socialRadius ?? appearance.socialRadius ?? 12,
                      }
                    : keyBase === "views"
                      ? {
                          borderRadius:
                            ringVcStyle === "solid" || ringVcStyle === "pill" || ringVcStyle === "themed"
                              ? 9999
                              : 8,
                        }
                      : {};
                const canDuplicateVariant =
                  keyBase !== "avatar" && keyBase !== "share" && keyBase !== "unknown";
                const canDeleteEntry =
                  keyBase !== "avatar" && !(keyBase === "name" && !keyInfo.variantId);
                const canResizeEntry =
                  keyBase === "avatar" ||
                  keyBase === "bio" ||
                  keyBase === "name" ||
                  keyBase === "badges" ||
                  keyBase === "links";
                const pickerKind = keyBase === "badges" ? "badges" : keyBase === "links" ? "links" : null;
                const linksWidthFixed = keyBase === "links" && Boolean(it.style?.linksFixedWidth);
                const isCompactHitTarget =
                  keyBase === "views" || keyBase === "share" || keyBase === "link" || keyBase === "badges";
                return (
                  <div
                    key={entry.id}
                    data-align-box
                    data-canvas-item={entry.id}
                    onPointerDown={(e) => startDrag(e, "items-move", entry.id)}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      openInspector(entry.id);
                    }}
                    style={{
                      position: "absolute",
                      left: it.x,
                      top: it.y,
                      // Un-resized link groups auto-fit their chips on one row. Once the
                      // group has been resized, honor the exact saved width so the edge
                      // tracks the pointer in both directions and chips wrap inside it.
                      width: keyBase === "links" ? (linksWidthFixed ? it.w : "max-content") : it.w,
                      minWidth: keyBase === "links" && !linksWidthFixed ? it.w : undefined,
                      maxWidth:
                        keyBase === "links"
                          ? Math.max(it.w ?? 320, canvas.cardW - it.x)
                          : undefined,
                      zIndex: isPrimary ? Math.max(it.z ?? 4, 24) : isCompactHitTarget ? Math.max(it.z ?? 4, 12) : (it.z ?? 4),
                      ...itemWrapperStyle,
                      ...elementRingRadius,
                    }}
                    className={`group cursor-grab active:cursor-grabbing select-none ${
                      isAvatar ? avatarShapeCls : "rounded-2xl"
                    } ${isCompactHitTarget ? "before:content-[''] before:absolute before:-inset-2 before:rounded-xl" : ""}`}
                  >
                    {selectionOutline(isSelected)}
                    {renderElementContent(entry.id, it)}

                    {isPrimary && (
                      <>
                        {canDeleteEntry && deleteButton(entry.id)}
                        {canDuplicateVariant && (
                          <button
                            type="button"
                            aria-label={`Duplicate ${entry.label}`}
                            title="Duplicate (variant)"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateVariant(entry.id);
                            }}
                            className="absolute -top-3 left-5 z-40 w-6 h-6 rounded-full bg-white text-black flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition"
                          >
                            <CopyPlus className="w-3 h-3" />
                          </button>
                        )}
                        {pickerKind && (
                          <button
                            type="button"
                            aria-label={pickerKind === "badges" ? "Choose badges" : "Choose links"}
                            title={pickerKind === "badges" ? "Choose badges" : "Choose links"}
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              openPickerFor(entry.id, pickerKind);
                            }}
                            className={`absolute -top-3 right-20 z-40 w-6 h-6 rounded-full flex items-center justify-center shadow-lg cursor-pointer hover:scale-105 transition ring-2 ${
                              pickerTarget?.id === entry.id
                                ? "bg-white text-black ring-white/70"
                                : "bg-white text-black ring-transparent"
                            }`}
                          >
                            <Layers className="w-3 h-3" />
                          </button>
                        )}
                        {transformControls(entry.id)}
                        {canResizeEntry && (
                          <>
                            <div aria-label="Resize from left" role="separator" onPointerDown={(e) => startDrag(e, "item-resize", entry.id, "w")} className="absolute top-1/2 -left-1.5 z-30 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />
                            <div
                              onPointerDown={(e) => startDrag(e, "item-resize", entry.id, "e")}
                              className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-6 rounded-full bg-white border border-black cursor-ew-resize z-30"
                            />
                          </>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Stacked Below Widgets (draggable) */}
            {stackedBelowWidgets.length > 0 && (
              <div
                style={{
                  position: "absolute",
                  left: cardCoords.x,
                  top: cardCoords.y + canvasBelowWidgetOffset,
                  width: canvas.cardW,
                  zIndex: 18,
                }}
                className="flex flex-col gap-3"
              >
                {stackedBelowWidgets.map((w) =>
                  renderDraggableWidgetShell(w.id, w.node, canvas.widgetLayouts?.[w.id]?.w)
                )}
              </div>
            )}

            {/* Free / Corner-Anchored Draggable Widgets */}
            {freePositionedWidgets.map((w) => {
              const wl = canvas.widgetLayouts?.[w.id];
              const anchor = getWidgetEffectiveAnchor(w.id, w.slot);
              const posStyle = resolveWidgetCornerStyle(
                anchor,
                wl?.x ?? cardCoords.x,
                wl?.y ?? cardCoords.y + canvas.cardH + 12,
                wl?.w ?? canvas.cardW
              );
              return (
                <div key={`free-w-${w.id}`} style={{ ...posStyle, zIndex: 20 }}>
                  {renderDraggableWidgetShell(w.id, w.node)}
                </div>
              );
            })}

            {/* NameMC 3D Minecraft Character — draggable, rotatable & resizable in /Custom */}
            {config.widgets?.platformCards?.minecraft?.enabled &&
              (config.widgets.platformCards.minecraft.showCharacter ?? true) &&
              config.widgets.platformCards.minecraft.handle?.trim() && (() => {
                const mcCard = config.widgets!.platformCards!.minecraft!;
                const mcLayout = canvas.widgetLayouts?.mc_character;
                const defaultAnchor =
                  (mcCard.characterSide ?? "right") === "left" ? "left-of-card" : "right-of-card";
                const anchor = mcLayout?.anchor ?? defaultAnchor;
                const charH = mcLayout?.w
                  ? clamp(Math.round(mcLayout.w / 0.68), 80, 420)
                  : (mcCard.characterSize ?? 190);
                const charW = Math.round(charH * 0.68);
                const isSel = primarySelection === "widget:mc_character";
                const isSelectedAny = selectedIds.includes("widget:mc_character");
                const posStyle: React.CSSProperties =
                  anchor === "left-of-card"
                    ? {
                        position: "absolute",
                        left: cardCoords.x - charW - 14,
                        top: cardCoords.y + Math.round((canvas.cardH - charH) / 2),
                        width: charW,
                        height: charH,
                      }
                    : anchor === "right-of-card"
                      ? {
                          position: "absolute",
                          left: cardCoords.x + canvas.cardW + 14,
                          top: cardCoords.y + Math.round((canvas.cardH - charH) / 2),
                          width: charW,
                          height: charH,
                        }
                      : {
                          position: "absolute",
                          left: mcLayout?.x ?? cardCoords.x + canvas.cardW + 14,
                          top: mcLayout?.y ?? cardCoords.y + Math.round((canvas.cardH - charH) / 2),
                          width: charW,
                          height: charH,
                        };
                return (
                  <div
                    data-custom-widget-box="mc_character"
                    data-align-box
                    onPointerDown={(e) => startDrag(e, "widget-move", "mc_character")}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      openInspector("widget:mc_character");
                    }}
                    style={{ ...posStyle, ...canvasTransformStyle(canvas.containerTransforms?.["widget:mc_character"]), zIndex: 30 }}
                    className="group cursor-move select-none rounded-2xl"
                  >
                    {selectionOutline(isSelectedAny)}
                    <div className="pointer-events-none">
                      <NameMCCharacter
                        username={mcCard.handle}
                        yawDeg={
                          mcCard.characterYaw ?? (anchor === "left-of-card" ? 26 : -26)
                        }
                        interactive={false}
                        height={charH}
                      />
                    </div>
                    {isSel && (
                      <>
                        {transformControls("widget:mc_character")}
                        {deleteButton("widget:mc_character")}
                        <div aria-label="Resize from top" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "mc_character", "n")} className="absolute -top-1.5 left-1/2 z-30 h-3 w-9 -translate-x-1/2 cursor-ns-resize touch-none rounded-full bg-white/80" />
                        <div aria-label="Resize from bottom" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "mc_character", "s")} className="absolute -bottom-1.5 left-1/2 z-30 h-3 w-9 -translate-x-1/2 cursor-ns-resize touch-none rounded-full bg-white/80" />
                        <div aria-label="Resize from left" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "mc_character", "w")} className="absolute top-1/2 -left-1.5 z-30 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />
                        <div aria-label="Resize from right" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "mc_character", "e")} className="absolute top-1/2 -right-1.5 z-30 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />
                      </>
                    )}
                  </div>
                );
              })()}

            {/* Roblox 3D Character — draggable, rotatable & resizable in /Custom */}
            {config.widgets?.platformCards?.roblox?.enabled &&
              (config.widgets.platformCards.roblox.showCharacter ?? true) &&
              config.widgets.platformCards.roblox.handle?.trim() && (() => {
                const rbCard = config.widgets!.platformCards!.roblox!;
                const rbLayout = canvas.widgetLayouts?.roblox_character;
                const defaultAnchor =
                  (rbCard.characterSide ?? "left") === "left" ? "left-of-card" : "right-of-card";
                const anchor = rbLayout?.anchor ?? defaultAnchor;
                const charH = rbLayout?.w
                  ? clamp(Math.round(rbLayout.w / 0.85), 80, 420)
                  : (rbCard.characterSize ?? 200);
                const charW = Math.round(charH * 0.85);
                const isSel = primarySelection === "widget:roblox_character";
                const isSelectedAny = selectedIds.includes("widget:roblox_character");
                const posStyle: React.CSSProperties =
                  anchor === "left-of-card"
                    ? {
                        position: "absolute",
                        left: cardCoords.x - charW - 14,
                        top: cardCoords.y + Math.round((canvas.cardH - charH) / 2),
                        width: charW,
                        height: charH,
                      }
                    : anchor === "right-of-card"
                      ? {
                          position: "absolute",
                          left: cardCoords.x + canvas.cardW + 14,
                          top: cardCoords.y + Math.round((canvas.cardH - charH) / 2),
                          width: charW,
                          height: charH,
                        }
                      : {
                          position: "absolute",
                          left: rbLayout?.x ?? cardCoords.x - charW - 14,
                          top: rbLayout?.y ?? cardCoords.y + Math.round((canvas.cardH - charH) / 2),
                          width: charW,
                          height: charH,
                        };
                return (
                  <div
                    data-custom-widget-box="roblox_character"
                    data-align-box
                    onPointerDown={(e) => startDrag(e, "widget-move", "roblox_character")}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      openInspector("widget:roblox_character");
                    }}
                    style={{ ...posStyle, ...canvasTransformStyle(canvas.containerTransforms?.["widget:roblox_character"]), zIndex: 30 }}
                    className="group cursor-move select-none rounded-2xl"
                  >
                    {selectionOutline(isSelectedAny)}
                    <div className="pointer-events-none">
                      <RobloxCharacter
                        username={rbCard.handle}
                        yawDeg={rbCard.characterYaw ?? 0}
                        interactive={false}
                        height={charH}
                      />
                    </div>
                    {isSel && (
                      <>
                        {transformControls("widget:roblox_character")}
                        {deleteButton("widget:roblox_character")}
                        <div aria-label="Resize from top" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "roblox_character", "n")} className="absolute -top-1.5 left-1/2 z-30 h-3 w-9 -translate-x-1/2 cursor-ns-resize touch-none rounded-full bg-white/80" />
                        <div aria-label="Resize from bottom" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "roblox_character", "s")} className="absolute -bottom-1.5 left-1/2 z-30 h-3 w-9 -translate-x-1/2 cursor-ns-resize touch-none rounded-full bg-white/80" />
                        <div aria-label="Resize from left" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "roblox_character", "w")} className="absolute top-1/2 -left-1.5 z-30 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />
                        <div aria-label="Resize from right" role="separator" onPointerDown={(e) => startDrag(e, "widget-resize", "roblox_character", "e")} className="absolute top-1/2 -right-1.5 z-30 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />
                      </>
                    )}
                  </div>
                );
              })()}

            {/* Draggable Real Music Player (1:1 unified tracks, lyrics, cover, theme surface) */}
            {musicVisible && (
              <div
                data-align-box
                data-music-box
                onPointerDown={(e) => startDrag(e, "music-move")}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  openInspector("music");
                }}
                style={{
                  ...musicPosStyle,
                  ...canvasTransformStyle(canvas.containerTransforms?.music),
                  ...(canvas.musicWidth !== undefined ? { width: canvas.musicWidth } : {}),
                  borderRadius: musicShellRadius,
                  zIndex: 25,
                }}
                className="group cursor-move rounded-2xl"
              >
                {selectionOutline(selectedIds.includes("music"))}
                <div className={editing ? "pointer-events-none" : undefined}>
                  <MusicPlayerDock
                    playlists={unifiedMusic.playlists}
                    activePlaylistId={unifiedMusic.activePlaylistId}
                    playerStyle={activeMusicStyle}
                    playerPosition="inline"
                    playerOpacity={config.music.playerOpacity ?? 0.78}
                    coverArtBg={musicCoverArtActive}
                    accentSource={musicCoverArtActive ? "cover" : "theme"}
                    hideVolumeButton={Boolean(config.music.hideVolumeButton)}
                    showVisualizer={activeStyleCfg?.showVisualizer ?? config.music.showVisualizer ?? true}
                    showPlaylistHeader={
                      activeStyleCfg?.showPlaylistHeader ?? config.music.showPlaylistHeader ?? true
                    }
                    showScrubber={activeStyleCfg?.showScrubber ?? config.music.showScrubber ?? true}
                    startCollapsed={activeStyleCfg?.startCollapsed ?? config.music.startCollapsed ?? false}
                    clipStartSec={config.music.clipStartSec ?? 0}
                    clipLengthSec={config.music.clipLengthSec}
                    surfaceOverride={musicSurfaceOverride}
                    surfaceFx={resolveContainerStyle({ matchMain: true, ...config.music.style }, appearance, appearance.accentColor).surfaceFx}
                    lyricsContainerHeight={canvas.musicHeight}
                    lyricsVisibleLines={config.music.styleSettings?.lyrics?.lyricsVisibleLines}
                    onLyricsLineCountChange={setLyricLineCount}
                    entryAnimation={config.music.style ? resolveContainerStyle({ matchMain: true, ...config.music.style }, appearance, appearance.accentColor).entryAnimation : undefined}
                    tiltEnabled={resolveContainerStyle({ matchMain: true, ...config.music.style }, appearance, appearance.accentColor).tiltEnabled}
                    tiltStrength={resolveContainerStyle(config.music.style ?? { matchMain: true }, appearance, appearance.accentColor).tiltStrength}
                    allowInlineTilt
                    tiltDisabled={editing}
                    showLyricsBar={activeStyleCfg?.showLyricsBar}
                    showLyricsBottom={activeStyleCfg?.showLyricsBottom}
                    hideLyricsPlay={activeStyleCfg?.hideLyricsPlay}
                    hideLyricsNav={activeStyleCfg?.hideLyricsNav}
                    lyricsBarMode={activeStyleCfg?.lyricsBarMode}
                    lyricsBarColor={activeStyleCfg?.lyricsBarColor}
                    lyricsBarOpacity={activeStyleCfg?.lyricsBarOpacity}
                    lyricsBarBlur={activeStyleCfg?.lyricsBarBlur}
                    lyricsBottomMode={activeStyleCfg?.lyricsBottomMode}
                    lyricsBottomColor={activeStyleCfg?.lyricsBottomColor}
                    lyricsBottomOpacity={activeStyleCfg?.lyricsBottomOpacity}
                    lyricsBottomBlur={activeStyleCfg?.lyricsBottomBlur}
                    lyricsBottomHeight={activeStyleCfg?.lyricsBottomHeight}
                    lyricsFontFamily={activeStyleCfg?.lyricsFontFamily}
                    lyricsTitleFontFamily={activeStyleCfg?.lyricsTitleFontFamily}
                    lyricsArtistFontFamily={activeStyleCfg?.lyricsArtistFontFamily}
                    hideLyricsTime={config.music.styleSettings?.lyrics?.hideLyricsTime}
                    lyricsTopProgress={config.music.styleSettings?.lyrics?.lyricsTopProgress}
                    lyricsTopProgressColor={config.music.styleSettings?.lyrics?.lyricsTopProgressColor}
                    lyricsBarHeight={config.music.styleSettings?.lyrics?.lyricsBarHeight}
                    hideLyricsCover={config.music.styleSettings?.lyrics?.hideLyricsCover}
                    hideLyricsInfo={config.music.styleSettings?.lyrics?.hideLyricsInfo}
                    lyricsBarBorder={config.music.styleSettings?.lyrics?.lyricsBarBorder}
                    lyricsBarBorderColor={config.music.styleSettings?.lyrics?.lyricsBarBorderColor}
                    lyricsBarBorderOpacity={config.music.styleSettings?.lyrics?.lyricsBarBorderOpacity}
                    lyricsBarBorderWidth={config.music.styleSettings?.lyrics?.lyricsBarBorderWidth}
                    lyricsAnimation={config.music.styleSettings?.lyrics?.lyricsAnimation}
                    lyricsGlow={config.music.styleSettings?.lyrics?.lyricsGlow}
                    lyricsGlowColor={config.music.styleSettings?.lyrics?.lyricsGlowColor}
                    lyricsGlowIntensity={config.music.styleSettings?.lyrics?.lyricsGlowIntensity}
                    cardSurfaceStyle={cardSurfaceStyle}
                    accentColor={resolveContainerStyle({ matchMain: true, ...config.music.style }, appearance, appearance.accentColor).accentColor ?? appearance.accentColor}
                    playButtonColor={config.music.style?.playButtonColor}
                    progressBarColor={config.music.style?.progressBarColor}
                    secondaryAccent={appearance.secondaryAccent}
                    autoPlaySignal={0}
                    audioReactive={Boolean(appearance.audioReactive)}
                    beatTargetRef={previewBeatRef}
                    contained
                    inline
                  />
                </div>
                {primarySelection === "music" && transformControls("music")}
                {primarySelection === "music" && activeMusicStyle === "lyrics" && (["n", "s"] as const).map((edge) => <div key={edge} role="separator" aria-label={`Resize lyrics ${edge === "n" ? "top" : "bottom"}`} onPointerDown={(e) => startDrag(e, "music-resize", "music", edge)} className={`absolute left-1/2 z-40 h-3 w-10 -translate-x-1/2 rounded-full bg-white/80 cursor-ns-resize ${edge === "n" ? "-top-1.5" : "-bottom-1.5"}`} />)}
                {primarySelection === "music" && <div aria-label="Resize from left" role="separator" onPointerDown={(e) => startDrag(e, "music-resize", "music", "w")} className="absolute top-1/2 -left-1.5 z-40 h-8 w-3 -translate-y-1/2 cursor-ew-resize touch-none rounded-full bg-white/80" />}
                {primarySelection === "music" && <div onPointerDown={(e) => startDrag(e, "music-resize", "music", "e")} className="absolute top-1/2 -right-1.5 -translate-y-1/2 w-3 h-10 rounded-full bg-white/80 cursor-ew-resize z-40" />}
                {primarySelection === "music" && deleteButton("music")}
              </div>
            )}

          </div>
        </div>
        </>)) : (
          <div data-background-selected={backgroundSelected && editing || undefined} className="relative flex min-h-[540px] min-w-0 flex-1 items-center justify-center overflow-auto p-5">
            <div className="relative w-full max-w-[min(40vh,352px)] shrink-0" style={{ aspectRatio: "284 / 580" }}>
              <div aria-hidden="true" className="pointer-events-none absolute inset-[1%] rounded-[13%/6%] bg-black ring-1 ring-white/15 shadow-2xl" />
              <img src="/custom-phone-frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full" />
              <div ref={showingNamedDesign ? presetStageRef : undefined} onPointerDown={showingNamedDesign ? handlePresetPointerDown : startBackgroundPress} onPointerUp={finishBackgroundPress} onDoubleClick={showingNamedDesign ? handlePresetDoubleClick : undefined} onClickCapture={showingNamedDesign ? preventPresetNavigation : undefined} className={`absolute overflow-hidden bg-black ${showingNamedDesign && editing ? "[&_[data-preset-container]]:touch-none" : ""}`} style={{ inset: "1.7% 4.2% 1.7% 4.2%", borderRadius: "11% / 5.3%" }}>
                <ProfileExperience presetEdit={showingNamedDesign && editing} presetSelected={showingNamedDesign ? presetSelection : null} presetDraggingId={showingNamedDesign ? presetDraggingId : null} config={showingNamedDesign ? presetPreviewConfig : config} totalViews={totalViews} previewMode mobileCanvasPreview disableContainerTilt={editing} discordVerified={discordVerified} discordAvatarUrl={discordAvatarUrl} previewApiBase={apiBase} onLyricsLineCountChange={setLyricLineCount}
                  onMobileMove={editing && !showingNamedDesign ? (positions) => updateCanvas((current) => ({
                    ...current,
                    mobilePositions: { ...current.mobilePositions, ...positions },
                  })) : undefined}
                  mobileSelection={primarySelection ? mobileItemId(primarySelection) : null}
                  mobileSelectedIds={selectedIds.map(mobileItemId)}
                  renderMobileTransformControls={editing && !showingNamedDesign ? (id) => transformControls(id.startsWith("item:") ? id.slice(5) : id.endsWith("_character") ? `widget:${id}` : id) : undefined}
                  onMobileSelect={editing && !showingNamedDesign ? (ids) => {
                    const selection = ids.map((id) => id.startsWith("item:") ? id.slice(5)
                      : id === "mc_character" || id === "roblox_character" ? `widget:${id}` : id);
                    setBackgroundSelected(false);
                    setPickerTarget(null);
                    setSelectedIds(selection);
                    setGearOpen(selection.length > 0);
                  } : undefined} onMobileResizeWidth={editing && !showingNamedDesign ? (id, width, x, widgetScale, y) => updateCanvas((current) => ({
                  ...current,
                  mobileWidths: { ...current.mobileWidths, [id]: { width, widgetScale } },
                  mobilePositions: { ...current.mobilePositions, [id]: { x, y: y ?? current.mobilePositions?.[id]?.y ?? 0 } },
                })) : undefined} onMobileResizeCard={(height, y) => updateCanvas((current) => ({ ...current, mobileCardH: height, mobilePositions: { ...current.mobilePositions, card: { x: current.mobilePositions?.card?.x ?? 0, y } } }))} onMobileEditText={editing && !showingNamedDesign ? (id) => openInspector(id.replace(/^item:/, "")) : undefined} onMobileDelete={(id) => removeElement(id.startsWith("item:") ? id.slice(5) : id === "mc_character" || id === "roblox_character" ? `widget:${id}` : id)} />
                {showingNamedDesign && presetFloatingLayer}
                {showingNamedDesign && presetGuides.x !== undefined && <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 z-[55] w-px bg-white/60" style={{left:presetGuides.x}} />}
                {showingNamedDesign && presetGuides.y !== undefined && <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 z-[55] h-px bg-white/60" style={{top:presetGuides.y}} />}
              </div>
              <img src="/custom-phone-frame.png" alt="" className="pointer-events-none absolute inset-0 h-full w-full" style={{ clipPath: "inset(2.55% 38.3% 94.1% 38% round 999px)" }} />
            </div>
          </div>
        )}
      {editing && (backgroundSelected || namedCardInspector || inspector) && (
          <aside
            aria-label="Editor settings"
            className="dl-glass-elevated dl-custom-inspector dl-custom-sidebar z-30 max-w-[65%] shrink-0 self-stretch text-left"
            style={{ width: sidebarWidth }}
          >
            <div
              role="separator"
              tabIndex={0}
              aria-label="Resize settings sidebar"
              aria-orientation="vertical"
              aria-valuemin={180}
              aria-valuemax={640}
              aria-valuenow={sidebarWidth}
              className="dl-sidebar-resize"
              onPointerDown={(event) => {
                const sidebar = event.currentTarget.parentElement;
                const frame = sidebar?.parentElement;
                if (event.button !== 0 || !sidebar || !frame) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                sidebarResize.current = {
                  pointerId: event.pointerId,
                  x: event.clientX,
                  width: sidebar.offsetWidth,
                  maxWidth: Math.max(180, Math.min(640, Math.floor(frame.clientWidth * 0.65))),
                  currentWidth: sidebar.offsetWidth,
                };
              }}
              onPointerMove={(event) => {
                const drag = sidebarResize.current;
                if (drag?.pointerId !== event.pointerId) return;
                drag.currentWidth = clamp(drag.width + drag.x - event.clientX, 180, drag.maxWidth);
                setSidebarWidth(drag.currentWidth);
              }}
              onLostPointerCapture={() => {
                if (sidebarResize.current) rememberSidebarWidth(sidebarResize.current.currentWidth);
                sidebarResize.current = null;
              }}
              onKeyDown={(event) => {
                const sidebar = event.currentTarget.parentElement;
                const frame = sidebar?.parentElement;
                if (!sidebar || !frame) return;
                const step = event.shiftKey ? 40 : 10;
                const max = Math.max(180, Math.min(640, Math.floor(frame.clientWidth * 0.65)));
                const widths: Record<string, number> = {
                  ArrowLeft: sidebar.offsetWidth + step,
                  ArrowRight: sidebar.offsetWidth - step,
                  Home: 180,
                  End: max,
                };
                const width = widths[event.key];
                if (width === undefined) return;
                event.preventDefault();
                event.stopPropagation();
                rememberSidebarWidth(clamp(width, 180, max));
              }}
            />
            <div
              key={sidebarContextKey}
              className="absolute inset-0 flex min-h-0 flex-col"
            >
            <SidebarTabs
              title={sidebarTitle}
              resetKey={sidebarContextKey}
              onClose={() => {
                setBackgroundSelected(false);
                clearShareViewsSelection();
              }}
            >
            {backgroundSelected ? (
              <div className="dl-inspector-body">
                <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                  <h3 className="dl-card-title">Source</h3>
                  <div className="space-y-3">
                    <div className="dl-choice-grid" role="group" aria-label="Background source">
                      {(["gradient", "color", "image", "video"] as const).map((type) => (
                        <button key={type} type="button" aria-pressed={config.background.type === type}
                          onClick={() => patch((p) => ({ ...p, background: { ...p.background, type } }))}
                          className="dl-choice capitalize">
                          {type}
                        </button>
                      ))}
                    </div>
                    {(config.background.type === "image" || config.background.type === "video") && <FileUploadSlot apiBase={apiBase} compact category="background" label={config.background.type === "video" ? "Background video" : "Background image"} accept={config.background.type === "video" ? "video/mp4,video/webm,video/quicktime,.mp4,.webm,.mov" : "image/*"} value={config.background.mediaUrl} onUploaded={onUploaded} onChange={(url, asset) => patch((p) => ({...p, background: {...p.background, mediaUrl:url, type:asset?.mimeType.startsWith("video/") ? "video" : asset?.mimeType.startsWith("image/") ? "image" : p.background.type}}))} />}
                    {config.background.type === "video" && (
                      <div className="dl-well">
                        <WidgetToggle label="Video audio" checked={config.background.videoAudio} onChange={(v) => patch((p) => ({...p, background:{...p.background, videoAudio:v}}))} />
                        {config.background.videoAudio && <MiniSlider label="Video volume" value={Math.round(config.background.videoVolume*100)} min={0} max={100} display={`${Math.round(config.background.videoVolume*100)}%`} onChange={(v) => patch((p) => ({...p, background:{...p.background, videoVolume:v/100}}))} />}
                      </div>
                    )}
                  </div>
                </section>

                <section className="dl-card" data-sidebar-group data-sidebar-category="appearance">
                  <h3 className="dl-card-title">Color and image</h3>
                  <div className="space-y-3">
                    {([ { label: "Background", key: "color" }, ...(config.background.type === "gradient" ? [{ label: "Gradient end", key: "gradientEnd" as const }] : []) ] as const).map(({label,key}) => <ColorRow key={key} label={label} value={config.background[key]} onChange={(hex) => patch((p) => ({...p, background:{...p.background, [key]:hex}}))} />)}
                    {(config.background.type === "image" || config.background.type === "video") && (<MiniSlider label="Blur" value={config.background.blur} min={0} max={32} display={`${config.background.blur}px`} onChange={(v) => patch((p) => ({...p, background:{...p.background, blur:v}}))} />)}
                    <MiniSlider label="Dimming" value={Math.round(config.background.dim * 100)} min={0} max={92} display={`${Math.round(config.background.dim * 100)}%`} onChange={(v) => patch((p) => ({...p, background:{...p.background, dim:v/100}}))} />
                    {(config.background.type === "image" || config.background.type === "video") && (<MiniSlider label="Zoom" value={config.background.scale ?? 105} min={100} max={130} display={`${config.background.scale ?? 105}%`} onChange={(v) => patch((p) => ({...p, background:{...p.background, scale:v}}))} />)}
                    {(config.background.type === "image" || config.background.type === "video") && (<MiniSlider label="Saturation" value={config.background.saturation ?? 100} min={0} max={160} display={`${config.background.saturation ?? 100}%`} onChange={(v) => patch((p) => ({...p, background:{...p.background, saturation:v}}))} />)}
                    {(config.background.type === "image" || config.background.type === "video") && (<MiniSlider label="Brightness" value={config.background.brightness ?? 100} min={20} max={160} display={`${config.background.brightness ?? 100}%`} onChange={(v) => patch((p) => ({...p, background:{...p.background, brightness:v}}))} />)}
                  </div>
                </section>

                <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                  <h3 className="dl-card-title">Ambient effects</h3>
                  <div className="space-y-3">
                    <div className="dl-choice-grid" role="group" aria-label="Ambient effect">
                      {(["none", "particles", "stars", "snow", "rain", "sparkles", "embers", "matrix"] as const).map((effect) => (
                        <button key={effect} type="button" aria-pressed={config.background.effect === effect} onClick={() => patch((p) => ({...p, background:{...p.background, effect}}))} className="dl-choice capitalize">{effect}</button>
                      ))}
                    </div>
                    {config.background.effect !== "none" && <>
                      {effectColorField("Primary color", config.background.effectColor || appearance.accentColor, (color) => setBackgroundEffect({ effectColor: color }))}
                      {effectColorField("Secondary color", config.background.effectSecondaryColor || (config.background.effect === "embers" ? "#FB923C" : "#FFFFFF"), (color) => setBackgroundEffect({ effectSecondaryColor: color }))}
                      <MiniSlider label="Effect opacity" value={Math.round((config.background.effectOpacity ?? 1) * 100)}
                        min={0} max={100} display={Math.round((config.background.effectOpacity ?? 1) * 100) + "%"}
                        onChange={(value) => setBackgroundEffect({ effectOpacity: value / 100 })} />
                    </>}
                  </div>
                </section>

                <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                  <h3 className="dl-card-title">Background overlays</h3>
                  <div className="space-y-3">
                    <WidgetToggle label="Visual shader" checked={appearance.profileShader !== "none"} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, profileShader:v ? "obsidian-smoke" : "none"}}))} />
                    {appearance.profileShader !== "none" && <WidgetDesignSelect label="Shader" value={appearance.profileShader} options={[{value:"obsidian-smoke",label:"Obsidian smoke"},{value:"crt",label:"CRT scanlines"},{value:"chromatic-glitch",label:"Chromatic"}]} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, profileShader:v as ProfileConfig["appearance"]["profileShader"]}}))} />}
                    <WidgetToggle label="Overlay effect" checked={appearance.overlayEffect !== "none"} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, overlayEffect:v ? "fireflies" : "none"}}))} />
                    {appearance.overlayEffect !== "none" && <><WidgetDesignSelect label="Overlay" value={appearance.overlayEffect} options={(["shooting-stars","aurora","fireflies","bokeh","grid","grain"] as const).map((value) => ({value,label:value.replace("-", " ")}))} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, overlayEffect:v as ProfileConfig["appearance"]["overlayEffect"]}}))} /><MiniSlider label="Overlay opacity" value={Math.round(appearance.overlayOpacity*100)} min={10} max={100} display={`${Math.round(appearance.overlayOpacity*100)}%`} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, overlayOpacity:v/100}}))} /></>}
                    {appearance.overlayEffect !== "none" && appearance.overlayEffect !== "grain" && <>
                      {effectColorField(appearance.overlayEffect === "grid" ? "Horizontal lines" : "Primary color", appearance.overlayColor || appearance.accentColor, (color) => setEffectAppearance({ overlayColor: color }))}
                      {effectColorField(appearance.overlayEffect === "grid" ? "Vertical lines" : "Secondary color", appearance.overlaySecondaryColor || (appearance.overlayEffect === "grid" ? appearance.overlayColor || appearance.accentColor : "#FFFFFF"), (color) => setEffectAppearance({ overlaySecondaryColor: color }))}
                      {appearance.overlayEffect === "grid" && <MiniSlider label="Grid spacing" value={appearance.overlayGridSpacing ?? 56}
                        min={16} max={120} display={(appearance.overlayGridSpacing ?? 56) + "px"} onChange={(value) => setEffectAppearance({ overlayGridSpacing: value })} />}
                    </>}
                  </div>
                </section>

                <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                  <h3 className="dl-card-title">Mouse effect</h3>
                  <div className="space-y-3">
                    <WidgetToggle label="Mouse effect" checked={appearance.mouseEffect !== "none"} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, mouseEffect:v ? "trail" : "none"}}))} />
                    {appearance.mouseEffect !== "none" && <>
                      <WidgetDesignSelect label="Effect" value={appearance.mouseEffect} options={(["spotlight","trail","ring","crosshair","ribbon","snow-trail","aura","lens","comet","grid"] as const).map((value) => ({value, label:value.replace("-", " ")}))} onChange={(value) => patch((p) => ({...p, appearance:{...p.appearance, mouseEffect:value as ProfileConfig["appearance"]["mouseEffect"]}}))} />
                      {effectColorField(appearance.mouseEffect === "grid" ? "Horizontal lines" : "Primary color", appearance.mouseEffectColor || appearance.accentColor, (color) => setEffectAppearance({ mouseEffectColor: color }))}
                      {effectColorField(appearance.mouseEffect === "grid" ? "Vertical lines" : "Secondary color", appearance.mouseEffectSecondaryColor || "#FFFFFF", (color) => setEffectAppearance({ mouseEffectSecondaryColor: color }))}
                      <MiniSlider label="Size" value={appearance.mouseEffectSize ?? 36} min={12} max={96} display={`${appearance.mouseEffectSize ?? 36}px`} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, mouseEffectSize:v}}))} />
                      <MiniSlider label="Opacity" value={Math.round((appearance.mouseEffectOpacity ?? 0.75)*100)} min={15} max={100} display={`${Math.round((appearance.mouseEffectOpacity ?? 0.75)*100)}%`} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, mouseEffectOpacity:v/100}}))} />
                      <WidgetToggle label="Click ripple" checked={appearance.mouseClickRipple} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, mouseClickRipple:v}}))} />
                      {["ring", "crosshair", "lens", "grid"].includes(appearance.mouseEffect) && <WidgetToggle label="Hide cursor" checked={appearance.hideNativeCursor} onChange={(v) => patch((p) => ({...p, appearance:{...p.appearance, hideNativeCursor:v}}))} />}
                    </>}
                  </div>
                </section>

                <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                  <h3 className="dl-card-title">Custom cursor</h3>
                  <div className="space-y-3">
                    <WidgetToggle label="Enabled" checked={appearance.customCursorEnabled} onChange={(v) => patch((p) => ({ ...p, appearance: { ...p.appearance, customCursorEnabled:v } }))} />
                    <FileUploadSlot apiBase={apiBase} compact label="Cursor image" category="cursor" accept="image/png,image/x-icon,image/webp,.cur,.ico" value={appearance.customCursorUrl} onUploaded={onUploaded} onChange={(url) => patch((p) => ({ ...p, appearance: { ...p.appearance, customCursorUrl:url, customCursorEnabled:url ? true : p.appearance.customCursorEnabled } }))} />
                  </div>
                </section>

                <section className="dl-card" data-sidebar-group data-sidebar-category="motion">
                  <h3 className="dl-card-title">Page entrance</h3>
                  <div className="space-y-3">
                    <WidgetToggle label="Enabled" checked={config.intro.enabled} onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, enabled:v } }))} />
                    {config.intro.enabled && <>
                      <label className="dl-field">
                        <span className="dl-field-label">Title</span>
                        <input maxLength={80} value={config.intro.title} onChange={(e) => patch((p) => ({ ...p, intro: { ...p.intro, title:e.target.value } }))} className="dl-glass-btn w-full text-white outline-none" />
                      </label>
                      <label className="dl-field">
                        <span className="dl-field-label">Subtitle</span>
                        <input maxLength={120} value={config.intro.subtitle} onChange={(e) => patch((p) => ({ ...p, intro: { ...p.intro, subtitle:e.target.value } }))} className="dl-glass-btn w-full text-white outline-none" />
                      </label>
                      <MiniSlider label="Blur" value={config.intro.blur} min={0} max={36} display={`${config.intro.blur}px`} onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, blur:v } }))} />
                      <MiniSlider label="Opacity" value={Math.round(config.intro.opacity*100)} min={25} max={100} display={`${Math.round(config.intro.opacity*100)}%`} onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, opacity:v/100 } }))} />
                      <MiniSlider label="Title size" value={config.intro.fontSize ?? 18} min={12} max={34} display={`${config.intro.fontSize ?? 18}px`} onChange={(v) => patch((p) => ({ ...p, intro: { ...p.intro, fontSize:v } }))} />
                      <p className="text-[11px] leading-relaxed text-zinc-500">Only visible in Test mode and on your live profile.</p>
                    </>}
                  </div>
                </section>
              </div>
            ) : (
              <>{namedCardInspector ?? inspector}</>
            )}
            </SidebarTabs>
            </div>
          </aside>
        )}
      </div>

      {/* Floating Badges / Links Picker — mounted outside SidebarTabs so tab filters never hide it */}
      {usingPresetInspector && presetPicker && (selectionBase === "links" || selectionBase === "badges") && (() => {
        const isBadges = presetPicker === "badges";
        const items = isBadges ? badgePickerItems : linkPickerItems;
        const defaultIds = items.filter((item) => !item.locked).map((item) => item.id);
        const picked = (isBadges ? selStyle?.badgeIds : selStyle?.linkIds) ?? defaultIds;
        return (
          <CanvasItemPicker
            title={isBadges ? "Choose badges" : "Choose links"}
            items={items}
            selectedIds={picked}
            onClose={() => setPresetPicker(null)}
            layout={isBadges ? "grid" : "list"}
            onToggle={(id) => {
              const next = picked.includes(id)
                ? picked.filter((entry) => entry !== id)
                : [...picked, id];
              setSelStyle(isBadges ? { badgeIds: next } : { linkIds: next });
            }}
          />
        );
      })()}
      {!showingNamedDesign && pickerNode}
    </div>
  );
}
