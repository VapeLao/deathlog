"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Gamepad2,
  Globe,
  HelpCircle,
  Info,
  LayoutGrid,
  Loader2,
  Lock,
  MessageSquareQuote,
  Music,
  Plus,
  RefreshCw,
  Search,
  Server,
  Sparkles,
  Target,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import type { ContainerStyle, MediaAsset, ProfileConfig } from "@/lib/types";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { PremiumLockOverlay } from "@/components/studio/PremiumLockOverlay";
import { StudioCheckbox, StudioSelect } from "@/components/studio/StudioSelect";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";
import { ContainerStyleEditor } from "@/components/studio/ContainerStyleEditor";
import { RobloxCardControls } from "@/components/studio/RobloxCardControls";
import { DiscordServerCard } from "@/components/profile/DiscordServerCard";
import { BackgroundCanvas } from "@/components/profile/BackgroundCanvas";
import {
  CountdownWidget,
  LiveClockWidget,
  MilestoneWidget,
  NameMCCharacter,
  PlatformCardWidget,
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
  type PlatformCardConfig,
} from "@/components/profile/CustomProfileWidgets";
import { StyledContainer } from "@/components/profile/StyledContainer";
import { resolveContainerStyle } from "@/lib/container-style";
import { resolvePlatformCardButton } from "@/lib/platform-card-button";
import {
  WORLD_TIMEZONES,
  findCountryByCode,
  findLocationByTimezone,
  getFlagUrl,
} from "@/lib/world-timezones";

const TIMEZONE_PRESETS: { label: string; value: string }[] = [
  { label: "New York (EST/EDT)", value: "America/New_York" },
  { label: "Los Angeles (PST/PDT)", value: "America/Los_Angeles" },
  { label: "Mexico City (CST)", value: "America/Mexico_City" },
  { label: "Bogotá / Lima (COT/PET)", value: "America/Bogota" },
  { label: "Buenos Aires (ART)", value: "America/Argentina/Buenos_Aires" },
  { label: "São Paulo (BRT)", value: "America/Sao_Paulo" },
  { label: "London (GMT/BST)", value: "Europe/London" },
  { label: "Madrid / Paris (CET/CEST)", value: "Europe/Madrid" },
  { label: "Tokyo (JST)", value: "Asia/Tokyo" },
  { label: "Seoul (KST)", value: "Asia/Seoul" },
  { label: "Sydney (AEST)", value: "Australia/Sydney" },
  { label: "UTC", value: "UTC" },
];

type WidgetCategory = "all" | "social" | "gaming" | "music" | "utility";
type PlatformCardKey =
  | "github"
  | "youtube"
  | "twitch"
  | "steam"
  | "roblox"
  | "valorant"
  | "minecraft"
  | "lastfm";

type WidgetId =
  | "discord_presence"
  | "discord_server"
  | "github"
  | "milestone"
  | "youtube"
  | "twitch"
  | "minecraft"
  | "roblox"
  | "steam"
  | "valorant"
  | "spotify"
  | "lastfm"
  | "visualizer"
  | "clock"
  | "quote"
  | "countdown";

interface WidgetCatalogItem {
  id: WidgetId;
  category: Exclude<WidgetCategory, "all">;
  title: string;
  desc: string;
  premium?: boolean;
  platformKey?: PlatformCardKey;
  socialIcon?: string;
}

const WIDGET_CATALOG: WidgetCatalogItem[] = [
  // Social (6)
  {
    id: "discord_presence",
    category: "social",
    title: "Discord Presence",
    desc: "Live online status & current activity from your DEATHLOG server",
    socialIcon: "discord",
  },
  {
    id: "discord_server",
    category: "social",
    title: "Discord Server",
    desc: "Server invite card with live member count and custom colors",
    socialIcon: "discord",
  },
  {
    id: "github",
    category: "social",
    title: "GitHub Profile",
    desc: "Auto-synced followers, repositories, and avatar card",
    platformKey: "github",
    socialIcon: "github",
  },
  {
    id: "milestone",
    category: "social",
    title: "Social Goal Tracker",
    desc: "Auto-updating milestone bar for Views, YouTube, TikTok, GitHub & more",
    premium: true,
  },
  {
    id: "youtube",
    category: "social",
    title: "YouTube Channel",
    desc: "Channel card with live subscriber count & custom style",
    premium: true,
    platformKey: "youtube",
    socialIcon: "youtube",
  },
  {
    id: "twitch",
    category: "social",
    title: "Twitch Channel",
    desc: "Streamer profile card with customizable layout and button",
    premium: true,
    platformKey: "twitch",
    socialIcon: "twitch",
  },
  // Gaming (4)
  {
    id: "minecraft",
    category: "gaming",
    title: "NameMC",
    desc: "Real 3D Minecraft character beside your card + NameMC profile",
    platformKey: "minecraft",
    socialIcon: "namemc",
  },
  {
    id: "roblox",
    category: "gaming",
    title: "Roblox Profile",
    desc: "Auto-synced Roblox avatar headshot & follower count",
    premium: true,
    platformKey: "roblox",
    socialIcon: "roblox",
  },
  {
    id: "steam",
    category: "gaming",
    title: "Steam Profile",
    desc: "Steam identity card with custom stats and profile link",
    premium: true,
    platformKey: "steam",
    socialIcon: "steam",
  },
  {
    id: "valorant",
    category: "gaming",
    title: "Valorant / Riot ID",
    desc: "Display your Riot tag, rank, and agent stats",
    premium: true,
    platformKey: "valorant",
  },
  // Music (3)
  {
    id: "spotify",
    category: "music",
    title: "Spotify Live",
    desc: "Real-time listening card with album art & progress bar",
    premium: true,
    socialIcon: "spotify",
  },
  {
    id: "lastfm",
    category: "music",
    title: "Last.fm Profile",
    desc: "Scrobbles & artists showcase card with style presets",
    premium: true,
    platformKey: "lastfm",
    socialIcon: "lastfm",
  },
  {
    id: "visualizer",
    category: "music",
    title: "Audio Visualizer",
    desc: "Animated monochrome soundwave synced to your vibe",
    premium: true,
  },
  // Utility (3)
  {
    id: "clock",
    category: "utility",
    title: "Clock & Timezone",
    desc: "Display your live local time in 12h or 24h format",
  },
  {
    id: "quote",
    category: "utility",
    title: "Quote / Note",
    desc: "Pin a short status quote or personal note on your card",
  },
  {
    id: "countdown",
    category: "utility",
    title: "Countdown Timer",
    desc: "Live countdown to a drop, release, or birthday",
  },
];

export interface MemberWidgetsPanelProps {
  config: ProfileConfig;
  profileSlug: string;
  discordVerified: boolean;
  hasPremium: boolean;
  apiBase: string;
  onPatch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  onUploaded: (asset: MediaAsset) => void;
  onConnectDiscord: () => void;
}

const DEFAULT_PLATFORM_CARD: {
  enabled: boolean;
  handle: string;
  displayName: string;
  subtitle: string;
  statsText: string;
  buttonLabel: string;
  url: string;
  cardStyle: "default" | "minimal" | "anchor";
  showIdentity: boolean;
  showStats: boolean;
  showButton: boolean;
  showBranding: boolean;
  bgColor: string;
  accentColor: string;
  opacity: number;
} = {
  enabled: false,
  handle: "",
  displayName: "",
  subtitle: "",
  statsText: "",
  buttonLabel: "View Profile",
  url: "",
  cardStyle: "default",
  showIdentity: true,
  showStats: true,
  showButton: true,
  showBranding: true,
  bgColor: "#0A0A0D",
  accentColor: "#FFFFFF",
  opacity: 0.78,
};

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || "#0A0A0D").replace("#", "");
  if (clean.length !== 6) return `rgba(10,10,13,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function PanelToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div
      onClick={() => onChange(!checked)}
      className="flex items-center justify-between gap-3 text-xs text-zinc-300 cursor-pointer select-none"
    >
      <span>{label}</span>
      <StudioCheckbox checked={checked} onChange={onChange} />
    </div>
  );
}

function platformSecondaryLabel(key: PlatformCardKey): string {
  if (key === "roblox") return "Friends";
  if (key === "github") return "Public repos";
  if (key === "youtube") return "Secondary stat";
  return "Secondary stat";
}

function getCountdownParts(targetDate: string, nowMs: number) {
  if (!targetDate) return { days: "04", hours: "12", mins: "38", secs: "19", done: false };
  const target = new Date(targetDate).getTime();
  if (Number.isNaN(target)) return { days: "00", hours: "00", mins: "00", secs: "00", done: false };
  const diff = target - nowMs;
  if (diff <= 0) return { days: "00", hours: "00", mins: "00", secs: "00", done: true };
  const d = Math.floor(diff / 86400000);
  const h = Math.floor((diff % 86400000) / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return {
    days: String(d).padStart(2, "0"),
    hours: String(h).padStart(2, "0"),
    mins: String(m).padStart(2, "0"),
    secs: String(s).padStart(2, "0"),
    done: false,
  };
}

function formatClockString(
  now: Date,
  timezone: string,
  format: "12h" | "24h",
  showSeconds: boolean
): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: timezone || undefined,
      hour: "2-digit",
      minute: "2-digit",
      second: showSeconds ? "2-digit" : undefined,
      hour12: format === "12h",
    }).format(now);
  } catch {
    return "21:45";
  }
}

export function MemberWidgetsPanel({
  config,
  profileSlug,
  discordVerified,
  hasPremium,
  apiBase,
  onPatch,
  onUploaded,
  onConnectDiscord,
}: MemberWidgetsPanelProps) {
  const [category, setCategory] = useState<WidgetCategory>("all");
  const [selected, setSelected] = useState<WidgetId>("discord_presence");
  const [editingWidget, setEditingWidget] = useState<WidgetId | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerQuery, setPickerQuery] = useState("");
  const [discordMenuOpen, setDiscordMenuOpen] = useState(false);
  const [inviteHelpOpen, setInviteHelpOpen] = useState(false);
  const [discordInviteStatus, setDiscordInviteStatus] = useState<"idle" | "loading" | "ok" | "error">("idle");
  const [now, setNow] = useState<Date>(() => new Date());
  const [syncingStat, setSyncingStat] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [openElem, setOpenElem] = useState<string | null>("identity");

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const w = config.widgets ?? {
    discordServerEnabled: false,
    discordServerButtonLabel: "Join",
    discordServerShowStats: true,
    discordServerBgColor: "#0A0A0D",
    discordServerTextColor: "#FFFFFF",
    discordServerButtonColor: "#FFFFFF",
    discordServerButtonTextColor: "#000000",
    discordServerOpacity: 0.65,
    discordServerContrast: 100,
    discordServerBorderOpacity: 0.14,
    quote: { enabled: false, label: "Currently", text: "", author: "", style: "glass" as const },
    countdown: { enabled: false, title: "Next Drop", targetDate: "", completedText: "LIVE NOW", style: "glass" as const },
  };

  const widgetPlacement: "top" | "bottom" | "bottom-split" | "above" =
    w.placement?.[selected] ?? "bottom";
  const setWidgetPlacement = (next: "top" | "bottom" | "bottom-split" | "above") => {
    onPatch((p) => ({
      ...p,
      widgets: {
        ...p.widgets,
        placement: {
          ...(p.widgets?.placement ?? {}),
          [selected]: next,
        },
      },
    }));
  };

  const previewAccent = config.appearance.accentColor || "#FFFFFF";
  const widgetStyle = w.styles?.[selected];
  const widgetStyleResolved = widgetStyle
    ? resolveContainerStyle(widgetStyle, config.appearance, previewAccent)
    : null;
  const setWidgetStyle = (next: ContainerStyle) => {
    onPatch((p) => ({
      ...p,
      widgets: {
        ...(p.widgets ?? {}),
        styles: {
          ...(p.widgets?.styles ?? {}),
          [selected]: next,
        },
      },
    }));
  };

  const getPlatformCard = (key: PlatformCardKey) => ({
    ...DEFAULT_PLATFORM_CARD,
    ...(w.platformCards?.[key] ?? {}),
  });

  const clearPresetHiddenForWidgets = (
    p: ProfileConfig,
    widgetKeys: string[]
  ): ProfileConfig["customCanvas"] => {
    const cc = p.customCanvas;
    if (!cc || widgetKeys.length === 0) return cc;
    const stripFromMap = (
      map: NonNullable<ProfileConfig["customCanvas"]>["presetOffsets"]
    ) => {
      if (!map) return map;
      let changed = false;
      const nextMap: NonNullable<typeof map> = {};
      for (const [layoutKey, layoutOffsets] of Object.entries(map)) {
        if (!layoutOffsets) {
          nextMap[layoutKey] = layoutOffsets;
          continue;
        }
        let layoutChanged = false;
        const nextLayout = { ...layoutOffsets };
        for (const key of widgetKeys) {
          const entry = nextLayout[key];
          if (entry?.hidden) {
            const { hidden: _hidden, ...rest } = entry;
            if (
              rest.x === 0 &&
              rest.y === 0 &&
              Object.keys(rest).length <= 2
            ) {
              delete nextLayout[key];
            } else {
              nextLayout[key] = rest;
            }
            layoutChanged = true;
            changed = true;
          }
        }
        nextMap[layoutKey] = layoutChanged ? nextLayout : layoutOffsets;
      }
      return changed ? nextMap : map;
    };
    const nextDesktop = stripFromMap(cc.presetOffsets);
    const nextMobile = stripFromMap(cc.presetMobileOffsets);
    if (nextDesktop === cc.presetOffsets && nextMobile === cc.presetMobileOffsets) {
      return cc;
    }
    return {
      ...cc,
      presetOffsets: nextDesktop,
      presetMobileOffsets: nextMobile,
    };
  };

  const patchPlatformCard = (
    key: PlatformCardKey,
    patchObj: Partial<PlatformCardConfig>
  ) => {
    const keysToUnhide: string[] = [];
    if (patchObj.enabled === true) keysToUnhide.push(`widget:${key}`);
    if (patchObj.showCharacter === true) {
      if (key === "minecraft") keysToUnhide.push("widget:mc_character");
      if (key === "roblox") keysToUnhide.push("widget:roblox_character");
    }
    onPatch((p) => ({
      ...p,
      customCanvas:
        keysToUnhide.length > 0
          ? clearPresetHiddenForWidgets(p, keysToUnhide)
          : p.customCanvas,
      widgets: {
        ...p.widgets,
        platformCards: {
          ...(p.widgets?.platformCards ?? {}),
          [key]: {
            ...DEFAULT_PLATFORM_CARD,
            ...(p.widgets?.platformCards?.[key] ?? {}),
            ...patchObj,
          },
        },
      },
    }));
  };

  const patchDiscordWidget = (
    updates: Partial<NonNullable<ProfileConfig["widgets"]>>
  ) => {
    onPatch((p) => ({
      ...p,
      widgets: { ...p.widgets, ...updates },
    }));
  };

  const patchQuote = (
    updates: Partial<NonNullable<NonNullable<ProfileConfig["widgets"]>["quote"]>>
  ) => {
    onPatch((p) => ({
      ...p,
      widgets: { ...p.widgets, quote: { ...p.widgets.quote, ...updates } },
    }));
  };

  const patchCountdown = (
    updates: Partial<NonNullable<NonNullable<ProfileConfig["widgets"]>["countdown"]>>
  ) => {
    onPatch((p) => ({
      ...p,
      widgets: { ...p.widgets, countdown: { ...p.widgets.countdown, ...updates } },
    }));
  };

  const isEnabled = (id: WidgetId): boolean => {
    switch (id) {
      case "discord_presence":
        return Boolean(config.discord.enabled);
      case "discord_server":
        return Boolean(w.discordServerEnabled);
      case "clock":
        return Boolean(config.profile.showClock);
      case "quote":
        return Boolean(w.quote?.enabled);
      case "countdown":
        return Boolean(w.countdown?.enabled);
      case "spotify":
        return Boolean(config.discord.showSpotify);
      case "visualizer":
        return Boolean(w.visualizer?.enabled);
      case "milestone":
        return Boolean(w.milestone?.enabled);
      default:
        return Boolean(w.platformCards?.[id as PlatformCardKey]?.enabled);
    }
  };

  const toggleWidget = (id: WidgetId, next: boolean) => {
    const item = WIDGET_CATALOG.find((c) => c.id === id);
    if (item?.premium && !hasPremium && next) return;
    const nextOrder = (cur?: string[]) => {
      const list = Array.isArray(cur) ? cur.filter((x) => x !== id) : [];
      return next ? [...list, id] : list;
    };
    const keysToUnhide = next
      ? [
          `widget:${id}`,
          ...(id === "minecraft" ? ["widget:mc_character"] : []),
          ...(id === "roblox" ? ["widget:roblox_character"] : []),
        ]
      : [];
    const withUnhide = (p: ProfileConfig): ProfileConfig["customCanvas"] =>
      keysToUnhide.length > 0
        ? clearPresetHiddenForWidgets(p, keysToUnhide)
        : p.customCanvas;

    switch (id) {
      case "discord_presence":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          discord: { ...p.discord, enabled: next },
          widgets: { ...p.widgets, order: nextOrder(p.widgets?.order) },
        }));
        break;
      case "discord_server":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          widgets: {
            ...p.widgets,
            discordServerEnabled: next,
            order: nextOrder(p.widgets?.order),
          },
        }));
        break;
      case "clock":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          profile: { ...p.profile, showClock: next },
          widgets: { ...p.widgets, order: nextOrder(p.widgets?.order) },
        }));
        break;
      case "quote":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          widgets: {
            ...p.widgets,
            order: nextOrder(p.widgets?.order),
            quote: { ...p.widgets.quote, enabled: next },
          },
        }));
        break;
      case "countdown":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          widgets: {
            ...p.widgets,
            order: nextOrder(p.widgets?.order),
            countdown: { ...p.widgets.countdown, enabled: next },
          },
        }));
        break;
      case "spotify":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          discord: { ...p.discord, showSpotify: next },
          widgets: { ...p.widgets, order: nextOrder(p.widgets?.order) },
        }));
        break;
      case "visualizer":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          widgets: {
            ...p.widgets,
            order: nextOrder(p.widgets?.order),
            visualizer: {
              title: p.widgets?.visualizer?.title || "Now Vibing",
              color: p.widgets?.visualizer?.color || "#FFFFFF",
              barsStyle: p.widgets?.visualizer?.barsStyle || "bars",
              enabled: next,
            },
          },
        }));
        break;
      case "milestone":
        onPatch((p) => ({
          ...p,
          customCanvas: withUnhide(p),
          widgets: {
            ...p.widgets,
            order: nextOrder(p.widgets?.order),
            milestone: {
              label: p.widgets?.milestone?.label || "Goal Tracker",
              platform: p.widgets?.milestone?.platform || "views",
              handle: p.widgets?.milestone?.handle || "",
              autoSync: p.widgets?.milestone?.autoSync ?? true,
              currentCount: p.widgets?.milestone?.currentCount ?? 0,
              goalViews: p.widgets?.milestone?.goalViews || 1000,
              color: p.widgets?.milestone?.color || "#FFFFFF",
              cardStyle: p.widgets?.milestone?.cardStyle || "default",
              enabled: next,
            },
          },
        }));
        break;
      default:
        onPatch((p) => {
          const k = id as PlatformCardKey;
          const prevCard = p.widgets?.platformCards?.[k];
          return {
            ...p,
            customCanvas: withUnhide(p),
            widgets: {
              ...p.widgets,
              order: nextOrder(p.widgets?.order),
              platformCards: {
                ...(p.widgets?.platformCards ?? {}),
                [k]: {
                  handle: "",
                  displayName: "",
                  subtitle: "",
                  statsText: "",
                  buttonLabel: "View Profile",
                  url: "",
                  cardStyle: "default" as const,
                  showIdentity: true,
                  showStats: true,
                  showButton: true,
                  showBranding: true,
                  bgColor: "#0A0A0D",
                  accentColor: "#FFFFFF",
                  opacity: 0.78,
                  ...(prevCard ?? {}),
                  enabled: next,
                },
              },
            },
          };
        });
        break;
    }
  };

  const syncLiveStats = async (platform: string, handle: string, target: "milestone" | PlatformCardKey) => {
    if (!handle.trim()) return;
    setSyncingStat(true);
    setSyncMessage(null);
    try {
      const res = await fetch(
        `/api/public/social-stats?platform=${encodeURIComponent(platform)}&handle=${encodeURIComponent(handle.trim())}`
      );
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSyncMessage(data.error || "Could not sync live stats.");
        return;
      }
      if (target === "milestone") {
        if (typeof data.count === "number") {
          onPatch((p) => ({
            ...p,
            widgets: {
              ...p.widgets,
              milestone: {
                ...(p.widgets?.milestone ?? { enabled: true, label: "Goal Tracker", goalViews: 1000, color: "#FFFFFF" }),
                currentCount: data.count,
                label:
                  p.widgets?.milestone?.label && p.widgets.milestone.label !== "Goal Tracker"
                    ? p.widgets.milestone.label
                    : `${platform.charAt(0).toUpperCase() + platform.slice(1)} Goal`,
              },
            },
          }));
          setSyncMessage(`Synced live: ${data.count.toLocaleString()} ${data.countLabel || ""}`);
        } else {
          setSyncMessage("Connected profile URL — set current count manually if platform hides public counts.");
        }
      } else {
        const statsParts: string[] = [];
        if (typeof data.count === "number") {
          statsParts.push(`${data.count.toLocaleString()} ${data.countLabel || "followers"}`);
        }
        if (typeof data.secondaryCount === "number") {
          statsParts.push(`${data.secondaryCount.toLocaleString()} ${data.secondaryLabel || ""}`);
        }
        patchPlatformCard(target, {
          displayName: data.displayName || handle.trim(),
          statsText: statsParts.join(" · ") || getPlatformCard(target).statsText,
          url: data.profileUrl || getPlatformCard(target).url,
          ...(typeof data.avatar === "string" && data.avatar ? { avatarUrl: data.avatar } : {}),
        });
        setSyncMessage(
          statsParts.length > 0
            ? `Synced: ${statsParts.join(" · ")}`
            : "Profile link verified."
        );
      }
    } catch {
      setSyncMessage("Network error while syncing.");
    } finally {
      setSyncingStat(false);
    }
  };

  const lastAutoSyncRef = React.useRef<string>("");
  const activePlatformKey = WIDGET_CATALOG.find((i) => i.id === editingWidget)?.platformKey;
  const activePlatformHandle = activePlatformKey
    ? (w.platformCards?.[activePlatformKey]?.handle ?? "").trim()
    : "";
  const activePlatformAutoSync = activePlatformKey
    ? w.platformCards?.[activePlatformKey]?.autoSyncStats !== false
    : false;
  const activeMilestonePlatform = w.milestone?.platform ?? "views";
  const activeMilestoneHandle = (w.milestone?.handle ?? "").trim();

  useEffect(() => {
    if (!editingWidget) return;
    if (editingWidget === "milestone") {
      if (!activeMilestonePlatform || activeMilestonePlatform === "views" || activeMilestoneHandle.length < 2) {
        return;
      }
      const key = `milestone:${activeMilestonePlatform}:${activeMilestoneHandle.toLowerCase()}`;
      if (lastAutoSyncRef.current === key) return;
      const timer = setTimeout(() => {
        lastAutoSyncRef.current = key;
        void syncLiveStats(activeMilestonePlatform, activeMilestoneHandle, "milestone");
      }, 650);
      return () => clearTimeout(timer);
    }
    if (activePlatformKey && activePlatformHandle.length >= 2 && activePlatformAutoSync) {
      const key = `${activePlatformKey}:${activePlatformHandle.toLowerCase()}`;
      if (lastAutoSyncRef.current === key) return;
      const timer = setTimeout(() => {
        lastAutoSyncRef.current = key;
        void syncLiveStats(activePlatformKey, activePlatformHandle, activePlatformKey);
      }, 650);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editingWidget, activePlatformKey, activePlatformHandle, activePlatformAutoSync, activeMilestonePlatform, activeMilestoneHandle]);

  const counts = {
    all: WIDGET_CATALOG.length,
    social: WIDGET_CATALOG.filter((i) => i.category === "social").length,
    gaming: WIDGET_CATALOG.filter((i) => i.category === "gaming").length,
    music: WIDGET_CATALOG.filter((i) => i.category === "music").length,
    utility: WIDGET_CATALOG.filter((i) => i.category === "utility").length,
  };

  const filteredCatalog = (
    category === "all" ? WIDGET_CATALOG : WIDGET_CATALOG.filter((i) => i.category === category)
  )
    .slice()
    .sort((a, b) => Number(Boolean(a.premium)) - Number(Boolean(b.premium)));

  const selectedMeta = WIDGET_CATALOG.find((i) => i.id === selected) ?? WIDGET_CATALOG[0];

  const renderWidgetIcon = (item: WidgetCatalogItem) => {
    if (item.socialIcon) {
      return <SocialPlatformIcon platform={item.socialIcon} colored className="w-5 h-5" />;
    }
    switch (item.id) {
      case "milestone":
        return <Target className="w-5 h-5 text-rose-400" />;
      case "valorant":
        return (
          <svg viewBox="0 0 24 24" className="w-5 h-5" fill="#FF4655" aria-hidden="true">
            <path d="M23.792 2.152a.252.252 0 0 0-.098.083c-3.384 4.23-6.769 8.46-10.15 12.69-.107.093-.025.288.119.265 2.439.003 4.877 0 7.316.001a.66.66 0 0 0 .552-.25c.774-.967 1.55-1.934 2.324-2.903a.72.72 0 0 0 .144-.49c-.002-3.077 0-6.153-.003-9.23.016-.11-.1-.206-.204-.166zM.077 2.166c-.082.04-.08.144-.077.221v9.158c.002.18.06.357.175.497 2.573 3.214 5.144 6.43 7.717 9.644a.65.65 0 0 0 .513.246h7.326c.148.015.22-.182.104-.274-5.197-6.495-10.394-12.99-15.59-19.485a.18.18 0 0 0-.168-.007z" />
          </svg>
        );
      case "visualizer":
        return <Activity className="w-5 h-5 text-sky-400" />;
      case "clock":
        return <Clock className="w-5 h-5 text-amber-400" />;
      case "quote":
        return <MessageSquareQuote className="w-5 h-5 text-violet-400" />;
      case "countdown":
        return <Timer className="w-5 h-5 text-emerald-400" />;
      default:
        return <Sparkles className="w-5 h-5 text-white" />;
    }
  };

  const openWidgetEditor = (id: WidgetId) => {
    if (!isEnabled(id)) {
      toggleWidget(id, true);
    }
    setSelected(id);
    setEditingWidget(id);
    setSyncMessage(null);
    setPickerOpen(false);
    setDiscordMenuOpen(false);
  };

  const enabledWidgets = WIDGET_CATALOG.filter((item) => isEnabled(item.id));
  const modalCatalog = filteredCatalog.filter((item) => {
    const q = pickerQuery.trim().toLowerCase();
    if (!q) return true;
    return item.title.toLowerCase().includes(q) || item.desc.toLowerCase().includes(q);
  });

  return (
    <div className="mx-auto flex min-h-full w-full max-w-6xl flex-col gap-6">
      {!editingWidget ? (
        <>
          <div>
            <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
              Widgets
            </h1>
          </div>

          {/* Section Bar: only when widgets exist (avoids duplicate CTA in empty state) */}
          {enabledWidgets.length > 0 && (
            <div className="flex items-center gap-4">
              <span className="text-xs font-medium text-zinc-500 whitespace-nowrap tabular-nums">
                Widgets ({enabledWidgets.length}/{WIDGET_CATALOG.length})
              </span>
              <div className="h-px flex-1 bg-white/[0.08]" />
              <button
                type="button"
                onClick={() => {
                  setPickerQuery("");
                  setCategory("all");
                  setPickerOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Widget</span>
              </button>
            </div>
          )}

          {/* Empty State or Active Widgets List */}
          {enabledWidgets.length === 0 ? (
            <div className="min-h-[calc(100vh-240px)] flex items-center justify-center">
              <section className="ios-card dl-music-card relative overflow-hidden w-full max-w-4xl p-8 sm:p-10 flex items-center justify-between gap-6">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{
                    background:
                      "radial-gradient(circle at 86% 50%, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 34%, transparent 68%)",
                  }}
                />
                <div className="relative z-10 space-y-4 max-w-md">
                  <div className="space-y-1.5">
                    <h2 className="text-lg font-medium text-white">No widgets yet</h2>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      Add live Discord status, server invites, a clock, quotes, countdowns, or gaming cards directly to your profile.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPickerQuery("");
                      setCategory("all");
                      setPickerOpen(true);
                    }}
                    className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add your first widget</span>
                  </button>
                </div>

                <div
                  aria-hidden="true"
                  className="relative z-10 hidden sm:flex items-center justify-center w-72 h-44 select-none pointer-events-none shrink-0"
                  style={{
                    maskImage:
                      "linear-gradient(125deg, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0.18) 100%)",
                    WebkitMaskImage:
                      "linear-gradient(125deg, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0.18) 100%)",
                  }}
                >
                  <span
                    className="dl-empty-float absolute left-4 top-4"
                    style={
                      {
                        "--dl-rot": "-12deg",
                        "--dl-float-dur": "7.5s",
                        "--dl-float-delay": "-1.8s",
                      } as React.CSSProperties
                    }
                  >
                    <SocialPlatformIcon
                      platform="twitch"
                      colored={false}
                      className="w-18 h-18 text-white/[0.11]"
                    />
                  </span>
                  <span
                    className="dl-empty-float relative z-10"
                    style={
                      {
                        "--dl-rot": "6deg",
                        "--dl-float-dur": "6.5s",
                        "--dl-float-delay": "0s",
                      } as React.CSSProperties
                    }
                  >
                    <SocialPlatformIcon
                      platform="discord"
                      colored={false}
                      className="w-26 h-26 text-white/[0.2]"
                    />
                  </span>
                  <span
                    className="dl-empty-float absolute right-4 bottom-3"
                    style={
                      {
                        "--dl-rot": "12deg",
                        "--dl-float-dur": "8.2s",
                        "--dl-float-delay": "-3.4s",
                      } as React.CSSProperties
                    }
                  >
                    <SocialPlatformIcon
                      platform="github"
                      colored={false}
                      className="w-18 h-18 text-white/[0.13]"
                    />
                  </span>
                </div>
              </section>
            </div>
          ) : (
            <div className="space-y-2.5">
              {enabledWidgets.map((item) => {
                const locked = Boolean(item.premium && !hasPremium);
                return (
                  <div
                    key={item.id}
                    className="dl-studio-card overflow-hidden px-4 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="shrink-0">{renderWidgetIcon(item)}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{item.title}</div>
                        <div className="text-[11.5px] text-zinc-500 truncate">{item.desc}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!locked && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelected(item.id);
                            setEditingWidget(item.id);
                            setSyncMessage(null);
                          }}
                          className="dl-studio-subcard px-3 py-1.5 rounded-xl text-xs font-medium text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white transition cursor-pointer"
                        >
                          Configure
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleWidget(item.id, false)}
                        className="dl-studio-subcard p-2 rounded-xl text-zinc-400 hover:text-white hover:border-white/25 transition cursor-pointer"
                        title="Remove widget"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Add Widget Modal (Image 3 style in DEATHLOG obsidian glass) */}
          {pickerOpen && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
              onClick={() => setPickerOpen(false)}
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="ios-card w-full max-w-lg rounded-3xl overflow-hidden flex flex-col max-h-[82vh] shadow-2xl"
              >
                <div className="p-5 pb-4 border-b border-white/[0.08] space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-brand text-lg font-bold text-white">Add widget</h2>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Choose a platform or widget to add to your profile.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPickerOpen(false)}
                      className="dl-studio-subcard p-1.5 rounded-xl text-zinc-400 hover:text-white transition cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      value={pickerQuery}
                      onChange={(e) => setPickerQuery(e.target.value)}
                      placeholder="Search platforms or widgets..."
                      className="dl-input !pl-9 text-xs"
                      autoFocus
                    />
                  </div>

                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                    {(
                      [
                        ["all", "All"],
                        ["social", "Social"],
                        ["gaming", "Gaming"],
                        ["music", "Music"],
                        ["utility", "Utility"],
                      ] as const
                    ).map(([catId, label]) => {
                      const active = category === catId;
                      return (
                        <button
                          key={catId}
                          type="button"
                          onClick={() => setCategory(catId)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs whitespace-nowrap transition cursor-pointer ${
                            active
                              ? "bg-white text-black font-semibold shadow-sm"
                              : "dl-studio-subcard text-zinc-300 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                          }`}
                        >
                          <span>{label}</span>
                          <span className={`font-mono text-[10px] ${active ? "text-black/60" : "text-zinc-500"}`}>
                            {counts[catId]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-3 overflow-y-auto space-y-1.5 no-scrollbar">
                  {(() => {
                    const hasDiscordGroup = modalCatalog.some(
                      (i) => i.id === "discord_presence" || i.id === "discord_server"
                    );
                    const renderedDiscordGroup = { done: false };

                    return modalCatalog.map((item) => {
                      if (
                        hasDiscordGroup &&
                        (item.id === "discord_presence" || item.id === "discord_server")
                      ) {
                        if (renderedDiscordGroup.done) return null;
                        renderedDiscordGroup.done = true;
                        const discordItems = modalCatalog.filter(
                          (i) => i.id === "discord_server" || i.id === "discord_presence"
                        );
                        return (
                          <div key="discord-group" className="space-y-1.5">
                            <div
                              onClick={() => setDiscordMenuOpen((v) => !v)}
                              className={`dl-studio-subcard rounded-2xl px-3.5 py-3 flex items-center justify-between gap-3 hover:border-white/25 hover:bg-white/[0.08] transition cursor-pointer ${
                                discordMenuOpen ? "!border-white/30 bg-white/[0.07]" : ""
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <SocialPlatformIcon platform="discord" colored className="w-5 h-5 shrink-0" />
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-white">Discord</div>
                                  <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                                    Integrate Discord widgets to showcase your server or online presence.
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="w-5 h-5 rounded-full bg-white/[0.08] border border-white/[0.1] font-mono text-[10px] text-zinc-300 flex items-center justify-center">
                                  {discordItems.length}
                                </span>
                                <ChevronDown
                                  className={`w-4 h-4 text-zinc-400 transition-transform duration-200 ${
                                    discordMenuOpen ? "rotate-180 text-white" : ""
                                  }`}
                                />
                              </div>
                            </div>

                            {discordMenuOpen && (
                              <div className="ml-6 ios-card rounded-2xl p-1.5 space-y-1">
                                {discordItems.map((sub) => {
                                  const subOn = isEnabled(sub.id);
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      onClick={() => openWidgetEditor(sub.id)}
                                      className="w-full px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 text-xs font-semibold text-zinc-200 hover:bg-white/[0.08] hover:text-white transition cursor-pointer"
                                    >
                                      <span>{sub.title}</span>
                                      {subOn && (
                                        <span className="px-1.5 py-0.5 rounded-md bg-white text-black font-mono text-[9.5px] font-semibold">
                                          Active
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

                      const locked = Boolean(item.premium && !hasPremium);
                      const on = isEnabled(item.id);
                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            if (locked) return;
                            openWidgetEditor(item.id);
                          }}
                          className={`relative rounded-2xl px-3.5 py-3 transition overflow-hidden ${
                            locked
                              ? "dl-studio-subcard cursor-default"
                              : "dl-studio-subcard hover:border-white/25 hover:bg-white/[0.08] cursor-pointer"
                          }`}
                        >
                          <div
                            className={`flex items-center justify-between gap-3 ${
                              locked ? "opacity-30 pointer-events-none select-none" : ""
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="shrink-0">{renderWidgetIcon(item)}</span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-semibold text-white truncate">
                                    {item.title}
                                  </span>
                                  {on && (
                                    <span className="px-1.5 py-0.5 rounded-md bg-white text-black font-mono text-[9.5px] font-semibold">
                                      Active
                                    </span>
                                  )}
                                </div>
                                <p className="text-[11px] text-zinc-500 truncate mt-0.5">{item.desc}</p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-zinc-500 shrink-0" />
                          </div>

                          {locked && (
                            <div
                              onClick={(e) => e.stopPropagation()}
                              className="absolute inset-0 z-10 flex items-center justify-center gap-2 bg-black/30 backdrop-blur-[1.5px] px-3 cursor-default"
                            >
                              <Lock className="w-3.5 h-3.5 text-white/90" />
                              <Link
                                href="/upgrades#compare-plans"
                                onClick={(e) => e.stopPropagation()}
                                className="text-[11px] font-semibold text-white hover:underline underline-offset-4"
                              >
                                Get Premium
                              </Link>
                            </div>
                          )}
                        </div>
                      );
                    });
                  })()}
                  {modalCatalog.length === 0 && (
                    <div className="py-8 text-center text-xs text-zinc-500">
                      No widgets match &ldquo;{pickerQuery}&rdquo;.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Detail Configurator View (2-column split + sticky Live Preview, auto-enabled on open) */
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setEditingWidget(null)}
              className="dl-studio-subcard inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to widgets</span>
            </button>

            {isEnabled(selectedMeta.id) && (
              <button
                type="button"
                onClick={() => {
                  toggleWidget(selectedMeta.id, false);
                  setEditingWidget(null);
                }}
                className="dl-studio-subcard inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-300 hover:border-red-400/25 hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove widget</span>
              </button>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="shrink-0">
                {renderWidgetIcon(selectedMeta)}
              </span>
              <div className="min-w-0">
                <h2 className="font-brand text-2xl sm:text-3xl font-semibold tracking-tight text-white leading-tight">
                  {selectedMeta.title}
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">{selectedMeta.desc}</p>
              </div>
            </div>

            {/* Discord Sub-Switcher (Server | Presence) */}
            {(selectedMeta.id === "discord_server" || selectedMeta.id === "discord_presence") && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1 mt-1">
                {(
                  [
                    { id: "discord_server", label: "Server" },
                    { id: "discord_presence", label: "Presence" },
                  ] as const
                ).map((sub) => {
                  const active = selectedMeta.id === sub.id;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => openWidgetEditor(sub.id)}
                      className={`px-3.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                        active
                          ? "bg-white text-black font-semibold"
                          : "text-zinc-400 font-medium hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      {sub.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left Column: Configurator + Placement + Container Style */}
            <div className="xl:col-span-7 space-y-5">
              <div className="ios-card dl-music-card p-5 space-y-5">
                <PremiumLockOverlay
                  locked={Boolean(selectedMeta.premium && !hasPremium)}
                  className="rounded-2xl"
                >
                  <div className="space-y-5">

        {/* === PLATFORM CARDS (GitHub, YouTube, Twitch, Steam, Roblox, Valorant, Minecraft, Last.fm) === */}
        {selectedMeta.platformKey && (() => {
          const pKey = selectedMeta.platformKey;
          const card = getPlatformCard(pKey);
          const cardActionMode = card.actionDisplay ?? "icon";
          const buttonLook = resolvePlatformCardButton(card);
          const buttonBorderOn = card.buttonBorder ?? buttonLook.surface === "card";
          const setButtonBorder = (on: boolean) =>
            patchPlatformCard(
              pKey,
              on && (card.buttonBorderWidth ?? 1) <= 0
                ? { buttonBorder: true, buttonBorderWidth: 1 }
                : { buttonBorder: on }
            );
          const previewName = card.displayName || card.handle || `@${profileSlug}`;
          const previewStats = card.statsText || "1.4K followers · 24 items";
          return (
            <div className="space-y-5">
              {/* Handle + Sync Live */}
              {pKey === "minecraft" ? (
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Minecraft username
                  </label>
                  <input
                    className="dl-input text-xs"
                    placeholder="e.g. Notch"
                    value={card.handle}
                    onChange={(e) =>
                      patchPlatformCard(pKey, {
                        handle: e.target.value,
                        displayName: "",
                        subtitle: "",
                        statsText: "",
                        url: "",
                      })
                    }
                  />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Username / Handle
                      </label>
                      <input
                        className="dl-input text-xs"
                        placeholder={`Enter ${selectedMeta.title} handle`}
                        value={card.handle}
                        onChange={(e) => patchPlatformCard(pKey, { handle: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] text-zinc-400 mb-1">
                        Display Name (optional)
                      </label>
                      <input
                        className="dl-input text-xs"
                        placeholder="Custom label"
                        value={card.displayName}
                        onChange={(e) => patchPlatformCard(pKey, { displayName: e.target.value })}
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        disabled={syncingStat || !card.handle.trim()}
                        onClick={() => void syncLiveStats(pKey, card.handle, pKey)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition disabled:opacity-40 cursor-pointer"
                      >
                        {syncingStat ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5" />
                        )}
                        <span>Sync Live</span>
                      </button>
                    </div>
                  </div>
                  {syncMessage && (
                    <div className="text-[11px] font-mono text-zinc-300 bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2">
                      {syncMessage}
                    </div>
                  )}
                </>
              )}

              {/* WIDGET STYLE PICKER (Default / Minimal / Anchor — Photo 2 monochrome) */}
              <div className="space-y-2">
                <div className="text-[11px] leading-4 text-zinc-400">
                  Widget style
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      ["default", "Default", "Balanced layout with stats & button"],
                      ["minimal", "Minimal", "Stripped-back compact identity row"],
                      ["anchor", "Anchor", "Bold anchored handle below title"],
                    ] as const
                  ).map(([st, title, desc]) => {
                    const active = card.cardStyle === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => patchPlatformCard(pKey, { cardStyle: st })}
                        className={`text-left rounded-xl p-3 transition cursor-pointer ${
                          active
                            ? "dl-studio-subcard !border-white/50 bg-white/[0.06] text-white"
                            : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.05] hover:text-white"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-medium leading-4 text-white">{title}</span>
                          {active && (
                            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-white text-black">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] leading-4 text-zinc-400">{desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {(pKey === "minecraft" || pKey === "roblox") && (
                <div className="dl-studio-subcard rounded-xl p-3.5">
                  <label className="block text-xs font-medium text-zinc-200 mb-2">Profile icon</label>
                  <StudioSelect
                    value={card.avatarIconStyle ?? "face"}
                    onChange={(value) => patchPlatformCard(pKey, {
                      avatarIconStyle: value as NonNullable<PlatformCardConfig["avatarIconStyle"]>,
                    })}
                    options={pKey === "minecraft"
                      ? [
                          { value: "face", label: "Face" },
                          { value: "head", label: "3D head" },
                          { value: "body", label: "3D body" },
                          { value: "logo", label: "NameMC logo" },
                        ]
                      : [
                          { value: "face", label: "Avatar headshot" },
                          { value: "logo", label: "Roblox logo" },
                        ]}
                  />
                </div>
              )}

              {pKey === "roblox" && (
                <div className="dl-studio-subcard rounded-xl p-3.5">
                  <div className="text-xs font-medium text-zinc-200">Roblox avatar</div>
                  <div className="mt-3">
                    <RobloxCardControls
                      card={card}
                      onChange={(updates) => patchPlatformCard("roblox", updates)}
                    />
                  </div>
                </div>
              )}

              {pKey === "roblox" && (
                <label className="dl-studio-subcard flex items-center justify-between gap-3 rounded-xl p-3.5 text-xs text-zinc-200 cursor-pointer">
                  <span>Show available Roblox profile details</span>
                  <StudioCheckbox
                    checked={card.showRobloxDetails !== false}
                    onChange={(checked) => patchPlatformCard(pKey, { showRobloxDetails: checked })}
                  />
                </label>
              )}

              {/* NameMC & Roblox 3D Character placement controls */}
              {(pKey === "minecraft" || pKey === "roblox") && (
                <div className="dl-studio-subcard rounded-xl p-3.5 space-y-3">
                  <div
                    onClick={() =>
                      patchPlatformCard(pKey, { showCharacter: !(card.showCharacter ?? true) })
                    }
                    className="flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-medium text-white">
                        {pKey === "roblox" ? "Roblox character" : "3D Minecraft character"}
                      </div>
                      <div className="text-[11px] text-zinc-500">
                        {pKey === "roblox"
                          ? "Display your Roblox avatar beside the main profile card"
                          : "Stand your 3D character beside the main profile card"}
                      </div>
                    </div>
                    <StudioCheckbox
                      checked={card.showCharacter ?? true}
                      onChange={(checked) => patchPlatformCard(pKey, { showCharacter: checked })}
                    />
                  </div>

                  {(card.showCharacter ?? true) && (
                    <div className="space-y-3 pt-2 border-t border-white/[0.06]">
                      <div className="space-y-1.5">
                        <span className="block text-[11px] text-zinc-400">Character side</span>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(
                            [
                              { id: "left", label: "Left of card" },
                              { id: "right", label: "Right of card" },
                            ] as const
                          ).map((side) => {
                            const active =
                              (card.characterSide ?? (pKey === "roblox" ? "left" : "right")) ===
                              side.id;
                            return (
                              <button
                                key={side.id}
                                type="button"
                                onClick={() => patchPlatformCard(pKey, { characterSide: side.id })}
                                className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                  active
                                    ? "bg-white text-black"
                                    : "bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white"
                                }`}
                              >
                                {side.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <label className="block space-y-1.5">
                        <div className="flex items-center justify-between text-[11px] text-zinc-400">
                          <span>Character size</span>
                          <span className="font-mono text-zinc-300">
                            {Math.round(card.characterSize ?? 200)}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={80}
                          max={420}
                          step={4}
                          value={Math.round(card.characterSize ?? 200)}
                          onChange={(e) =>
                            patchPlatformCard(pKey, {
                              characterSize: Number(e.target.value),
                            })
                          }
                          className="w-full accent-white cursor-pointer"
                        />
                      </label>

                      {pKey !== "roblox" && (
                        <>
                          <div className="space-y-1.5">
                            <span className="block text-[11px] text-zinc-400">Look direction</span>
                            <div className="grid grid-cols-4 gap-1.5">
                              {(
                                [
                                  { deg: -32, label: "Left" },
                                  { deg: 0, label: "Front" },
                                  { deg: 32, label: "Right" },
                                  { deg: 180, label: "Back" },
                                ] as const
                              ).map((dir) => {
                                const active =
                                  Math.abs((card.characterYaw ?? -22) - dir.deg) <= 10;
                                return (
                                  <button
                                    key={dir.label}
                                    type="button"
                                    onClick={() => patchPlatformCard(pKey, { characterYaw: dir.deg })}
                                    className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                      active
                                        ? "bg-white text-black"
                                        : "bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white"
                                    }`}
                                  >
                                    {dir.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          <div
                            onClick={() =>
                              patchPlatformCard(pKey, {
                                characterInteractive3D: !(card.characterInteractive3D ?? true),
                              })
                            }
                            className="flex items-center justify-between gap-3 cursor-pointer pt-1"
                          >
                            <div>
                              <div className="text-xs font-medium text-white">Interactive 3D</div>
                              <div className="text-[11px] text-zinc-500">
                                Let visitors drag and rotate your 3D character
                              </div>
                            </div>
                            <StudioCheckbox
                              checked={card.characterInteractive3D ?? true}
                              onChange={(checked) =>
                                patchPlatformCard(pKey, { characterInteractive3D: checked })
                              }
                            />
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* COLLAPSIBLE ELEMENTS (Identity, Stats, Button, Branding) */}
              <div className="dl-studio-subcard rounded-xl divide-y divide-white/[0.07] overflow-hidden">
                {[
                  {
                    id: "identity",
                    title: "Identity",
                    badge: card.showName !== false ? "Visible" : "Hidden",
                    content: (
                      <div className="space-y-2.5">
                        <PanelToggleRow
                          label="Avatar / platform icon"
                          checked={card.showAvatar !== false}
                          onChange={(checked) => patchPlatformCard(pKey, { showAvatar: checked })}
                        />
                        <PanelToggleRow
                          label="Display name"
                          checked={card.showName !== false}
                          onChange={(checked) => patchPlatformCard(pKey, { showName: checked })}
                        />
                        {pKey !== "minecraft" && (
                          <>
                            <PanelToggleRow
                              label="Subtitle"
                              checked={card.showSubtitle !== false}
                              onChange={(checked) => patchPlatformCard(pKey, { showSubtitle: checked })}
                            />
                            <PanelToggleRow
                              label="Show @handle / identity line"
                              checked={card.showIdentity}
                              onChange={(checked) => patchPlatformCard(pKey, { showIdentity: checked })}
                            />
                          </>
                        )}
                      </div>
                    ),
                  },
                  ...(pKey !== "minecraft"
                    ? [
                        {
                          id: "stats",
                          title: "Stats",
                          badge: card.showStats
                            ? ["youtube", "twitch", "github", "roblox"].includes(pKey) &&
                              card.autoSyncStats !== false
                              ? "Auto"
                              : card.statsText || "Manual"
                            : "Hidden",
                          content: (
                            <div className="space-y-2.5">
                              <div
                                onClick={() =>
                                  patchPlatformCard(pKey, { showStats: !card.showStats })
                                }
                                className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer"
                              >
                                <span>Show stats line</span>
                                <StudioCheckbox
                                  checked={card.showStats}
                                  onChange={(checked) =>
                                    patchPlatformCard(pKey, { showStats: checked })
                                  }
                                />
                              </div>
                              {["youtube", "twitch", "github", "roblox"].includes(pKey) && (
                                <label className="flex items-center justify-between gap-3 text-xs text-zinc-300 cursor-pointer">
                                  <span>Update follower count automatically</span>
                                  <StudioCheckbox
                                    checked={card.autoSyncStats !== false}
                                    onChange={(checked) =>
                                      patchPlatformCard(pKey, { autoSyncStats: checked })
                                    }
                                  />
                                </label>
                              )}
                              {(!["youtube", "twitch", "github", "roblox"].includes(pKey) ||
                                card.autoSyncStats === false) && (
                                <input
                                  className="dl-input text-xs"
                                  placeholder="Manual stats text"
                                  value={card.statsText}
                                  onChange={(e) =>
                                    patchPlatformCard(pKey, { statsText: e.target.value })
                                  }
                                />
                              )}
                              {!["steam", "valorant", "lastfm"].includes(pKey) && (
                                <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
                                  <PanelToggleRow
                                    label={pKey === "roblox" ? "Followers" : "Followers / subscribers"}
                                    checked={card.showFollowers !== false}
                                    onChange={(checked) =>
                                      patchPlatformCard(pKey, { showFollowers: checked })
                                    }
                                  />
                                  {["roblox", "github", "youtube"].includes(pKey) && (
                                    <PanelToggleRow
                                      label={platformSecondaryLabel(pKey)}
                                      checked={card.showFriends !== false}
                                      onChange={(checked) =>
                                        patchPlatformCard(pKey, { showFriends: checked })
                                      }
                                    />
                                  )}
                                  {(pKey === "roblox" || pKey === "youtube") && (
                                    <>
                                      <PanelToggleRow
                                        label="Joined / creation date"
                                        checked={card.showJoined !== false}
                                        onChange={(checked) =>
                                          patchPlatformCard(pKey, { showJoined: checked })
                                        }
                                      />
                                      <PanelToggleRow
                                        label="Description / bio"
                                        checked={card.showDescription !== false}
                                        onChange={(checked) =>
                                          patchPlatformCard(pKey, { showDescription: checked })
                                        }
                                      />
                                    </>
                                  )}
                                  {pKey === "roblox" && (
                                    <>
                                      <PanelToggleRow
                                        label="Following count"
                                        checked={card.showFollowing !== false}
                                        onChange={(checked) =>
                                          patchPlatformCard(pKey, { showFollowing: checked })
                                        }
                                      />
                                      <PanelToggleRow
                                        label="Verified badge"
                                        checked={card.showVerified !== false}
                                        onChange={(checked) =>
                                          patchPlatformCard(pKey, { showVerified: checked })
                                        }
                                      />
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                          ),
                        },
                      ]
                    : []),
                  {
                    id: "button",
                    title: "Button & Link",
                    badge:
                      cardActionMode === "icon"
                        ? "Arrow icon"
                        : card.showButton
                          ? card.buttonLabel || "View Profile"
                          : "Hidden",
                    content: (
                      <div className="space-y-2.5">
                        {cardActionMode === "button" ? (
                          <div
                            onClick={() => patchPlatformCard(pKey, { showButton: !card.showButton })}
                            className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer"
                          >
                            <span>Show text button</span>
                            <StudioCheckbox
                              checked={card.showButton}
                              onChange={(checked) => patchPlatformCard(pKey, { showButton: checked })}
                            />
                          </div>
                        ) : (
                          <p className="text-[11px] text-zinc-400">
                            Arrow icon is always shown on the card.
                          </p>
                        )}
                        <div className="grid grid-cols-2 gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-1">
                          {(
                            [
                              { id: "icon", label: "Arrow icon" },
                              { id: "button", label: "Text button" },
                            ] as const
                          ).map((opt) => {
                            const active = cardActionMode === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => patchPlatformCard(pKey, { actionDisplay: opt.id })}
                                className={`py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                  active
                                    ? "bg-white text-black"
                                    : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                        {pKey !== "minecraft" ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input
                              className="dl-input text-xs"
                              placeholder="Button text"
                              value={card.buttonLabel}
                              onChange={(e) => patchPlatformCard(pKey, { buttonLabel: e.target.value })}
                            />
                            <input
                              className="dl-input font-mono text-xs"
                              placeholder="https://..."
                              value={card.url}
                              onChange={(e) => patchPlatformCard(pKey, { url: e.target.value })}
                            />
                          </div>
                        ) : cardActionMode === "button" ? (
                          <input
                            className="dl-input text-xs"
                            placeholder="Button text"
                            value={card.buttonLabel}
                            onChange={(e) => patchPlatformCard(pKey, { buttonLabel: e.target.value })}
                          />
                        ) : null}
                        {cardActionMode === "button" && card.showButton && (
                          <div className="border-t border-white/[0.06] pt-3 space-y-3">
                            <div
                              role="group"
                              aria-label="Button surface"
                              className="grid grid-cols-2 gap-2 rounded-lg border border-white/[0.06] bg-white/[0.02] p-1"
                            >
                              {(
                                [
                                  { id: "solid", label: "Solid" },
                                  { id: "card", label: "Card surface" },
                                ] as const
                              ).map((opt) => {
                                const active = buttonLook.surface === opt.id;
                                return (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      patchPlatformCard(pKey, { buttonSurface: opt.id })
                                    }
                                    className={`py-1.5 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                                      active
                                        ? "bg-white text-black"
                                        : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                            <p className="text-[11px] leading-4 text-zinc-500">
                              Solid fills with the accent color. Card surface is a frosted,
                              translucent chip.
                            </p>
                            <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                              <StudioColorPicker
                                value={buttonLook.color}
                                onChange={(hex) => patchPlatformCard(pKey, { buttonColor: hex })}
                                compact
                                title="Button color"
                              />
                              <span>Button color</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2.5">
                              <label className="text-[11px] text-zinc-400 flex flex-col gap-1">
                                <span>Opacity {Math.round(buttonLook.opacity * 100)}%</span>
                                <input
                                  type="range"
                                  min={0}
                                  max={100}
                                  value={Math.round(buttonLook.opacity * 100)}
                                  aria-label="Button opacity"
                                  onChange={(e) =>
                                    patchPlatformCard(pKey, {
                                      buttonOpacity: Number(e.target.value) / 100,
                                    })
                                  }
                                  className="accent-white cursor-pointer"
                                />
                              </label>
                              <label className="text-[11px] text-zinc-400 flex flex-col gap-1">
                                <span>Blur {Math.round(buttonLook.blur)}px</span>
                                <input
                                  type="range"
                                  min={0}
                                  max={24}
                                  value={Math.min(24, Math.round(buttonLook.blur))}
                                  aria-label="Button blur"
                                  onChange={(e) =>
                                    patchPlatformCard(pKey, { buttonBlur: Number(e.target.value) })
                                  }
                                  className="accent-white cursor-pointer"
                                />
                              </label>
                            </div>
                            <div
                              onClick={() => setButtonBorder(!buttonBorderOn)}
                              className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer"
                            >
                              <span>Border</span>
                              <StudioCheckbox
                                checked={buttonBorderOn}
                                onChange={(checked) => setButtonBorder(checked)}
                              />
                            </div>
                            {buttonBorderOn && (
                              <>
                                <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                                  <StudioColorPicker
                                    value={buttonLook.borderColor}
                                    onChange={(hex) =>
                                      patchPlatformCard(pKey, { buttonBorderColor: hex })
                                    }
                                    compact
                                    title="Button border color"
                                  />
                                  <span>Border color</span>
                                </div>
                                <div className="grid grid-cols-2 gap-2.5">
                                  <label className="text-[11px] text-zinc-400 flex flex-col gap-1">
                                    <span>
                                      Border opacity {Math.round(buttonLook.borderOpacity * 100)}%
                                    </span>
                                    <input
                                      type="range"
                                      min={0}
                                      max={100}
                                      value={Math.round(buttonLook.borderOpacity * 100)}
                                      aria-label="Border opacity"
                                      onChange={(e) =>
                                        patchPlatformCard(pKey, {
                                          buttonBorderOpacity: Number(e.target.value) / 100,
                                        })
                                      }
                                      className="accent-white cursor-pointer"
                                    />
                                  </label>
                                  <label className="text-[11px] text-zinc-400 flex flex-col gap-1">
                                    <span>
                                      Border width {Math.max(0.5, buttonLook.borderWidth)}px
                                    </span>
                                    <input
                                      type="range"
                                      min={0.5}
                                      max={4}
                                      step={0.5}
                                      value={Math.max(0.5, buttonLook.borderWidth)}
                                      aria-label="Border width"
                                      onChange={(e) =>
                                        patchPlatformCard(pKey, {
                                          buttonBorderWidth: Number(e.target.value),
                                        })
                                      }
                                      className="accent-white cursor-pointer"
                                    />
                                  </label>
                                </div>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    ),
                  },
                  {
                    id: "branding",
                    title: "Colors & Branding",
                    badge: `${Math.round(card.opacity * 100)}%`,
                    content: (
                      <div className="space-y-3">
                        <div
                          onClick={() => patchPlatformCard(pKey, { showBranding: !card.showBranding })}
                          className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer"
                        >
                          <span>Show platform tag</span>
                          <StudioCheckbox
                            checked={card.showBranding}
                            onChange={(checked) => patchPlatformCard(pKey, { showBranding: checked })}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2.5 items-center">
                          <div className="text-[11px] text-zinc-400 flex items-center gap-2">
                            <StudioColorPicker
                              value={card.bgColor}
                              onChange={(hex) => patchPlatformCard(pKey, { bgColor: hex })}
                              compact
                              title="Card background color"
                            />
                            <span>BG</span>
                          </div>
                          <div className="text-[11px] text-zinc-400 flex items-center gap-2">
                            <StudioColorPicker
                              value={card.accentColor}
                              onChange={(hex) => patchPlatformCard(pKey, { accentColor: hex })}
                              compact
                              title="Card accent color"
                            />
                            <span>Accent</span>
                          </div>
                          <label className="text-[11px] text-zinc-400 flex flex-col gap-1">
                            <span>Opacity {Math.round(card.opacity * 100)}%</span>
                            <input
                              type="range"
                              min={25}
                              max={100}
                              value={Math.round(card.opacity * 100)}
                              onChange={(e) =>
                                patchPlatformCard(pKey, { opacity: Number(e.target.value) / 100 })
                              }
                              className="accent-white cursor-pointer"
                            />
                          </label>
                        </div>
                      </div>
                    ),
                  },
                ].map((sec) => {
                  const isOpen = openElem === sec.id;
                  return (
                    <div key={sec.id} className="bg-black/30">
                      <button
                        type="button"
                        onClick={() => setOpenElem(isOpen ? null : sec.id)}
                        className="w-full px-4 py-3 flex items-center justify-between text-xs text-white hover:bg-white/[0.03] transition cursor-pointer"
                      >
                        <span className="font-medium">{sec.title}</span>
                        <span className="flex items-center gap-2 text-[11px] text-zinc-400">
                          <span className="max-w-[160px] truncate">{sec.badge}</span>
                          {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                        </span>
                      </button>
                      {isOpen && <div className="px-4 pb-3.5 pt-1">{sec.content}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* === SOCIAL GOAL TRACKER (Connect any social platform & auto-sync!) === */}
        {selected === "milestone" && (() => {
          const ms = w.milestone ?? {
            enabled: false,
            label: "Goal Tracker",
            platform: "views" as const,
            handle: "",
            autoSync: true,
            currentCount: 0,
            goalViews: 1000,
            color: "#FFFFFF",
            cardStyle: "default" as const,
          };
          const platform = ms.platform ?? "views";
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Track Platform</label>
                  <StudioSelect
                    value={platform}
                    onChange={(val) =>
                      onPatch((p) => ({
                        ...p,
                        widgets: {
                          ...p.widgets,
                          milestone: {
                            ...ms,
                            platform: val as NonNullable<typeof ms.platform>,
                          },
                        },
                      }))
                    }
                    options={[
                      { value: "views", label: "Profile Views (Automatic)" },
                      { value: "youtube", label: "YouTube Subscribers (Live Sync)" },
                      { value: "tiktok", label: "TikTok Followers (Live Sync)" },
                      { value: "github", label: "GitHub Followers (Live Sync)" },
                      { value: "discord", label: "Discord Server Members (Live Sync)" },
                      { value: "instagram", label: "Instagram Followers" },
                      { value: "twitch", label: "Twitch Followers" },
                      { value: "x", label: "X / Twitter Followers" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Goal Label</label>
                  <input
                    className="dl-input text-xs"
                    value={ms.label}
                    placeholder="Road to 10K"
                    onChange={(e) =>
                      onPatch((p) => ({
                        ...p,
                        widgets: { ...p.widgets, milestone: { ...ms, label: e.target.value } },
                      }))
                    }
                  />
                </div>
              </div>

              {platform !== "views" && (
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                  <div className="sm:col-span-8">
                    <label className="block text-[11px] text-zinc-400 mb-1">
                      Social Handle / Invite Code
                    </label>
                    <input
                      className="dl-input text-xs font-mono"
                      placeholder={platform === "discord" ? "rJCVxDmkm" : "@username"}
                      value={ms.handle || ""}
                      onChange={(e) =>
                        onPatch((p) => ({
                          ...p,
                          widgets: { ...p.widgets, milestone: { ...ms, handle: e.target.value } },
                        }))
                      }
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <button
                      type="button"
                      disabled={syncingStat || !(ms.handle || "").trim()}
                      onClick={() => void syncLiveStats(platform, ms.handle || "", "milestone")}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition disabled:opacity-40 cursor-pointer"
                    >
                      {syncingStat ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                      <span>Sync Count</span>
                    </button>
                  </div>
                </div>
              )}

              {syncMessage && (
                <div className="text-[11px] font-mono text-zinc-300 bg-white/[0.04] border border-white/[0.08] rounded-lg px-3 py-2">
                  {syncMessage}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                {platform !== "views" && (
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Current Count</label>
                    <input
                      type="number"
                      min={0}
                      className="dl-input text-xs font-mono"
                      value={ms.currentCount ?? 0}
                      onChange={(e) =>
                        onPatch((p) => ({
                          ...p,
                          widgets: {
                            ...p.widgets,
                            milestone: { ...ms, currentCount: Math.max(0, Number(e.target.value) || 0) },
                          },
                        }))
                      }
                    />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Target Goal</label>
                  <input
                    type="number"
                    min={10}
                    className="dl-input text-xs font-mono"
                    value={ms.goalViews || 1000}
                    onChange={(e) =>
                      onPatch((p) => ({
                        ...p,
                        widgets: {
                          ...p.widgets,
                          milestone: { ...ms, goalViews: Math.max(10, Number(e.target.value) || 1000) },
                        },
                      }))
                    }
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Bar Accent</label>
                  <StudioColorPicker
                    value={ms.color || "#FFFFFF"}
                    onChange={(hex) =>
                      onPatch((p) => ({
                        ...p,
                        widgets: { ...p.widgets, milestone: { ...ms, color: hex } },
                      }))
                    }
                    fullWidth
                    title="Bar accent color"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1.5">Design</label>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
                    {(
                      [
                        { id: "default", label: "Default" },
                        { id: "minimal", label: "Minimal" },
                        { id: "anchor", label: "Slim bar" },
                      ] as const
                    ).map((opt) => {
                      const active = (ms.cardStyle ?? "default") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            onPatch((p) => ({
                              ...p,
                              widgets: { ...p.widgets, milestone: { ...ms, cardStyle: opt.id } },
                            }))
                          }
                          className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-white text-black"
                              : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] text-zinc-400">Visible data</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    {(
                      [
                        { key: "showLabel", label: "Label" },
                        { key: "showCounts", label: "Counts" },
                        { key: "showProgress", label: "Progress bar" },
                      ] as const
                    ).map((opt) => (
                      <PanelToggleRow
                        key={opt.key}
                        label={opt.label}
                        checked={ms[opt.key] !== false}
                        onChange={(checked) =>
                          onPatch((p) => ({
                            ...p,
                            widgets: {
                              ...p.widgets,
                              milestone: { ...ms, [opt.key]: checked },
                            },
                          }))
                        }
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Preview */}
              <MilestoneWidget
                label={ms.label || "Goal Tracker"}
                platform={ms.platform}
                current={ms.currentCount ?? 0}
                goal={ms.goalViews || 1000}
                color={ms.color || "#FFFFFF"}
                cardStyle={ms.cardStyle ?? "default"}
                showLabel={ms.showLabel !== false}
                showCounts={ms.showCounts !== false}
                showProgress={ms.showProgress !== false}
              />
            </div>
          );
        })()}

        {/* === DISCORD PRESENCE === */}
        {selected === "discord_presence" && (
          <div className="space-y-4">
            {!discordVerified && (
              <div className="dl-studio-subcard rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-zinc-300">
                  Connect Discord in Settings so the official DEATHLOG bot can sync your live presence.
                </span>
                <button
                  type="button"
                  onClick={onConnectDiscord}
                  className="px-3.5 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 shadow-sm transition cursor-pointer"
                >
                  Open Discord Settings
                </button>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  ["showCard", "Show Presence Card"],
                  ["showActivities", "Show Current Game / Activity"],
                  ["syncStatusDot", "Show Online / Idle / DND Dot"],
                  ["showAvatarDecoration", "Show Avatar Decoration"],
                ] as const
              ).map(([field, label]) => {
                const isChecked = Boolean(config.discord[field]);
                return (
                  <div
                    key={field}
                    onClick={() =>
                      onPatch((p) => ({
                        ...p,
                        discord: { ...p.discord, [field]: !isChecked },
                      }))
                    }
                    className="dl-studio-subcard rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs font-medium text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white transition cursor-pointer select-none"
                  >
                    <span>{label}</span>
                    <StudioCheckbox
                      checked={isChecked}
                      onChange={(checked) =>
                        onPatch((p) => ({
                          ...p,
                          discord: { ...p.discord, [field]: checked },
                        }))
                      }
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* === DISCORD SERVER === */}
        {selected === "discord_server" && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-8">
                  <input
                    className="dl-input font-mono text-xs"
                    placeholder="Enter your invite code (e.g., mQyggBKH5S)"
                    value={config.discord.serverInvite || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      onPatch((p) => ({
                        ...p,
                        discord: { ...p.discord, serverInvite: val },
                        widgets: {
                          ...p.widgets,
                          discordServerEnabled: val.trim().length > 0 ? true : p.widgets?.discordServerEnabled ?? false,
                        },
                      }));
                    }}
                  />
                </div>
                <div className="sm:col-span-4">
                  <input
                    className="dl-input text-xs"
                    placeholder="Button text (Join)"
                    value={w.discordServerButtonLabel || "Join"}
                    onChange={(e) =>
                      onPatch((p) => ({
                        ...p,
                        widgets: { ...p.widgets, discordServerButtonLabel: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
              <p className="text-xs text-zinc-500">
                Enter <span className="text-zinc-200 font-medium">Invite Code</span> or paste a link and we&apos;ll handle the rest.
              </p>
            </div>

            {/* Collapsible How-To Accordion */}
            <div className="dl-studio-subcard rounded-2xl overflow-hidden">
              <button
                type="button"
                aria-expanded={inviteHelpOpen}
                onClick={() => setInviteHelpOpen((v) => !v)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <HelpCircle className="w-5 h-5 text-zinc-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">
                      How to find your Discord invite code
                    </div>
                    <div className="text-[11px] text-zinc-500">
                      Follow these steps to get the correct value
                    </div>
                  </div>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-zinc-400 shrink-0 transition-transform duration-200 ${
                    inviteHelpOpen ? "rotate-180 text-white" : ""
                  }`}
                />
              </button>
              {inviteHelpOpen && (
                <ol className="px-4 pb-3.5 pt-1 text-xs text-zinc-400 space-y-1.5 list-decimal list-inside border-t border-white/[0.06]">
                  <li>Open your Discord server and click <span className="text-zinc-200">Invite People</span>.</li>
                  <li>Click <span className="text-zinc-200">Edit invite link</span> and set Expire After to <span className="text-zinc-200">Never</span>.</li>
                  <li>Copy the invite URL or code and paste it above.</li>
                </ol>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 items-center">
              <div className="text-[11px] text-zinc-400 flex items-center gap-2">
                <StudioColorPicker
                  value={w.discordServerBgColor || "#0A0A0D"}
                  onChange={(hex) =>
                    onPatch((p) => ({
                      ...p,
                      widgets: { ...p.widgets, discordServerBgColor: hex },
                    }))
                  }
                  compact
                  title="Discord server card background"
                />
                <span>Card BG</span>
              </div>
              <div className="text-[11px] text-zinc-400 flex items-center gap-2">
                <StudioColorPicker
                  value={w.discordServerButtonColor || "#FFFFFF"}
                  onChange={(hex) =>
                    onPatch((p) => ({
                      ...p,
                      widgets: { ...p.widgets, discordServerButtonColor: hex },
                    }))
                  }
                  compact
                  title="Discord server button color"
                />
                <span>Button</span>
              </div>
              <label className="text-[11px] text-zinc-400 flex flex-col gap-1">
                <span>Opacity {Math.round((w.discordServerOpacity ?? 0.65) * 100)}%</span>
                <input
                  type="range"
                  min={20}
                  max={100}
                  value={Math.round((w.discordServerOpacity ?? 0.65) * 100)}
                  onChange={(e) =>
                    onPatch((p) => ({
                      ...p,
                      widgets: { ...p.widgets, discordServerOpacity: Number(e.target.value) / 100 },
                    }))
                  }
                  className="accent-white cursor-pointer"
                />
              </label>
              <div
                onClick={() =>
                  onPatch((p) => ({
                    ...p,
                    widgets: { ...p.widgets, discordServerShowStats: !(w.discordServerShowStats ?? true) },
                  }))
                }
                className="dl-studio-subcard rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] transition cursor-pointer select-none"
              >
                <span>Member stats</span>
                <StudioCheckbox
                  checked={w.discordServerShowStats ?? true}
                  onChange={(checked) =>
                    onPatch((p) => ({
                      ...p,
                      widgets: { ...p.widgets, discordServerShowStats: checked },
                    }))
                  }
                />
              </div>
            </div>

            {/* Display Options: Layout (Compact / Card) + Show Description + Show Banner */}
            <div className="pt-4 border-t border-white/[0.07] space-y-4">
              <div>
                <div className="text-sm font-semibold text-white">Display Options</div>
                <div className="text-xs text-zinc-500 mt-0.5">
                  Customize how this widget looks on your profile.
                </div>
              </div>

              <div className="space-y-2.5">
                <div>
                  <div className="text-xs font-semibold text-white">Layout</div>
                  <div className="text-[11px] text-zinc-500 mt-0.5">
                    Choose how the server is laid out
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {(
                    [
                      {
                        id: "compact",
                        title: "Compact",
                        desc: "Avatar, name and member counts in one row",
                      },
                      {
                        id: "card",
                        title: "Card",
                        desc: "Horizontal card with icon, stats and action",
                      },
                    ] as const
                  ).map((opt) => {
                    const active = (w.discordServerLayout ?? "compact") === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onPatch((p) => ({
                            ...p,
                            widgets: { ...p.widgets, discordServerLayout: opt.id },
                          }))
                        }
                        className={`rounded-2xl p-3 text-left transition cursor-pointer flex flex-col gap-3 ${
                          active
                            ? "dl-studio-subcard !border-white/60 bg-white/[0.08]"
                            : "dl-studio-subcard hover:border-white/25 hover:bg-white/[0.06]"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white">{opt.title}</div>
                            <p className="text-[11px] text-zinc-500 mt-0.5 leading-snug">{opt.desc}</p>
                          </div>
                          {active && (
                            <span className="w-4 h-4 rounded-full bg-white text-black flex items-center justify-center shrink-0">
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        {opt.id === "compact" ? (
                          <div className="rounded-xl bg-white/[0.05] border border-white/[0.07] p-2 flex items-center gap-2">
                            <div className="w-9 h-9 rounded-lg bg-white/10 shrink-0" />
                            <div className="flex-1 min-w-0 space-y-1.5">
                              <div className="h-2 w-3/5 rounded bg-white/15" />
                              <div className="flex items-center gap-1">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                                <div className="h-1.5 w-1/3 rounded bg-white/10" />
                              </div>
                              <div className="h-2.5 w-7 rounded bg-emerald-500/70" />
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-xl bg-white/[0.05] border border-white/[0.07] p-2">
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 rounded-md bg-white/15 shrink-0" />
                              <div className="flex-1 min-w-0 space-y-1.5">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 w-2/5 rounded bg-white/15" />
                                  <div className="ml-auto h-3.5 w-7 rounded-md bg-white/80 shrink-0" />
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                                  <div className="h-1.5 w-2/5 rounded bg-white/10" />
                                </div>
                                <div className="space-y-1">
                                  <div className="h-1.5 w-full rounded bg-white/[0.07]" />
                                  <div className="h-1.5 w-4/5 rounded bg-white/[0.07]" />
                                </div>
                              </div>
                            </div>
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-white">Join action</div>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
                    {(
                      [
                        { id: "button", label: "Text button" },
                        { id: "icon", label: "Arrow icon" },
                      ] as const
                    ).map((opt) => {
                      const active = (w.discordServerActionDisplay ?? "button") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchDiscordWidget({ discordServerActionDisplay: opt.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-white text-black"
                              : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                {(w.discordServerLayout ?? "compact") === "compact" && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">Join position</span>
                      <span className="font-mono text-[11px] text-zinc-300">
                        {(() => {
                          const pos = Math.max(0, Math.min(100, w.discordServerButtonPosition ?? 0));
                          return pos <= 33 ? "Left" : pos >= 67 ? "Right" : "Center";
                        })()}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={1}
                      value={Math.max(0, Math.min(100, w.discordServerButtonPosition ?? 0))}
                      onChange={(e) =>
                        patchDiscordWidget({ discordServerButtonPosition: Number(e.target.value) })
                      }
                      aria-label="Join button horizontal position"
                      className="w-full accent-white cursor-pointer"
                    />
                    <div className="flex items-center justify-between text-[10px] text-zinc-500">
                      <span>Left</span>
                      <span>Center</span>
                      <span>Right</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-white">Visible data</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2.5 rounded-xl border border-white/[0.07] bg-white/[0.02] p-3">
                  <PanelToggleRow
                    label="Online count"
                    checked={w.discordServerShowOnline ?? true}
                    onChange={(checked) => patchDiscordWidget({ discordServerShowOnline: checked })}
                  />
                  <PanelToggleRow
                    label="Member count"
                    checked={w.discordServerShowMembers ?? true}
                    onChange={(checked) => patchDiscordWidget({ discordServerShowMembers: checked })}
                  />
                  <PanelToggleRow
                    label="Server icon"
                    checked={w.discordServerShowIcon ?? true}
                    onChange={(checked) => patchDiscordWidget({ discordServerShowIcon: checked })}
                  />
                  <PanelToggleRow
                    label="Server name"
                    checked={w.discordServerShowName ?? true}
                    onChange={(checked) => patchDiscordWidget({ discordServerShowName: checked })}
                  />
                </div>
              </div>

              <div className="divide-y divide-white/[0.07]">
                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">Show Description</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Display the server description
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(w.discordServerShowDescription)}
                    onClick={() =>
                      onPatch((p) => ({
                        ...p,
                        widgets: {
                          ...p.widgets,
                          discordServerShowDescription: !Boolean(p.widgets?.discordServerShowDescription),
                        },
                      }))
                    }
                    className={`inline-flex h-6 w-10 shrink-0 items-center rounded-full border p-[2px] transition-colors cursor-pointer ${
                      w.discordServerShowDescription
                        ? "bg-white border-white"
                        : "bg-white/[0.08] border-white/[0.12]"
                    }`}
                  >
                    <span
                      className={`block h-[18px] w-[18px] rounded-full transition-transform ${
                        w.discordServerShowDescription ? "translate-x-4 bg-black" : "translate-x-0 bg-zinc-200"
                      }`}
                    />
                  </button>
                </div>

                <div className="py-3 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">Show Banner</div>
                    <div className="text-[11px] text-zinc-500 mt-0.5">
                      Display the server banner image if available
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={w.discordServerShowBanner ?? true}
                    onClick={() =>
                      onPatch((p) => ({
                        ...p,
                        widgets: {
                          ...p.widgets,
                          discordServerShowBanner: !(p.widgets?.discordServerShowBanner ?? true),
                        },
                      }))
                    }
                    className={`inline-flex h-6 w-10 shrink-0 items-center rounded-full border p-[2px] transition-colors cursor-pointer ${
                      (w.discordServerShowBanner ?? true)
                        ? "bg-white border-white"
                        : "bg-white/[0.08] border-white/[0.12]"
                    }`}
                  >
                    <span
                      className={`block h-[18px] w-[18px] rounded-full transition-transform ${
                        (w.discordServerShowBanner ?? true) ? "translate-x-4 bg-black" : "translate-x-0 bg-zinc-200"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* === SPOTIFY LIVE === */}
        {selected === "spotify" && (
          <div className="space-y-3">
            <p className="text-xs text-zinc-400">
              Automatically displays what you are listening to on Spotify via your Discord Rich Presence synced by the official DEATHLOG bot.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Spotify Card Style</label>
                <StudioSelect
                  value={config.discord.spotifyStyle || "glass"}
                  onChange={(val) =>
                    onPatch((p) => ({
                      ...p,
                      discord: {
                        ...p.discord,
                        spotifyStyle: val as "glass" | "minimal" | "vinyl" | "banner",
                      },
                    }))
                  }
                  options={[
                    { value: "glass", label: "Frosted Glass" },
                    { value: "minimal", label: "Minimal" },
                    { value: "vinyl", label: "Vinyl" },
                    { value: "banner", label: "Wide Banner" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Progress Bar Accent</label>
                <StudioColorPicker
                  value={config.discord.spotifyColor || "#FFFFFF"}
                  onChange={(hex) =>
                    onPatch((p) => ({
                      ...p,
                      discord: { ...p.discord, spotifyColor: hex },
                    }))
                  }
                  fullWidth
                  title="Spotify progress bar color"
                />
              </div>
            </div>
          </div>
        )}

        {/* === AUDIO VISUALIZER === */}
        {selected === "visualizer" && (() => {
          const viz = w.visualizer ?? { enabled: false, title: "Now Vibing", color: "#FFFFFF", barsStyle: "bars" as const };
          return (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Label</label>
                <input
                  className="dl-input text-xs"
                  value={viz.title}
                  onChange={(e) =>
                    onPatch((p) => ({ ...p, widgets: { ...p.widgets, visualizer: { ...viz, title: e.target.value } } }))
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Wave Style</label>
                <StudioSelect
                  value={viz.barsStyle}
                  onChange={(val) =>
                    onPatch((p) => ({
                      ...p,
                      widgets: { ...p.widgets, visualizer: { ...viz, barsStyle: val as "bars" | "wave" | "pulse" } },
                    }))
                  }
                  options={[
                    { value: "bars", label: "Equalizer Bars" },
                    { value: "wave", label: "Smooth Wave" },
                    { value: "pulse", label: "Pulse Dots" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Accent Color</label>
                <StudioColorPicker
                  value={viz.color}
                  onChange={(hex) =>
                    onPatch((p) => ({ ...p, widgets: { ...p.widgets, visualizer: { ...viz, color: hex } } }))
                  }
                  fullWidth
                  title="Visualizer accent color"
                />
              </div>
            </div>
          );
        })()}

        {/* === CLOCK (100% Customizable Country / Flag / State / Analog Watch) === */}
        {selected === "clock" && (() => {
          const curTz = config.profile.timezone || "UTC";
          const matchedLoc = findLocationByTimezone(curTz);
          const curCountry =
            findCountryByCode(config.profile.clockCountry) ??
            matchedLoc?.country ??
            WORLD_TIMEZONES[0];
          const curRegions = curCountry.regions;
          const curRegion =
            curRegions.find((r) => r.state === config.profile.clockState) ??
            curRegions.find((r) => r.tz === curTz) ??
            curRegions[0];
          const curFlag = getFlagUrl(curCountry.code);
          const analogMode = config.profile.clockAnalogMode ?? "left";

          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="flex items-center gap-1.5 text-[11px] text-zinc-400 mb-1">
                    {curFlag && (
                      <img
                        src={curFlag}
                        alt={curCountry.name}
                        className="w-4 h-3 rounded-[2px] object-cover border border-white/15"
                      />
                    )}
                    <span>Country</span>
                  </label>
                  <StudioSelect
                    value={curCountry.code}
                    onChange={(code) => {
                      const nextCountry = findCountryByCode(code) ?? WORLD_TIMEZONES[0];
                      const firstRegion = nextCountry.regions[0];
                      onPatch((p) => ({
                        ...p,
                        profile: {
                          ...p.profile,
                          clockCountry: nextCountry.code,
                          clockState: firstRegion.state,
                          timezone: firstRegion.tz,
                        },
                      }));
                    }}
                    options={WORLD_TIMEZONES.map((c) => ({
                      value: c.code,
                      label: c.name,
                    }))}
                  />
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">State / City</label>
                  <StudioSelect
                    value={curRegion.state}
                    onChange={(stateName) => {
                      const found = curRegions.find((r) => r.state === stateName) ?? curRegions[0];
                      onPatch((p) => ({
                        ...p,
                        profile: {
                          ...p.profile,
                          clockCountry: curCountry.code,
                          clockState: found.state,
                          timezone: found.tz,
                        },
                      }));
                    }}
                    options={curRegions.map((r) => ({
                      value: r.state,
                      label: r.state,
                    }))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1.5">Analog clock</label>
                  <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
                    {(
                      [
                        { id: "none", label: "Off" },
                        { id: "left", label: "Left" },
                        { id: "right", label: "Right" },
                        { id: "only", label: "Only" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          onPatch((p) => ({
                            ...p,
                            profile: { ...p.profile, clockAnalogMode: m.id },
                          }))
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                          analogMode === m.id
                            ? "bg-white text-black"
                            : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1.5">Time format</label>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
                    {(
                      [
                        { id: "24h", label: "24-hour" },
                        { id: "12h", label: "12-hour" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          onPatch((p) => ({
                            ...p,
                            profile: { ...p.profile, clockFormat: f.id },
                          }))
                        }
                        className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                          (config.profile.clockFormat || "24h") === f.id
                            ? "bg-white text-black"
                            : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(
                  [
                    { key: "clockShowCountry", label: "Country", def: true },
                    { key: "clockShowFlag", label: "Flag", def: true },
                    { key: "clockShowState", label: "State / City", def: false },
                    { key: "clockShowTime", label: "Digital time", def: true },
                    { key: "clockShowSeconds", label: "Seconds", def: false },
                    { key: "clockShowDate", label: "Date", def: false },
                  ] as const
                ).map((opt) => {
                  const checked = (config.profile[opt.key] as boolean | undefined) ?? opt.def;
                  return (
                    <label
                      key={opt.key}
                      className="dl-studio-subcard rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs text-zinc-200 cursor-pointer"
                    >
                      <span>{opt.label}</span>
                      <StudioCheckbox
                        checked={checked}
                        onChange={(v) =>
                          onPatch((p) => ({
                            ...p,
                            profile: { ...p.profile, [opt.key]: v },
                          }))
                        }
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* === QUOTE === */}
        {selected === "quote" && (() => {
          const quote = w.quote ?? {
            enabled: false,
            label: "Currently",
            text: "",
            author: "",
            style: "glass" as const,
          };
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  className="dl-input text-xs"
                  placeholder="Small header (e.g. Currently)"
                  value={quote.label || ""}
                  onChange={(e) => patchQuote({ label: e.target.value })}
                />
                <input
                  className="dl-input text-xs"
                  placeholder="Author (optional)"
                  value={quote.author || ""}
                  onChange={(e) => patchQuote({ author: e.target.value })}
                />
              </div>
              <textarea
                rows={2}
                className="dl-input text-xs"
                placeholder="Write your pinned quote or note..."
                value={quote.text || ""}
                onChange={(e) => patchQuote({ text: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1.5">Design</label>
                  <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
                    {(
                      [
                        { id: "glass", label: "Glass" },
                        { id: "minimal", label: "Minimal" },
                        { id: "pill", label: "Pill" },
                      ] as const
                    ).map((opt) => {
                      const active = (quote.style ?? "glass") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchQuote({ style: opt.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-white text-black"
                              : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] text-zinc-400">Visible data</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <PanelToggleRow
                      label="Label"
                      checked={quote.showLabel !== false}
                      onChange={(checked) => patchQuote({ showLabel: checked })}
                    />
                    <PanelToggleRow
                      label="Author"
                      checked={quote.showAuthor !== false}
                      onChange={(checked) => patchQuote({ showAuthor: checked })}
                    />
                  </div>
                </div>
              </div>
              {(() => {
                const style = quote.style ?? "glass";
                if (style === "minimal") return null;
                const iconSize = quoteIconSizeFor(style, quote.iconSize);
                const iconOffsetY = quoteIconOffsetFor(quote.iconOffsetY);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">Icon size</span>
                        <span className="font-mono text-[11px] text-zinc-300">
                          {iconSize}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={QUOTE_ICON_MIN_SIZE}
                        max={QUOTE_ICON_MAX_SIZE}
                        step={1}
                        value={iconSize}
                        onChange={(e) =>
                          patchQuote({ iconSize: Number(e.target.value) })
                        }
                        aria-label="Quote icon size"
                        className="w-full accent-white cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-[10px] text-zinc-500">
                        <span>{QUOTE_ICON_MIN_SIZE}px</span>
                        <span>{QUOTE_ICON_MAX_SIZE}px</span>
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">
                          Icon vertical position
                        </span>
                        <span className="font-mono text-[11px] text-zinc-300">
                          {formatQuoteIconOffset(iconOffsetY)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={QUOTE_ICON_MIN_OFFSET}
                        max={QUOTE_ICON_MAX_OFFSET}
                        step={1}
                        value={iconOffsetY}
                        onChange={(e) =>
                          patchQuote({ iconOffsetY: Number(e.target.value) })
                        }
                        aria-label="Quote icon vertical position"
                        className="w-full accent-white cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-[10px] text-zinc-500">
                        <span>Up</span>
                        <span>Down</span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          );
        })()}

        {/* === COUNTDOWN === */}
        {selected === "countdown" && (() => {
          const cd = w.countdown ?? { enabled: false, title: "Next Drop", targetDate: "", completedText: "LIVE NOW", style: "glass" as const };
          const parts = getCountdownParts(cd.targetDate, now.getTime());
          return (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  className="dl-input text-xs"
                  placeholder="Title (e.g. Album Drop)"
                  value={cd.title}
                  onChange={(e) =>
                    onPatch((p) => ({ ...p, widgets: { ...p.widgets, countdown: { ...cd, title: e.target.value } } }))
                  }
                />
                <input
                  type="datetime-local"
                  className="dl-input text-xs"
                  value={cd.targetDate}
                  onChange={(e) =>
                    onPatch((p) => ({ ...p, widgets: { ...p.widgets, countdown: { ...cd, targetDate: e.target.value } } }))
                  }
                />
                <input
                  className="dl-input text-xs"
                  placeholder="Completed text"
                  value={cd.completedText}
                  onChange={(e) =>
                    onPatch((p) => ({ ...p, widgets: { ...p.widgets, countdown: { ...cd, completedText: e.target.value } } }))
                  }
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1.5">Design</label>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/[0.07] bg-white/[0.02] p-1">
                    {(
                      [
                        { id: "glass", label: "Glass card" },
                        { id: "compact", label: "Compact row" },
                      ] as const
                    ).map((opt) => {
                      const active = (cd.style ?? "glass") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => patchCountdown({ style: opt.id })}
                          className={`py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                            active
                              ? "bg-white text-black"
                              : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-[11px] text-zinc-400">Visible data</div>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <PanelToggleRow
                      label="Title"
                      checked={cd.showTitle !== false}
                      onChange={(checked) => patchCountdown({ showTitle: checked })}
                    />
                    <PanelToggleRow
                      label="Target date"
                      checked={cd.showTargetDate !== false}
                      onChange={(checked) => patchCountdown({ showTargetDate: checked })}
                    />
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-black/50 p-3 flex items-center justify-between">
                <span className="text-xs font-medium text-white">{cd.title || "Countdown"}</span>
                <span className="font-mono text-xs text-zinc-200">
                  {parts.done ? cd.completedText : `${parts.days}d ${parts.hours}h ${parts.mins}m ${parts.secs}s`}
                </span>
              </div>
            </div>
          );
        })()}
                  </div>
                </PremiumLockOverlay>
              </div>

              {/* Widget Placement (Hidden when Discord Server is Compact; 4 layout-safe placements) */}
              {!(selected === "discord_server" && (w.discordServerLayout ?? "compact") === "compact") && (() => {
                const topOccupant = enabledWidgets.find(
                  (item) =>
                    item.id !== selected &&
                    (w.placement?.[item.id] ?? "bottom") === "top"
                );
                const aboveCount = enabledWidgets.filter(
                  (item) =>
                    item.id !== selected &&
                    (w.placement?.[item.id] ?? "bottom") === "above"
                ).length;
                const bottomCount = enabledWidgets.filter(
                  (item) =>
                    item.id !== selected &&
                    (w.placement?.[item.id] ?? "bottom") === "bottom"
                ).length;
                const splitCount = enabledWidgets.filter(
                  (item) =>
                    item.id !== selected &&
                    (w.placement?.[item.id] ?? "bottom") === "bottom-split"
                ).length;

                const effectivePlacement =
                  topOccupant && widgetPlacement === "top"
                    ? "bottom"
                    : widgetPlacement;

                const isCustomLayout = Boolean(config.customCanvas?.enabled);
                const isCompactLayout = !isCustomLayout && config.appearance.layout === "compact";
                const effectiveCardW = isCustomLayout
                  ? (config.customCanvas?.cardW ?? 560)
                  : config.appearance.cardMaxWidth && config.appearance.cardMaxWidth >= 320
                    ? config.appearance.cardMaxWidth
                    : config.appearance.layout === "wide-split" ||
                        config.appearance.layout === "mosaic"
                      ? 760
                      : 480;
                const isNameMCWidget = selected === "minecraft";
                const canUseBottomSplit = !isNameMCWidget && effectiveCardW >= 540;
                const canUseInsideTop = !isNameMCWidget && !isCustomLayout && !isCompactLayout;
                const canUseAbove = !isNameMCWidget;

                const placementOptions: {
                  id: "top" | "bottom" | "bottom-split" | "above";
                  title: string;
                  desc: string;
                  disabled: boolean;
                }[] = [
                  {
                    id: "top",
                    title: "Top",
                    desc: !canUseInsideTop
                      ? isNameMCWidget
                        ? "NameMC sits below card"
                        : isCustomLayout
                          ? "Unavailable in Custom layout"
                          : "Unavailable in Compact layout"
                      : topOccupant
                        ? `In use by ${topOccupant.title}`
                        : "Inside profile card",
                    disabled: !canUseInsideTop || Boolean(topOccupant),
                  },
                  {
                    id: "bottom",
                    title: "Bottom",
                    desc:
                      bottomCount > 0
                        ? `Below profile card (${bottomCount} active)`
                        : "Full width below card",
                    disabled: false,
                  },
                  {
                    id: "bottom-split",
                    title: "Bottom Grid",
                    desc: isNameMCWidget
                      ? "NameMC sits below card"
                      : !canUseBottomSplit
                        ? `Card too narrow (${effectiveCardW}px / 540px min)`
                        : splitCount > 0
                          ? `2-column row below card (${splitCount} active)`
                          : "Side-by-side below card",
                    disabled: !canUseBottomSplit,
                  },
                  {
                    id: "above",
                    title: "Above Card",
                    desc: !canUseAbove
                      ? "NameMC sits below card"
                      : aboveCount > 0
                        ? `Above profile card (${aboveCount} active)`
                        : "Floating above profile card",
                    disabled: !canUseAbove,
                  },
                ];

                return (
                  <div className="ios-card dl-music-card p-5 space-y-3.5">
                    <div>
                      <div className="text-sm font-semibold text-white">Widget placement</div>
                      <div className="text-xs text-zinc-500 mt-0.5">
                        Choose where this widget will appear on your profile.
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {placementOptions.map((pl) => {
                        const active = effectivePlacement === pl.id;
                        return (
                          <button
                            key={pl.id}
                            type="button"
                            disabled={pl.disabled}
                            onClick={() => {
                              if (!pl.disabled) setWidgetPlacement(pl.id);
                            }}
                            className={`w-full rounded-2xl p-3 text-left transition flex items-start justify-between gap-3 ${
                              pl.disabled
                                ? "dl-studio-subcard opacity-45 cursor-not-allowed"
                                : active
                                  ? "dl-studio-subcard !border-white/50 bg-white/[0.06] cursor-pointer"
                                  : "dl-studio-subcard hover:border-white/25 hover:bg-white/[0.05] cursor-pointer"
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold text-white">{pl.title}</span>
                                {active && <Check className="w-3.5 h-3.5 text-white shrink-0" />}
                                {pl.disabled && <Lock className="w-3 h-3 text-zinc-400 shrink-0" />}
                              </div>
                              <div className="text-[11px] text-zinc-500 mt-0.5">{pl.desc}</div>
                            </div>
                            <div className="w-20 shrink-0 space-y-1">
                              {pl.id === "above" && (
                                <div className="rounded-md bg-white/10 border border-white/[0.1] p-1 flex items-center gap-1">
                                  <span className="w-2.5 h-2.5 rounded-sm bg-white/25 shrink-0 relative">
                                    <span className="absolute -right-0.5 -bottom-0.5 w-1 h-1 rounded-full bg-emerald-400" />
                                  </span>
                                  <div className="flex-1 space-y-0.5">
                                    <div className="h-0.5 w-3/4 rounded bg-white/40" />
                                    <div className="h-0.5 w-1/2 rounded bg-white/20" />
                                  </div>
                                </div>
                              )}
                              <div className="rounded-md bg-white/[0.06] border border-white/[0.08] p-1.5 space-y-1">
                                <div className="flex items-center gap-1">
                                  <span className="w-3.5 h-3.5 rounded-full bg-white/15 shrink-0" />
                                  <div className="flex-1 space-y-0.5">
                                    <div className="h-1 w-1/2 rounded bg-white/20" />
                                    <div className="h-1 w-3/4 rounded bg-white/10" />
                                  </div>
                                </div>
                                {pl.id === "top" && (
                                  <div className="rounded bg-white/10 p-1 flex items-center gap-1">
                                    <span className="w-2.5 h-2.5 rounded-sm bg-white/25 shrink-0 relative">
                                      <span className="absolute -right-0.5 -bottom-0.5 w-1 h-1 rounded-full bg-emerald-400" />
                                    </span>
                                    <div className="flex-1 space-y-0.5">
                                      <div className="h-0.5 w-3/4 rounded bg-white/40" />
                                      <div className="h-0.5 w-1/2 rounded bg-white/20" />
                                    </div>
                                  </div>
                                )}
                              </div>
                              {pl.id === "bottom" && (
                                <div className="rounded-md bg-white/10 border border-white/[0.1] p-1 flex items-center gap-1">
                                  <span className="w-2.5 h-2.5 rounded-sm bg-white/25 shrink-0 relative">
                                    <span className="absolute -right-0.5 -bottom-0.5 w-1 h-1 rounded-full bg-emerald-400" />
                                  </span>
                                  <div className="flex-1 space-y-0.5">
                                    <div className="h-0.5 w-3/4 rounded bg-white/40" />
                                    <div className="h-0.5 w-1/2 rounded bg-white/20" />
                                  </div>
                                </div>
                              )}
                              {pl.id === "bottom-split" && (
                                <div className="grid grid-cols-2 gap-1">
                                  <div className="rounded bg-white/10 border border-white/[0.1] p-1 flex items-center gap-0.5">
                                    <span className="w-2 h-2 rounded-sm bg-emerald-400/70 shrink-0" />
                                    <div className="h-0.5 flex-1 rounded bg-white/40" />
                                  </div>
                                  <div className="rounded bg-white/[0.06] border border-white/[0.08] p-1 flex items-center gap-0.5">
                                    <span className="w-2 h-2 rounded-sm bg-white/20 shrink-0" />
                                    <div className="h-0.5 flex-1 rounded bg-white/20" />
                                  </div>
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Container Style Editor (Glass & Fonts + 3D Card + Same as main card) */}
              {selectedMeta.id === "spotify" ? (
                <div className="ios-card dl-music-card p-5">
                  <div className="text-sm font-medium text-white">Widget container</div>
                  <p className="text-xs text-zinc-400 mt-1">
                    The Spotify live card is rendered inside your Discord Presence strip. Configure its
                    container from the Discord Presence widget.
                  </p>
                </div>
              ) : (
                <ContainerStyleEditor
                  value={widgetStyle}
                  onChange={setWidgetStyle}
                  appearance={config.appearance}
                  title="Widget Container"
                  description="Customize colors, glass, transparency, fonts and 3D Card effects for this widget card. Turn on “Same as main card” to mirror your profile container."
                  apiBase={apiBase}
                  onUploaded={onUploaded}
                />
              )}
            </div>

            {/* Right Sticky Column: Exact 1:1 Live Preview on real profile backdrop */}
            <div className="xl:col-span-5 xl:sticky xl:top-6 space-y-3">
              {(() => {
                const isDiscordServer = selectedMeta.id === "discord_server";
                const hasInvite = Boolean(config.discord.serverInvite?.trim());
                const previewWidgetNode = (() => {
                  if (isDiscordServer) {
                    if (!hasInvite) {
                      return (
                        <div className="rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl p-4 text-xs text-zinc-400 text-center w-full">
                          Enter your Invite Code to preview your server widget.
                        </div>
                      );
                    }
                    return (
                      <StyledContainer
                        style={widgetStyle}
                        appearance={config.appearance}
                        accent={previewAccent}
                        className="w-full"
                      >
                        <DiscordServerCard
                          inviteCode={config.discord.serverInvite || ""}
                          accentColor={previewAccent}
                          layout={w.discordServerLayout ?? "compact"}
                          showDescription={Boolean(w.discordServerShowDescription)}
                          showBanner={w.discordServerShowBanner ?? true}
                          buttonLabel={w.discordServerButtonLabel || "Join"}
                          buttonPosition={w.discordServerButtonPosition ?? 0}
                          actionDisplay={w.discordServerActionDisplay ?? "button"}
                          showStats={w.discordServerShowStats ?? true}
                          showOnline={w.discordServerShowOnline ?? true}
                          showMembers={w.discordServerShowMembers ?? true}
                          showIcon={w.discordServerShowIcon ?? true}
                          showName={w.discordServerShowName ?? true}
                          bgColor={w.discordServerBgColor || "#0A0A0D"}
                          textColor={
                            widgetStyleResolved?.textColor ??
                            (w.discordServerTextColor || "#FFFFFF")
                          }
                          buttonColor={w.discordServerButtonColor || "#FFFFFF"}
                          buttonTextColor={w.discordServerButtonTextColor || "#000000"}
                          opacity={w.discordServerOpacity ?? 0.6}
                          contrast={w.discordServerContrast ?? 100}
                          borderOpacity={w.discordServerBorderOpacity ?? 0.12}
                          onStatusChange={setDiscordInviteStatus}
                        />
                      </StyledContainer>
                    );
                  }

                  if (selectedMeta.id === "quote" && w.quote) {
                    return (
                      <StyledContainer
                        style={widgetStyle}
                        appearance={config.appearance}
                        accent={previewAccent}
                        className="w-full"
                      >
                        <QuoteNoteWidget config={{ ...w.quote, enabled: true }} />
                      </StyledContainer>
                    );
                  }

                  if (selectedMeta.id === "countdown" && w.countdown) {
                    return (
                      <StyledContainer
                        style={widgetStyle}
                        appearance={config.appearance}
                        accent={previewAccent}
                        className="w-full"
                      >
                        <CountdownWidget config={{ ...w.countdown, enabled: true }} />
                      </StyledContainer>
                    );
                  }

                  if (selectedMeta.id === "visualizer") {
                    return (
                      <StyledContainer
                        style={widgetStyle}
                        appearance={config.appearance}
                        accent={previewAccent}
                        className="w-full"
                      >
                        <VisualizerWidget
                          title={w.visualizer?.title || "Now Vibing"}
                          barsStyle={w.visualizer?.barsStyle ?? "bars"}
                          color={
                            widgetStyleResolved?.accentColor ??
                            (w.visualizer?.color || previewAccent)
                          }
                        />
                      </StyledContainer>
                    );
                  }

                  if (selectedMeta.id === "milestone") {
                    const ms = w.milestone;
                    const goal = Math.max(10, ms?.goalViews || 1000);
                    const current = ms?.currentCount ?? 240;
                    return (
                      <StyledContainer
                        style={widgetStyle}
                        appearance={config.appearance}
                        accent={previewAccent}
                        className="w-full"
                      >
                        <MilestoneWidget
                          label={ms?.label || "Goal Tracker"}
                          platform={ms?.platform}
                          current={current}
                          goal={goal}
                          color={
                            widgetStyleResolved?.accentColor ??
                            (ms?.color || previewAccent)
                          }
                          cardStyle={ms?.cardStyle ?? "default"}
                          showLabel={ms?.showLabel !== false}
                          showCounts={ms?.showCounts !== false}
                          showProgress={ms?.showProgress !== false}
                        />
                      </StyledContainer>
                    );
                  }

                  if (selectedMeta.platformKey) {
                    const card = getPlatformCard(selectedMeta.platformKey);
                    const isMC = selectedMeta.platformKey === "minecraft";
                    const isRB = selectedMeta.platformKey === "roblox";
                    const showChar =
                      (isMC || isRB) && (card.showCharacter ?? true) && Boolean(card.handle?.trim());
                    const charSide = card.characterSide ?? (isRB ? "left" : "right");
                    const cardEl = (
                      <StyledContainer
                        style={widgetStyle}
                        appearance={config.appearance}
                        accent={previewAccent}
                        className="w-full"
                      >
                        <PlatformCardWidget
                          platformKey={selectedMeta.platformKey}
                          card={card}
                          previewMode
                        />
                      </StyledContainer>
                    );
                    if (showChar) {
                      return (
                        <div
                          className={`w-full flex items-end gap-4 ${
                            charSide === "left" ? "flex-row" : "flex-row-reverse"
                          }`}
                        >
                          {isRB ? (
                            <RobloxCharacter
                              username={card.handle}
                              yawDeg={card.characterYaw ?? 0}
                              interactive={card.characterInteractive3D ?? true}
                              height={Math.min(180, card.characterSize ?? 175)}
                              className="shrink-0"
                            />
                          ) : (
                            <NameMCCharacter
                              username={card.handle}
                              yawDeg={card.characterYaw ?? (charSide === "left" ? 26 : -26)}
                              interactive={card.characterInteractive3D ?? true}
                              height={Math.min(180, card.characterSize ?? 170)}
                              className="shrink-0"
                            />
                          )}
                          <div className="flex-1 min-w-0">{cardEl}</div>
                        </div>
                      );
                    }
                    return cardEl;
                  }

                  if (selectedMeta.id === "clock") {
                    return (
                      <StyledContainer
                        style={widgetStyle}
                        appearance={config.appearance}
                        accent={previewAccent}
                        className="w-full"
                      >
                        <LiveClockWidget profile={config.profile} accentColor={previewAccent} />
                      </StyledContainer>
                    );
                  }

                  return (
                    <StyledContainer
                      style={widgetStyle}
                      appearance={config.appearance}
                      accent={previewAccent}
                      className="w-full"
                    >
                      <div className="rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl p-3.5 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="shrink-0">{renderWidgetIcon(selectedMeta)}</span>
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {selectedMeta.title}
                            </div>
                            <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                              {selectedMeta.id === "discord_presence"
                                ? discordVerified
                                  ? "Live Discord status & activity"
                                  : "Connect Discord in Settings to sync"
                                : selectedMeta.desc}
                            </div>
                          </div>
                        </div>
                      </div>
                    </StyledContainer>
                  );
                })();

                return (
                  <>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-medium text-zinc-400">Live preview</span>
                      <div className="h-px flex-1 bg-white/[0.08]" />
                    </div>

                    <div className="relative rounded-2xl border border-white/[0.08] overflow-hidden min-h-[168px] p-5 flex items-center justify-center bg-[#060609]">
                      <BackgroundCanvas
                        background={config.background}
                        accentColor={config.appearance.accentColor}
                        secondaryAccent={config.appearance.secondaryAccent}
                        contained
                      />
                      <div className="relative z-10 w-full">{previewWidgetNode}</div>
                    </div>

                    {isDiscordServer && hasInvite && discordInviteStatus === "error" && (
                      <div className="dl-studio-subcard rounded-2xl p-3.5 text-xs text-rose-300">
                        Could not load that Discord invite. Check that the code is valid and not expired.
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
