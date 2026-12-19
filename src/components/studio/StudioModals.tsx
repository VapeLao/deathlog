"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  BarChart3,
  Clock,
  Cloud,
  ExternalLink,
  Eye,
  Gem,
  HelpCircle,
  Home,
  Link2,
  Music,
  Palette,
  Quote,
  Search,
  Settings,
  Share2,
  Timer,
  Trash2,
  User,
  X,
} from "lucide-react";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";
import type { ProfileConfig } from "@/lib/types";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";
import {
  CountdownWidget,
  QuoteNoteWidget,
  formatQuoteIconOffset,
  quoteIconOffsetFor,
  quoteIconSizeFor,
  QUOTE_ICON_MAX_OFFSET,
  QUOTE_ICON_MAX_SIZE,
  QUOTE_ICON_MIN_OFFSET,
  QUOTE_ICON_MIN_SIZE,
} from "@/components/profile/CustomProfileWidgets";
import { useStudioLang } from "@/lib/studio-i18n";

export type PaletteTabId =
  | "home"
  | "overview"
  | "badges"
  | "security"
  | "interface"
  | "custom"
  | "music"
  | "socials";

export function CommandPaletteModal({
  open,
  profileSlug,
  publicProfileHref,
  onClose,
  onSelectTab,
  onShareProfile,
}: {
  open: boolean;
  profileSlug: string;
  publicProfileHref: string;
  onClose: () => void;
  onSelectTab: (tab: PaletteTabId) => void;
  onShareProfile: () => void;
}) {
  const { t } = useStudioLang();
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    const timer = setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  const q = query.trim().toLowerCase();

  const pages: {
    id: PaletteTabId;
    title: string;
    desc: string;
    keywords: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "home",
      title: t.overview,
      desc: "View your UID, completion progress, and quick stats.",
      keywords: "home overview dashboard uid stats",
      icon: User,
    },
    {
      id: "overview",
      title: t.analytics,
      desc: "Track profile views, countries, devices, and link clicks.",
      keywords: "analytics views map clicks countries devices",
      icon: BarChart3,
    },
    {
      id: "badges",
      title: t.badges,
      desc: "Manage your official badges and 10-friends invite challenge.",
      keywords: "badges verified early invites referrals",
      icon: Award,
    },
    {
      id: "security",
      title: t.settings,
      desc: "Language, Discord bot verification, sessions, email & password.",
      keywords: "settings language password email discord bot sessions",
      icon: Settings,
    },
    {
      id: "interface",
      title: t.colorsGlass,
      desc: "Edit profile identity, avatar, banner, bio, card layout, palette, glass, fonts, shaders, backgrounds, ambient FX, intro screen, and cursor.",
      keywords:
        "interface profile avatar bio banner layout card colors palette glass blur typography tilt shaders background video image gradient particles ambient fx intro screen cursor mouse effects snow stars rain sparkles embers matrix",
      icon: Palette,
    },
    {
      id: "custom",
      title: "Custom",
      desc: "Freeform canvas editor to drag, resize, group, and restyle profile elements manually.",
      keywords: "custom canvas freeform drag resize move layout manual editor",
      icon: Palette,
    },
    {
      id: "music",
      title: t.musicPlayer,
      desc: "Upload MP3 playlists or embed Spotify, SoundCloud & YouTube.",
      keywords: "music audio mp3 spotify soundcloud youtube player",
      icon: Music,
    },
    {
      id: "socials",
      title: t.links,
      desc: "Add and arrange your social media profiles and custom URLs.",
      keywords: "links socials instagram tiktok youtube github x discord",
      icon: Link2,
    },
  ];

  const actions: {
    id: string;
    title: string;
    desc: string;
    keywords: string;
    icon: React.ReactNode;
    run: () => void;
  }[] = [
    {
      id: "share",
      title: t.shareProfile,
      desc: `Copy deathlog.lol/${profileSlug} to your clipboard.`,
      keywords: "share copy link url",
      icon: <Share2 className="w-4 h-4 text-zinc-400" />,
      run: () => {
        onShareProfile();
        onClose();
      },
    },
    {
      id: "mypage",
      title: t.myPage,
      desc: `Open deathlog.lol/${profileSlug} in a new tab.`,
      keywords: "my page open live public profile",
      icon: <ExternalLink className="w-4 h-4 text-zinc-400" />,
      run: () => {
        window.open(publicProfileHref, "_blank", "noopener,noreferrer");
        onClose();
      },
    },
    {
      id: "help",
      title: "Help Center",
      desc: "Guides, troubleshooting, and FAQ for deathlog.lol.",
      keywords: "help support guide faq docs",
      icon: <HelpCircle className="w-4 h-4 text-zinc-400" />,
      run: () => {
        window.location.href = "/help";
      },
    },
    {
      id: "discord",
      title: "Discord Server",
      desc: "Join the official DEATHLOG Discord server.",
      keywords: "discord server community bot verify",
      icon: <SocialPlatformIcon platform="discord" colored className="w-4 h-4" />,
      run: () => {
        window.open(DISCORD_INVITE_URL, "_blank", "noopener,noreferrer");
        onClose();
      },
    },
    {
      id: "landing",
      title: "Home",
      desc: "Go to the deathlog.lol home page.",
      keywords: "home landing index",
      icon: <Home className="w-4 h-4 text-zinc-400" />,
      run: () => {
        window.location.href = "/";
      },
    },
  ];

  const filteredPages = q
    ? pages.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.desc.toLowerCase().includes(q) ||
          p.keywords.includes(q)
      )
    : pages;

  const filteredActions = q
    ? actions.filter(
        (a) =>
          a.title.toLowerCase().includes(q) ||
          a.desc.toLowerCase().includes(q) ||
          a.keywords.includes(q)
      )
    : actions;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 flex items-start justify-center pt-[10vh] px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[540px] rounded-2xl border border-white/[0.09] bg-[#111114] shadow-2xl overflow-hidden">
        {/* Search Input Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-white/[0.06]">
          <Search className="w-4 h-4 text-zinc-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchModalPlaceholder}
            className="flex-1 bg-transparent text-sm text-white outline-none placeholder:text-zinc-500"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Results */}
        <div className="max-h-[62vh] overflow-y-auto p-2 space-y-3">
          {filteredPages.length > 0 && (
            <div className="space-y-0.5">
              <div className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.pages}
              </div>
              {filteredPages.map((p) => {
                const Icon = p.icon;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(p.id);
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.05] text-left transition cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-zinc-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{p.title}</div>
                      <div className="text-[11px] text-zinc-500 truncate">{p.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {filteredActions.length > 0 && (
            <div className="space-y-0.5">
              <div className="px-3 py-1.5 text-[10.5px] font-semibold uppercase tracking-wider text-zinc-500">
                {t.quickActions}
              </div>
              {filteredActions.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={a.run}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-white/[0.05] text-left transition cursor-pointer"
                >
                  <span className="shrink-0">{a.icon}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white">{a.title}</div>
                    <div className="text-[11px] text-zinc-500 truncate">{a.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {filteredPages.length === 0 && filteredActions.length === 0 && (
            <div className="py-10 text-center text-xs text-zinc-500">
              No matching features or actions found.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

type FreeWidgetType =
  | "discord-presence"
  | "discord-server"
  | "timezone"
  | "quote"
  | "countdown";
type PremiumWidgetType = "spotify";
type WidgetType = FreeWidgetType | PremiumWidgetType;

function MiniToggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-white/[0.025] hover:bg-white/[0.05] px-3 py-2 text-xs transition cursor-pointer"
    >
      <span className="text-zinc-200">{label}</span>
      <span
        className={`relative inline-flex h-5 w-9 items-center rounded-full border transition shrink-0 ${
          checked ? "bg-white border-white" : "bg-white/[0.06] border-white/15"
        }`}
      >
        <span
          className={`inline-block h-3.5 w-3.5 transform rounded-full transition ${
            checked ? "translate-x-4 bg-black" : "translate-x-0.5 bg-zinc-400"
          }`}
        />
      </span>
    </button>
  );
}

export function ProfileWidgetModal({
  open,
  config,
  hasPremium,
  discordVerified,
  onClose,
  onConnectDiscord,
  onApply,
}: {
  open: boolean;
  config: ProfileConfig;
  hasPremium: boolean;
  discordVerified: boolean;
  onClose: () => void;
  onConnectDiscord: () => void;
  onApply: (next: {
    profile: Pick<ProfileConfig["profile"], "showClock" | "location" | "timezone" | "clockFormat">;
    discord: ProfileConfig["discord"];
    widgets: NonNullable<ProfileConfig["widgets"]>;
  }) => void;
}) {
  const { t } = useStudioLang();
  const [selected, setSelected] = useState<WidgetType>("discord-presence");
  const [localDiscord, setLocalDiscord] = useState(config.discord);
  const [localClock, setLocalClock] = useState({
    showClock: config.profile.showClock,
    location: config.profile.location,
    timezone: config.profile.timezone,
    clockFormat: config.profile.clockFormat,
  });
  const defaultWidgets: NonNullable<ProfileConfig["widgets"]> = {
    ...(config.widgets ?? {}),
    discordServerEnabled: config.widgets?.discordServerEnabled ?? Boolean(config.discord.serverInvite?.trim()),
    discordServerLayout: config.widgets?.discordServerLayout,
    discordServerShowDescription: config.widgets?.discordServerShowDescription,
    discordServerShowBanner: config.widgets?.discordServerShowBanner,
    discordServerButtonPosition: config.widgets?.discordServerButtonPosition,
    discordServerActionDisplay: config.widgets?.discordServerActionDisplay,
    discordServerShowOnline: config.widgets?.discordServerShowOnline,
    discordServerShowMembers: config.widgets?.discordServerShowMembers,
    discordServerShowIcon: config.widgets?.discordServerShowIcon,
    discordServerShowName: config.widgets?.discordServerShowName,
    discordServerButtonLabel: config.widgets?.discordServerButtonLabel ?? "Join",
    discordServerShowStats: config.widgets?.discordServerShowStats ?? true,
    discordServerBgColor: config.widgets?.discordServerBgColor ?? "#0A0A0D",
    discordServerTextColor: config.widgets?.discordServerTextColor ?? "#FFFFFF",
    discordServerButtonColor: config.widgets?.discordServerButtonColor ?? "#FFFFFF",
    discordServerButtonTextColor: config.widgets?.discordServerButtonTextColor ?? "#000000",
    discordServerOpacity: config.widgets?.discordServerOpacity ?? 0.6,
    discordServerContrast: config.widgets?.discordServerContrast ?? 100,
    discordServerBorderOpacity: config.widgets?.discordServerBorderOpacity ?? 0.12,
    quote: {
      ...(config.widgets?.quote ?? {}),
      enabled: config.widgets?.quote?.enabled ?? false,
      label: config.widgets?.quote?.label ?? "Currently",
      text: config.widgets?.quote?.text ?? "",
      author: config.widgets?.quote?.author ?? "",
      style: config.widgets?.quote?.style ?? "glass",
    },
    countdown: {
      ...(config.widgets?.countdown ?? {}),
      enabled: config.widgets?.countdown?.enabled ?? false,
      title: config.widgets?.countdown?.title ?? "Countdown",
      targetDate: config.widgets?.countdown?.targetDate ?? "",
      completedText: config.widgets?.countdown?.completedText ?? "LIVE NOW",
      style: config.widgets?.countdown?.style ?? "glass",
    },
  };
  const [localWidgets, setLocalWidgets] = useState<NonNullable<ProfileConfig["widgets"]>>(defaultWidgets);

  useEffect(() => {
    if (!open) return;
    setLocalDiscord(config.discord);
    setLocalClock({
      showClock: config.profile.showClock,
      location: config.profile.location,
      timezone: config.profile.timezone,
      clockFormat: config.profile.clockFormat,
    });
    setLocalWidgets({
      ...(config.widgets ?? {}),
      discordServerEnabled:
        config.widgets?.discordServerEnabled ?? Boolean(config.discord.serverInvite?.trim()),
      discordServerLayout: config.widgets?.discordServerLayout,
      discordServerShowDescription: config.widgets?.discordServerShowDescription,
      discordServerShowBanner: config.widgets?.discordServerShowBanner,
      discordServerButtonPosition: config.widgets?.discordServerButtonPosition,
      discordServerActionDisplay: config.widgets?.discordServerActionDisplay,
      discordServerShowOnline: config.widgets?.discordServerShowOnline,
      discordServerShowMembers: config.widgets?.discordServerShowMembers,
      discordServerShowIcon: config.widgets?.discordServerShowIcon,
      discordServerShowName: config.widgets?.discordServerShowName,
      discordServerButtonLabel: config.widgets?.discordServerButtonLabel ?? "Join",
      discordServerShowStats: config.widgets?.discordServerShowStats ?? true,
      discordServerBgColor: config.widgets?.discordServerBgColor ?? "#0A0A0D",
      discordServerTextColor: config.widgets?.discordServerTextColor ?? "#FFFFFF",
      discordServerButtonColor: config.widgets?.discordServerButtonColor ?? "#FFFFFF",
      discordServerButtonTextColor: config.widgets?.discordServerButtonTextColor ?? "#000000",
      discordServerOpacity: config.widgets?.discordServerOpacity ?? 0.6,
      discordServerContrast: config.widgets?.discordServerContrast ?? 100,
      discordServerBorderOpacity: config.widgets?.discordServerBorderOpacity ?? 0.12,
      quote: {
        ...(config.widgets?.quote ?? {}),
        enabled: config.widgets?.quote?.enabled ?? false,
        label: config.widgets?.quote?.label ?? "Currently",
        text: config.widgets?.quote?.text ?? "",
        author: config.widgets?.quote?.author ?? "",
        style: config.widgets?.quote?.style ?? "glass",
      },
      countdown: {
        ...(config.widgets?.countdown ?? {}),
        enabled: config.widgets?.countdown?.enabled ?? false,
        title: config.widgets?.countdown?.title ?? "Countdown",
        targetDate: config.widgets?.countdown?.targetDate ?? "",
        completedText: config.widgets?.countdown?.completedText ?? "LIVE NOW",
        style: config.widgets?.countdown?.style ?? "glass",
      },
    });
    if (!hasPremium && selected === "spotify") {
      setSelected("discord-presence");
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  if (!open) return null;

  const isSelectedActive = (() => {
    switch (selected) {
      case "discord-presence":
        return localDiscord.enabled;
      case "discord-server":
        return localWidgets.discordServerEnabled;
      case "timezone":
        return localClock.showClock;
      case "quote":
        return localWidgets.quote.enabled;
      case "countdown":
        return localWidgets.countdown.enabled;
      case "spotify":
        return localDiscord.showSpotify;
    }
  })();

  const setSelectedActive = (nextVal: boolean) => {
    switch (selected) {
      case "discord-presence":
        setLocalDiscord((d) => ({ ...d, enabled: nextVal }));
        break;
      case "discord-server":
        setLocalWidgets((w) => ({ ...w, discordServerEnabled: nextVal }));
        break;
      case "timezone":
        setLocalClock((c) => ({ ...c, showClock: nextVal }));
        break;
      case "quote":
        setLocalWidgets((w) => ({ ...w, quote: { ...w.quote, enabled: nextVal } }));
        break;
      case "countdown":
        setLocalWidgets((w) => ({ ...w, countdown: { ...w.countdown, enabled: nextVal } }));
        break;
      case "spotify":
        setLocalDiscord((d) => ({ ...d, showSpotify: nextVal }));
        break;
    }
  };

  const freeCards: { id: FreeWidgetType; label: string; active: boolean; icon: React.ReactNode }[] = [
    {
      id: "discord-presence",
      label: "Discord Presence",
      active: localDiscord.enabled && discordVerified,
      icon: <SocialPlatformIcon platform="discord" className="w-4 h-4 text-white shrink-0" />,
    },
    {
      id: "discord-server",
      label: "Discord Server",
      active: localWidgets.discordServerEnabled && Boolean(localDiscord.serverInvite?.trim()),
      icon: <SocialPlatformIcon platform="discord" className="w-4 h-4 text-white shrink-0" />,
    },
    {
      id: "timezone",
      label: "Clock & Timezone",
      active: localClock.showClock,
      icon: <Clock className="w-4 h-4 text-white shrink-0" />,
    },
    {
      id: "quote",
      label: "Quote / Note",
      active: localWidgets.quote.enabled && Boolean(localWidgets.quote.text.trim()),
      icon: <Quote className="w-4 h-4 text-white shrink-0" />,
    },
    {
      id: "countdown",
      label: "Countdown",
      active: localWidgets.countdown.enabled && Boolean(localWidgets.countdown.targetDate.trim()),
      icon: <Timer className="w-4 h-4 text-white shrink-0" />,
    },
  ];

  const handleRemoveAll = () => {
    setLocalDiscord((d) => ({ ...d, enabled: false, serverInvite: "", showSpotify: false }));
    setLocalClock((c) => ({ ...c, showClock: false }));
    setLocalWidgets((w) => ({
      ...w,
      discordServerEnabled: false,
      quote: { ...w.quote, enabled: false },
      countdown: { ...w.countdown, enabled: false },
    }));
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[600px] max-h-[90dvh] flex flex-col rounded-2xl border border-white/[0.12] bg-[#0B0B0E] shadow-[0_28px_90px_-20px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 pt-5 pb-4 border-b border-white/[0.07] shrink-0">
          <div>
            <h3 className="text-base font-semibold text-white tracking-tight">{t.profileWidget}</h3>
            <p className="text-[11.5px] text-zinc-500 mt-0.5">
              Enable, customize, or remove each widget independently.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.08] transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-4 space-y-4">
          {/* Free Widgets Grid (5 Free Widgets) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[10.5px] font-mono uppercase tracking-wider text-zinc-500">
                Free Widgets (5)
              </span>
              <button
                type="button"
                onClick={handleRemoveAll}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-white transition cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Disable all</span>
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {freeCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setSelected(card.id)}
                  className={`flex flex-col items-start gap-2 p-3 rounded-xl border text-left transition cursor-pointer ${
                    selected === card.id
                      ? "bg-white/[0.1] border-white/30 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "bg-[#111115] border-white/[0.07] text-zinc-400 hover:border-white/15 hover:text-white"
                  }`}
                >
                  <div className="w-full flex items-center justify-between">
                    {card.icon}
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        card.active ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]" : "bg-zinc-600"
                      }`}
                    />
                  </div>
                  <span className="text-xs font-medium truncate w-full">{card.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Separate Premium Widgets Section (ONLY rendered for Premium / Owner accounts) */}
          {hasPremium && (
            <div className="space-y-2 pt-1 border-t border-white/[0.07]">
              <span className="text-[10.5px] font-mono uppercase tracking-wider text-zinc-500">
                Premium Widgets
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setSelected("spotify")}
                  className={`flex flex-col items-start gap-2 p-3 rounded-xl border text-left transition cursor-pointer ${
                    selected === "spotify"
                      ? "bg-white/[0.1] border-white/30 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                      : "bg-[#111115] border-white/[0.07] text-zinc-400 hover:border-white/15 hover:text-white"
                  }`}
                >
                  <div className="w-full flex items-center justify-between">
                    <SocialPlatformIcon platform="spotify" className="w-4 h-4 text-white shrink-0" />
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        localDiscord.showSpotify ? "bg-emerald-400" : "bg-zinc-600"
                      }`}
                    />
                  </div>
                  <span className="text-xs font-medium truncate w-full">Spotify Live</span>
                </button>
              </div>
            </div>
          )}

          {/* Per-Widget Enable / Remove Segmented Pill */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-black border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setSelectedActive(true)}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                isSelectedActive ? "bg-white text-black shadow-sm" : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              {t.enabled}
            </button>
            <button
              type="button"
              onClick={() => setSelectedActive(false)}
              className={`py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                !isSelectedActive ? "bg-white text-black shadow-sm" : "text-zinc-500 hover:text-zinc-200"
              }`}
            >
              Remove / Off
            </button>
          </div>

          {/* Live Monochrome Widget Preview */}
          <div className="rounded-xl border border-white/[0.07] bg-black/75 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-zinc-500">
              <span>Live Widget Preview</span>
              <span>{isSelectedActive ? "VISIBLE" : "HIDDEN"}</span>
            </div>

            {selected === "discord-presence" && (
              <div className="rounded-xl border border-white/[0.1] bg-[#0F0F13] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="relative w-9 h-9 rounded-full bg-white/[0.08] border border-white/15 flex items-center justify-center shrink-0">
                    <SocialPlatformIcon platform="discord" className="w-4 h-4 text-white" />
                    {localDiscord.syncStatusDot && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0F0F13]" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">Live Discord Presence</div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {localDiscord.showActivities
                        ? "Online · Syncing games, status & avatar"
                        : "Online · Status & avatar synced"}
                    </div>
                  </div>
                </div>
                <span className="font-mono text-[10px] px-2 py-0.5 rounded-md bg-white/[0.06] text-zinc-300 shrink-0">
                  {localDiscord.enabled ? "LIVE" : "OFF"}
                </span>
              </div>
            )}

            {selected === "discord-server" && (
              <div
                className="rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all"
                style={{
                  backgroundColor: (() => {
                    const hex = (localWidgets.discordServerBgColor || "#0A0A0D").replace("#", "");
                    if (!/^[0-9a-fA-F]{6}$/.test(hex)) return `rgba(10,10,13,${localWidgets.discordServerOpacity})`;
                    const r = parseInt(hex.slice(0, 2), 16);
                    const g = parseInt(hex.slice(2, 4), 16);
                    const b = parseInt(hex.slice(4, 6), 16);
                    return `rgba(${r},${g},${b},${localWidgets.discordServerOpacity})`;
                  })(),
                  border: `1px solid rgba(255,255,255,${localWidgets.discordServerBorderOpacity})`,
                  filter:
                    localWidgets.discordServerContrast !== 100
                      ? `contrast(${localWidgets.discordServerContrast}%)`
                      : undefined,
                }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.08] border border-white/15 flex items-center justify-center shrink-0">
                    <SocialPlatformIcon platform="discord" className="w-4 h-4 text-white" />
                  </div>
                  <div className="min-w-0">
                    <div
                      className="text-xs font-semibold truncate"
                      style={{ color: localWidgets.discordServerTextColor }}
                    >
                      {localDiscord.serverInvite?.trim() ? "Discord Community Card" : "Official DEATHLOG Server"}
                    </div>
                    {localWidgets.discordServerShowStats && (
                      <div
                        className="text-[10.5px] font-mono opacity-75 truncate"
                        style={{ color: localWidgets.discordServerTextColor }}
                      >
                        ● Live Online &amp; Member Counter
                      </div>
                    )}
                  </div>
                </div>
                <span
                  className="px-3 py-1 rounded-lg text-[11px] font-semibold shrink-0"
                  style={{
                    backgroundColor: localWidgets.discordServerButtonColor,
                    color: localWidgets.discordServerButtonTextColor,
                  }}
                >
                  {localWidgets.discordServerButtonLabel.trim() || "Join"}
                </span>
              </div>
            )}

            {selected === "timezone" && (
              <div className="rounded-xl border border-white/[0.1] bg-[#0F0F13] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Clock className="w-4 h-4 text-zinc-300 shrink-0" />
                  <span className="text-xs text-zinc-200 truncate">
                    {localClock.location.trim() || "Local Time"} ({localClock.timezone || "UTC"})
                  </span>
                </div>
                <span className="font-mono text-xs text-white font-semibold shrink-0">
                  {new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: localClock.clockFormat === "12h",
                  })}
                </span>
              </div>
            )}

            {selected === "quote" && (
              <QuoteNoteWidget
                config={{
                  ...localWidgets.quote,
                  enabled: true,
                  text: localWidgets.quote.text.trim() || "Write your own quote, mood, or note here...",
                }}
              />
            )}

            {selected === "countdown" && (
              <CountdownWidget
                config={{
                  ...localWidgets.countdown,
                  enabled: true,
                  targetDate:
                    localWidgets.countdown.targetDate.trim() ||
                    new Date(Date.now() + 86400 * 3 * 1000).toISOString(),
                }}
              />
            )}

            {selected === "spotify" && hasPremium && (
              <div className="rounded-xl border border-white/[0.1] bg-[#0F0F13] px-3.5 py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                    {localDiscord.spotifyLabel || "Listening to Spotify"} · {localDiscord.spotifyStyle}
                  </div>
                  <div className="text-xs font-semibold text-white truncate mt-0.5">
                    Live Track Sync
                  </div>
                </div>
                <SocialPlatformIcon platform="spotify" className="w-4 h-4 text-white shrink-0" />
              </div>
            )}
          </div>

          {/* Per-Widget Customization Controls */}
          {selected === "discord-presence" && (
            <div className="space-y-2">
              {!discordVerified && (
                <div className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 text-xs text-zinc-400">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onConnectDiscord();
                    }}
                    className="text-white hover:underline underline-offset-2 font-medium cursor-pointer"
                  >
                    Connect Discord in Settings
                  </button>{" "}
                  to sync live presence &amp; activity.
                </div>
              )}
              <MiniToggle
                label="Use Discord Avatar"
                checked={localDiscord.useDiscordAvatar}
                onChange={(v) => setLocalDiscord((d) => ({ ...d, useDiscordAvatar: v }))}
              />
              <MiniToggle
                label="Show Discord Avatar Decoration"
                checked={localDiscord.showAvatarDecoration}
                onChange={(v) => setLocalDiscord((d) => ({ ...d, showAvatarDecoration: v }))}
              />
              <MiniToggle
                label="Sync Online Status Dot"
                checked={localDiscord.syncStatusDot}
                onChange={(v) => setLocalDiscord((d) => ({ ...d, syncStatusDot: v }))}
              />
              <MiniToggle
                label="Show Live Games &amp; Activities"
                checked={localDiscord.showActivities}
                onChange={(v) => setLocalDiscord((d) => ({ ...d, showActivities: v }))}
              />
            </div>
          )}

          {selected === "discord-server" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-[11px] text-zinc-400">Discord Server Invite URL</label>
                  <button
                    type="button"
                    onClick={() => {
                      setLocalDiscord((d) => ({ ...d, serverInvite: DISCORD_INVITE_URL }));
                      setLocalWidgets((w) => ({ ...w, discordServerEnabled: true }));
                    }}
                    className="text-[11px] text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
                  >
                    Use official DEATHLOG invite
                  </button>
                </div>
                <input
                  className="dl-input font-mono text-xs"
                  value={localDiscord.serverInvite ?? ""}
                  onChange={(e) =>
                    setLocalDiscord((d) => ({ ...d, serverInvite: e.target.value }))
                  }
                  placeholder="https://discord.gg/rJCVxDmkm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Button Label</label>
                  <input
                    className="dl-input text-xs"
                    maxLength={24}
                    value={localWidgets.discordServerButtonLabel}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({ ...w, discordServerButtonLabel: e.target.value }))
                    }
                    placeholder="Join"
                  />
                </div>
                <div className="flex items-end">
                  <MiniToggle
                    label="Show Member Counts"
                    checked={localWidgets.discordServerShowStats}
                    onChange={(v) =>
                      setLocalWidgets((w) => ({ ...w, discordServerShowStats: v }))
                    }
                  />
                </div>
              </div>

              {/* Full Color Controls */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  {
                    label: "Card Bg",
                    value: localWidgets.discordServerBgColor,
                    onChange: (v: string) =>
                      setLocalWidgets((w) => ({ ...w, discordServerBgColor: v })),
                  },
                  {
                    label: "Text",
                    value: localWidgets.discordServerTextColor,
                    onChange: (v: string) =>
                      setLocalWidgets((w) => ({ ...w, discordServerTextColor: v })),
                  },
                  {
                    label: "Button",
                    value: localWidgets.discordServerButtonColor,
                    onChange: (v: string) =>
                      setLocalWidgets((w) => ({ ...w, discordServerButtonColor: v })),
                  },
                  {
                    label: "Btn Text",
                    value: localWidgets.discordServerButtonTextColor,
                    onChange: (v: string) =>
                      setLocalWidgets((w) => ({ ...w, discordServerButtonTextColor: v })),
                  },
                ].map((c) => (
                  <div
                    key={c.label}
                    className="dl-studio-subcard flex items-center gap-2 rounded-xl px-2.5 py-1.5"
                  >
                    <StudioColorPicker
                      value={c.value}
                      onChange={c.onChange}
                      compact
                      title={c.label}
                    />
                    <span className="text-[11px] text-zinc-300 truncate">{c.label}</span>
                  </div>
                ))}
              </div>

              {/* Opacity, Contrast & Border Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-zinc-400">Opacity</span>
                    <span className="font-mono text-white">
                      {Math.round(localWidgets.discordServerOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={100}
                    value={Math.round(localWidgets.discordServerOpacity * 100)}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({
                        ...w,
                        discordServerOpacity: Number(e.target.value) / 100,
                      }))
                    }
                    className="w-full accent-white cursor-pointer"
                  />
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-zinc-400">Contrast</span>
                    <span className="font-mono text-white">{localWidgets.discordServerContrast}%</span>
                  </div>
                  <input
                    type="range"
                    min={70}
                    max={150}
                    value={localWidgets.discordServerContrast}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({
                        ...w,
                        discordServerContrast: Number(e.target.value),
                      }))
                    }
                    className="w-full accent-white cursor-pointer"
                  />
                </div>

                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2 space-y-1">
                  <div className="flex items-center justify-between text-[10.5px]">
                    <span className="text-zinc-400">Border</span>
                    <span className="font-mono text-white">
                      {Math.round(localWidgets.discordServerBorderOpacity * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={50}
                    value={Math.round(localWidgets.discordServerBorderOpacity * 100)}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({
                        ...w,
                        discordServerBorderOpacity: Number(e.target.value) / 100,
                      }))
                    }
                    className="w-full accent-white cursor-pointer"
                  />
                </div>
              </div>
            </div>
          )}

          {selected === "timezone" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">City / Location</label>
                  <input
                    className="dl-input text-xs"
                    value={localClock.location}
                    onChange={(e) => setLocalClock((c) => ({ ...c, location: e.target.value }))}
                    placeholder="Tokyo, New York, Madrid..."
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Timezone</label>
                  <input
                    className="dl-input font-mono text-xs"
                    value={localClock.timezone}
                    onChange={(e) => setLocalClock((c) => ({ ...c, timezone: e.target.value }))}
                    placeholder="America/New_York"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Clock Format</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["12h", "24h"] as const).map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => setLocalClock((c) => ({ ...c, clockFormat: fmt }))}
                      className={`py-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        localClock.clockFormat === fmt
                          ? "bg-white text-black border-white font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white"
                      }`}
                    >
                      {fmt === "12h" ? "12-hour (AM/PM)" : "24-hour"}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selected === "quote" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Header Label</label>
                  <input
                    className="dl-input text-xs"
                    maxLength={32}
                    value={localWidgets.quote.label}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({
                        ...w,
                        quote: { ...w.quote, label: e.target.value },
                      }))
                    }
                    placeholder="Currently / Mood / Quote"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Author (optional)</label>
                  <input
                    className="dl-input text-xs"
                    maxLength={48}
                    value={localWidgets.quote.author}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({
                        ...w,
                        quote: { ...w.quote, author: e.target.value },
                      }))
                    }
                    placeholder="Name or source"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Quote / Note Text</label>
                <textarea
                  rows={2}
                  maxLength={180}
                  className="dl-input text-xs resize-none"
                  value={localWidgets.quote.text}
                  onChange={(e) =>
                    setLocalWidgets((w) => ({
                      ...w,
                      quote: { ...w.quote, text: e.target.value },
                    }))
                  }
                  placeholder="Write a quote, status note, or message..."
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Card Style</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["glass", "minimal", "pill"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setLocalWidgets((w) => ({
                          ...w,
                          quote: { ...w.quote, style: st },
                        }))
                      }
                      className={`py-2 rounded-xl border text-xs font-medium capitalize transition cursor-pointer ${
                        localWidgets.quote.style === st
                          ? "bg-white text-black border-white font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              {localWidgets.quote.style !== "minimal" && (() => {
                const iconSize = quoteIconSizeFor(
                  localWidgets.quote.style,
                  localWidgets.quote.iconSize
                );
                const iconOffsetY = quoteIconOffsetFor(localWidgets.quote.iconOffsetY);
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] text-zinc-400">
                          Icon Size
                        </label>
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
                        aria-label="Quote icon size"
                        onChange={(e) =>
                          setLocalWidgets((w) => ({
                            ...w,
                            quote: { ...w.quote, iconSize: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-white cursor-pointer"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-[11px] text-zinc-400">
                          Icon Vertical Position
                        </label>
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
                        aria-label="Quote icon vertical position"
                        onChange={(e) =>
                          setLocalWidgets((w) => ({
                            ...w,
                            quote: { ...w.quote, iconOffsetY: Number(e.target.value) },
                          }))
                        }
                        className="w-full accent-white cursor-pointer"
                      />
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {selected === "countdown" && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Event Title</label>
                  <input
                    className="dl-input text-xs"
                    maxLength={48}
                    value={localWidgets.countdown.title}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({
                        ...w,
                        countdown: { ...w.countdown, title: e.target.value },
                      }))
                    }
                    placeholder="Birthday, Drop, Launch..."
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">Completed Badge</label>
                  <input
                    className="dl-input text-xs"
                    maxLength={48}
                    value={localWidgets.countdown.completedText}
                    onChange={(e) =>
                      setLocalWidgets((w) => ({
                        ...w,
                        countdown: { ...w.countdown, completedText: e.target.value },
                      }))
                    }
                    placeholder="LIVE NOW"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Target Date &amp; Time</label>
                <input
                  type="datetime-local"
                  className="dl-input font-mono text-xs"
                  value={localWidgets.countdown.targetDate}
                  onChange={(e) =>
                    setLocalWidgets((w) => ({
                      ...w,
                      countdown: { ...w.countdown, targetDate: e.target.value },
                    }))
                  }
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Timer Style</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["glass", "compact"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() =>
                        setLocalWidgets((w) => ({
                          ...w,
                          countdown: { ...w.countdown, style: st },
                        }))
                      }
                      className={`py-2 rounded-xl border text-xs font-medium capitalize transition cursor-pointer ${
                        localWidgets.countdown.style === st
                          ? "bg-white text-black border-white font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {selected === "spotify" && hasPremium && (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Header Label</label>
                <input
                  className="dl-input text-xs"
                  maxLength={40}
                  value={localDiscord.spotifyLabel}
                  onChange={(e) =>
                    setLocalDiscord((d) => ({ ...d, spotifyLabel: e.target.value }))
                  }
                  placeholder="Listening to Spotify"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Card Style</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {(["glass", "minimal", "vinyl", "banner"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setLocalDiscord((d) => ({ ...d, spotifyStyle: st }))}
                      className={`py-2 rounded-xl border text-xs font-medium capitalize transition cursor-pointer ${
                        localDiscord.spotifyStyle === st
                          ? "bg-white text-black border-white font-semibold"
                          : "bg-white/[0.03] border-white/[0.08] text-zinc-400 hover:text-white"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
              <MiniToggle
                label="Show Album Cover"
                checked={localDiscord.spotifyShowCover}
                onChange={(v) => setLocalDiscord((d) => ({ ...d, spotifyShowCover: v }))}
              />
              <MiniToggle
                label="Show Live Progress Bar"
                checked={localDiscord.spotifyShowProgress}
                onChange={(v) => setLocalDiscord((d) => ({ ...d, spotifyShowProgress: v }))}
              />
              <MiniToggle
                label="Show Animated Equalizer"
                checked={localDiscord.spotifyShowEqualizer}
                onChange={(v) => setLocalDiscord((d) => ({ ...d, spotifyShowEqualizer: v }))}
              />
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 px-5 sm:px-6 py-4 border-t border-white/[0.07] bg-[#09090C] shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-zinc-200 transition cursor-pointer"
          >
            {t.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              onApply({
                profile: localClock,
                discord: localDiscord,
                widgets: localWidgets,
              });
              onClose();
            }}
            className="px-5 py-2 rounded-full bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition cursor-pointer shadow-[0_0_20px_rgba(255,255,255,0.18)]"
          >
            {t.apply}
          </button>
        </div>
      </div>
    </div>
  );
}
