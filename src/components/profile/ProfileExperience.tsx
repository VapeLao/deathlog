"use client";

import { CanvasInnerSurface } from "@/components/profile/CanvasInnerSurface";
import { CardSurfaceFx } from "@/components/profile/CardSurfaceFx";
import { CanvasCardBanner } from "@/components/profile/CanvasCardBanner";
import { CardAudioHalo } from "@/components/profile/CardAudioHalo";
import { SocialSurfaceBeam } from "@/components/profile/SocialSurfaceMedia";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { ArrowUpRight, BadgeCheck, Check, Clock, Copy, Eye, MapPin, Play, Share2, Volume2, X } from "lucide-react";
import { alignCanvasRect } from "@/lib/canvas-alignment";
import { isSafeMediaUrl, ProfileConfig, SocialLink, type ContainerStyle } from "@/lib/types";
import { useDiscordLive } from "@/lib/use-discord-live";
import { useSpotifyColor } from "@/lib/use-spotify-color";
import { resolveContainerStyle } from "@/lib/container-style";
import { avatarRingMaxForLayout } from "@/lib/avatar-ring";
import {
  resolveSeparatorLine,
  separatorRgba,
  type SeparatorLineId,
} from "@/lib/card-separators";
import { BadgeVectorIcon, SocialPlatformIcon, SOCIAL_PLATFORMS } from "@/components/icons/BrandIcons";
import { BackgroundCanvas } from "./BackgroundCanvas";
import { AnimatedBioText } from "./AnimatedBioText";
import { TypewriterText } from "./TypewriterText";
import { IosVolumeControl } from "./IosVolumeControl";
import { LiveActivityStrip } from "./LiveActivityStrip";
import { DiscordServerCard } from "./DiscordServerCard";
import {
  CountdownWidget,
  LiveClockWidget,
  MilestoneWidget,
  NameMCCharacter,
  PlatformCardWidget,
  QuoteNoteWidget,
  RobloxCharacter,
  VisualizerWidget,
} from "./CustomProfileWidgets";
import { hidesNativeCursor, MouseEffectsLayer } from "./MouseEffectsLayer";
import { MusicPlayerDock } from "./MusicPlayerDock";
import { ProfileOverlayFx } from "./ProfileOverlayFx";
import { ProfileShaderLayer } from "./ProfileShaderLayer";
import { StyledContainer } from "./StyledContainer";
import { parseMusicEmbedUrl } from "@/lib/music-embed";
import { getProfileFontCss } from "@/lib/fonts";
import { buildSocialGlass, resolveSocialTextColor } from "@/lib/social-glass";
import { normalizeGlowColor } from "@/lib/glow-color";
import { getCardLayoutFlags, isTransparentMinimalCard } from "@/lib/card-layout";
import { mergeMobilePresetEntries } from "@/lib/preset-presentation";
import { ProfileFontLoader } from "@/components/studio/FontPicker";
import {
  buildItemBoxStyle,
  canvasTransformStyle,
  CUSTOM_STAGE_H,
  CUSTOM_STAGE_W,
  hasConfiguredMusic,
  parseCanvasItemKey,
  resolveAnchorCoords,
  resolveCanvasLinkGroups,
  resolveCustomCanvas,
  resolveMusicAnchorStyle,
  selectBadgesForItem,
  selectLinksForItem,
} from "@/lib/custom-canvas";

interface Props {
  config: ProfileConfig;
  totalViews: number;
  previewMode?: boolean;
  fullScreenPreview?: boolean;
  /** Use the public mobile viewport layout inside a contained live preview. */
  mobileCanvasPreview?: boolean;
  onMobileMove?: (positions: Record<string, { x: number; y: number }>) => void;
  onMobileResizeWidth?: (id: string, width: number, x: number, widgetScale?: number, y?: number) => void;
  onMobileResizeCard?: (height: number, y: number) => void;
  mobileSelection?: string | null;
  mobileSelectedIds?: string[];
  renderMobileTransformControls?: (id: string) => React.ReactNode;
  onMobileSelect?: (ids: string[]) => void;
  onMobileDelete?: (id: string) => void;
  onMobileEditText?: (id: string) => void;
  /** Named card-preset live preview: expose containers for select/drag editing. */
  presetEdit?: boolean;
  disableContainerTilt?: boolean;
  presetSelected?: string | null;
  /** Container currently being dragged in preset edit: pause its 3D tilt. */
  presetDraggingId?: string | null;
  /** Let preset content overflow the scrollport while the host stage adds dynamic padding. */
  presetOverflowVisible?: boolean;
  /** Render the profile background/shader inside this component (disabled when a host draws it full-frame). */
  renderBackground?: boolean;
  cardOnly?: boolean;
  forceShowIntro?: boolean;
  profileSlug?: string;
  uid?: number;
  previewApiBase?: string;
  /** Whether the profile owner has a verified Discord connection (defaults to true for legacy previews). */
  discordVerified?: boolean;
  /** Fallback Discord avatar URL (e.g. stored on the member row) used when live presence is unavailable. */
  discordAvatarUrl?: string;
  /**
   * Owner-only manual status dot (profile.statusDot) remains available when Discord is off.
   * Member profiles must not fall back to the schema default dot without live Discord presence.
   */
  allowManualStatusDot?: boolean;
  /** Reports the active track's available lyric-line count (null when loading/unavailable). */
  onLyricsLineCountChange?: (count: number | null) => void;
  /** Silent lightweight preview mode for landing page showcase cards (no hidden iframes or live polling). */
  staticPreview?: boolean;
}

const STAGE_WIDTH = 900;

const STATUS_DOT_COLOR: Record<ProfileConfig["profile"]["statusDot"], string> = {
  online: "#34D399",
  idle: "#FBBF24",
  dnd: "#FB7185",
  offline: "#64748B",
  none: "transparent",
};

function hexToRgb(hex: string, fallback = "11, 12, 20"): string {
  const clean = hex.replace("#", "").trim();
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

export function ProfileExperience({
  config,
  totalViews,
  previewMode = false,
  fullScreenPreview = false,
  mobileCanvasPreview = false,
  onMobileMove,
  onMobileResizeCard,
  onMobileResizeWidth,
  mobileSelection,
  mobileSelectedIds = [],
  renderMobileTransformControls,
  onMobileSelect,
  onMobileDelete,
  onMobileEditText,
  presetEdit = false,
  disableContainerTilt = false,
  presetSelected = null,
  presetDraggingId = null,
  presetOverflowVisible = false,
  renderBackground = true,
  cardOnly = false,
  forceShowIntro = false,
  profileSlug,
  uid,
  previewApiBase = "/admin/api",
  discordVerified = true,
  discordAvatarUrl,
  allowManualStatusDot = true,
  onLyricsLineCountChange,
  staticPreview = false,
}: Props) {
  const { profile, intro, background, appearance, music, socials, badges, discord } = config;
  const discordConnected = discordVerified !== false;
  const [entered, setEntered] = useState(!intro.enabled || cardOnly || (previewMode && !forceShowIntro));
  const [autoPlaySignal, setAutoPlaySignal] = useState(0);
  const [videoMuted, setVideoMuted] = useState(
    previewMode || !background.videoAudio || !intro.enabled
  );
  const [videoVol, setVideoVol] = useState(background.videoVolume ?? 0.7);
  const [localClock, setLocalClock] = useState("");
  const [localDate, setLocalDate] = useState("");
  const [copiedNotice, setCopiedNotice] = useState("");
  const [typedName, setTypedName] = useState(profile.displayName);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [hoveredBadgeId, setHoveredBadgeId] = useState<string | null>(null);
  const [hoveredBadgePoint, setHoveredBadgePoint] = useState<{ x: number; y: number } | null>(null);
  const [uidTooltipOpen, setUidTooltipOpen] = useState(false);
  const uidTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const beatContainerRef = useRef<HTMLDivElement | null>(null);
  const [stageViewport, setStageViewport] = useState(() => mobileCanvasPreview ? { w: 390, h: 760 } : { w: 0, h: 0 });
  const [mobileGuides, setMobileGuides] = useState<{ x?: number; y?: number }>({});
  const lastMobileTap = useRef<{ id: string; time: number } | null>(null);
  const mobilePreviewViewportRef = useRef<HTMLDivElement | null>(null);

  // Mobile shows the exact same desktop composition scaled down to fit the screen width;
  // only the containers resize with the display.
  useEffect(() => {
    if (mobileCanvasPreview) {
      const el = mobilePreviewViewportRef.current;
      if (!el) return;
      const update = () => {
        const rect = el.getBoundingClientRect();
        if (rect.width && rect.height) setStageViewport({ w: rect.width, h: rect.height });
      };
      update();
      const observer = new ResizeObserver(update);
      observer.observe(el);
      return () => observer.disconnect();
    }
    if (previewMode || cardOnly) return;
    const update = () => setStageViewport({ w: window.innerWidth, h: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, [previewMode, cardOnly, mobileCanvasPreview]);
  const mobileCustomLayout = Boolean(config.customCanvas?.enabled) &&
    (mobileCanvasPreview || (!previewMode && !cardOnly && stageViewport.w > 0 && stageViewport.w < 640));
  const stageWidth = mobileCustomLayout
    ? Math.max(430, (config.customCanvas?.cardW ?? 500) + 48)
    : STAGE_WIDTH;
  const stageScale = stageViewport.w > 0 ? Math.min(1, stageViewport.w / stageWidth) : 1;
  const useScaledStage = mobileCanvasPreview || mobileCustomLayout || (!previewMode && !cardOnly && stageScale < 1);

  useEffect(() => {
    if (previewMode || cardOnly || entered) return;
    const body = document.body;
    const root = document.documentElement;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    body.style.overflow = "hidden";
    root.style.overflow = "hidden";
    return () => {
      body.style.overflow = previousBodyOverflow;
      root.style.overflow = previousRootOverflow;
    };
  }, [entered, previewMode, cardOnly]);

  // Public profile only (never studio previews/cards): block drag-select, image dragging,
  // mobile long-press callouts, the native context menu and the usual DevTools / view-source / save shortcuts.
  const lockProfileInteractions = !previewMode && !cardOnly;

  useEffect(() => {
    if (!lockProfileInteractions) return;
    const bodyClass = "dl-profile-locked";
    document.body.classList.add(bodyClass);

    const isEditableTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest("input, textarea, [contenteditable]:not([contenteditable='false'])")
      );
    };

    const isBlockedShortcut = (e: KeyboardEvent): boolean => {
      const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
      if (key === "F12") return true;
      if (e.metaKey && e.altKey && key === "I") return true;
      if (!e.ctrlKey && !e.metaKey) return false;
      if (e.shiftKey) return key === "I" || key === "J" || key === "C" || key === "K";
      return key === "U" || key === "S";
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };
    const onDragStart = (e: DragEvent) => {
      e.preventDefault();
    };
    const onSelectStart = (e: Event) => {
      if (!isEditableTarget(e.target)) e.preventDefault();
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isBlockedShortcut(e)) return;
      e.preventDefault();
      e.stopPropagation();
    };

    document.addEventListener("contextmenu", onContextMenu, true);
    document.addEventListener("dragstart", onDragStart, true);
    document.addEventListener("selectstart", onSelectStart, true);
    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      document.removeEventListener("contextmenu", onContextMenu, true);
      document.removeEventListener("dragstart", onDragStart, true);
      document.removeEventListener("selectstart", onSelectStart, true);
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.classList.remove(bodyClass);
    };
  }, [lockProfileInteractions]);

  const handleToggleUid = () => {
    if (uid === undefined) return;
    if (uidTimerRef.current) clearTimeout(uidTimerRef.current);
    setUidTooltipOpen((prev) => {
      const next = !prev;
      if (next) {
        uidTimerRef.current = setTimeout(() => setUidTooltipOpen(false), 3500);
      }
      return next;
    });
  };

  useEffect(() => {
    return () => {
      if (uidTimerRef.current) clearTimeout(uidTimerRef.current);
    };
  }, []);

  const [embedOpen, setEmbedOpen] = useState(false);
  const [embedIdx, setEmbedIdx] = useState(0);

  // Real-time WebSocket Discord presence (<200ms updates for Spotify, games, avatar & status)
  const discordPresence = useDiscordLive(
    Boolean(!staticPreview && discord?.enabled && discordConnected),
    discord?.userId ?? "",
    previewMode,
    previewApiBase,
    profileSlug
  );

  // Phase 2: Spotify Color-Sync — dynamically tints accent to match currently playing Spotify cover
  const effectiveAccent = useSpotifyColor(
    discordPresence?.spotify?.albumArtUrl,
    Boolean(discord?.enabled && discordConnected && discord?.spotifyColorSync && discordPresence?.ok),
    appearance.accentColor
  );

  const effectiveStatusText =
    profile.statusText ||
    (discord?.enabled && discordConnected && discordPresence?.ok && discordPresence.customStatus
      ? discordPresence.customStatus
      : "");

  const fallbackDiscordAvatar =
    discordAvatarUrl && isSafeMediaUrl(discordAvatarUrl) ? discordAvatarUrl.trim() : "";

  const effectiveAvatarUrl =
    discordConnected && discord?.enabled && discord.useDiscordAvatar
      ? (discordPresence?.ok && discordPresence.avatarUrl) ||
        fallbackDiscordAvatar ||
        profile.avatarUrl
      : profile.avatarUrl;

  const effectiveAvatarDecoration =
    discordConnected &&
    discord?.enabled &&
    discord.useDiscordAvatar &&
    discord.showAvatarDecoration &&
    discordPresence?.ok &&
    discordPresence.avatarDecorationUrl
      ? discordPresence.avatarDecorationUrl
      : undefined;

  const effectiveStatusDot: ProfileConfig["profile"]["statusDot"] =
    discordConnected && discord?.enabled && discord.syncStatusDot && discordPresence?.ok
      ? discordPresence.status
      : "none";

  useEffect(() => {
    setVideoVol(background.videoVolume ?? 0.7);
  }, [background.videoVolume]);

  // If intro is disabled on public profile and videoAudio is enabled, unmute seamlessly on first click
  useEffect(() => {
    if (previewMode || intro.enabled || background.type !== "video" || !background.videoAudio) return;
    const unlock = () => {
      setVideoMuted(false);
      setAutoPlaySignal((s) => s + 1);
      window.removeEventListener("pointerdown", unlock);
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [previewMode, intro.enabled, background.type, background.videoAudio]);

  const [milestoneLiveCount, setMilestoneLiveCount] = useState<number | null>(null);
  const [spotifyPreview, setSpotifyPreview] = useState<{
    url: string;
    previewUrl: string | null;
    title?: string;
    artist?: string;
    coverUrl?: string;
  } | null>(null);
  const spotifyAudioRef = useRef<HTMLAudioElement | null>(null);
  const [spotifyPlaying, setSpotifyPlaying] = useState(false);

  // Resolve real MP3 preview stream for Spotify links so sound ACTUALLY plays automatically!
  const activeSpotifyUrl = useMemo(() => {
    const list =
      music.embedTracks && music.embedTracks.length > 0
        ? music.embedTracks
        : music.embedUrl
          ? [{ id: "primary", title: "", url: music.embedUrl }]
          : [];
    const cur = list.length > 0 ? list[embedIdx % list.length] : null;
    const u = cur?.url?.trim() || "";
    return u.includes("open.spotify.com") ? u : "";
  }, [music.embedTracks, music.embedUrl, embedIdx]);

  useEffect(() => {
    if (!activeSpotifyUrl) {
      setSpotifyPreview(null);
      return;
    }
    let cancelled = false;
    fetch(`/api/public/spotify-preview?url=${encodeURIComponent(activeSpotifyUrl)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setSpotifyPreview({
            url: activeSpotifyUrl,
            previewUrl: typeof data.previewUrl === "string" ? data.previewUrl : null,
            title: data.title,
            artist: data.artist,
            coverUrl: data.coverUrl,
          });
        }
      })
      .catch(() => {
        if (!cancelled) setSpotifyPreview(null);
      });
    return () => {
      cancelled = true;
    };
  }, [activeSpotifyUrl]);

  useEffect(() => {
    const el = spotifyAudioRef.current;
    if (!el || !spotifyPreview?.previewUrl) return;
    el.volume = 0.55;
    if (entered && !previewMode) {
      el.play()
        .then(() => setSpotifyPlaying(true))
        .catch(() => setSpotifyPlaying(false));
    }
  }, [entered, previewMode, spotifyPreview?.previewUrl]);

  // Auto-fetch live social count for Social Goal Tracker widget when connected to a social platform
  useEffect(() => {
    const ms = config.widgets?.milestone;
    if (!ms?.enabled || !ms.platform || ms.platform === "views" || !ms.handle?.trim()) {
      setMilestoneLiveCount(null);
      return;
    }
    if (ms.autoSync === false) return;
    let cancelled = false;
    fetch(
      `/api/public/social-stats?platform=${encodeURIComponent(ms.platform)}&handle=${encodeURIComponent(ms.handle.trim())}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.count === "number") {
          setMilestoneLiveCount(data.count);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [config.widgets?.milestone?.enabled, config.widgets?.milestone?.platform, config.widgets?.milestone?.handle, config.widgets?.milestone?.autoSync]);

  // Sync intro state in live preview mode
  useEffect(() => {
    if (previewMode) {
      setEntered(!forceShowIntro);
    }
  }, [previewMode, forceShowIntro]);

  // Record genuine public visit once per mount
  useEffect(() => {
    if (previewMode) return;
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "visit",
        referrer: document.referrer || "",
        ...(profileSlug ? { profileSlug } : {}),
      }),
    }).catch(() => {});
  }, [previewMode, profileSlug]);

  // Live timezone clock (12h/24h, optional seconds & date)
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const tz = profile.timezone || undefined;
      try {
        const timeStr = new Intl.DateTimeFormat(profile.clockFormat === "12h" ? "en-US" : "en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          second: profile.clockShowSeconds ? "2-digit" : undefined,
          hour12: profile.clockFormat === "12h",
          timeZone: tz,
        }).format(now);
        setLocalClock(timeStr);

        if (profile.clockShowDate) {
          const dateStr = new Intl.DateTimeFormat("en-US", {
            weekday: "short",
            day: "numeric",
            month: "short",
            timeZone: tz,
          }).format(now);
          setLocalDate(dateStr);
        } else {
          setLocalDate("");
        }
      } catch {
        setLocalClock(
          now.toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            hour12: profile.clockFormat === "12h",
          })
        );
        setLocalDate("");
      }
    };
    updateClock();
    const id = setInterval(updateClock, profile.clockShowSeconds ? 1000 : 15_000);
    return () => clearInterval(id);
  }, [profile.timezone, profile.clockFormat, profile.clockShowSeconds, profile.clockShowDate]);

  const copyText = (text: string, label: string) => {
    if (previewMode) return;
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedNotice(label);
    setTimeout(() => setCopiedNotice(""), 1800);
  };

  // Optional typewriter username effect
  useEffect(() => {
    if (appearance.usernameEffect !== "typewriter") {
      setTypedName(profile.displayName);
      return;
    }
    let idx = 0;
    setTypedName("");
    const timer = setInterval(() => {
      idx++;
      setTypedName(profile.displayName.slice(0, idx));
      if (idx >= profile.displayName.length) clearInterval(timer);
    }, 85);
    return () => clearInterval(timer);
  }, [appearance.usernameEffect, profile.displayName]);

  // Optional animated browser tab title + custom favicon sync
  useEffect(() => {
    if (previewMode) return;
    const customFav = config.seo.faviconUrl?.trim();
    if (customFav) {
      let link = document.querySelector<HTMLLinkElement>("link[rel='icon']");
      if (!link) {
        link = document.createElement("link");
        link.rel = "icon";
        document.head.appendChild(link);
      }
      link.href = customFav;
    }
    const base = config.seo.title || profile.displayName || "deathlog.lol";
    if (!appearance.animatedTabTitle) {
      document.title = base;
      return;
    }
    let step = 1;
    let dir = 1;
    const timer = setInterval(() => {
      document.title = base.slice(0, step) || base[0] || "d";
      step += dir;
      if (step >= base.length) dir = -1;
      if (step <= 1) dir = 1;
    }, 320);
    return () => {
      clearInterval(timer);
      document.title = base;
    };
  }, [previewMode, appearance.animatedTabTitle, config.seo.title, config.seo.faviconUrl, profile.displayName]);

  // Keyboard enter support on intro overlay
  useEffect(() => {
    if (entered || previewMode) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        handleEnter();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered, previewMode]);

  const handleEnter = () => {
    setEntered(true);
    if (!previewMode && background.type === "video" && background.videoAudio) {
      setVideoMuted(false);
    }
    setAutoPlaySignal((s) => s + 1);
  };

  const hasVisibleVerified = useMemo(
    () => badges.some((b) => b.visible && b.id === "official-verified"),
    [badges]
  );
  const verifiedPos = appearance.verifiedPosition ?? "badges";

  const visibleBadges = useMemo(() => {
    const orderList = appearance.badgeOrder ?? [];
    return [...badges]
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
        const ai = orderList.indexOf(aKey);
        const bi = orderList.indexOf(bKey);
        if (ai !== -1 && bi !== -1) return ai - bi;
        if (ai !== -1) return -1;
        if (bi !== -1) return 1;
        return a.order - b.order;
      });
  }, [badges, appearance.badgeOrder, verifiedPos]);

  const visibleSocials = useMemo(
    () => [...socials].filter((s) => s.visible && s.url).sort((a, b) => a.order - b.order),
    [socials]
  );

  const trackClick = (link: SocialLink) => {
    if (previewMode) return;
    fetch("/api/public/analytics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "click",
        linkId: link.id,
        label: link.label,
        platform: link.platform,
        ...(profileSlug ? { profileSlug } : {}),
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const cardRgb = hexToRgb(appearance.cardColor);
  const fontFamily = getProfileFontCss(appearance.fontFamily);

  const safeCursorUrl =
    appearance.customCursorUrl && isSafeMediaUrl(appearance.customCursorUrl)
      ? appearance.customCursorUrl
      : "";

  const cursorStyle =
    hidesNativeCursor(appearance)
      ? "none"
      : appearance.customCursorEnabled && safeCursorUrl
        ? `url("${safeCursorUrl}") 8 8, auto`
        : undefined;

  const customCanvasActive = Boolean(config.customCanvas?.enabled) && !cardOnly;
  const { isCenteredLayout, isMinimal, isWide, isCompact, isMosaicLayout, isLyricsCard } = getCardLayoutFlags(appearance.layout, customCanvasActive);
  const transparentMinimal = isTransparentMinimalCard(isMinimal, appearance.minimalSurfaceEnabled);

  // Alignment of the whole identity block (avatar, name, badges, bio...) and of the bio alone.
  // Lyrics Card is always left-aligned like the reference player, regardless of the older centered defaults.
  const alignMode: "left" | "center" | "right" = isLyricsCard
    ? "left"
    : appearance.contentAlign && appearance.contentAlign !== "auto"
      ? appearance.contentAlign
      : isCenteredLayout
        ? "center"
        : "left";
  const bioAlignMode: "left" | "center" | "right" = isLyricsCard
    ? "left"
    : appearance.bioAlign && appearance.bioAlign !== "auto"
      ? appearance.bioAlign
      : isCenteredLayout
        ? "center"
        : alignMode;
  const isCentered = alignMode === "center";
  const isRight = alignMode === "right";
  const justifyCls = isCentered ? "justify-center" : isRight ? "justify-end" : "";

  const maxWidthClass = isWide
    ? "max-w-[780px]"
    : isCompact
      ? "max-w-[390px]"
      : isLyricsCard
        ? "max-w-[700px]"
        : isMinimal
          ? "max-w-[520px]"
          : isCenteredLayout
            ? "max-w-[500px]"
            : "max-w-[560px]";

  const legacyAvatarPx =
    appearance.avatarSize === "lg"
      ? 96
      : appearance.avatarSize === "sm"
        ? 56
        : isCenteredLayout
          ? 96
          : isLyricsCard
            ? 104
            : isCompact
              ? 64
              : 74;
  const avatarPx = appearance.avatarSizePx ?? legacyAvatarPx;
  const nameFontSizePx = appearance.nameFontSize ?? 28;
  const bioFontSizePx = appearance.bioFontSize ?? 13.5;
  const bioTextStyle: React.CSSProperties = {
    fontSize: `${bioFontSizePx}px`,
    lineHeight: 1.625,
  };

  const customMaxWidthStyle: React.CSSProperties | undefined =
    !isLyricsCard && appearance.cardMaxWidth && appearance.cardMaxWidth >= 320
      ? { maxWidth: `${appearance.cardMaxWidth}px` }
      : undefined;

  const cardPaddingPx = appearance.cardPadding ?? 26;

  // Compact is a capsule: horizontal padding clears the pill curve around the avatar,
  // while vertical padding stays tight so the capsule keeps its slim shape.
  const compactPadY = 16;
  const compactRadius = (avatarPx + compactPadY * 2) / 2;
  const compactCurveInset =
    compactRadius -
    Math.sqrt(Math.max(0, compactRadius * compactRadius - (avatarPx / 2) ** 2));
  const compactPadX = Math.ceil((compactCurveInset + 12) / 4) * 4;

  const resolvedBannerPx = profile.bannerHeight ?? (isLyricsCard ? 130 : 120);
  const lyricsCardPadPx = Math.min(cardPaddingPx, 24);
  const innerPaddingStyle: React.CSSProperties = isCompact
    ? { padding: `${compactPadY}px ${compactPadX}px`, width: "100%" }
    : isLyricsCard
      ? {
          paddingLeft: `${lyricsCardPadPx}px`,
          paddingRight: `${lyricsCardPadPx}px`,
          paddingTop: profile.bannerUrl
            ? `${Math.max(lyricsCardPadPx, Math.max(56, resolvedBannerPx - 52))}px`
            : `${lyricsCardPadPx}px`,
          paddingBottom: music.showPlayer && !isCompact ? "0px" : `${lyricsCardPadPx}px`,
        }
      : {
          padding: `${cardPaddingPx}px`,
          paddingTop: profile.bannerUrl && !transparentMinimal ? "14px" : `${cardPaddingPx}px`,
        };

  const avatarRadiusClass = isLyricsCard
    ? "rounded-full"
    : appearance.avatarShape === "square"
      ? "rounded-xl"
      : appearance.avatarShape === "rounded"
        ? "rounded-2xl"
        : "rounded-full";

  const displayViews = previewMode
    ? (profile.baseViews ?? 0) + totalViews
    : totalViews;

  const borderStyleMode = appearance.borderStyle ?? "subtle";
  const cardSurface = appearance.cardSurface;
  const isTransparentCard = appearance.glassOpacity <= 0.01;
  const cardBorder =
    borderStyleMode === "none" ||
    borderStyleMode === "beam" ||
    (borderStyleMode === "subtle" && appearance.borderOpacity <= 0.005)
      ? "none"
      : borderStyleMode === "glow"
        ? `1px solid ${effectiveAccent}77`
        : borderStyleMode === "gradient"
          ? `1px solid ${effectiveAccent}55`
          : `1px solid rgba(255, 255, 255, ${appearance.borderOpacity})`;

  const resolvedCardBorder = (() => {
    if (!cardSurface || transparentMinimal) return cardBorder;
    if (cardBorder === "none" || cardSurface.borderWidth <= 0) return "none";
    return cardBorder.replace(/^1px/, `${Math.min(6, Math.max(0, cardSurface.borderWidth))}px`);
  })();

  const cardBackground = isTransparentCard
    ? "transparent"
    : transparentMinimal
      ? `rgba(${cardRgb}, ${appearance.glassOpacity * 0.65})`
      : `linear-gradient(165deg, rgba(${cardRgb}, ${appearance.glassOpacity}) 0%, rgba(${cardRgb}, ${Math.min(0.98, appearance.glassOpacity + Math.min(0.14, appearance.glassOpacity * 0.35))}) 100%)`;

  const cardGlowHex = normalizeGlowColor(appearance.cardGlowColor || effectiveAccent);
  const cardHasGlow =
    appearance.cardGlow || borderStyleMode === "glow" || borderStyleMode === "beam";
  let cardShadow =
    isTransparentCard && !appearance.cardGlow && borderStyleMode !== "glow" && borderStyleMode !== "beam"
      ? "none"
      : cardHasGlow
        ? `inset 0 1px 0 rgba(255,255,255,0.09), 0 24px 70px -16px rgba(0,0,0,0.82), 0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55`
        : `inset 0 1px 0 rgba(255,255,255,0.07), 0 24px 70px -16px rgba(0,0,0,0.82)`;
  if (cardSurface && !transparentMinimal) {
    const srgb = hexToRgb(cardSurface.shadowColor, "0, 0, 0");
    cardShadow = `inset 0 1px 0 rgba(255,255,255,0.08), 0 24px ${cardSurface.shadowBlur}px -16px rgba(${srgb}, ${cardSurface.shadowOpacity})${
      cardHasGlow ? `, 0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` : ""
    }`;
  }

  const cardMotionMode = appearance.cardMotion ?? "none";
  const cardMotionClass =
    !presetEdit && cardMotionMode !== "none" ? `dl-card-motion dl-card-motion-${cardMotionMode}` : "";

  const cardStyle: React.CSSProperties = {
    background: transparentMinimal ? "transparent" : cardBackground,
    backdropFilter:
      transparentMinimal || appearance.glassBlur <= 0
        ? "none"
        : `blur(${appearance.glassBlur}px) saturate(145%)`,
    WebkitBackdropFilter:
      transparentMinimal || appearance.glassBlur <= 0
        ? "none"
        : `blur(${appearance.glassBlur}px) saturate(145%)`,
    border: transparentMinimal ? "none" : resolvedCardBorder,
    borderRadius: isCompact ? "9999px" : transparentMinimal ? "0px" : `${appearance.borderRadius}px`,
    boxShadow: transparentMinimal ? (cardHasGlow ? `0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` : "none") : cardShadow,
    ...(cardHasGlow ? { "--dl-glow-only": `0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` } : {}),
    color: appearance.textColor,
    transform:
      appearance.hoverTilt && !disableContainerTilt && presetDraggingId !== "card" && !(presetEdit && presetSelected === "card") && (tilt.x !== 0 || tilt.y !== 0)
        ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`
        : undefined,
    transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1), border-color 600ms ease, box-shadow 600ms ease",
  };

  // Named preset container offsets (moved in the /custom live preview) apply to the
  // main card, floating music player and widget containers for the active layout.
  const useMobilePresetOffsets = mobileCanvasPreview || (!previewMode && stageViewport.w > 0 && stageViewport.w < 640);
  const desktopPresetOffsets = config.customCanvas?.presetOffsets?.[appearance.layout];
  const presetOffsets = useMobilePresetOffsets
    ? mergeMobilePresetEntries(desktopPresetOffsets, config.customCanvas?.presetMobileOffsets?.[appearance.layout])
    : desktopPresetOffsets;
  const presetLinksSeparated = config.customCanvas?.presetLinksSeparated?.[appearance.layout] ?? false;
  const presetHidden = (id: string) => Boolean(
    config.customCanvas?.presetOffsets?.[appearance.layout]?.[id]?.hidden || presetOffsets?.[id]?.hidden
  );
  const presetOffsetStyle = (id: string, preserveCenterY = false): React.CSSProperties | undefined => {
    const off = presetOffsets?.[id];
    if (!off) return undefined;
    const style = {
      width: off.width,
      // Use minHeight on the main card so growing content (such as increasing
      // Visible lyric lines on Lyrics Card) expands the card border naturally
      // instead of overflowing and detaching the embedded player bar.
      ...(off.height !== undefined
        ? id === "card"
          ? { minHeight: off.height }
          : { height: off.height }
        : {}),
      ...canvasTransformStyle(off.style),
      // The Float keyframes use translate, so they need the saved position
      // as their origin. The inline translate also covers reduced motion.
      ...(id === "card" ? { "--dl-card-rest-x": `${off.x}px`, "--dl-card-rest-y": `${off.y}px` } : {}),
    } as React.CSSProperties;
    if (off.x || off.y) {
      style.translate = preserveCenterY
        ? `${off.x}px calc(-50% + ${off.y}px)`
        : `${off.x}px ${off.y}px`;
    }
    return style;
  };
  const presetContainerAttrs = (id: string) => ({
    "data-preset-measure": id,
    ...(presetEdit && !presetHidden(id)
      ? {
          "data-preset-container": id,
          "data-preset-selected": presetSelected === id ? "true" : undefined,
        }
      : {}),
  });

  // Keep the preset's original flow slot while edited content moves or changes size.
  const inPresetSlot = (id: string, node: React.ReactNode, className = "") => {
    const footprint = presetOffsets?.[id]?.footprint;
    const hidden = presetHidden(id);
    // The main card is the primary flow anchor of the profile stack; never trap it inside
    // an outdated absolute footprint box (which would make widgets below overlap after resize
    // or shrink width if captured while a studio sidebar was open).
    if (id === "card" && !hidden) return node;
    if (!footprint && !hidden) return node;
    if (!footprint) {
      return <div key={id} inert aria-hidden="true" className={`invisible ${className}`}>{node}</div>;
    }
    return (
      <div key={id} className={`relative min-w-0 max-w-full ${className}`}
        style={{ width: footprint.width, height: footprint.height }}>
        {!hidden && <div className="pointer-events-none absolute left-0 top-0 w-full [&>*]:pointer-events-auto">{node}</div>}
      </div>
    );
  };

  const renderPresetItem = (id: string, node: React.ReactNode, inline = false) => {
    if (!node) return null;
    const isSeparatedLinks = id === "links" && presetLinksSeparated;
    const offset = presetOffsetStyle(id);
    const style = presetOffsets?.[id]?.style;
    // Render the exact same wrapper box in /custom edit mode and on the live profile page
    // so alignment, width, and text wrapping never shift between preview and My Page.
    const isSmallClickable =
      id === "views" || id === "badges" || id === "share" || id === "meta" || id === "links" || id.startsWith("link:");
    const item = (
      <div {...(isSeparatedLinks ? {} : presetContainerAttrs(id))}
        style={{ ...buildItemBoxStyle(style ? { x: 0, y: 0, style } : undefined), ...(id === "meta" && style?.glow ? { filter: `drop-shadow(0 0 8px ${normalizeGlowColor(style.glowColor || appearance.accentColor)}cc)` } : {}), ...offset }}
        className={`${inline ? "inline-flex min-w-0" : offset?.width ? "w-fit min-w-0" : "w-full min-w-0"} ${presetEdit && presetSelected === id ? "relative z-30" : presetEdit && isLyricsCard && id === "links" ? "relative z-20" : isSmallClickable ? "relative z-10" : ""}`}>{node}</div>
    );
    return isSeparatedLinks ? item : inPresetSlot(id, item, inline ? "inline-block" : "");
  };

  const renderCardSurfaceLayers = (custom = false) => (
    <>
      {cardSurface &&
        (custom || !transparentMinimal) &&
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
                  filter: cardSurface.mediaBlur > 0 ? `blur(${cardSurface.mediaBlur}px)` : undefined,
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
                  filter: cardSurface.mediaBlur > 0 ? `blur(${cardSurface.mediaBlur}px)` : undefined,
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
      {custom && <CanvasCardBanner profile={profile} cardColor={appearance.cardColor} />}
      {custom && <CanvasInnerSurface surface={cardSurface} />}
      {cardSurface && (custom || !transparentMinimal) && (cardSurface.surfaceFx && cardSurface.surfaceFx !== "none" || cardSurface.surfaceFxSparkles) && (
        <CardSurfaceFx
          effect={cardSurface.surfaceFx}
          opacity={cardSurface.surfaceFxOpacity ?? 0.45}
          sparkles={Boolean(cardSurface.surfaceFxSparkles)}
          className="z-0"
        />
      )}
      {borderStyleMode === "beam" && (custom || !isMinimal) && (
        <span
          aria-hidden="true"
          className="dl-beam-border"
          style={{
            background: `conic-gradient(from var(--dl-beam-angle, 0deg), transparent 0deg, transparent 40deg, ${effectiveAccent} 125deg, ${appearance.secondaryAccent} 205deg, transparent 285deg, transparent 360deg)`,
          }}
        />
      )}
    </>
  );

  // Share button customization (Card buttons).
  // "theme" clones the mother card surface exactly: background gradient, backdrop blur,
  // border style/opacity, ambient glow and corner radius. "custom" exposes the same knobs
  // independently and falls back to the card's current values until each one is overridden.
  const shareButtonOn = Boolean(appearance.showShareButton);
  const shareBgMode: "theme" | "glass" | "custom" | "none" =
    appearance.shareButtonBgMode ??
    (appearance.shareButtonBackground === false ? "none" : "glass");
  const shareShowBorder = appearance.shareButtonBorder ?? true;
  const sharePosition = appearance.shareButtonPosition ?? "top-right";
  const shareOffset = appearance.shareButtonOffset ?? 12;
  const shareIconSize = appearance.shareButtonIconSize ?? 12;

  const shareCustomRgb = hexToRgb(appearance.shareButtonBgColor ?? appearance.cardColor);
  const shareCustomOpacity = Math.min(
    1,
    Math.max(
      0,
      (appearance.shareButtonBgOpacity ?? Math.round(appearance.glassOpacity * 100)) / 100
    )
  );
  const shareCustomBlur = appearance.shareButtonBgBlur ?? appearance.glassBlur;
  const shareCustomBorderStyle =
    appearance.shareButtonBorderStyle ??
    (appearance.shareButtonBorder === false ? "none" : (appearance.borderStyle ?? "subtle"));
  const shareCustomBorderOpacity = Math.min(
    0.5,
    Math.max(
      0,
      (appearance.shareButtonBorderOpacity ?? Math.round(appearance.borderOpacity * 100)) / 100
    )
  );
  const shareCustomGlow = appearance.shareButtonGlow ?? appearance.cardGlow;
  const shareCustomRadius = appearance.shareButtonRadius ?? appearance.borderRadius;
  const shareCustomTransparent = shareCustomOpacity <= 0.01;
  const shareCustomBackground = shareCustomTransparent
    ? "transparent"
    : `linear-gradient(165deg, rgba(${shareCustomRgb}, ${shareCustomOpacity}) 0%, rgba(${shareCustomRgb}, ${Math.min(0.98, shareCustomOpacity + Math.min(0.14, shareCustomOpacity * 0.35))}) 100%)`;
  const shareCustomBorder =
    shareCustomBorderStyle === "none" ||
    (shareCustomBorderStyle === "subtle" && shareCustomBorderOpacity <= 0.005)
      ? "none"
      : shareCustomBorderStyle === "glow" || shareCustomBorderStyle === "beam"
        ? `1px solid ${effectiveAccent}77`
        : shareCustomBorderStyle === "gradient"
          ? `1px solid ${effectiveAccent}55`
          : `1px solid rgba(255, 255, 255, ${shareCustomBorderOpacity})`;
  const shareCustomShadow =
    shareCustomTransparent && !shareCustomGlow && shareCustomBorderStyle !== "glow" && shareCustomBorderStyle !== "beam"
      ? "none"
      : shareCustomGlow || shareCustomBorderStyle === "glow" || shareCustomBorderStyle === "beam"
        ? `inset 0 1px 0 rgba(255,255,255,0.09), 0 24px 70px -16px rgba(0,0,0,0.82), 0 0 12px 1px ${normalizeGlowColor(effectiveAccent)}aa, 0 0 28px 2px ${normalizeGlowColor(effectiveAccent)}66`
        : `inset 0 1px 0 rgba(255,255,255,0.07), 0 24px 70px -16px rgba(0,0,0,0.82)`;
  const shareCustomBackdrop =
    shareCustomBlur <= 0 ? "none" : `blur(${shareCustomBlur}px) saturate(145%)`;

  const shareButtonStyle: React.CSSProperties =
    shareBgMode === "theme"
      ? {
          background: cardStyle.background,
          backdropFilter: cardStyle.backdropFilter,
          WebkitBackdropFilter: cardStyle.WebkitBackdropFilter,
          border: cardStyle.border,
          borderRadius: cardStyle.borderRadius,
          boxShadow: cardStyle.boxShadow,
          ...(cardHasGlow ? { "--dl-glow-only": `0 0 12px 1px ${cardGlowHex}aa, 0 0 28px 2px ${cardGlowHex}66` } : {}),
        }
      : shareBgMode === "custom"
        ? {
            background: shareCustomBackground,
            backdropFilter: shareCustomBackdrop,
            WebkitBackdropFilter: shareCustomBackdrop,
            border: shareCustomBorder,
            borderRadius: `${shareCustomRadius}px`,
            boxShadow: shareCustomShadow,
            ...(shareCustomGlow || shareCustomBorderStyle === "glow" || shareCustomBorderStyle === "beam" ? { "--dl-glow-only": `0 0 12px 1px ${normalizeGlowColor(effectiveAccent)}aa, 0 0 28px 2px ${normalizeGlowColor(effectiveAccent)}66` } : {}),
          }
        : shareBgMode === "glass"
          ? {
              background: `rgba(${cardRgb}, ${Math.max(0.85, appearance.glassOpacity)})`,
              border: shareShowBorder ? "1px solid rgba(255, 255, 255, 0.1)" : "none",
              borderRadius: "9999px",
            }
          : { border: "1px solid transparent", borderRadius: "9999px" };

  const renderShareButton = (asCanvasItem = false) => (!asCanvasItem && presetHidden("share") ? null :
    <button
      type="button"
      {...(!asCanvasItem ? presetContainerAttrs("share") : {})}
      data-dl-depth-surface
      data-dl-glow={(shareBgMode === "theme" && cardHasGlow) || (shareBgMode === "custom" && (shareCustomGlow || shareCustomBorderStyle === "glow" || shareCustomBorderStyle === "beam")) || undefined}
      onClick={() =>
        !(previewMode && (presetEdit || onMobileMove)) && copyText(
          typeof window !== "undefined" ? window.location.href : "https://deathlog.lol",
          "Profile link copied"
        )
      }
      className={`p-1.5 rounded-full text-zinc-200 hover:text-white transition cursor-pointer ${
        shareBgMode === "none"
          ? "bg-transparent hover:bg-white/[0.08]"
          : "hover:brightness-125"
      }`}
      style={{
        ...shareButtonStyle,
        ...(!asCanvasItem ? presetOffsetStyle("share") : {}),
        color: appearance.shareButtonIconColor ?? "#E4E4E7",
      }}
      title="Copy profile URL"
    >
      <Share2 style={{ width: `${shareIconSize}px`, height: `${shareIconSize}px` }} />
    </button>
  );

  const entryAnim = appearance.entryAnimation ?? "slide-up";
  const entryInitial =
    entryAnim === "fade"
      ? { opacity: 0, y: 0, scale: 1, filter: "blur(0px)" }
      : entryAnim === "scale"
        ? { opacity: 0, y: 0, scale: 0.92, filter: "blur(0px)" }
        : entryAnim === "blur-in"
          ? { opacity: 0, y: 0, scale: 0.98, filter: "blur(14px)" }
          : { opacity: 0, y: 20, scale: 0.985, filter: "blur(0px)" };
  const entryHidden = { opacity: 0.12, y: 0, scale: 0.97, filter: "blur(0px)" };
  const entryTarget = { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" };
  const entryControls = useAnimationControls();

  // Replay the selected Entrance animation whenever the card enters (public profile after
  // the intro overlay) or the Entrance option changes in the live preview.
  useEffect(() => {
    if (!entered) {
      entryControls.set(entryHidden);
      return;
    }
    entryControls.set(entryInitial);
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => {
        entryControls.start({
          ...entryTarget,
          transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
          // A remaining blur(0px) creates a backdrop root, preventing glass cards
          // from blurring the background after the entrance animation finishes.
          transitionEnd: { filter: "none" },
        });
      });
    });
    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
      entryControls.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entered, entryAnim, entryControls]);

  const renderDisplayName = () => {
    const nameStyle = presetOffsets?.name?.style;
    const nameFontCss = getProfileFontCss(nameStyle?.fontFamily || appearance.nameFontFamily || appearance.fontFamily);
    const nameEffect = nameStyle?.usernameEffect ?? appearance.usernameEffect;
    const nameSize = nameStyle?.nameFontSize ?? nameFontSizePx;
    const baseStyle: React.CSSProperties = {
      color: nameStyle?.textColor || appearance.textColor,
      fontFamily: nameFontCss,
      fontSize: `${nameSize}px`,
      lineHeight: 1.15,
      textShadow:
        (nameStyle?.glow ?? nameEffect === "glow")
          ? `0 0 24px ${normalizeGlowColor(nameStyle?.glowColor || appearance.accentColor)}88`
          : undefined,
    };

    const heading =
      nameEffect === "shimmer" ? (
        <h1
          className="font-bold tracking-tight dl-text-shimmer"
          style={{
            fontFamily: nameFontCss,
            fontSize: `${nameSize}px`,
            lineHeight: 1.15,
            backgroundImage: `linear-gradient(90deg, ${appearance.textColor} 0%, ${appearance.accentColor} 45%, ${appearance.secondaryAccent} 55%, ${appearance.textColor} 100%)`,
            filter: nameStyle?.glow ? `drop-shadow(0 0 8px ${normalizeGlowColor(nameStyle.glowColor || appearance.accentColor)}cc)` : undefined,
          }}
        >
          {profile.displayName}
        </h1>
      ) : (
        <h1 className="font-bold tracking-tight" style={baseStyle}>
          {nameEffect === "typewriter" ? (
            <>
              {nameStyle?.usernameEffect === "typewriter" && appearance.usernameEffect !== "typewriter" ? <AnimatedBioText bio={profile.displayName} animation="typewriter" speedMs={2800} accentColor={appearance.accentColor} /> : typedName}
              <span className="dl-caret ml-0.5 opacity-80" style={{ color: appearance.accentColor }}>
                |
              </span>
            </>
          ) : (
            profile.displayName
          )}
        </h1>
      );

    const vColor = appearance.verifiedColor || "#FFFFFF";
    const vGlow = appearance.verifiedGlow !== false;
    const verifiedMark =
      hasVisibleVerified && (verifiedPos === "left" || verifiedPos === "right") ? (
        <span
          title="Verified"
          className="inline-flex items-center justify-center shrink-0"
          style={{
            color: vColor,
            filter: vGlow ? `drop-shadow(0 0 10px ${vColor}aa)` : undefined,
          }}
        >
          <svg viewBox="0 0 24 24" fill="currentColor" className="w-[22px] h-[22px]" aria-label="Verified">
            <path d="m8.6 22.5-1.9-3.2-3.6-.8.35-3.7L1 12l2.45-2.8-.35-3.7 3.6-.8 1.9-3.2L12 2.95l3.4-1.45 1.9 3.2 3.6.8-.35 3.7L23 12l-2.45 2.8.35 3.7-3.6.8-1.9 3.2-3.4-1.45zm2.35-6.95L16.6 9.9l-1.4-1.45-4.25 4.25-2.15-2.1L7.4 12z" />
          </svg>
        </span>
      ) : null;

    const wrappedHeading = verifiedMark ? (
      <span className="inline-flex items-center gap-2">
        {verifiedPos === "left" && verifiedMark}
        {heading}
        {verifiedPos === "right" && verifiedMark}
      </span>
    ) : (
      heading
    );

    if (uid === undefined) return wrappedHeading;

    return (
      <span className="relative inline-flex items-center">
        <button
          type="button"
          onClick={handleToggleUid}
          title="Click to view UID"
          className="text-left cursor-pointer focus:outline-none hover:opacity-90 active:scale-[0.98] transition"
        >
          {wrappedHeading}
        </button>
        <AnimatePresence>
          {uidTooltipOpen && (
            <motion.span
              initial={{ opacity: 0, y: 6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.94 }}
              transition={{ duration: 0.16 }}
              className="pointer-events-none absolute -top-9 left-1/2 -translate-x-1/2 z-30 whitespace-nowrap rounded-lg border border-white/20 bg-black/90 backdrop-blur-xl px-2.5 py-1 font-mono text-[11px] font-semibold text-white shadow-[0_8px_24px_rgba(0,0,0,0.85)]"
            >
              UID #{uid}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    );
  };

  const renderBadges = () => {
    const badgeStyle = presetOffsets?.badges?.style;
    const picked = badgeStyle?.badgeIds;
    const displayedAll = picked ? visibleBadges.filter((badge) => picked.includes(badge.id)) : visibleBadges;
    if (displayedAll.length === 0) return null;

    const originalColor = badgeStyle?.textColor === "original";
    const badgeOverflowMode = badgeStyle?.badgeOverflow ?? appearance.badgeOverflow ?? "wrap";
    const badgeVisibleCount = badgeStyle?.badgeVisibleCount ?? appearance.badgeVisibleCount ?? 6;
    const showAll = badgeVisibleCount === 0;
    const isMarquee =
      badgeOverflowMode === "marquee" &&
      displayedAll.length > 1;
    const visibleSlots = showAll
      ? displayedAll.length
      : Math.max(2, badgeVisibleCount);
    const badgeColumns = badgeStyle?.columns ?? 0;
    const showDesc = appearance.badgeShowDescriptions ?? true;
    const badgeShimmerOn = badgeStyle?.badgeShimmer ?? appearance.badgeShimmer;
    const shimmerCls = badgeShimmerOn ? "dl-badge-shimmer" : "";
    const badgeGlowFilter = badgeStyle?.glow
      ? `drop-shadow(0 0 8px ${normalizeGlowColor(badgeStyle.glowColor || appearance.accentColor)}dd)`
      : undefined;

    const renderSingleBadge = (
      b: (typeof displayedAll)[number],
      keyStr: string,
      floating = false
    ) => {
      const isOpen = hoveredBadgeId === keyStr;
      const tipBody = (
        <>
          <div className="text-[11px] font-semibold text-white leading-tight">{b.name}</div>
          {showDesc && b.description && (
            <div className="text-[10px] text-zinc-400 mt-0.5 leading-tight">{b.description}</div>
          )}
        </>
      );
      const markPoint = (el: HTMLElement) => {
        const r = el.getBoundingClientRect();
        setHoveredBadgePoint({ x: r.left + r.width / 2, y: r.top });
      };
      return (
        <div
          key={keyStr}
          className="relative shrink-0"
          onMouseEnter={(e) => {
            if (floating) markPoint(e.currentTarget);
            setHoveredBadgeId(keyStr);
          }}
          onMouseLeave={() => setHoveredBadgeId(null)}
        >
          <button
            type="button"
            onClick={(e) => {
              if (floating) markPoint(e.currentTarget);
              setHoveredBadgeId((cur) => (cur === keyStr ? null : keyStr));
            }}
            aria-label={b.name}
            className={`inline-flex items-center justify-center p-0.5 bg-transparent border-0 transition-transform duration-150 hover:scale-115 active:scale-95 cursor-pointer focus:outline-none ${shimmerCls}`}
            style={{ filter: badgeGlowFilter }}
          >
            {b.iconUrl ? (
              <img
                src={b.iconUrl}
                alt={b.name}
                className={`w-5 h-5 object-contain ${
                  !originalColor && b.iconUrl.startsWith("/badges/")
                    ? "grayscale brightness-125 contrast-125"
                    : !originalColor
                      ? "grayscale brightness-125 contrast-125"
                      : ""
                } ${
                  b.id === "official-donor" && appearance.donatorAnimated !== false
                    ? "animate-pulse"
                    : ""
                }`}
              />
            ) : (
              <span
                style={{
                  color: originalColor ? b.color || "#FFFFFF" : "#FFFFFF",
                }}
              >
                <BadgeVectorIcon name={b.iconName} className="w-4 h-4" />
              </span>
            )}
          </button>

          {floating ? (
            isOpen &&
            hoveredBadgePoint &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                className="fixed z-[100] px-3 py-1.5 rounded-xl bg-black/95 backdrop-blur-xl border border-white/15 text-center whitespace-nowrap shadow-[0_12px_30px_rgba(0,0,0,0.9)] pointer-events-none"
                style={{
                  left: hoveredBadgePoint.x,
                  top: hoveredBadgePoint.y - 8,
                  transform: "translate(-50%, -100%)",
                }}
              >
                {tipBody}
              </div>,
              document.body
            )
          ) : (
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 5, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 3, scale: 0.94 }}
                  transition={{ duration: 0.14 }}
                  className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 rounded-xl bg-black/95 backdrop-blur-xl border border-white/15 text-center whitespace-nowrap shadow-[0_12px_30px_rgba(0,0,0,0.9)] z-40 pointer-events-none"
                >
                  {tipBody}
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>
      );
    };

    if (isMarquee) {
      const reps = Math.max(1, Math.ceil((showAll ? 16 : visibleSlots + 2) / displayedAll.length));
      const half = Array.from({ length: reps }, () => displayedAll).flat();
      return (
        <div
          className={`overflow-hidden py-1.5 px-1.5 dl-badge-marquee-mask ${isCentered ? "mx-auto" : isRight ? "ml-auto" : ""}`}
          style={{ width: showAll ? "100%" : undefined, maxWidth: showAll ? "100%" : `${visibleSlots * 30}px` }}
        >
          <div
            className="dl-badge-marquee-track"
            style={{ animationDuration: `${Math.max(8, half.length * 1.5)}s` }}
          >
            {half.map((b, i) => renderSingleBadge(b, `m1-${b.id}-${i}`, true))}
            {half.map((b, i) => renderSingleBadge(b, `m2-${b.id}-${i}`, true))}
          </div>
        </div>
      );
    }

    const displayed = showAll ? displayedAll : displayedAll.slice(0, visibleSlots);
    return (
      <div
        className={`items-center gap-1.5 ${
          badgeColumns > 0 ? "grid" : `flex flex-wrap ${justifyCls}`
        }`}
        style={
          badgeColumns > 0
            ? { gridTemplateColumns: `repeat(${badgeColumns}, minmax(0, 1fr))` }
            : undefined
        }
      >
        {displayed.map((b) => renderSingleBadge(b, b.id))}
      </div>
    );
  };

  const renderBio = () => {
    if (!profile.bio.trim()) return null;
    const style = presetOffsets?.bio?.style;
    const align = style?.bioAlign && style.bioAlign !== "auto" ? style.bioAlign : bioAlignMode;
    return (
      <div className="px-2.5 py-1.5 leading-relaxed break-words"
        style={{
          ...bioTextStyle,
          color: style?.textColor || appearance.textColor,
          fontFamily: style?.fontFamily ? getProfileFontCss(style.fontFamily) : undefined,
          fontSize: style?.bioFontSize ?? bioFontSizePx,
          lineHeight: 1.625,
          textAlign: align,
          columnCount: style?.columns || undefined,
          columnGap: 16,
          textShadow: style?.glow ? `0 0 10px ${normalizeGlowColor(style.glowColor || appearance.accentColor)}88` : undefined,
        }}>
        <AnimatedBioText bio={profile.bio} animation={style?.bioAnimation ?? profile.bioAnimation}
          speedMs={style?.bioSpeedMs ?? profile.bioSpeedMs} accentColor={appearance.accentColor} />
      </div>
    );
  };

  const renderSocials = () => {
    const groupStyle = presetOffsets?.links?.style;
    const groupVisible = groupStyle?.linkIds ? new Set(groupStyle.linkIds) : null;
    const links = visibleSocials.filter((link) => presetLinksSeparated || !groupVisible || groupVisible.has(link.id));
    if (!links.length) return null;

    const gapPx = (groupStyle?.socialGap ?? appearance.socialGap) ?? 6;
    const sizePx = (groupStyle?.socialSize ?? appearance.socialSize) ?? 38;
    const radiusPx = (groupStyle?.socialRadius ?? appearance.socialRadius) ?? 12;
    const hoverFx = (groupStyle?.buttonHoverEffect ?? appearance.buttonHoverEffect) ?? "lift";
    const buttonFinish = (groupStyle?.socialButtonFinish ?? appearance.socialButtonFinish) ?? "glass";
    const socialAlignMode: "left" | "center" | "right" = isLyricsCard
      ? "left"
      : (groupStyle?.socialAlign ?? appearance.socialAlign) === "center" || isCentered
        ? "center"
        : (groupStyle?.socialAlign ?? appearance.socialAlign) === "right" || isRight
          ? "right"
          : "left";
    const alignCls =
      socialAlignMode === "center"
        ? "justify-center"
        : socialAlignMode === "right"
          ? "justify-end"
          : "justify-start";
    const pillContentAlignCls =
      socialAlignMode === "center"
        ? "justify-center"
        : socialAlignMode === "right"
          ? "justify-end"
          : "justify-start";

    const iconTheme =
      (groupStyle?.socialIconTheme ?? appearance.socialIconTheme) ?? (appearance.monochromeSocials ? "custom" : "platform");
    const customIconColor = groupStyle?.textColor || appearance.socialIconColor || appearance.iconColor || "#E4E4F0";
    const themeIconColor = groupStyle?.textColor || appearance.accentColor || "#8B5CF6";
    const linkTextColor = resolveSocialTextColor(
      iconTheme,
      (groupStyle?.socialTextColor ?? appearance.socialTextColor),
      appearance.textColor || "#F4F4F8"
    );

    const defaultLinkStyle = groupStyle?.socialStyle ?? appearance.socialStyle;
    const usesGrid = defaultLinkStyle === "glass-pill" && !isLyricsCard;
    return (
      <div className={usesGrid
        ? `grid grid-cols-2 w-full ${socialAlignMode === "center" ? "max-w-md mx-auto" : ""}`
        : `flex flex-wrap items-center ${alignCls}`} style={{ gap: gapPx }}>
        {links.map((s) => {
          const itemStyle = presetLinksSeparated ? presetOffsets?.[`link:${s.id}`]?.style : undefined;
          const linkStyle = itemStyle?.socialStyle ?? defaultLinkStyle;
          const itemTheme = itemStyle?.socialIconTheme ?? iconTheme;
          const itemHover = itemStyle?.buttonHoverEffect ?? hoverFx;
          const hoverClass =
                itemHover === "scale"
                  ? "hover:scale-110 active:scale-95"
                  : itemHover === "glow"
                    ? "hover:brightness-125 active:scale-95"
                    : itemHover === "magnetic"
                      ? "hover:scale-105 hover:-translate-y-0.5 active:scale-95"
                      : "hover:-translate-y-0.5 active:scale-95";
          const itemSize = itemStyle?.socialSize ?? sizePx;
          const iconSizePx = Math.max(14, Math.round(itemSize * 0.46));
          const col = itemStyle?.textColor || (itemTheme === "platform" ? s.color
            : itemTheme === "custom" ? customIconColor : themeIconColor);
          const usePlatformColor = !itemStyle?.textColor && itemTheme === "platform";
          const itemGlow = Boolean(itemStyle?.glow ?? groupStyle?.glow) || itemHover === "glow";
          const itemGlowShadow = `0 0 16px 2px ${normalizeGlowColor(itemStyle?.glowColor || groupStyle?.glowColor || col)}99`;
          if (linkStyle === "glass-pill") {
            const platformName = SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.name;
            const glass = buildSocialGlass(appearance, {
              themedSurface: cardStyle,
              inheritGlow: itemStyle?.glow ?? groupStyle?.glow,
              variant: "pill",
              finish: itemStyle?.socialButtonFinish ?? buttonFinish,
              glow: Boolean(itemStyle?.glow ?? groupStyle?.glow) || itemHover === "glow",
              glowColor: itemStyle?.glowColor || groupStyle?.glowColor || col,
            });
            const chip = (
              <a
                key={s.id}
                {...(presetLinksSeparated ? presetContainerAttrs(`link:${s.id}`) : {})}
                data-dl-depth-surface
                data-dl-glow={Boolean(glass?.glowShadow) || undefined}
                data-preset-link={presetEdit ? (presetLinksSeparated ? `link:${s.id}` : "links") : undefined}
                href={previewMode ? undefined : s.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  if (previewMode) e.preventDefault();
                  else trackClick(s);
                }}
                style={{
                  ...(presetLinksSeparated ? presetOffsetStyle(`link:${s.id}`) : undefined),
                  borderRadius: `${isLyricsCard ? Math.min(itemStyle?.socialRadius ?? radiusPx, 16) : Math.min(itemStyle?.socialRadius ?? radiusPx, 24)}px`,
                  ...glass.style,
                }}
                className={`group relative flex items-center ${pillContentAlignCls} gap-2 ${
                  isLyricsCard ? "px-2.5 py-1.5" : "px-3 py-2"
                } border overflow-hidden transition-all ${
                  glass.shimmer ? "dl-social-shimmer" : ""
                } ${itemHover === "glow" ? "" : "hover:brightness-110"} ${hoverClass}`}
              >
                {(itemStyle?.socialButtonFinish ?? buttonFinish) === "themed" && borderStyleMode === "beam" && !isMinimal && <SocialSurfaceBeam accent={effectiveAccent} secondary={appearance.secondaryAccent} />}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ borderRadius: "inherit", ...glass.sheenStyle }}
                />
                <div className="relative flex items-center gap-2 min-w-0">
                  <span
                    style={{ color: col }}
                    className={`relative shrink-0 ${glass.shimmer ? "dl-badge-shimmer" : ""}`}
                  >
                    {s.iconUrl ? (
                      <img src={s.iconUrl} alt="" className="w-4 h-4 object-contain" />
                    ) : (
                      <SocialPlatformIcon
                        platform={s.platform}
                        colored={usePlatformColor}
                        className={isLyricsCard ? "w-3.5 h-3.5" : "w-4 h-4"}
                      />
                    )}
                  </span>
                  <span
                    className={`relative font-medium truncate ${
                      isLyricsCard ? "text-[11.5px]" : "text-[13px]"
                    }`}
                    style={{ color: itemStyle?.socialTextColor || groupStyle?.socialTextColor || linkTextColor }}
                  >
                    {platformName || s.label || s.platform}
                  </span>
                </div>
              </a>
            );
            return presetLinksSeparated ? inPresetSlot(`link:${s.id}`, chip) : chip;
          }
          const isMinimalStyle = linkStyle === "minimal";
          const glass = isMinimalStyle
            ? null
            : buildSocialGlass(appearance, {
              themedSurface: cardStyle,
                inheritGlow: itemStyle?.glow ?? groupStyle?.glow,
                variant: "icon",
                finish: itemStyle?.socialButtonFinish ?? buttonFinish,
                glow: Boolean(itemStyle?.glow ?? groupStyle?.glow) || itemHover === "glow",
                glowColor: itemStyle?.glowColor || groupStyle?.glowColor || col,
              });
          const chip = (
            <a
              key={s.id}
              {...(presetLinksSeparated ? presetContainerAttrs(`link:${s.id}`) : {})}
              data-dl-depth-surface
              data-dl-glow={Boolean(glass?.glowShadow || (isMinimalStyle && itemGlow)) || undefined}
              data-preset-link={presetEdit ? (presetLinksSeparated ? `link:${s.id}` : "links") : undefined}
              href={previewMode ? undefined : s.url}
              target="_blank"
              rel="noopener noreferrer"
              title={s.subtitle ? `${s.label} — ${s.subtitle}` : s.label}
              onClick={(e) => {
                if (previewMode) e.preventDefault();
                else trackClick(s);
              }}
              onMouseMove={(e) => {
                if (presetEdit || itemHover !== "magnetic") return;
                const r = e.currentTarget.getBoundingClientRect();
                const dx = (e.clientX - r.left - r.width / 2) * 0.28;
                const dy = (e.clientY - r.top - r.height / 2) * 0.28;
                e.currentTarget.style.transform = `translate3d(${dx}px, ${dy}px, 0) scale(1.06)`;
              }}
              onMouseLeave={(e) => {
                if (itemHover === "magnetic") e.currentTarget.style.transform = "";
              }}
              className={`group relative flex items-center justify-center overflow-hidden transition-all ${
                glass?.shimmer ? "dl-social-shimmer" : ""
              } ${hoverClass} ${
                isMinimalStyle
                  ? "hover:bg-white/10"
                  : `border ${itemHover === "glow" ? "" : "hover:brightness-110"}`
              }`}
              style={{
                ...(presetLinksSeparated ? presetOffsetStyle(`link:${s.id}`) : undefined),
                width: (presetLinksSeparated ? presetOffsets?.[`link:${s.id}`]?.width : undefined) ?? itemSize,
                height: `${itemSize}px`,
                borderRadius: `${itemStyle?.socialRadius ?? radiusPx}px`,
                color: col,
                ...(glass ? glass.style : {}),
                ...(isMinimalStyle && itemGlow
                  ? { boxShadow: itemGlowShadow, "--dl-glow-only": itemGlowShadow }
                  : {}),
              }}
            >
              {glass && (itemStyle?.socialButtonFinish ?? buttonFinish) === "themed" && borderStyleMode === "beam" && !isMinimal && <SocialSurfaceBeam accent={effectiveAccent} secondary={appearance.secondaryAccent} />}
              {glass && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0"
                  style={{ borderRadius: "inherit", ...glass.sheenStyle }}
                />
              )}
              {s.iconUrl ? (
                <img
                  src={s.iconUrl}
                  alt={s.label}
                  style={{ width: `${iconSizePx}px`, height: `${iconSizePx}px` }}
                  className={`relative object-contain ${glass?.shimmer ? "dl-badge-shimmer" : ""}`}
                />
              ) : (
                <span
                  style={{ width: `${iconSizePx}px`, height: `${iconSizePx}px` }}
                  className={`relative flex items-center justify-center ${glass?.shimmer ? "dl-badge-shimmer" : ""}`}
                >
                  <SocialPlatformIcon
                    platform={s.platform}
                    colored={usePlatformColor}
                    className="w-full h-full"
                  />
                </span>
              )}
            </a>
          );
          return presetLinksSeparated ? inPresetSlot(`link:${s.id}`, chip) : chip;
        })}
      </div>
    );
  };

  const renderMetaChips = () => {
    const hasLocation = Boolean(profile.location);
    const hasClock = Boolean((profile.showClock ?? true) && localClock);
    const hasTags = profile.tags.length > 0;
    if (!hasLocation && !hasClock && !hasTags) return null;

    const metaStyle = presetOffsets?.meta?.style;
    const metaTextColor =
      metaStyle?.textColor && metaStyle.textColor !== "original"
        ? metaStyle.textColor
        : undefined;
    const chipStyleMode = profile.metaChipStyle ?? "glass";
    const chipCls =
      chipStyleMode === "pill"
        ? "rounded-full bg-white/[0.06] border border-white/[0.1] px-3 py-1"
        : chipStyleMode === "minimal"
          ? "rounded-md bg-transparent border border-transparent px-1.5 py-0.5"
          : "rounded-lg bg-white/[0.045] border border-white/[0.07] px-2.5 py-1";

    return (
      <div className={`flex flex-wrap items-center gap-1.5 ${justifyCls}`}>
        {hasLocation && (
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] text-zinc-200 font-mono ${chipCls}`}
            style={metaTextColor ? { color: metaTextColor } : undefined}
          >
            <MapPin className="w-3 h-3 opacity-80" style={{ color: metaTextColor || appearance.accentColor }} />
            <span>{profile.location}</span>
          </span>
        )}
        {hasClock && (
          <span
            className={`inline-flex items-center gap-1.5 text-[11px] text-zinc-200 font-mono ${chipCls}`}
            style={metaTextColor ? { color: metaTextColor } : undefined}
          >
            <Clock className="w-3 h-3 opacity-80" style={{ color: metaTextColor || appearance.accentColor }} />
            <span>
              {localDate ? `${localDate} · ` : ""}
              {localClock}
            </span>
          </span>
        )}
        {profile.tags.map((tag, i) => (
          <span
            key={`${tag}-${i}`}
            className={`inline-flex items-center gap-1 text-[11px] text-zinc-300 ${chipCls}`}
            style={metaTextColor ? { color: metaTextColor } : undefined}
          >
            {tag}
          </span>
        ))}
      </div>
    );
  };

  const renderAvatar = () => {
    const ringMode = appearance.avatarRing ?? "solid";
    const ringColor = appearance.avatarRingColor || appearance.accentColor;
    const ringColorB = appearance.avatarRingColorB || appearance.secondaryAccent;
    const ringPx = Math.min(
      Math.max(0, appearance.avatarRingThickness ?? 2),
      avatarRingMaxForLayout(appearance.layout)
    );
    const hasRing = ringMode !== "none" && ringPx > 0;
    const sweep = `conic-gradient(from 0deg, ${ringColor}, ${ringColorB}, transparent, ${ringColor})`;
    const avatarStyle = presetOffsets?.avatar?.style;
    const glow = avatarStyle?.glow ? `0 0 18px 3px ${normalizeGlowColor(avatarStyle.glowColor || ringColor)}aa` : undefined;
    const face = effectiveAvatarUrl ? (
      <img src={effectiveAvatarUrl} alt={profile.displayName} className="w-full h-full object-cover" />
    ) : (
      profile.displayName.slice(0, 1).toUpperCase()
    );

    // The outer wrapper matches the photo box exactly (avatarPx). Rings/halos are
    // drawn as absolute layers behind it, so the avatar decoration and status dot always
    // position relative to the actual photo regardless of ring mode or thickness.
    return (
      <div
        className="relative shrink-0"
        style={{ width: presetOffsets?.avatar?.width ?? avatarPx, height: presetOffsets?.avatar?.width ?? avatarPx }}
      >
        {ringMode === "spin-gradient" && hasRing ? (
          <div
            className={`pointer-events-none absolute ${avatarRadiusClass} overflow-hidden`}
            style={{ inset: `-${ringPx}px`, boxShadow: glow }}
          >
            <div
              className="absolute -inset-[45%] animate-[spin_6s_linear_infinite]"
              style={{ background: sweep }}
            />
          </div>
        ) : ringMode === "spin-aura" && hasRing ? (
          (() => {
            // Circles rotate in place, so they need a wider soft halo to read as an aura;
            // rounded/square corners would protrude too far with the same spread.
            const isCircleShape = (appearance.avatarShape ?? "circle") === "circle";
            return (
              <>
                <div
                  className={`pointer-events-none absolute ${avatarRadiusClass} animate-[spin_6s_linear_infinite] ${
                    isCircleShape ? "opacity-75 blur-lg" : "opacity-60 blur-md"
                  }`}
                  style={{ inset: `-${ringPx + (isCircleShape ? 6 : 3)}px`, background: sweep }}
                />
                <div
                  className={`pointer-events-none absolute ${avatarRadiusClass} animate-[spin_6s_linear_infinite]`}
                  style={{ inset: `-${ringPx + (isCircleShape ? 2 : 1)}px`, background: sweep }}
                />
              </>
            );
          })()
        ) : null}

        {ringMode === "spin-gradient" && hasRing ? (
          <div
            className={`relative z-10 w-full h-full ${avatarRadiusClass} overflow-hidden bg-[#0b0c14] flex items-center justify-center text-2xl font-bold`}
          >
            {face}
          </div>
        ) : ringMode === "spin-aura" && hasRing ? (
          <div
            className={`relative z-10 w-full h-full ${avatarRadiusClass} overflow-hidden bg-[#0b0c14] flex items-center justify-center text-2xl font-bold`}
            style={{ boxShadow: glow }}
          >
            {face}
          </div>
        ) : (
          <div
            className={`relative z-10 w-full h-full ${avatarRadiusClass} overflow-hidden bg-white/[0.06] flex items-center justify-center text-2xl font-bold ${
              ringMode === "pulse" && hasRing ? "animate-pulse" : ""
            }`}
            style={{
              border: !hasRing ? "none" : `${ringPx}px solid ${ringColor}`,
              boxShadow: glow,
            }}
          >
            {face}
          </div>
        )}

        {effectiveAvatarDecoration && (
          <img
            src={effectiveAvatarDecoration}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[120%] w-[120%] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
          />
        )}
        {effectiveStatusDot !== "none" && (
          <span
            className="absolute bottom-0.5 right-0.5 z-20 w-4 h-4 rounded-full border-2 border-[#0b0c14]"
            style={{ backgroundColor: STATUS_DOT_COLOR[effectiveStatusDot] }}
          />
        )}
      </div>
    );
  };
  const renderHandleRow = () => (
    <div className={`flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-400 ${justifyCls}`}>
      {appearance.showCopyHandle ? (
        <button
          type="button"
          onClick={() => copyText(`@${profile.username}`, "Handle copied")}
          className="inline-flex items-center gap-1 hover:text-white transition cursor-pointer"
          title="Copy username"
        >
          <span>@{profile.username}</span>
          <Copy className="w-3 h-3 opacity-55" />
        </button>
      ) : (
        <span>@{profile.username}</span>
      )}
      {profile.pronouns && (
        <span className="px-1.5 py-0.5 rounded-md bg-white/[0.06] text-[10px] text-zinc-300 font-sans">
          {profile.pronouns}
        </span>
      )}
      {effectiveStatusText && (
        <>
          <span className="opacity-40">·</span>
          <span className="font-sans text-zinc-300">{effectiveStatusText}</span>
        </>
      )}
    </div>
  );

  const renderCta = () => {
    if (!profile.ctaLabel || !profile.ctaUrl) return null;
    return (
      <a
        href={previewMode ? undefined : profile.ctaUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (previewMode) e.preventDefault();
        }}
        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition hover:brightness-110 active:scale-[0.98] ${
          isCentered ? "mx-auto" : "w-full"
        }`}
        style={{
          background: `linear-gradient(135deg, ${appearance.accentColor}, ${appearance.secondaryAccent})`,
          color: "#ffffff",
          boxShadow: `0 10px 28px -10px ${appearance.accentColor}99`,
        }}
      >
        <span>{profile.ctaLabel}</span>
        <ArrowUpRight className="w-3.5 h-3.5" />
      </a>
    );
  };

  const renderViewCounter = (opts?: { ignorePosition?: boolean }) => {
    if (!profile.showViewCounter) return null;
    if (!opts?.ignorePosition && profile.viewCounterPosition !== "footer") return null;
    const viewStyleOverride = presetOffsets?.views?.style;
    const vcStyle = viewStyleOverride?.viewCounterStyle ?? profile.viewCounterStyle ?? "glass";
    const vcShowIcon = viewStyleOverride?.viewCounterShowIcon ?? profile.viewCounterShowIcon ?? true;
    const vcCompact = viewStyleOverride?.viewCounterCompact ?? profile.viewCounterCompact ?? false;
    const vcLabel = (viewStyleOverride?.viewCounterLabel ?? profile.viewCounterLabel ?? "").trim();
    const rawTextColor =
      viewStyleOverride?.viewCounterTextColor ||
      (viewStyleOverride?.textColor && viewStyleOverride.textColor !== "original" ? viewStyleOverride.textColor : "") ||
      profile.viewCounterTextColor ||
      "";
    const vcTextColor = rawTextColor.trim() || undefined;
    const rawIconColor =
      viewStyleOverride?.viewCounterIconColor ||
      profile.viewCounterIconColor ||
      "";
    const vcIconColor = rawIconColor.trim() || undefined;
    const vcGlowOn = Boolean(viewStyleOverride?.glow);
    const vcGlowHex = normalizeGlowColor(viewStyleOverride?.glowColor || appearance.accentColor);
    const vcText = vcCompact
      ? Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(displayViews)
      : displayViews.toLocaleString();
    const themedGlass =
      vcStyle === "themed"
        ? buildSocialGlass(appearance, {
            themedSurface: cardStyle,
            inheritGlow: vcGlowOn,
            variant: "pill",
            finish: "themed",
            glow: vcGlowOn,
            glowColor: vcGlowHex,
          })
        : null;
    const styleClass =
      vcStyle === "themed"
        ? "relative overflow-hidden rounded-full border px-3 py-1 text-zinc-200"
        : vcStyle === "solid"
          ? "rounded-full bg-white text-black border border-transparent px-3 py-1 font-semibold"
          : vcStyle === "minimal"
            ? "border border-transparent px-1 py-1 text-zinc-400"
            : vcStyle === "pill"
              ? "rounded-full bg-white/[0.06] border border-white/[0.12] px-3 py-1 text-zinc-200"
              : "rounded-lg bg-white/[0.03] border border-white/[0.06] px-2.5 py-1 text-zinc-400";
    return (
      <div
        data-dl-depth-surface={vcStyle === "themed" ? true : undefined}
        data-dl-glow={vcStyle === "themed" && Boolean(themedGlass?.glowShadow) ? true : undefined}
        className={`inline-flex items-center gap-1.5 font-mono text-[11px] leading-4 whitespace-nowrap shrink-0 ${styleClass}`}
        style={{
          ...(themedGlass ? themedGlass.style : {}),
          color: vcTextColor ?? (vcStyle === "solid" ? "#000000" : undefined),
          textShadow: vcGlowOn ? `0 0 10px ${vcGlowHex}cc, 0 0 20px ${vcGlowHex}88` : undefined,
        }}
      >
        {vcStyle === "themed" && borderStyleMode === "beam" && !isMinimal && (
          <SocialSurfaceBeam accent={effectiveAccent} secondary={appearance.secondaryAccent} />
        )}
        {vcShowIcon && (
          <Eye
            className="relative w-3.5 h-3.5 shrink-0"
            style={{
              color:
                vcIconColor ??
                (vcStyle === "solid" ? "#000000" : vcTextColor || appearance.accentColor),
            }}
          />
        )}
        <span className="relative">{vcText}</span>
        {vcLabel && <span className="relative opacity-70">{vcLabel}</span>}
      </div>
    );
  };

  const renderHorizontalSeparator = (id: SeparatorLineId) => {
    const line = resolveSeparatorLine(appearance, id);
    if (!line.visible) return null;
    const alignCls = isCentered ? "mx-auto" : isRight ? "ml-auto" : "";
    return (
      <div
        aria-hidden="true"
        data-separator={id}
        className={`pointer-events-none shrink-0 ${alignCls}`}
        style={{
          width: `${line.length}%`,
          height: `${line.thickness}px`,
          background: separatorRgba(line.color, line.opacity),
        }}
      />
    );
  };

  const renderSeparatorRow = (id: SeparatorLineId) => {
    const lineEl = renderHorizontalSeparator(id);
    return lineEl ? <div className="w-full">{lineEl}</div> : null;
  };

  const renderVerticalSeparator = (id: SeparatorLineId) => {
    const line = resolveSeparatorLine(appearance, id);
    if (!line.visible) return null;
    return (
      <span
        aria-hidden="true"
        data-separator={id}
        className="pointer-events-none absolute top-1/2 -translate-y-1/2"
        style={{
          right: 0,
          width: `${line.thickness}px`,
          height: `${line.length}%`,
          background: separatorRgba(line.color, line.opacity),
        }}
      />
    );
  };

  const renderFooter = () => (
    <>
      {!isMinimal && renderSeparatorRow("footer")}
      <div
        className={`pt-3.5 flex flex-row ${
          isCentered
            ? "items-center justify-center gap-3 w-full"
            : isRight
              ? "items-center justify-between gap-3 flex-row-reverse"
              : "items-center justify-between gap-3"
        }`}
      >
        <div className={isCentered ? "w-full flex justify-center" : "flex-1"}>
          {renderPresetItem("links", renderSocials())}
        </div>

        {renderPresetItem("views", renderViewCounter(), true)}
      </div>

      {isMinimal && renderSeparatorRow("minimalRule")}
    </>
  );

  type WidgetPlacementSlot = "top" | "bottom" | "bottom-split" | "above";
  const getWidgetSlot = (id: string): WidgetPlacementSlot =>
    (config.widgets?.placement?.[id] as WidgetPlacementSlot | undefined) ?? "bottom";

  const collectWidgetsForSlot = (
    slot: WidgetPlacementSlot,
    filterIds?: (id: string) => boolean
  ) => {
    const entries: { id: string; node: React.ReactNode }[] = [];
    const widgetOrder = config.widgets?.order ?? [];
    const widgetCentered = slot === "top" ? isCentered : false;
    const styleForWidget = (id: string) => config.widgets?.styles?.[id];
    const resolvedForWidget = (id: string) => {
      const st = styleForWidget(id);
      return st ? resolveContainerStyle(st, appearance, effectiveAccent) : null;
    };
    const withWidgetContainer = (id: string, key: string, node: React.ReactElement) => {
      const layout = config.customCanvas?.enabled ? config.customCanvas.widgetLayouts?.[id] : undefined;
      const st = styleForWidget(id);
      const resolved = resolvedForWidget(id);
      const surface = st ? (
        <StyledContainer
          key={`${key}-${resolved?.entryAnimation ?? "static"}`}
          style={st}
          appearance={appearance}
          accent={effectiveAccent}
          className="w-full"
          tiltDisabled={disableContainerTilt || presetDraggingId === `widget:${id}` || (presetEdit && presetSelected === `widget:${id}`) || (mobileCanvasPreview && mobileSelection === `widget:${id}`)}
        >
          {node}
        </StyledContainer>
      ) : React.cloneElement(node, { key });
      const mobileSize = mobileCustomLayout ? config.customCanvas?.mobileWidths?.[`widget:${id}`] : undefined;
      const scale = mobileSize?.widgetScale ?? layout?.scale;
      const width = mobileSize?.width ?? layout?.w;
      return scale && width
        ? <div key={key} style={{ zoom: scale, width: width / scale }}>{surface}</div>
        : surface;
    };

    if (
      discordConnected &&
      discord?.enabled &&
      discord.showCard !== false &&
      discordPresence?.ok &&
      getWidgetSlot("discord_presence") === slot
    ) {
      entries.push({
        id: "discord_presence",
        node: withWidgetContainer(
          "discord_presence",
          "w-discord-presence",
          <LiveActivityStrip
            presence={discordPresence}
            discordConfig={discord}
            accentColor={resolvedForWidget("discord_presence")?.accentColor ?? effectiveAccent}
            centered={widgetCentered}
            previewMode={previewMode}
          />
        ),
      });
    }

    if (
      discord?.serverInvite &&
      (config.widgets?.discordServerEnabled ?? true) &&
      getWidgetSlot("discord_server") === slot
    ) {
      entries.push({
        id: "discord_server",
        node: withWidgetContainer(
          "discord_server",
          "w-discord-server",
          <DiscordServerCard
            inviteCode={discord.serverInvite}
            accentColor={resolvedForWidget("discord_server")?.accentColor ?? effectiveAccent}
            centered={widgetCentered}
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
              resolvedForWidget("discord_server")?.textColor ??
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

    if (profile.showClock && getWidgetSlot("clock") === slot) {
      entries.push({
        id: "clock",
        node: withWidgetContainer(
          "clock",
          "w-clock",
          <LiveClockWidget
            profile={profile}
            accentColor={resolvedForWidget("clock")?.accentColor ?? effectiveAccent}
            centered={widgetCentered}
          />
        ),
      });
    }

    if (config.widgets?.quote?.enabled && getWidgetSlot("quote") === slot) {
      entries.push({
        id: "quote",
        node: withWidgetContainer(
          "quote",
          "w-quote",
          <QuoteNoteWidget config={config.widgets.quote} centered={widgetCentered} />
        ),
      });
    }

    if (config.widgets?.countdown?.enabled && getWidgetSlot("countdown") === slot) {
      entries.push({
        id: "countdown",
        node: withWidgetContainer(
          "countdown",
          "w-countdown",
          <CountdownWidget config={config.widgets.countdown} centered={widgetCentered} />
        ),
      });
    }

    if (config.widgets?.visualizer?.enabled && getWidgetSlot("visualizer") === slot) {
      entries.push({
        id: "visualizer",
        node: withWidgetContainer(
          "visualizer",
          "w-visualizer",
          <VisualizerWidget
            title={config.widgets.visualizer.title || "Now Vibing"}
            barsStyle={config.widgets.visualizer.barsStyle ?? "bars"}
            color={
              resolvedForWidget("visualizer")?.accentColor ??
              (config.widgets.visualizer.color || effectiveAccent)
            }
          />
        ),
      });
    }

    if (config.widgets?.milestone?.enabled && getWidgetSlot("milestone") === slot) {
      const ms = config.widgets.milestone;
      const goal = Math.max(10, ms.goalViews || 1000);
      const isSocial = Boolean(ms.platform && ms.platform !== "views");
      const current = isSocial
        ? (milestoneLiveCount ?? ms.currentCount ?? 0)
        : displayViews;
      entries.push({
        id: "milestone",
        node: withWidgetContainer(
          "milestone",
          "w-milestone",
          <MilestoneWidget
            label={ms.label || "Goal Tracker"}
            platform={ms.platform}
            current={current}
            goal={goal}
            color={resolvedForWidget("milestone")?.accentColor ?? (ms.color || effectiveAccent)}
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
        const effectivePlatSlot = pKey === "minecraft" ? "bottom" : getWidgetSlot(pKey);
        if (!card?.enabled || effectivePlatSlot !== slot) return;
        entries.push({
          id: pKey,
          node: withWidgetContainer(
            pKey,
            `w-plat-${pKey}`,
            <PlatformCardWidget platformKey={pKey} card={card} previewMode={previewMode} />
          ),
        });
      });
    }

    const filtered = filterIds ? entries.filter((e) => filterIds(e.id)) : entries;
    if (filtered.length === 0) return [];
    if (widgetOrder.length > 0) {
      filtered.sort((a, b) => {
        const ai = widgetOrder.indexOf(a.id);
        const bi = widgetOrder.indexOf(b.id);
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      });
    }
    return filtered;
  };

  const renderWidgetsSlot = (slot: WidgetPlacementSlot) => {
    const filtered = collectWidgetsForSlot(slot);
    if (filtered.length === 0) return null;
    const items = filtered.map((e) => {
      const containerId = `widget:${e.id}`;
      const offset = presetOffsetStyle(containerId);
      const hasMovedOffset = Boolean(
        presetOffsets?.[containerId] &&
          (presetOffsets[containerId].x !== 0 || presetOffsets[containerId].y !== 0)
      );
      const wrapped = (
        <div
          key={e.id}
          {...presetContainerAttrs(containerId)}
          style={offset}
          className={`w-full min-w-0 ${hasMovedOffset || presetSelected === containerId ? "relative z-20" : ""}`}
        >
          {presetOffsets?.[containerId]?.widgetScale && presetOffsets?.[containerId]?.width
            ? <div style={{
                zoom: presetOffsets[containerId].widgetScale,
                width: presetOffsets[containerId].width! / presetOffsets[containerId].widgetScale!,
              }}>{e.node}</div>
            : e.node}
        </div>
      );
      if (!presetEdit && !offset && !presetHidden(containerId)) return wrapped;
      return inPresetSlot(containerId, wrapped, hasMovedOffset || presetSelected === containerId ? "z-20" : "");
    });
    if (slot === "bottom-split") {
      const effectiveSlotCardW = customCanvasActive
        ? (config.customCanvas?.cardW ?? 560)
        : appearance.cardMaxWidth && appearance.cardMaxWidth >= 320
          ? appearance.cardMaxWidth
          : appearance.layout === "wide-split" || appearance.layout === "mosaic"
            ? 760
            : 480;
      if (effectiveSlotCardW < 540) {
        return <div className="w-full flex flex-col gap-3">{items}</div>;
      }
      return (
        <div className="w-full grid grid-cols-2 gap-3">
          {items}
        </div>
      );
    }
    return <div className="w-full flex flex-col gap-3">{items}</div>;
  };

  const [embedMetaMap, setEmbedMetaMap] = useState<
    Record<string, { title?: string; artist?: string; coverUrl?: string }>
  >({});

  const extractYtThumb = (rawUrl: string): string => {
    try {
      const u = new URL(rawUrl);
      const h = u.hostname.toLowerCase();
      let id = "";
      if (h === "youtu.be") id = u.pathname.split("/").filter(Boolean)[0] ?? "";
      else if (h.includes("youtube.com")) {
        id = u.searchParams.get("v") || u.pathname.split("/").filter(Boolean)[1] || "";
      }
      return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : "";
    } catch {
      return "";
    }
  };

  const embedListForPlayer = useMemo(() => {
    const raw =
      music.embedTracks && music.embedTracks.length > 0
        ? music.embedTracks
        : music.embedUrl
          ? [{ id: "primary", title: "", artist: "", coverUrl: "", url: music.embedUrl }]
          : [];
    return raw
      .map((t) => ({ ...t, parsed: parseMusicEmbedUrl(t.url.trim()) }))
      .filter((t) => Boolean(t.parsed));
  }, [music.embedTracks, music.embedUrl]);

  // Auto-fetch missing cover art, title & creator for already-saved YouTube/Spotify/SoundCloud URLs
  useEffect(() => {
    if (embedListForPlayer.length === 0) return;
    let cancelled = false;
    embedListForPlayer.forEach((t) => {
      const u = t.url.trim();
      const hasCover = "coverUrl" in t && Boolean(t.coverUrl?.trim());
      const hasArtist = "artist" in t && Boolean(t.artist?.trim());
      if (!u || (hasCover && hasArtist) || embedMetaMap[u]) return;
      fetch(`/api/public/music-meta?url=${encodeURIComponent(u)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((meta: { ok?: boolean; title?: string; artist?: string; coverUrl?: string } | null) => {
          if (!cancelled && meta?.ok) {
            setEmbedMetaMap((prev) => ({ ...prev, [u]: meta }));
          }
        })
        .catch(() => {});
    });
    return () => {
      cancelled = true;
    };
  }, [embedListForPlayer, embedMetaMap]);

  const effectivePlaylists = useMemo(() => {
    if (embedListForPlayer.length > 0) {
      const basePl =
        music.playlists.find((p) => p.id === music.activePlaylistId) ?? music.playlists[0];
      const embedDockTracks = embedListForPlayer.map((t, i) => {
        const u = t.url.trim();
        const fetched = embedMetaMap[u];
        const isSpMatch =
          t.parsed?.provider === "spotify" &&
          spotifyPreview?.url === u;
        return {
          id: t.id,
          title:
            t.title?.trim() ||
            fetched?.title ||
            (isSpMatch && spotifyPreview?.title) ||
            t.parsed?.label ||
            `Track ${i + 1}`,
          artist:
            ("artist" in t && t.artist?.trim()) ||
            fetched?.artist ||
            (isSpMatch && spotifyPreview?.artist) ||
            (t.parsed?.provider
              ? t.parsed.provider.charAt(0).toUpperCase() + t.parsed.provider.slice(1)
              : ""),
          coverUrl:
            ("coverUrl" in t && t.coverUrl?.trim()) ||
            fetched?.coverUrl ||
            (isSpMatch && spotifyPreview?.coverUrl) ||
            (t.parsed?.provider === "youtube" ? extractYtThumb(u) : "") ||
            "",
          audioUrl: (isSpMatch && spotifyPreview?.previewUrl) || "",
          spotifyUrl: t.parsed?.provider === "spotify" ? u : undefined,
          soundcloudUrl: t.parsed?.provider === "soundcloud" ? u : undefined,
          order: i,
        };
      });
      const uploadDockTracks = basePl?.tracks ?? [];
      const unifiedTracks = [...embedDockTracks, ...uploadDockTracks].map((tr, idx) => ({
        ...tr,
        order: idx,
      }));
      return [
        {
          id: "__unified__",
          name: basePl?.name || "Audio Playlist",
          enabled: basePl?.enabled ?? true,
          defaultVolume: basePl?.defaultVolume ?? 0.65,
          shuffle: basePl?.shuffle ?? false,
          repeat: basePl?.repeat ?? ("all" as const),
          tracks: unifiedTracks,
        },
      ];
    }
    return music.playlists;
  }, [music.playlists, music.activePlaylistId, embedListForPlayer, spotifyPreview, embedMetaMap]);

  const effectiveActivePlaylistId =
    embedListForPlayer.length > 0 ? "__unified__" : music.activePlaylistId;

  // Cover Art is a single mode: background toggle OR cover accent source.
  const musicCoverArtActive = Boolean(music.coverArtBg) || (music.accentSource ?? "theme") === "cover";

  // Two music appearance modes:
  // - "Theme": mirrors the parent profile container ("Same as main card")
  // - "Cover Art": blurred cover backdrop + cover-extracted accent
  // Explicit border radius and custom settings are resolved per player style first.
  const activeMusicStyle = music.playerStyle ?? "dock";
  const activeStyleCfg = music.styleSettings?.[activeMusicStyle];
  const lyricsPlayerCfg = music.styleSettings?.lyrics;
  const musicRadiusOverride = activeStyleCfg?.radius ?? music.style?.radius;
  const resolvedPlayerGap = activeStyleCfg?.playerGap ?? music.playerGap ?? 16;
  const resolvedShowVisualizer = activeStyleCfg?.showVisualizer ?? music.showVisualizer ?? true;
  const resolvedShowPlaylistHeader = activeStyleCfg?.showPlaylistHeader ?? music.showPlaylistHeader ?? true;
  const resolvedShowScrubber = activeStyleCfg?.showScrubber ?? music.showScrubber ?? true;
  const resolvedStartCollapsed = activeStyleCfg?.startCollapsed ?? music.startCollapsed ?? false;
  const resolvedMusicStyle = useMemo(() => {
    if (musicCoverArtActive) {
      if (music.style) return resolveContainerStyle({ matchMain: true, ...music.style, radius: musicRadiusOverride }, appearance, effectiveAccent);
      if (musicRadiusOverride === undefined) return null;
      return resolveContainerStyle(
        { matchMain: false, radius: musicRadiusOverride },
        appearance,
        effectiveAccent
      );
    }
    return resolveContainerStyle(
      {
        matchMain: true,
        ...music.style,
        ...(musicRadiusOverride !== undefined ? { radius: musicRadiusOverride } : {}),
      },
      appearance,
      effectiveAccent
    );
  }, [musicCoverArtActive, musicRadiusOverride, appearance, effectiveAccent, music.style]);

  const musicSurfaceOverride = useMemo<React.CSSProperties | undefined>(() => {
    if (!musicCoverArtActive) {
      if (music.style?.matchMain === false) {
        const resolved = resolveContainerStyle({ ...music.style, radius: musicRadiusOverride }, appearance, effectiveAccent);
        return { ...resolved.surface, "--dl-c-text": resolved.textColor } as React.CSSProperties;
      }
      return {
        background: cardStyle.background,
        backdropFilter: cardStyle.backdropFilter,
        WebkitBackdropFilter: cardStyle.WebkitBackdropFilter,
        border: cardStyle.border,
        borderRadius:
          musicRadiusOverride !== undefined ? `${musicRadiusOverride}px` : cardStyle.borderRadius,
        boxShadow: music.style?.glowOverride === undefined && !music.style?.glowColor ? cardStyle.boxShadow : resolveContainerStyle({ matchMain: true, glowOverride: music.style.glowOverride, glowColor: music.style.glowColor }, appearance, effectiveAccent).surface.boxShadow,
        color: appearance.textColor,
        fontFamily: resolvedMusicStyle?.fontCss,
        "--dl-glow-only": music.style?.glowOverride === undefined && !music.style?.glowColor ? (cardHasGlow ? `0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` : undefined) : resolveContainerStyle({ matchMain: true, glowOverride: music.style.glowOverride, glowColor: music.style.glowColor }, appearance, effectiveAccent).glowShadow,
        "--dl-c-text": appearance.textColor,
      } as React.CSSProperties;
    }
    if (music.style && resolvedMusicStyle) {
      return { ...resolvedMusicStyle.surface, "--dl-c-text": resolvedMusicStyle.textColor } as React.CSSProperties;
    }
    if (musicRadiusOverride !== undefined) {
      return {
        borderRadius: `${musicRadiusOverride}px`,
        "--dl-c-text": appearance.textColor,
      } as React.CSSProperties;
    }
    if (!resolvedMusicStyle) return undefined;
    return {
      ...resolvedMusicStyle.surface,
      "--dl-c-text": resolvedMusicStyle.textColor ?? appearance.textColor,
    } as React.CSSProperties;
  }, [
    musicCoverArtActive,
    cardStyle.background,
    cardStyle.backdropFilter,
    cardStyle.WebkitBackdropFilter,
    cardStyle.border,
    cardStyle.borderRadius,
    cardStyle.boxShadow,
    music.style,
    appearance,
    effectiveAccent,
    musicRadiusOverride,
    resolvedMusicStyle,
    appearance.textColor,
  ]);

  const musicSurfaceCustomized = music.style?.matchMain === false || music.style?.glowOverride !== undefined || Boolean(music.style?.glowColor) || music.style?.radius !== undefined;
  const inlineMusicSurfaceOverride = useMemo<React.CSSProperties | undefined>(() => {
    if (musicCoverArtActive || musicSurfaceCustomized) return musicSurfaceOverride;
    return {
      background: "transparent",
      backdropFilter: "none",
      WebkitBackdropFilter: "none",
      border: cardStyle.border,
      borderRadius:
        musicRadiusOverride !== undefined ? `${musicRadiusOverride}px` : cardStyle.borderRadius,
      boxShadow: "none",
      color: appearance.textColor,
      "--dl-c-text": appearance.textColor,
    } as React.CSSProperties;
  }, [
    musicCoverArtActive,
    musicSurfaceOverride,
    musicSurfaceCustomized,
    cardStyle.border,
    cardStyle.borderRadius,
    musicRadiusOverride,
    appearance.textColor,
  ]);

  const musicAccentColor = resolvedMusicStyle?.accentColor || effectiveAccent;
  const musicPlayButtonColor = resolvedMusicStyle?.playButtonColor;
  const musicProgressBarColor = resolvedMusicStyle?.progressBarColor;

  const isInlineMusic =
    !isCompact &&
    music.showPlayer &&
    (isLyricsCard || (music.playerPosition ?? "bottom-left") === "inline");

  const renderInlineMusicPlayer = () => {
    if (!isInlineMusic || (isLyricsCard && presetHidden("music"))) return null;
    const currentEmbed =
      embedListForPlayer.length > 0
        ? embedListForPlayer[embedIdx % embedListForPlayer.length]
        : null;
    const hiddenAudioIframe =
      !previewMode &&
      currentEmbed?.parsed &&
      currentEmbed.parsed.provider === "youtube" ? (
        <div className="sr-only pointer-events-none" aria-hidden="true">
          <iframe
            key={currentEmbed.id}
            src={`${currentEmbed.parsed.embedSrc}${currentEmbed.parsed.embedSrc.includes("?") ? "&" : "?"}autoplay=${entered ? 1 : 0}`}
            width={1}
            height={1}
            allow="autoplay; encrypted-media"
            className="w-px h-px opacity-0 border-0"
            title={currentEmbed.title || currentEmbed.parsed.label}
          />
        </div>
      ) : null;

    const player = (
      <div {...(!isLyricsCard ? presetContainerAttrs("music") : {})} style={isLyricsCard ? undefined : presetOffsetStyle("music")} className="w-full">
        {hiddenAudioIframe}
        <MusicPlayerDock
          playlists={effectivePlaylists}
          activePlaylistId={effectiveActivePlaylistId}
          playerStyle={isLyricsCard ? "lyrics" : (music.playerStyle ?? "dock")}
          playerPosition="inline"
          playerGap={resolvedPlayerGap}
          playerOpacity={music.playerOpacity ?? 0.78}
          startingVolumeMode={music.startingVolumeMode ?? "auto"}
          coverArtBg={musicCoverArtActive}
          accentSource={musicCoverArtActive ? "cover" : "theme"}
          hideVolumeButton={isLyricsCard ? true : Boolean(music.hideVolumeButton)}
          showVisualizer={resolvedShowVisualizer}
          showPlaylistHeader={resolvedShowPlaylistHeader}
          showScrubber={resolvedShowScrubber}
          startCollapsed={false}
          clipStartSec={music.clipStartSec ?? 0}
          clipLengthSec={music.clipLengthSec}
          surfaceOverride={isLyricsCard ? undefined : inlineMusicSurfaceOverride}
          surfaceFx={isLyricsCard ? undefined : resolvedMusicStyle?.surfaceFx}
          allowInlineTilt
          entryAnimation={music.style ? resolvedMusicStyle?.entryAnimation : undefined}
          tiltEnabled={resolvedMusicStyle?.tiltEnabled ?? false}
          tiltStrength={resolvedMusicStyle?.tiltStrength ?? 5}
          tiltDisabled={disableContainerTilt || presetDraggingId === "music" || (presetEdit && presetSelected === "music") || (mobileCanvasPreview && mobileSelection === "music")}
          accentColor={musicAccentColor}
          playButtonColor={musicPlayButtonColor}
          progressBarColor={musicProgressBarColor}
          secondaryAccent={appearance.secondaryAccent}
          autoPlaySignal={autoPlaySignal}
          contained={previewMode}
          staticPreview={staticPreview}
          inline
          bare={isLyricsCard}
          lyricsVisibleLines={lyricsPlayerCfg?.lyricsVisibleLines}
          onLyricsLineCountChange={onLyricsLineCountChange}
          lyricsContainerHeight={isLyricsCard ? undefined : presetOffsets?.music?.height}
          showLyricsBar={lyricsPlayerCfg?.showLyricsBar}
          showLyricsBottom={lyricsPlayerCfg?.showLyricsBottom}
          hideLyricsPlay={lyricsPlayerCfg?.hideLyricsPlay}
          hideLyricsNav={lyricsPlayerCfg?.hideLyricsNav}
          lyricsBarHeight={lyricsPlayerCfg?.lyricsBarHeight}
          hideLyricsCover={lyricsPlayerCfg?.hideLyricsCover}
          hideLyricsInfo={lyricsPlayerCfg?.hideLyricsInfo}
          lyricsBarMode={lyricsPlayerCfg?.lyricsBarMode}
          lyricsBarColor={lyricsPlayerCfg?.lyricsBarColor}
          lyricsBarOpacity={lyricsPlayerCfg?.lyricsBarOpacity}
          lyricsBarBlur={lyricsPlayerCfg?.lyricsBarBlur}
          lyricsBottomMode={lyricsPlayerCfg?.lyricsBottomMode}
          lyricsBottomColor={lyricsPlayerCfg?.lyricsBottomColor}
          lyricsBottomOpacity={lyricsPlayerCfg?.lyricsBottomOpacity}
          lyricsBottomBlur={lyricsPlayerCfg?.lyricsBottomBlur}
          lyricsBottomHeight={lyricsPlayerCfg?.lyricsBottomHeight}
          lyricsFontFamily={lyricsPlayerCfg?.lyricsFontFamily}
          lyricsTitleFontFamily={lyricsPlayerCfg?.lyricsTitleFontFamily}
          lyricsArtistFontFamily={lyricsPlayerCfg?.lyricsArtistFontFamily}
          hideLyricsTime={lyricsPlayerCfg?.hideLyricsTime}
          lyricsTopProgress={lyricsPlayerCfg?.lyricsTopProgress}
          lyricsTopProgressColor={lyricsPlayerCfg?.lyricsTopProgressColor}
          lyricsBarBorder={lyricsPlayerCfg?.lyricsBarBorder}
          lyricsBarBorderColor={lyricsPlayerCfg?.lyricsBarBorderColor}
          lyricsBarBorderOpacity={lyricsPlayerCfg?.lyricsBarBorderOpacity}
          lyricsBarBorderWidth={lyricsPlayerCfg?.lyricsBarBorderWidth}
          lyricsAnimation={lyricsPlayerCfg?.lyricsAnimation}
          lyricsGlow={lyricsPlayerCfg?.lyricsGlow}
          lyricsGlowColor={lyricsPlayerCfg?.lyricsGlowColor}
          lyricsGlowIntensity={lyricsPlayerCfg?.lyricsGlowIntensity}
          cardSurfaceStyle={
            isLyricsCard
              ? {
                  background: cardStyle.background,
                  backdropFilter: cardStyle.backdropFilter,
                  WebkitBackdropFilter: cardStyle.WebkitBackdropFilter,
                }
              : undefined
          }
          audioReactive={Boolean(appearance.audioReactive)}
          beatTargetRef={beatContainerRef}
        />
      </div>
    );
    return isLyricsCard ? player : inPresetSlot("music", player);
  };

  const renderPresetCharacter = (platform: "minecraft" | "roblox") => {
    const character = config.widgets?.platformCards?.[platform];
    if (cardOnly || !character?.enabled || character.showCharacter === false || !character.handle?.trim()) return null;
    const minecraft = platform === "minecraft";
    const id = minecraft ? "widget:mc_character" : "widget:roblox_character";
    if (presetHidden(id) && !useMobilePresetOffsets) return null;
    const side = character.characterSide ?? (minecraft ? "right" : "left");
    const Model = minecraft ? NameMCCharacter : RobloxCharacter;
    const charOff = presetOffsets?.[id];
    const ratio = minecraft ? 0.68 : 0.85;
    const rawHeight =
      charOff?.height ??
      (charOff?.width ? Math.round(charOff.width / ratio) : (character.characterSize ?? (minecraft ? 190 : 200)));
    const resolvedHeight = Math.max(80, Math.min(420, Math.round(rawHeight)));
    const rawOffsetStyle = presetOffsetStyle(id, !useMobilePresetOffsets);
    const charStyle: React.CSSProperties | undefined = rawOffsetStyle
      ? { ...rawOffsetStyle, width: undefined, height: undefined }
      : undefined;
    const model = (
      <div {...presetContainerAttrs(id)}
        className={useMobilePresetOffsets
          ? "relative z-30 mx-auto mt-3 w-fit"
          : "absolute top-1/2 -translate-y-1/2 z-30 " + (side === "left" ? "right-full mr-4" : "left-full ml-4")}
        style={charStyle}
      >
        <Model username={character.handle} yawDeg={character.characterYaw ?? (minecraft ? (side === "left" ? 26 : -26) : 0)}
          interactive={!presetEdit && (character.characterInteractive3D ?? true)} height={resolvedHeight} />
      </div>
    );
    return useMobilePresetOffsets ? inPresetSlot(id, model, "mx-auto") : model;
  };

  const renderLyricsBlock = () => {
    if (!music.showPlayer) return null;
    return renderInlineMusicPlayer();
  };

  // Studio live previews (`cardOnly`) always render the selected layout, never the
  // freeform custom canvas with detached widgets floating outside the main card.

  const cardOnlyStageRef = useRef<HTMLDivElement | null>(null);
  const [cardOnlyScale, setCardOnlyScale] = useState(0.55);

  useEffect(() => {
    if (!customCanvasActive || (!cardOnly && !previewMode)) return;
    const el = cardOnlyStageRef.current;
    if (!el) return;
    const update = () => {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const next = Math.max(0.01, Math.min(1, Math.min(r.width / CUSTOM_STAGE_W, r.height / CUSTOM_STAGE_H)));
      setCardOnlyScale(next);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [customCanvasActive, cardOnly, previewMode]);

  const customItemFonts = useMemo(() => {
    const items = config.customCanvas?.items;
    if (!items) return [];
    const set = new Set<string>();
    Object.values(items).forEach((it) => {
      if (it?.style?.fontFamily) set.add(it.style.fontFamily);
    });
    return Array.from(set);
  }, [config.customCanvas?.items]);

  const renderCustomCanvasStage = () => {
    const canvas = resolveCustomCanvas(config);
    const cardCoords = resolveAnchorCoords(
      canvas.cardAnchor,
      canvas.cardW,
      canvas.cardH,
      canvas.cardX,
      canvas.cardY
    );
    const musicPosStyle = resolveMusicAnchorStyle(
      canvas.musicAnchor,
      canvas.musicX,
      canvas.musicY,
      { x: cardCoords.x, y: cardCoords.y, w: canvas.cardW, h: canvas.cardH },
      resolvedPlayerGap,
      undefined,
      music.playerStyle
    );
    const showMusic =
      hasConfiguredMusic(config) && (!cardOnly || (music.playerPosition ?? "bottom-left") === "inline");
    const visibleSocialsList = socials.filter((s) => s.visible);
    const linkLayout = resolveCanvasLinkGroups(canvas, visibleSocialsList);
    const avatarSrc = profile.avatarUrl || discordAvatarUrl || "";

    const mobilePosition = (id: string) => canvas.mobilePositions?.[id] ?? { x: 0, y: 0 };
    const mobileWidthHandles = (id: string) => {
      if (!onMobileResizeWidth || !onMobileMove) return null;
      const edges: ("left" | "right" | "top")[] = ["left", "right"];
      if (id.startsWith("widget:") && !id.endsWith("_character")) edges.push("top");
      return edges.map((edge) => (
        <div key={edge} role="separator" aria-label={`Resize from ${edge}`}
          className={`absolute z-50 touch-none rounded-full bg-white/80 ${edge === "top"
            ? "-top-1.5 left-1/2 h-3 w-9 -translate-x-1/2 cursor-ns-resize"
            : `top-1/2 h-9 w-3 -translate-y-1/2 cursor-ew-resize ${edge === "left" ? "-left-1.5" : "-right-1.5"}`}`}
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.stopPropagation();
            const handle = event.currentTarget;
            const element = handle.parentElement;
            if (!element?.offsetWidth) return;
            const parentWidth = element.parentElement?.clientWidth ?? 960;
            const startWidth = element.offsetWidth;
            const scale = element.getBoundingClientRect().width / startWidth || 1;
            const startX = event.clientX;
            const startY = event.clientY;
            const startHeight = element.offsetHeight;
            const position = mobilePosition(id);
            const widgetScale = id.startsWith("widget:")
              ? canvas.mobileWidths?.[id]?.widgetScale ?? canvas.widgetLayouts?.[id.slice(7)]?.scale ?? 1
              : undefined;
            const move = (pointer: PointerEvent) => {
              if (pointer.pointerId !== event.pointerId) return;
              const minWidth = id === "card" ? 220 : 36;
              const maxWidth = Math.max(minWidth, parentWidth);
              if (edge === "top" && startHeight > 0 && widgetScale !== undefined) {
                const delta = (startY - pointer.clientY) / scale;
                const factor = Math.max(minWidth / startWidth, Math.min(maxWidth / startWidth, 1 + delta / startHeight));
                onMobileResizeWidth(id, Math.round(startWidth * factor), position.x, widgetScale * factor,
                  Math.round(position.y + startHeight * (1 - factor)));
                return;
              }
              const delta = (pointer.clientX - startX) / scale * (edge === "left" ? -1 : 1);
              const nextWidth = Math.round(Math.max(minWidth, Math.min(maxWidth, startWidth + delta)));
              const centered = element.dataset.resizeCentered === "true";
              const shift = (startWidth - nextWidth) * (centered ? edge === "left" ? 0.5 : -0.5 : edge === "left" ? 1 : 0);
              onMobileResizeWidth(id, nextWidth, Math.round(position.x + shift), widgetScale);
            };
            const end = (pointer: PointerEvent) => {
              if (pointer.pointerId !== event.pointerId) return;
              handle.removeEventListener("pointermove", move);
              handle.removeEventListener("lostpointercapture", end);
            };
            handle.setPointerCapture(event.pointerId);
            handle.addEventListener("pointermove", move);
            handle.addEventListener("lostpointercapture", end);
          }}
        />
      ));
    };
    const startMobileDrag = (event: React.PointerEvent<HTMLDivElement>, id: string) => {
      if (!onMobileMove || event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      const element = event.currentTarget;
      const startX = event.clientX;
      const startY = event.clientY;
      const startRect = element.getBoundingClientRect();
      const stage = element.closest<HTMLElement>("[data-mobile-stage]");
      const stageRect = stage?.getBoundingClientRect();
      const candidates = Array.from(stage?.querySelectorAll<HTMLElement>("[data-mobile-align]") ?? []);
      const extend = event.ctrlKey || event.metaKey;
      const alreadySelected = mobileSelectedIds.includes(id);
      const covered = !extend && candidates.some((entry) =>
        mobileSelectedIds.includes(entry.dataset.mobileAlign!) && entry.contains(element)
      );
      const selection = alreadySelected || covered ? mobileSelectedIds : extend ? [...mobileSelectedIds, id] : [id];
      const selected = candidates.filter((entry) => selection.includes(entry.dataset.mobileAlign!));
      const moving = selected.filter((entry) => !selected.some((parent) => parent !== entry && parent.contains(entry)))
        .map((entry) => ({
          entry,
          id: entry.dataset.mobileAlign!,
          initial: mobilePosition(entry.dataset.mobileAlign!),
          translate: entry.style.translate,
        }));
      const otherRects = candidates
        .filter((other) => !moving.some(({ entry }) => entry.contains(other) || other.contains(entry)))
        .map((other) => other.getBoundingClientRect());
      let next: Record<string, { x: number; y: number }> = {};
      let dragged = false;
      element.setPointerCapture(event.pointerId);
      const move = (pointer: PointerEvent) => {
        if (pointer.pointerId !== event.pointerId) return;
        const dx = pointer.clientX - startX;
        const dy = pointer.clientY - startY;
        if (!dragged && Math.hypot(dx, dy) < 4) return;
        dragged = true;
        const aligned = moving.length === 1 ? alignCanvasRect(startRect, otherRects, dx, dy, 6) : null;
        const deltaX = Math.round((dx + (aligned?.adjustX ?? 0)) / stageScale);
        const deltaY = Math.round((dy + (aligned?.adjustY ?? 0)) / stageScale);
        next = {};
        for (const { entry, id: key, initial } of moving) {
          const x = Math.max(-5000, Math.min(5000, initial.x + deltaX));
          const y = Math.max(-5000, Math.min(5000, initial.y + deltaY));
          next[key] = { x, y };
          entry.style.translate = `${x}px ${y}px`;
        }
        if (stageRect && aligned) setMobileGuides({
          x: aligned.guideX === undefined ? undefined : (aligned.guideX - stageRect.left) / stageScale,
          y: aligned.guideY === undefined ? undefined : (aligned.guideY - stageRect.top) / stageScale,
        });
      };
      const end = (pointer: PointerEvent) => {
        if (pointer.pointerId !== event.pointerId) return;
        setMobileGuides({});
        element.removeEventListener("pointermove", move);
        element.removeEventListener("pointerup", end);
        element.removeEventListener("pointercancel", end);
        if (pointer.type === "pointercancel") {
          for (const { entry, translate } of moving) entry.style.translate = translate;
          return;
        }
        if (dragged) {
          lastMobileTap.current = null;
          onMobileMove(next);
          onMobileSelect?.(selection);
          return;
        }
        const nextSelection = extend && alreadySelected ? selection.filter((key) => key !== id)
          : !extend && !alreadySelected ? [id] : selection;
        onMobileSelect?.(nextSelection);
        if (pointer.pointerType === "touch") {
          const previous = lastMobileTap.current;
          lastMobileTap.current = { id, time: pointer.timeStamp };
          if (previous?.id === id && pointer.timeStamp - previous.time < 320) {
            lastMobileTap.current = null;
            onMobileEditText?.(id.startsWith("item:") ? id.slice(5) : id.endsWith("_character") ? `widget:${id}` : id);
          }
        }
      };
      element.addEventListener("pointermove", move);
      element.addEventListener("pointerup", end);
      element.addEventListener("pointercancel", end);
    };

    const renderCustomItem = (id: string) => {
      const item = canvas.items[id];
      const mobileWidth = mobileCustomLayout ? canvas.mobileWidths?.[`item:${id}`]?.width : undefined;
      const it = item && mobileWidth ? { ...item, w: mobileWidth, style: { ...item.style, linksFixedWidth: true } } : item;
      if (!it || it.hidden) return null;
      const keyInfo = parseCanvasItemKey(id);
      const keyBase = keyInfo.base;
      const isVariant = keyInfo.variantId !== null;
      const customColor = it.style?.textColor || appearance.textColor;
      const boxStyle = keyBase === "avatar" ? canvasTransformStyle(it.style) : buildItemBoxStyle(it);

      let inner: React.ReactNode = null;
      if (keyBase === "share") {
        if (shareButtonOn) inner = renderShareButton(true);
      } else if (keyBase === "avatar") {
        const dim = it.w ?? 88;
        const ringMode = appearance.avatarRing ?? "solid";
        const ringColor = appearance.avatarRingColor || effectiveAccent;
        const ringColorB = appearance.avatarRingColorB || appearance.secondaryAccent;
        const ringPx = Math.max(0, Math.min(8, appearance.avatarRingThickness ?? 2));
        const hasRing = ringMode !== "none" && ringPx > 0;
        const sweep = `conic-gradient(from 0deg, ${ringColor}, ${ringColorB}, transparent, ${ringColor})`;
        const glowOn = it.style?.glow ?? false;
        const avatarGlowHex = normalizeGlowColor(it.style?.glowColor || ringColor);
        const glowShadow = glowOn ? `0 0 18px -4px ${avatarGlowHex}88` : "none";
        const customBorderOp = it.style?.borderOpacity;
        const customAvatarBorder =
          customBorderOp !== undefined
            ? customBorderOp > 0
              ? `1px solid rgba(255,255,255,${customBorderOp})`
              : "none"
            : "1px solid rgba(255,255,255,0.14)";
        const isCircleShape = (appearance.avatarShape ?? "circle") === "circle";
        const face = avatarSrc ? (
          <img src={avatarSrc} alt={profile.displayName} className="w-full h-full object-cover" />
        ) : (
          <span className="text-xl font-semibold text-white">
            {(profile.displayName || "U").slice(0, 1).toUpperCase()}
          </span>
        );

        inner = (
          <div className="relative shrink-0" style={{ width: dim, height: dim }}>
            {ringMode === "spin-gradient" && hasRing ? (
              <div
                className={`pointer-events-none absolute ${avatarRadiusClass} overflow-hidden`}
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
                  className={`pointer-events-none absolute ${avatarRadiusClass} animate-[spin_6s_linear_infinite] ${
                    isCircleShape ? "opacity-75 blur-lg" : "opacity-60 blur-md"
                  }`}
                  style={{ inset: `-${ringPx + (isCircleShape ? 6 : 3)}px`, background: sweep }}
                />
                <div
                  className={`pointer-events-none absolute ${avatarRadiusClass} animate-[spin_6s_linear_infinite]`}
                  style={{ inset: `-${ringPx + (isCircleShape ? 2 : 1)}px`, background: sweep }}
                />
              </>
            ) : null}

            {ringMode === "spin-gradient" && hasRing ? (
              <div
                className={`relative z-10 w-full h-full ${avatarRadiusClass} overflow-hidden bg-[#0b0c14] flex items-center justify-center`}
              >
                {face}
              </div>
            ) : ringMode === "spin-aura" && hasRing ? (
              <div
                className={`relative z-10 w-full h-full ${avatarRadiusClass} overflow-hidden bg-[#0b0c14] flex items-center justify-center`}
                style={{ boxShadow: glowShadow }}
              >
                {face}
              </div>
            ) : (
              <div
                className={`relative z-10 w-full h-full ${avatarRadiusClass} overflow-hidden bg-white/[0.06] flex items-center justify-center ${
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
                className={`pointer-events-none absolute inset-0 z-[15] ${avatarRadiusClass}`}
                style={{ border: `1px solid rgba(255,255,255,${customBorderOp})` }}
              />
            )}

            {effectiveAvatarDecoration && (
              <img
                src={effectiveAvatarDecoration}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-1/2 z-20 h-[120%] w-[120%] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain"
              />
            )}
            {effectiveStatusDot !== "none" && (
              <span
                className="absolute bottom-0.5 right-0.5 z-20 w-4 h-4 rounded-full border-2 border-[#0b0c14]"
                style={{ backgroundColor: STATUS_DOT_COLOR[effectiveStatusDot] }}
              />
            )}
          </div>
        );
      } else if (keyBase === "name") {
        const fontId = it.style?.fontFamily || appearance.nameFontFamily || appearance.fontFamily;
        const nameEffect = it.style?.usernameEffect ?? appearance.usernameEffect ?? "none";
        const glowOn = it.style?.glow ?? (nameEffect === "glow");
        const nameGlowHex = normalizeGlowColor(it.style?.glowColor || appearance.accentColor);
        const fontSizePx = it.style?.nameFontSize ?? appearance.nameFontSize ?? 24;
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
        inner = (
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
                {profile.displayName || profile.username}
              </span>
            ) : isTypewriter ? (
              <TypewriterText
                text={profile.displayName || profile.username}
                active
                cursorColor={appearance.accentColor}
              />
            ) : (
              <span>{profile.displayName || profile.username}</span>
            )}
            {verifiedPos === "right" && verifiedMark}
          </div>
        );
      } else if (keyBase === "badges") {
        const itemBadges = selectBadgesForItem(it, visibleBadges);
        if (itemBadges.length === 0) return null;
        const originalColor = it.style?.textColor === "original";
        const badgeShimmerOn = it.style?.badgeShimmer ?? appearance.badgeShimmer;
        const shimmerCls = badgeShimmerOn ? "dl-badge-shimmer" : "";
        const badgeOverflowMode = it.style?.badgeOverflow ?? appearance.badgeOverflow ?? "wrap";
        const badgeVisibleCount = it.style?.badgeVisibleCount ?? appearance.badgeVisibleCount ?? 6;
        const showAll = badgeVisibleCount === 0;
        const isMarquee = badgeOverflowMode === "marquee" && itemBadges.length > 1;
        const visibleSlots = showAll
          ? itemBadges.length
          : Math.max(2, badgeVisibleCount);
        const badgeColumns = it.style?.columns ?? 0;
        const badgeGlow = it.style?.glow ? `drop-shadow(0 0 8px ${normalizeGlowColor(it.style.glowColor || appearance.accentColor)}dd)` : undefined;
        const renderOne = (b: (typeof itemBadges)[number], keyStr: string) =>
          b.iconUrl ? (
            <span key={keyStr} style={{ filter: badgeGlow }} className={`inline-flex items-center justify-center shrink-0 ${shimmerCls}`}>
              <img
                src={b.iconUrl}
                alt={b.name}
                className={`w-5 h-5 object-contain ${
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
          inner = (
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
        } else {
          const displayed = showAll ? itemBadges : itemBadges.slice(0, visibleSlots);
          inner = (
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
      } else if (keyBase === "bio") {
        if (!profile.bio.trim()) return null;
        const fontId = it.style?.fontFamily || appearance.fontFamily;
        const glowOn = it.style?.glow ?? false;
        const bioGlowHex = normalizeGlowColor(it.style?.glowColor || customColor);
        const bioFontSizePx = it.style?.bioFontSize ?? appearance.bioFontSize ?? 13.5;
        const bioAlignRaw = it.style?.bioAlign ?? appearance.bioAlign ?? "auto";
        const bioAlign: "left" | "center" | "right" =
          bioAlignRaw === "left" || bioAlignRaw === "right" ? bioAlignRaw : "center";
        const bioAnimation = it.style?.bioAnimation ?? profile.bioAnimation;
        const bioSpeedMs = it.style?.bioSpeedMs ?? profile.bioSpeedMs;
        const bioColumns = it.style?.columns ?? 0;
        inner = (
          <div
            className="px-2.5 py-1.5 leading-relaxed break-words"
            style={{
              color: customColor,
              fontFamily: getProfileFontCss(fontId),
              fontSize: `${bioFontSizePx}px`,
              lineHeight: 1.625,
              textAlign: bioAlign,
              textShadow: glowOn ? `0 0 10px ${bioGlowHex}88` : "none",
              ...(bioColumns > 0
                ? { columnCount: bioColumns, columnGap: "16px" }
                : {}),
            }}
          >
            <AnimatedBioText
              bio={profile.bio}
              animation={bioAnimation}
              speedMs={bioSpeedMs}
              accentColor={appearance.accentColor}
            />
          </div>
        );
      } else if (keyBase === "views") {
        if (!profile.showViewCounter) return null;
        const glowOn = it.style?.glow ?? false;
        const viewsGlowHex = normalizeGlowColor(it.style?.glowColor || customColor);
        const vcStyle = it.style?.viewCounterStyle ?? profile.viewCounterStyle ?? "glass";
        const vcCompact = it.style?.viewCounterCompact ?? profile.viewCounterCompact ?? false;
        const vcShowIcon = it.style?.viewCounterShowIcon ?? profile.viewCounterShowIcon ?? true;
        const vcLabel = it.style?.viewCounterLabel ?? profile.viewCounterLabel ?? "";
        const vcTextColor =
          (it.style?.viewCounterTextColor ||
            (it.style?.textColor && it.style.textColor !== "original" ? it.style.textColor : "") ||
            profile.viewCounterTextColor ||
            "").trim() || undefined;
        const vcIconColor =
          (it.style?.viewCounterIconColor || profile.viewCounterIconColor || "").trim() || undefined;
        const vcText = vcCompact
          ? Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(displayViews)
          : displayViews.toLocaleString();
        const themedGlass =
          vcStyle === "themed"
            ? buildSocialGlass(appearance, {
                themedSurface: customCardSurface,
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
        inner = (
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
            {vcStyle === "themed" && borderStyleMode === "beam" && !isMinimal && (
              <SocialSurfaceBeam accent={effectiveAccent} secondary={appearance.secondaryAccent} />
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
      } else if (keyBase === "links" || keyBase === "link") {
        const isGroup = keyBase === "links";
        const groupLinks = selectLinksForItem(it, visibleSocialsList, linkLayout.grouped);
        let singleSocial: (typeof visibleSocialsList)[number] | undefined;
        if (isGroup) {
          if (groupLinks.length === 0) return null;
        } else {
          singleSocial = visibleSocialsList.find((s) => s.id === keyInfo.socialId);
          if (!singleSocial) return null;
          if (!isVariant && !linkLayout.separated.some((s) => s.id === keyInfo.socialId)) return null;
        }
        const glowOn = it.style?.glow ?? false;
        const hoverFx = it.style?.buttonHoverEffect ?? appearance.buttonHoverEffect ?? "lift";
        const socialStyle = it.style?.socialStyle ?? appearance.socialStyle ?? "glass-icon";
        const iconTheme =
          it.style?.socialIconTheme ??
          appearance.socialIconTheme ??
          (appearance.monochromeSocials ? "custom" : "platform");
        const coloredIcons = iconTheme === "platform" && !it.style?.textColor;
        const iconColor =
          it.style?.textColor ||
          (iconTheme === "theme"
            ? appearance.accentColor
            : appearance.socialIconColor || appearance.iconColor || appearance.textColor);
        const canvasLinkTextColor = resolveSocialTextColor(
          iconTheme,
          it.style?.socialTextColor ?? appearance.socialTextColor,
          appearance.textColor || "#F4F4F8"
        );
        const tileSize = it.style?.socialSize ?? appearance.socialSize ?? 38;
        const tileRadius = it.style?.socialRadius ?? appearance.socialRadius ?? 12;
        const tileGap = it.style?.socialGap ?? appearance.socialGap ?? 10;
        const iconPx = Math.max(14, Math.round(tileSize * 0.44));
        const isMinimalStyle = socialStyle === "minimal";
        const isPill = socialStyle === "glass-pill";
        const linkGlowHex = normalizeGlowColor(it.style?.glowColor || iconColor);
        const glass = isMinimalStyle
          ? null
          : buildSocialGlass(appearance, {
              themedSurface: customCardSurface,
              inheritGlow: it.style?.glow,
              variant: isPill ? "pill" : "icon",
              finish: it.style?.socialButtonFinish ?? appearance.socialButtonFinish ?? "glass",
              glow: glowOn || hoverFx === "glow",
              glowColor: linkGlowHex,
            });
        const glassSurface: React.CSSProperties = glass ? glass.style : {};
        const isShimmer = Boolean(glass?.shimmer);
        const socialAlignRaw = it.style?.socialAlign ?? appearance.socialAlign ?? "left";
        const canvasSocialAlign: "left" | "center" | "right" =
          socialAlignRaw === "center"
            ? "center"
            : socialAlignRaw === "right"
              ? "right"
              : "left";
        const canvasSocialAlignCls =
          canvasSocialAlign === "center"
            ? "justify-center"
            : canvasSocialAlign === "right"
              ? "justify-end"
              : "justify-start";
        const canvasSocialHoverCls =
          hoverFx === "scale"
            ? "hover:scale-110 active:scale-95"
            : hoverFx === "glow"
              ? "hover:brightness-125 active:scale-95"
              : hoverFx === "magnetic"
                ? "hover:scale-105 hover:-translate-y-0.5 active:scale-95"
                : "hover:-translate-y-0.5 active:scale-95";

        const renderSocialLink = (s: (typeof visibleSocialsList)[number]) => {
          const platformName = SOCIAL_PLATFORMS.find((p) => p.id === s.platform)?.name;
          const linkName = platformName || s.label || s.platform;
          return (
            <a
              key={s.id}
              data-dl-depth-surface
              data-dl-glow={Boolean(glass?.glowShadow || (isMinimalStyle && (glowOn || hoverFx === "glow"))) || undefined}
              href={previewMode ? undefined : s.url || "#"}
              target={previewMode ? undefined : "_blank"}
              rel={previewMode ? undefined : "noopener noreferrer"}
              onClick={(e) => {
                if (previewMode) {
                  e.preventDefault();
                  return;
                }
                trackClick(s);
              }}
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
              title={linkName}
              className={`relative overflow-hidden inline-flex items-center ${
                isPill ? `gap-1.5 px-3 ${canvasSocialAlignCls}` : "justify-center"
              } transition-[transform,filter] duration-200 ease-out cursor-pointer ${
                isMinimalStyle ? "" : "border"
              } ${
                isMinimalStyle ? "hover:bg-white/10" : hoverFx === "glow" ? "" : "hover:brightness-110"
              } ${canvasSocialHoverCls} ${isShimmer ? "dl-social-shimmer" : ""}`}
              style={{
                ...glassSurface,
                width: isPill ? undefined : tileSize,
                height: tileSize,
                borderRadius: glassSurface.borderRadius ?? (isPill ? 9999 : tileRadius),
                color: coloredIcons ? undefined : iconColor,
                ...(isMinimalStyle
                  ? { boxShadow: glowOn || hoverFx === "glow" ? `0 0 16px 2px ${linkGlowHex}99` : "none", ...(glowOn || hoverFx === "glow" ? { "--dl-glow-only": `0 0 16px 2px ${linkGlowHex}99` } : {}) }
                  : {}),
              }}
            >
              {glass && (it.style?.socialButtonFinish ?? appearance.socialButtonFinish ?? "glass") === "themed" && borderStyleMode === "beam" && <SocialSurfaceBeam accent={effectiveAccent} secondary={appearance.secondaryAccent} />}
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
                <span className="relative text-xs font-medium whitespace-nowrap" style={{ color: canvasLinkTextColor }}>
                  {linkName}
                </span>
              )}
            </a>
          );
        };

        if (isGroup) {
          if (!isVariant && !canvas.linksGrouped) return null;
          if (groupLinks.length === 0) return null;
          inner = (
            <div
              className={`flex flex-wrap items-center ${canvasSocialAlignCls} px-2 py-1.5`}
              style={{ gap: `${tileGap}px` }}
            >
              {groupLinks.map((s) => renderSocialLink(s))}
            </div>
          );
        } else {
          if (!singleSocial) return null;
          inner = renderSocialLink(singleSocial);
        }
      }

      const isMobileSelected = mobileCustomLayout && mobileSelectedIds.includes(`item:${id}`);
      if (!inner) return null;
      return (
        <div
          key={id}
          data-mobile-align={mobileCustomLayout ? `item:${id}` : undefined}
          onPointerDown={mobileCustomLayout && onMobileMove ? (event) => startMobileDrag(event, `item:${id}`) : undefined}
          onDoubleClick={mobileCustomLayout && onMobileEditText ? (event) => { event.stopPropagation(); onMobileEditText(id); } : undefined}
          className={isMobileSelected ? "rounded-lg" : undefined}
          style={{
            position: "absolute",
            left: it.x,
            top: it.y,
            // Un-resized links groups auto-fit their chips on one row; once resized,
            // honor the exact saved width so the edge tracks the pointer and wraps.
            width: keyBase === "links" ? (it.style?.linksFixedWidth ? it.w : "max-content") : it.w,
            minWidth: keyBase === "links" && !it.style?.linksFixedWidth ? it.w : undefined,
            maxWidth:
              keyBase === "links"
                ? Math.max(it.w ?? 320, canvas.cardW - it.x)
                : undefined,
            zIndex: it.z ?? 4,
            ...boxStyle,
            ...(mobileCustomLayout ? {
              translate: `${mobilePosition(`item:${id}`).x}px ${mobilePosition(`item:${id}`).y}px`,
              touchAction: onMobileMove ? "none" : undefined,
              cursor: onMobileMove ? "move" : undefined,
            } : {}),
          }}
        >
          {isMobileSelected && (
            <span
              aria-hidden="true"
              className="dl-select-outline"
              data-on="true"
              style={{ "--dl-outline-w": "2px" } as React.CSSProperties}
            />
          )}
          {inner}
          {mobileSelection === `item:${id}` && renderMobileTransformControls?.(`item:${id}`)}
          {isMobileSelected && ["avatar", "name", "bio", "badges", "links", "link"].includes(keyBase) && mobileWidthHandles(`item:${id}`)}
          {mobileCustomLayout && mobileSelection === `item:${id}` && id !== "avatar" && id !== "name" && onMobileDelete && (
            <button type="button" aria-label="Remove element" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onMobileDelete(`item:${id}`); }} className="absolute -bottom-4 -left-4 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-lg"><X className="h-5 w-5" /></button>
          )}
        </div>
      );
    };

    const variantItemIds = Object.keys(canvas.items).filter((key) => {
      const info = parseCanvasItemKey(key);
      return info.variantId !== null && info.base !== "avatar" && info.base !== "unknown";
    });
    const itemIds = [
      "avatar",
      "share",
      "name",
      "badges",
      "bio",
      "views",
      ...(canvas.linksGrouped && linkLayout.grouped.length > 0 ? ["links"] : []),
      ...linkLayout.separated.map((s) => `link:${s.id}`),
      ...variantItemIds,
    ];

    const customCardSurface: React.CSSProperties = {
      background: isTransparentCard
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
      fontFamily,
    };

    const currentCustomEmbed =
      embedListForPlayer.length > 0
        ? embedListForPlayer[embedIdx % embedListForPlayer.length]
        : null;
    const customHiddenYtIframe =
      !previewMode &&
      currentCustomEmbed?.parsed &&
      currentCustomEmbed.parsed.provider === "youtube" ? (
        <div className="sr-only pointer-events-none" aria-hidden="true">
          <iframe
            key={currentCustomEmbed.id}
            src={`${currentCustomEmbed.parsed.embedSrc}${currentCustomEmbed.parsed.embedSrc.includes("?") ? "&" : "?"}autoplay=${entered ? 1 : 0}`}
            width={1}
            height={1}
            allow="autoplay; encrypted-media"
            className="w-px h-px opacity-0 border-0"
            title={currentCustomEmbed.title || currentCustomEmbed.parsed.label}
          />
        </div>
      ) : null;

    const allCustomWidgetEntries = [
      ...collectWidgetsForSlot("above").map((e) => ({ ...e, defaultAnchor: "above-container" as const })),
      ...collectWidgetsForSlot("top").map((e) => ({ ...e, defaultAnchor: "above-container" as const })),
      ...collectWidgetsForSlot("bottom").map((e) => ({ ...e, defaultAnchor: "below-container" as const })),
      ...collectWidgetsForSlot("bottom-split").map((e) => ({ ...e, defaultAnchor: "below-container" as const })),
    ];
    const customWidgetOrder = config.widgets?.order ?? [];
    if (customWidgetOrder.length > 0) {
      allCustomWidgetEntries.sort((a, b) => {
        const ai = customWidgetOrder.indexOf(a.id);
        const bi = customWidgetOrder.indexOf(b.id);
        return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      });
    }
    const getCustomWidgetAnchor = (id: string, def: "above-container" | "below-container") =>
      canvas.widgetLayouts?.[id]?.anchor ?? def;
    const customAboveList = allCustomWidgetEntries.filter(
      (e) => getCustomWidgetAnchor(e.id, e.defaultAnchor) === "above-container"
    );
    const customBelowList = allCustomWidgetEntries.filter(
      (e) => getCustomWidgetAnchor(e.id, e.defaultAnchor) === "below-container"
    );
    const customFreeList = allCustomWidgetEntries.filter((e) => {
      const a = getCustomWidgetAnchor(e.id, e.defaultAnchor);
      return a !== "above-container" && a !== "below-container";
    });
    const isFullViewport = mobileCanvasPreview || (!cardOnly && !previewMode);

    const toViewportPos = (x: number, y: number, _w: number, _h: number): React.CSSProperties => ({
      left: `calc(50% + ${Math.round(x - CUSTOM_STAGE_W / 2)}px)`,
      top: `calc(50% + ${Math.round(y - CUSTOM_STAGE_H / 2)}px)`,
    });

    const resolveViewportCardStyle = (): React.CSSProperties => {
      if (!isFullViewport) {
        return {
          position: "absolute",
          left: cardCoords.x,
          top: cardCoords.y,
          width: canvas.cardW,
          height: canvas.cardH,
        };
      }
      const pad = 24;
      const base: React.CSSProperties = {
        position: "absolute",
        width: canvas.cardW,
        height: canvas.cardH,
      };
      switch (canvas.cardAnchor) {
        case "center":
          return { ...base, left: "50%", top: "50%", transform: "translate(-50%, -50%)" };
        case "top-left":
          return { ...base, left: pad, top: pad };
        case "top-center":
          return { ...base, left: "50%", top: pad, transform: "translateX(-50%)" };
        case "top-right":
          return { ...base, right: pad, top: pad };
        case "bottom-left":
          return { ...base, left: pad, bottom: pad };
        case "bottom-center":
          return { ...base, left: "50%", bottom: pad, transform: "translateX(-50%)" };
        case "bottom-right":
          return { ...base, right: pad, bottom: pad };
        default:
          return {
            ...base,
            ...toViewportPos(canvas.cardX, canvas.cardY, canvas.cardW, canvas.cardH),
          };
      }
    };

    const resolveCustomWidgetPos = (id: string): React.CSSProperties => {
      const wl = canvas.widgetLayouts?.[id];
      const anchor = wl?.anchor ?? "free";
      const w = wl?.w ?? canvas.cardW;
      const pad = 24;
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
          if (isFullViewport) {
            return {
              position: "absolute",
              ...toViewportPos(
                wl?.x ?? cardCoords.x,
                wl?.y ?? cardCoords.y + canvas.cardH + 12,
                w,
                110
              ),
              width: w,
            };
          }
          return {
            position: "absolute",
            left: wl?.x ?? cardCoords.x,
            top: wl?.y ?? cardCoords.y + canvas.cardH + 12,
            width: w,
          };
      }
    };

    const resolveViewportMusicStyle = (): React.CSSProperties => {
      if (!isFullViewport) return { ...musicPosStyle, ...(canvas.musicWidth !== undefined ? { width: canvas.musicWidth } : {}) };
      const pad = 24;
      const pStyle = music.playerStyle;
      const compactDock = pStyle === "volume-only" || pStyle === "controls-only";
      const base: React.CSSProperties = {
        position: "absolute",
        ...(canvas.musicWidth !== undefined ? { width: canvas.musicWidth, maxWidth: "calc(100vw - 48px)" } : compactDock ? { width: "auto" } : { width: 320, maxWidth: "calc(100vw - 48px)" }),
      };
      switch (canvas.musicAnchor) {
        case "center":
          return { ...base, left: "50%", top: "50%", transform: "translate(-50%, -50%)" };
        case "top-left":
          return { ...base, left: pad, top: pad };
        case "top-center":
          return { ...base, left: "50%", top: pad, transform: "translateX(-50%)" };
        case "top-right":
          return { ...base, right: pad, top: pad };
        case "bottom-left":
          return { ...base, left: pad, bottom: pad };
        case "bottom-center":
          return { ...base, left: "50%", bottom: pad, transform: "translateX(-50%)" };
        case "bottom-right":
          return { ...base, right: pad, bottom: pad };
        default:
          return {
            ...base,
            ...toViewportPos(
              canvas.musicX,
              canvas.musicY,
              canvas.musicWidth ?? (compactDock ? 140 : 320),
              compactDock ? 48 : 88
            ),
          };
      }
    };

    const musicAttachedToCard =
      showMusic &&
      (canvas.musicAnchor === "above-container" || canvas.musicAnchor === "below-container");

    const musicDockElement = (
      <>
        {customHiddenYtIframe}
        <MusicPlayerDock
          playlists={effectivePlaylists}
          activePlaylistId={effectiveActivePlaylistId}
          playerStyle={music.playerStyle ?? "dock"}
          playerPosition="inline"
          playerGap={resolvedPlayerGap}
          playerOpacity={music.playerOpacity ?? 0.78}
          startingVolumeMode={music.startingVolumeMode ?? "auto"}
          coverArtBg={musicCoverArtActive}
          accentSource={musicCoverArtActive ? "cover" : "theme"}
          hideVolumeButton={Boolean(music.hideVolumeButton)}
          showVisualizer={resolvedShowVisualizer}
          showPlaylistHeader={resolvedShowPlaylistHeader}
          showScrubber={resolvedShowScrubber}
          startCollapsed={resolvedStartCollapsed}
          clipStartSec={music.clipStartSec ?? 0}
          clipLengthSec={music.clipLengthSec}
          surfaceOverride={musicSurfaceOverride}
          surfaceFx={resolvedMusicStyle?.surfaceFx}
          lyricsContainerHeight={canvas.musicHeight}
          lyricsVisibleLines={lyricsPlayerCfg?.lyricsVisibleLines}
          hideLyricsTime={lyricsPlayerCfg?.hideLyricsTime}
          lyricsBarHeight={lyricsPlayerCfg?.lyricsBarHeight}
          hideLyricsCover={lyricsPlayerCfg?.hideLyricsCover}
          hideLyricsInfo={lyricsPlayerCfg?.hideLyricsInfo}
          lyricsTopProgress={lyricsPlayerCfg?.lyricsTopProgress}
          lyricsTopProgressColor={lyricsPlayerCfg?.lyricsTopProgressColor}
          lyricsBarBorder={lyricsPlayerCfg?.lyricsBarBorder}
          lyricsBarBorderColor={lyricsPlayerCfg?.lyricsBarBorderColor}
          lyricsBarBorderOpacity={lyricsPlayerCfg?.lyricsBarBorderOpacity}
          lyricsBarBorderWidth={lyricsPlayerCfg?.lyricsBarBorderWidth}
          lyricsAnimation={lyricsPlayerCfg?.lyricsAnimation}
          lyricsGlow={lyricsPlayerCfg?.lyricsGlow}
          lyricsGlowColor={lyricsPlayerCfg?.lyricsGlowColor}
          lyricsGlowIntensity={lyricsPlayerCfg?.lyricsGlowIntensity}
          onLyricsLineCountChange={onLyricsLineCountChange}
          entryAnimation={music.style ? resolvedMusicStyle?.entryAnimation : undefined}
          tiltEnabled={resolvedMusicStyle?.tiltEnabled ?? false}
          tiltStrength={resolvedMusicStyle?.tiltStrength ?? 5}
          tiltDisabled={disableContainerTilt || presetDraggingId === "music" || (presetEdit && presetSelected === "music") || (mobileCanvasPreview && mobileSelection === "music")}
          accentColor={musicAccentColor}
          playButtonColor={musicPlayButtonColor}
          progressBarColor={musicProgressBarColor}
          secondaryAccent={appearance.secondaryAccent}
          autoPlaySignal={autoPlaySignal}
          contained
          staticPreview={staticPreview}
          inline
          audioReactive={Boolean(appearance.audioReactive)}
          beatTargetRef={beatContainerRef}
        />
      </>
    );

    const belowWidgetTopOffset =
      showMusic && canvas.musicAnchor === "below-container"
        ? resolvedPlayerGap + 104
        : 12;
    const aboveWidgetBottomOffset =
      showMusic && canvas.musicAnchor === "above-container"
        ? resolvedPlayerGap + 104
        : 12;

    const mcCard = config.widgets?.platformCards?.minecraft;
    const mcActive = Boolean(mcCard?.enabled && (mcCard.showCharacter ?? true) && mcCard.handle?.trim());
    const mcAnchor =
      canvas.widgetLayouts?.mc_character?.anchor ??
      ((mcCard?.characterSide ?? "right") === "left" ? "left-of-card" : "right-of-card");
    const mcAttached = mcActive && (mcAnchor === "left-of-card" || mcAnchor === "right-of-card");

    const rbCard = config.widgets?.platformCards?.roblox;
    const rbActive = Boolean(rbCard?.enabled && (rbCard.showCharacter ?? true) && rbCard.handle?.trim());
    const rbAnchor =
      canvas.widgetLayouts?.roblox_character?.anchor ??
      ((rbCard?.characterSide ?? "left") === "left" ? "left-of-card" : "right-of-card");
    const rbAttached = rbActive && (rbAnchor === "left-of-card" || rbAnchor === "right-of-card");

    if (mobileCustomLayout) {
      const freeWidgetsAbove = customFreeList.filter(({ id }) => {
        const layout = canvas.widgetLayouts?.[id];
        return layout?.anchor.startsWith("top-") || (layout?.anchor === "free" && layout.y < cardCoords.y);
      });
      const freeWidgetsBelow = customFreeList.filter((entry) => !freeWidgetsAbove.includes(entry));
      const mobileWidgetRadius = (id: string): string => {
        const st = config.widgets?.styles?.[id];
        if (st) {
          const resolved = resolveContainerStyle(st, appearance, appearance.accentColor);
          const br = resolved?.surface?.borderRadius;
          if (br !== undefined && br !== null) return typeof br === "number" ? `${br}px` : String(br);
        }
        return id === "discord_server" ? "26px" : "16px";
      };
      const mobileMusicRadius =
        typeof musicSurfaceOverride?.borderRadius === "string"
          ? musicSurfaceOverride.borderRadius
          : `${appearance.borderRadius}px`;
      const mobileCardRadius =
        typeof cardStyle.borderRadius === "string" ? cardStyle.borderRadius : `${appearance.borderRadius}px`;
      const renderMobileWidget = ({ id, node }: { id: string; node: React.ReactNode }) => (
        <div key={id} className="w-full max-w-full">
          {node}
        </div>
      );
      const musicAbove = canvas.musicAnchor === "above-container" || canvas.musicAnchor.startsWith("top-");
      const mobileEntries: {
        id: string;
        node: React.ReactNode;
        width?: number;
        centered?: boolean;
        radius?: string;
      }[] = [];
      const addWidget = (entry: { id: string; node: React.ReactNode }) => {
        const w = canvas.widgetLayouts?.[entry.id]?.w;
        mobileEntries.push({
          id: `widget:${entry.id}`,
          node: renderMobileWidget(entry),
          width: w,
          radius: mobileWidgetRadius(entry.id),
        });
      };
      const pushMusic = () => {
        mobileEntries.push({
          id: "music",
          node: musicDockElement,
          width: canvas.musicWidth,
          centered: Boolean(canvas.musicWidth),
          radius: mobileMusicRadius,
        });
      };
      if (showMusic && musicAbove) pushMusic();
      freeWidgetsAbove.forEach(addWidget);
      customAboveList.forEach(addWidget);
      mobileEntries.push({
        id: "card",
        node: <div data-dl-depth-surface data-dl-glow={cardHasGlow || undefined} className="relative isolate" style={{ ...customCardSurface, height: canvas.mobileCardH ?? canvas.cardH }}><CardAudioHalo enabled={Boolean(appearance.audioReactive)} accent={effectiveAccent} strength={appearance.audioReactiveStrength} />{renderCardSurfaceLayers(true)}{itemIds.map(renderCustomItem)}</div>,
        radius: mobileCardRadius,
      });
      if (showMusic && canvas.musicAnchor === "below-container") pushMusic();
      customBelowList.forEach(addWidget);
      freeWidgetsBelow.forEach(addWidget);
      if (rbActive && rbCard) mobileEntries.push({ id: "roblox_character", width: Math.round((rbCard.characterSize ?? 200) * 0.85), centered: true, radius: "16px", node: <RobloxCharacter username={rbCard.handle} yawDeg={rbCard.characterYaw ?? 0} interactive={!onMobileMove && (rbCard.characterInteractive3D ?? true)} height={rbCard.characterSize ?? 200} /> });
      if (mcActive && mcCard) mobileEntries.push({ id: "mc_character", width: Math.round((mcCard.characterSize ?? 190) * 0.68), centered: true, radius: "16px", node: <NameMCCharacter username={mcCard.handle} yawDeg={mcCard.characterYaw ?? -26} interactive={!onMobileMove && (mcCard.characterInteractive3D ?? true)} height={mcCard.characterSize ?? 190} /> });
      if (showMusic && !musicAbove && canvas.musicAnchor !== "below-container") pushMusic();
      const savedOrder = canvas.mobileOrder ?? [];
      if (savedOrder.length) mobileEntries.sort((a, b) => {
        const ai = savedOrder.indexOf(a.id);
        const bi = savedOrder.indexOf(b.id);
        return (ai < 0 ? savedOrder.length : ai) - (bi < 0 ? savedOrder.length : bi);
      });
      return (
        <motion.div
          data-dl-profile-content
          data-mobile-stage
          initial={entered ? entryInitial : entryHidden}
          animate={entryControls}
          className="relative z-10 mx-auto my-auto flex flex-col gap-3 py-12"
          style={{ width: canvas.cardW, maxWidth: "calc(100% - 40px)" }}
        >
          {mobileGuides.x !== undefined && <div className="pointer-events-none absolute z-[60] top-0 bottom-0 w-px bg-cyan-300" style={{ left: mobileGuides.x }} />}
          {mobileGuides.y !== undefined && <div className="pointer-events-none absolute z-[60] left-0 right-0 h-px bg-cyan-300" style={{ top: mobileGuides.y }} />}
          {mobileEntries.map((entry) => {
            const selected = mobileSelection === entry.id;
            const width = canvas.mobileWidths?.[entry.id]?.width ?? entry.width;
            return (
              <div
                key={entry.id}
                data-mobile-align={entry.id}
                data-resize-centered={entry.centered ? "true" : undefined}
                className={`relative ${entry.centered ? "self-center" : ""}`}
                onPointerDown={onMobileMove ? (event) => startMobileDrag(event, entry.id) : undefined}
                onDoubleClick={onMobileEditText ? (event) => { event.stopPropagation(); onMobileEditText(entry.id.endsWith("_character") ? "widget:" + entry.id : entry.id); } : undefined}
                style={{
                  translate: `${mobilePosition(entry.id).x}px ${mobilePosition(entry.id).y}px`,
                  ...canvasTransformStyle(canvas.containerTransforms?.[entry.id.endsWith("_character") ? `widget:${entry.id}` : entry.id]),
                  width,
                  maxWidth: width ? "100%" : undefined,
                  borderRadius: entry.radius,
                  touchAction: onMobileMove ? "none" : undefined,
                  cursor: onMobileMove ? "move" : undefined,
                }}
              >
                {mobileSelectedIds.includes(entry.id) && (
                  <span
                    aria-hidden="true"
                    className="dl-select-outline"
                    data-on="true"
                    style={{ "--dl-outline-w": "2px" } as React.CSSProperties}
                  />
                )}
                {entry.node}
                {selected && renderMobileTransformControls?.(entry.id)}
                {selected && (entry.id === "card" || entry.id === "music" || entry.id.startsWith("widget:")) && mobileWidthHandles(entry.id)}
                {selected && entry.id === "card" && onMobileResizeCard && (["top", "bottom"] as const).map((edge) => <div key={edge} role="separator" aria-label={`Resize card from ${edge}`} onPointerDown={(event) => {
                  event.preventDefault(); event.stopPropagation();
                  const element = event.currentTarget.parentElement;
                  if (!element) return;
                  const startY = event.clientY;
                  const startHeight = canvas.mobileCardH ?? canvas.cardH;
                  const startPosition = mobilePosition("card").y;
                  const scale = element.getBoundingClientRect().height / (element.offsetHeight || 1) || 1;
                  const pointerId = event.pointerId;
                  const handle = event.currentTarget;
                  handle.setPointerCapture(pointerId);
                  const move = (ev: PointerEvent) => { if (ev.pointerId !== pointerId) return; const delta = (ev.clientY - startY) / scale; const height = Math.round(Math.max(220, Math.min(580, startHeight + (edge === "top" ? -delta : delta)))); onMobileResizeCard(height, startPosition + (edge === "top" ? startHeight - height : 0)); };
                  const end = (ev: PointerEvent) => { if (ev.pointerId !== pointerId) return; handle.removeEventListener("pointermove", move); handle.removeEventListener("pointerup", end); handle.removeEventListener("pointercancel", end); };
                  handle.addEventListener("pointermove", move); handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
                }} className={`absolute left-1/2 z-50 h-3 w-12 -translate-x-1/2 rounded-full bg-white/80 touch-none cursor-ns-resize ${edge === "top" ? "-top-1.5" : "-bottom-1.5"}`} />)}
                {selected && entry.id !== "card" && onMobileDelete && (
                  <button type="button" aria-label="Remove element" onPointerDown={(event) => event.stopPropagation()} onClick={(event) => { event.stopPropagation(); onMobileDelete(entry.id); }} className="absolute -bottom-4 -left-4 z-50 flex h-9 w-9 items-center justify-center rounded-full bg-white text-black shadow-lg"><X className="h-5 w-5" /></button>
                )}
              </div>
            );
          })}
        </motion.div>
      );
    }

    const vpScale =
      isFullViewport && !useScaledStage && stageViewport.w > 0 && stageViewport.h > 0
        ? Math.min(1.25, stageViewport.w / CUSTOM_STAGE_W, stageViewport.h / CUSTOM_STAGE_H)
        : 1;

    const stageInnerStyle: React.CSSProperties = isFullViewport
      ? vpScale !== 1
        ? {
            position: "relative",
            width: Math.ceil(stageViewport.w / vpScale),
            height: Math.ceil(stageViewport.h / vpScale),
            transform: `scale(${vpScale})`,
            transformOrigin: "top left",
          }
        : {
            position: "relative",
            width: "100%",
            height: "100%",
          }
      : {
          position: "relative",
          width: CUSTOM_STAGE_W,
          height: CUSTOM_STAGE_H,
        };

    const stageNode = (
      <motion.div
        data-dl-profile-content
        initial={entered ? entryInitial : entryHidden}
        animate={entryControls}
        style={
          isFullViewport
            ? useScaledStage
              ? { width: "100%", height: "100%" }
              : { width: "100vw", height: "100dvh" }
            : {
                width: CUSTOM_STAGE_W,
                height: CUSTOM_STAGE_H,
                transform: `scale(${cardOnlyScale})`,
                transformOrigin: "center center",
              }
        }
        className={
          isFullViewport
            ? `${useScaledStage ? "absolute" : "fixed"} inset-0 z-10 overflow-hidden`
            : "relative z-10 shrink-0"
        }
      >
        <div style={stageInnerStyle}>
        {/* Main Card + Card-Attached Elements (always stay locked together on any screen size) */}
        <div
          data-dl-depth-surface
          data-dl-glow={cardHasGlow || undefined}
          style={{
            ...customCardSurface,
            ...resolveViewportCardStyle(),
            ...canvasTransformStyle(canvas.containerTransforms?.card),
            ["--dl-motion-amp" as string]: String(appearance.cardMotionStrength ?? 0.65),
          }}
          className={`isolate overflow-visible ${cardMotionClass}`}
        >
          <CardAudioHalo enabled={Boolean(appearance.audioReactive)} accent={effectiveAccent} strength={appearance.audioReactiveStrength} />
          {renderCardSurfaceLayers(true)}
          {itemIds.map((id) => renderCustomItem(id))}

          {/* Above-card widgets attached to card */}
          {customAboveList.length > 0 && (
            <div
              style={{
                position: "absolute",
                left: 0,
                bottom: `calc(100% + ${aboveWidgetBottomOffset}px)`,
                width: "100%",
                zIndex: 20,
              }}
              className="flex flex-col gap-3"
            >
              {customAboveList.map((e) => (
                <div
                  key={`ca-${e.id}`}
                  style={{ width: canvas.widgetLayouts?.[e.id]?.w, ...canvasTransformStyle(canvas.containerTransforms?.[`widget:${e.id}`]) }}
                >
                  {e.node}
                </div>
              ))}
            </div>
          )}

          {/* Below-card widgets attached to card */}
          {customBelowList.length > 0 && (
            <div
              style={{
                position: "absolute",
                left: 0,
                top: `calc(100% + ${belowWidgetTopOffset}px)`,
                width: "100%",
                zIndex: 20,
              }}
              className="flex flex-col gap-3"
            >
              {customBelowList.map((e) => (
                <div
                  key={`cb-${e.id}`}
                  style={{ width: canvas.widgetLayouts?.[e.id]?.w, ...canvasTransformStyle(canvas.containerTransforms?.[`widget:${e.id}`]) }}
                >
                  {e.node}
                </div>
              ))}
            </div>
          )}

          {/* Card-attached Music Player (Above or Below card) */}
          {musicAttachedToCard && (
            <div
              style={{
                position: "absolute",
                left: "50%",
                transform: "translateX(-50%)",
                ...canvasTransformStyle(canvas.containerTransforms?.music),
                width: canvas.musicWidth ?? (
                  music.playerStyle === "volume-only" || music.playerStyle === "controls-only"
                    ? "auto"
                    : "100%"),
                ...(canvas.musicAnchor === "above-container"
                  ? { bottom: `calc(100% + ${resolvedPlayerGap}px)` }
                  : { top: `calc(100% + ${resolvedPlayerGap}px)` }),
                zIndex: 25,
              }}
            >
              {musicDockElement}
            </div>
          )}

          {/* Card-attached NameMC 3D Character */}
          {mcAttached && mcCard && (
            <div
              style={{
                position: "absolute",
                top: "50%",
                transform: "translateY(-50%)",
                ...(mcAnchor === "left-of-card"
                  ? { right: "calc(100% + 14px)" }
                  : { left: "calc(100% + 14px)" }),
                ...canvasTransformStyle(canvas.containerTransforms?.["widget:mc_character"]),
                zIndex: 30,
              }}
            >
              <NameMCCharacter
                username={mcCard.handle}
                yawDeg={mcCard.characterYaw ?? (mcAnchor === "left-of-card" ? 26 : -26)}
                interactive={!cardOnly && (mcCard.characterInteractive3D ?? true)}
                height={mcCard.characterSize ?? 190}
              />
            </div>
          )}

          {/* Card-attached Roblox 3D Character */}
          {rbAttached && rbCard && (
            <div
              style={{
                position: "absolute",
                top: "50%",
                transform: "translateY(-50%)",
                ...(rbAnchor === "left-of-card"
                  ? { right: "calc(100% + 14px)" }
                  : { left: "calc(100% + 14px)" }),
                ...canvasTransformStyle(canvas.containerTransforms?.["widget:roblox_character"]),
                zIndex: 30,
              }}
            >
              <RobloxCharacter
                username={rbCard.handle}
                yawDeg={rbCard.characterYaw ?? 0}
                interactive={!cardOnly && (rbCard.characterInteractive3D ?? true)}
                height={rbCard.characterSize ?? 200}
              />
            </div>
          )}
        </div>

        {/* Free / Corner-Anchored Widgets */}
        {customFreeList.map((e) => (
          <div key={`cf-${e.id}`} style={{ ...resolveCustomWidgetPos(e.id), ...canvasTransformStyle(canvas.containerTransforms?.[`widget:${e.id}`]), zIndex: 22 }}>
            {e.node}
          </div>
        ))}

        {/* Free-Positioned NameMC 3D Character */}
        {mcActive && !mcAttached && mcCard && (() => {
          const wl = canvas.widgetLayouts?.mc_character;
          const charH = mcCard.characterSize ?? 190;
          const charW = Math.round(charH * 0.68);
          return (
            <div
              style={{
                position: "absolute",
                ...(isFullViewport
                  ? toViewportPos(
                      wl?.x ?? cardCoords.x + canvas.cardW + 14,
                      wl?.y ?? cardCoords.y,
                      charW,
                      charH
                    )
                  : {
                      left: wl?.x ?? cardCoords.x + canvas.cardW + 14,
                      top: wl?.y ?? cardCoords.y,
                    }),
                width: charW,
                height: charH,
                ...canvasTransformStyle(canvas.containerTransforms?.["widget:mc_character"]),
                zIndex: 30,
              }}
            >
              <NameMCCharacter
                username={mcCard.handle}
                yawDeg={mcCard.characterYaw ?? -26}
                interactive={!cardOnly && (mcCard.characterInteractive3D ?? true)}
                height={charH}
              />
            </div>
          );
        })()}

        {/* Free-Positioned Roblox 3D Character */}
        {rbActive && !rbAttached && rbCard && (() => {
          const wl = canvas.widgetLayouts?.roblox_character;
          const charH = rbCard.characterSize ?? 200;
          const charW = Math.round(charH * 0.85);
          return (
            <div
              style={{
                position: "absolute",
                ...(isFullViewport
                  ? toViewportPos(
                      wl?.x ?? cardCoords.x - charW - 14,
                      wl?.y ?? cardCoords.y,
                      charW,
                      charH
                    )
                  : {
                      left: wl?.x ?? cardCoords.x - charW - 14,
                      top: wl?.y ?? cardCoords.y,
                    }),
                width: charW,
                height: charH,
                ...canvasTransformStyle(canvas.containerTransforms?.["widget:roblox_character"]),
                zIndex: 30,
              }}
            >
              <RobloxCharacter
                username={rbCard.handle}
                yawDeg={rbCard.characterYaw ?? 0}
                interactive={!cardOnly && (rbCard.characterInteractive3D ?? true)}
                height={charH}
              />
            </div>
          );
        })()}

        {/* Screen-Anchored / Free Music Player */}
        {showMusic && !musicAttachedToCard && (
          <div style={{ ...resolveViewportMusicStyle(), ...canvasTransformStyle(canvas.containerTransforms?.music), zIndex: 25 }}>
            {musicDockElement}
          </div>
        )}
        </div>
      </motion.div>
    );

    if ((cardOnly || previewMode) && !mobileCanvasPreview) {
      return (
        <div
          ref={cardOnlyStageRef}
          className={`relative z-10 w-full ${
            cardOnly ? "h-[clamp(240px,32vh,360px)]" : "h-full min-h-[360px]"
          } flex items-center justify-center overflow-hidden`}
        >
          {stageNode}
        </div>
      );
    }

    return stageNode;
  };

  const mouseEffects = !cardOnly && !staticPreview && (
    <MouseEffectsLayer
      mode={appearance.mouseEffect ?? "none"}
      color={appearance.mouseEffectColor || effectiveAccent}
      secondaryColor={appearance.mouseEffectSecondaryColor}
      size={appearance.mouseEffectSize ?? 36}
      opacity={appearance.mouseEffectOpacity ?? 0.75}
      clickRipple={Boolean(appearance.mouseClickRipple)}
      contained={previewMode || useScaledStage}
    />
  );

  const profileContent = (
    <>
      <ProfileFontLoader fontId={appearance.fontFamily} />
      {appearance.nameFontFamily && <ProfileFontLoader fontId={appearance.nameFontFamily} />}
      {music.style?.fontFamily && <ProfileFontLoader fontId={music.style.fontFamily} />}
      {lyricsPlayerCfg?.lyricsFontFamily && (
        <ProfileFontLoader fontId={lyricsPlayerCfg.lyricsFontFamily} />
      )}
      {lyricsPlayerCfg?.lyricsTitleFontFamily && (
        <ProfileFontLoader fontId={lyricsPlayerCfg.lyricsTitleFontFamily} />
      )}
      {lyricsPlayerCfg?.lyricsArtistFontFamily && (
        <ProfileFontLoader fontId={lyricsPlayerCfg.lyricsArtistFontFamily} />
      )}
      {customItemFonts.map((fid) => (
        <ProfileFontLoader key={fid} fontId={fid} />
      ))}
      {renderBackground && !useScaledStage && (
        <div className={`${previewMode || cardOnly ? "absolute" : "fixed"} inset-0 z-0 isolate pointer-events-none overflow-hidden`}>
          <BackgroundCanvas
            background={background}
            accentColor={effectiveAccent}
            secondaryAccent={appearance.secondaryAccent}
            contained={previewMode || cardOnly}
            videoUnmuted={!cardOnly && !previewMode && entered && background.videoAudio && !videoMuted}
            videoVolume={videoVol}
            unmuteSignal={autoPlaySignal}
          />

          {/* Phase 2: Exclusive Visual Shaders (Obsidian Smoke, CRT, Chromatic Glitch) */}
          <ProfileShaderLayer
            shader={appearance.profileShader ?? "none"}
            accentColor={effectiveAccent}
            contained={previewMode || cardOnly}
          />

          {/* Ambient overlay effect (shooting stars, aurora, fireflies, bokeh, grid, grain) */}
          <ProfileOverlayFx
            effect={appearance.overlayEffect ?? "none"}
            opacity={appearance.overlayOpacity ?? 0.7}
            accentColor={appearance.overlayColor || effectiveAccent}
              secondaryColor={appearance.overlaySecondaryColor || (appearance.overlayEffect === "grid" ? appearance.overlayColor || effectiveAccent : undefined)}
              gridSpacing={appearance.overlayGridSpacing}
            contained={previewMode || cardOnly}
          />
        </div>
      )}

      {/* Copied feedback toast pill */}
      {copiedNotice && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 dl-glass rounded-full px-3.5 py-1.5 inline-flex items-center gap-1.5 text-xs text-white">
          <Check className="w-3.5 h-3.5 text-emerald-400" />
          <span>{copiedNotice}</span>
        </div>
      )}

      {/* iOS Control Center Style Video Audio Pill */}
      {!cardOnly && !previewMode && entered && background.type === "video" && background.mediaUrl && background.videoAudio && (
        <div className="fixed top-4 left-4 z-30">
          <IosVolumeControl
            volume={videoVol}
            muted={videoMuted}
            accentColor={appearance.accentColor}
            onToggleMute={() => setVideoMuted((m) => !m)}
            onVolumeChange={(v) => {
              setVideoMuted(false);
              setVideoVol(v);
            }}
          />
        </div>
      )}

      {/* Click-to-Enter Introduction Overlay */}
      {!cardOnly && (
      <AnimatePresence>
        {!entered && (
          <motion.button
            type="button"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0, scale: 1.04 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            onClick={handleEnter}
            className={`${previewMode ? "absolute" : "fixed"} inset-0 z-50 flex flex-col items-center justify-center gap-3 cursor-pointer text-center px-6`}
            style={{
              backgroundColor: `rgba(4, 4, 8, ${intro.opacity})`,
              backdropFilter: `blur(${intro.blur}px)`,
              WebkitBackdropFilter: `blur(${intro.blur}px)`,
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex flex-col items-center gap-2.5"
            >
              <span
                className="font-medium tracking-[0.22em] uppercase"
                style={{
                  fontSize: `${intro.fontSize ?? 18}px`,
                  color: appearance.textColor,
                  textShadow: `0 0 28px ${appearance.accentColor}88`,
                }}
              >
                {intro.title || "click to enter"}
              </span>
              {intro.subtitle && (
                <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-zinc-400">
                  {intro.subtitle}
                </span>
              )}
            </motion.div>
          </motion.button>
        )}
      </AnimatePresence>
      )}

      {/* Optional Floating View Counter (top-right or bottom-right) */}
      {!cardOnly && !isCompact && entered && profile.showViewCounter && profile.viewCounterPosition !== "footer" && !presetHidden("views") && (() => {
        const viewStyleOverride = presetOffsets?.views?.style;
        const vcStyle = viewStyleOverride?.viewCounterStyle ?? profile.viewCounterStyle ?? "glass";
        const vcShowIcon = viewStyleOverride?.viewCounterShowIcon ?? profile.viewCounterShowIcon ?? true;
        const vcCompact = viewStyleOverride?.viewCounterCompact ?? profile.viewCounterCompact ?? false;
        const vcLabel = (viewStyleOverride?.viewCounterLabel ?? profile.viewCounterLabel ?? "").trim();
        const vcTextColor =
          (viewStyleOverride?.viewCounterTextColor ||
            (viewStyleOverride?.textColor && viewStyleOverride.textColor !== "original" ? viewStyleOverride.textColor : "") ||
            profile.viewCounterTextColor ||
            "").trim() || undefined;
        const vcIconColor =
          (viewStyleOverride?.viewCounterIconColor || profile.viewCounterIconColor || "").trim() || undefined;
        const vcGlowOn = Boolean(viewStyleOverride?.glow);
        const vcGlowHex = normalizeGlowColor(viewStyleOverride?.glowColor || appearance.accentColor);
        const vcBoxStyle = viewStyleOverride
          ? buildItemBoxStyle({ x: 0, y: 0, style: viewStyleOverride })
          : {};
        const vcText = vcCompact
          ? Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(displayViews)
          : displayViews.toLocaleString();
        const themedGlass =
          vcStyle === "themed"
            ? buildSocialGlass(appearance, {
                themedSurface: cardStyle,
                inheritGlow: vcGlowOn,
                variant: "pill",
                finish: "themed",
                glow: vcGlowOn,
                glowColor: vcGlowHex,
              })
            : null;
        const styleClass =
          vcStyle === "themed"
            ? "overflow-hidden rounded-full border px-3.5 py-1.5 text-zinc-200"
            : vcStyle === "solid"
              ? "rounded-full bg-white text-black border border-transparent px-3 py-1.5 font-semibold shadow-lg"
              : vcStyle === "minimal"
                ? "border border-transparent px-1.5 py-1.5 text-zinc-300"
                : vcStyle === "pill"
                  ? "rounded-full bg-black/75 border border-white/15 backdrop-blur-md px-3.5 py-1.5 text-white"
                  : "dl-glass rounded-full px-3 py-1.5 text-zinc-200";
        return (
          <div
            {...presetContainerAttrs("views")}
            data-dl-depth-surface={vcStyle === "themed" ? true : undefined}
            data-dl-glow={vcStyle === "themed" && Boolean(themedGlass?.glowShadow) ? true : undefined}
            className={`${previewMode ? "absolute" : "fixed"} ${
              profile.viewCounterPosition === "top-right"
                ? "top-4 right-4"
                : music.showPlayer &&
                    (music.playerStyle ?? "dock") === "dock" &&
                    !music.startCollapsed &&
                    (music.playerPosition ?? "bottom-left").startsWith("bottom") &&
                    !previewMode
                  ? "bottom-4 right-4"
                  : "bottom-4 right-4"
            } z-30 inline-flex items-center gap-1.5 font-mono text-[11px] leading-4 whitespace-nowrap ${styleClass}`}
            style={{
              ...(themedGlass ? themedGlass.style : {}),
              ...presetOffsetStyle("views"),
              ...vcBoxStyle,
              ...(vcTextColor ? { color: vcTextColor } : vcStyle === "solid" ? { color: "#000000" } : {}),
              ...(vcGlowOn ? { textShadow: `0 0 10px ${vcGlowHex}cc, 0 0 20px ${vcGlowHex}88` } : {}),
            }}
          >
            {vcStyle === "themed" && borderStyleMode === "beam" && !isMinimal && (
              <SocialSurfaceBeam accent={effectiveAccent} secondary={appearance.secondaryAccent} />
            )}
            {vcShowIcon && (
              <Eye
                className="relative w-3.5 h-3.5 shrink-0"
                style={{
                  color:
                    vcIconColor ??
                    (vcStyle === "solid" ? "#000000" : vcTextColor || appearance.accentColor),
                }}
              />
            )}
            <span className="relative">{vcText}</span>
            {vcLabel && <span className="relative opacity-70">{vcLabel}</span>}
          </div>
        );
      })()}

      {/* Main Public Profile Card (or Freeform Custom Canvas) */}
      {customCanvasActive ? (
        renderCustomCanvasStage()
      ) : (
      <motion.main
        data-dl-profile-content
        initial={entered ? entryInitial : entryHidden}
        animate={entryControls}
        style={customMaxWidthStyle}
        className={`relative z-10 w-full overflow-visible ${customMaxWidthStyle ? "" : maxWidthClass}`}
      >
        {/* Phase 2: 60fps Audio-Reactive Halo driven directly by --dl-beat CSS var */}
        {appearance.audioReactive && !isCompact && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 z-0 rounded-[32px] blur-2xl"
            style={{
              background: `radial-gradient(circle, ${effectiveAccent} 0%, transparent 72%)`,
              opacity: `calc(0.14 + var(--dl-beat, 0) * ${(0.48 * (appearance.audioReactiveStrength ?? 1)).toFixed(2)})`,
              transform: `scale(calc(0.97 + var(--dl-beat, 0) * ${(0.07 * (appearance.audioReactiveStrength ?? 1)).toFixed(3)}))`,
            }}
          />
        )}
        {!useMobilePresetOffsets && renderPresetCharacter("minecraft")}
        {!useMobilePresetOffsets && renderPresetCharacter("roblox")}

        {/* Widgets placed ABOVE the main profile card (hidden in card-only previews) */}
        {!isCompact && !cardOnly && (() => {
          const aboveEl = renderWidgetsSlot("above");
          return aboveEl ? <div className="mb-3 w-full">{aboveEl}</div> : null;
        })()}

        {inPresetSlot("card", <div
          data-dl-depth-surface
          data-dl-glow={cardHasGlow || undefined}
          style={{
            ...cardStyle,
            ...presetOffsetStyle("card"),
            ["--dl-motion-amp" as string]: String(appearance.cardMotionStrength ?? 0.65),
          }}
          {...presetContainerAttrs("card")}
          onMouseMove={(e) => {
            const strength = appearance.tiltStrength ?? 5;
            if (disableContainerTilt || !appearance.hoverTilt || strength <= 0) return;
            // Don't lean the card while this container is being moved in preset edit.
            if (presetDraggingId === "card" || (presetEdit && presetSelected === "card")) return;
            if (typeof window !== "undefined" && !window.matchMedia("(hover: hover)").matches) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const px = (e.clientX - rect.left) / rect.width - 0.5;
            const py = (e.clientY - rect.top) / rect.height - 0.5;
            setTilt({ x: -py * strength * 1.4, y: px * strength * 1.4 });
          }}
          onMouseLeave={() => setTilt({ x: 0, y: 0 })}
          className={`relative overflow-visible ${isLyricsCard ? "flex flex-col" : ""} ${cardMotionClass}`}
        >
          {renderCardSurfaceLayers()}
          {/* Optional Profile Banner Header (compatible cards only: not Classic, not Compact) */}
          {profile.bannerUrl && !isCompact && !transparentMinimal && (
            <div
              className={
                isLyricsCard
                  ? "pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden"
                  : "relative w-full overflow-hidden"
              }
              style={{
                height: `${resolvedBannerPx}px`,
                borderTopLeftRadius: `${appearance.borderRadius}px`,
                borderTopRightRadius: `${appearance.borderRadius}px`,
                ...(isLyricsCard
                  ? {
                      maskImage:
                        "linear-gradient(180deg, #000 0%, rgba(0,0,0,0.82) 46%, transparent 100%)",
                      WebkitMaskImage:
                        "linear-gradient(180deg, #000 0%, rgba(0,0,0,0.82) 46%, transparent 100%)",
                    }
                  : {}),
              }}
            >
              <img
                src={profile.bannerUrl}
                alt=""
                className="w-full h-full object-cover"
                style={{
                  opacity: (profile.bannerOpacity ?? 100) / 100,
                  filter: (profile.bannerBlur ?? 0) > 0 ? `blur(${profile.bannerBlur}px)` : undefined,
                  transform: (profile.bannerBlur ?? 0) > 0 ? "scale(1.06)" : undefined,
                }}
              />
              {!isLyricsCard && (profile.bannerFade ?? true) && (
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(180deg, transparent 15%, rgba(${cardRgb}, ${((profile.bannerFadeStrength ?? 92) / 100).toFixed(2)}) 100%)`,
                  }}
                />
              )}
            </div>
          )}

          {/* Optional UID badge and share button inside the card. */}
          {(!isCompact || shareButtonOn) && (
            <>
              {((!isCompact && profile.uidLabel) || (shareButtonOn && sharePosition === "top-right")) && (
                <div
                  className="absolute z-20 flex items-center gap-1.5"
                  style={{
                    top: `${shareButtonOn && sharePosition === "top-right" ? shareOffset : 12}px`,
                    right: `${shareButtonOn && sharePosition === "top-right" ? shareOffset : 12}px`,
                  }}
                >
                  {!isCompact && profile.uidLabel && (
                    <span className="font-mono text-[10px] px-2 py-0.5 rounded-full bg-black/50 border border-white/10 text-zinc-300 backdrop-blur-md">
                      {profile.uidLabel}
                    </span>
                  )}
                  {shareButtonOn && sharePosition === "top-right" && renderShareButton()}
                </div>
              )}
              {shareButtonOn && sharePosition !== "top-right" && (
                <div
                  className="absolute z-20 flex items-center gap-1.5"
                  style={
                    sharePosition === "top-left"
                      ? { top: `${shareOffset}px`, left: `${shareOffset}px` }
                      : sharePosition === "bottom-left"
                        ? { bottom: `${shareOffset}px`, left: `${shareOffset}px` }
                        : { bottom: `${shareOffset}px`, right: `${shareOffset}px` }
                  }
                >
                  {renderShareButton()}
                </div>
              )}
            </>
          )}

          {/* Inner glass surface: own inset layer (same as the freeform canvas) so its
              rounded corners are never clipped by the card's outer radius. */}
          {!isCompact && !transparentMinimal && <CanvasInnerSurface surface={cardSurface} />}

          <div
            className={`relative z-[1] ${isLyricsCard ? "flex flex-1 flex-col" : ""}`}
            style={innerPaddingStyle}
          >
          {isCompact ? (
            /* COMPACT LAYOUT (wide capsule: avatar + name + socials; incompatible extras hidden) */
            <div className={`flex items-center gap-4 ${isRight ? "flex-row-reverse" : ""}`}>
              <div className={`shrink-0 ${isCentered ? "translate-x-5" : ""}`}>
                {renderPresetItem("avatar", renderAvatar(), true)}
              </div>
              <div
                className={`min-w-0 flex-1 flex flex-col gap-2 ${
                  isCentered
                    ? "items-center text-center"
                    : isRight
                      ? "items-end text-right"
                      : "items-start text-left"
                }`}
              >
                <div className={`flex flex-wrap items-center gap-2 ${justifyCls}`}>
                  {renderPresetItem("name", renderDisplayName(), true)}
                </div>
                {renderPresetItem("links", renderSocials())}
              </div>
            </div>
          ) : isLyricsCard ? (
            /* LYRICS CARD LAYOUT — profile header on top, full-bleed synced lyrics player
               filling the bottom of the same container (no nested rounded sub-card). */
            <div className="flex flex-1 flex-col">
              <div className="flex flex-col gap-3.5">
                <div className="flex items-center gap-4 min-w-0">
                  {renderPresetItem("avatar", renderAvatar(), true)}
                  <div className="min-w-0 flex-1 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {renderPresetItem("name", renderDisplayName(), true)}
                      {renderPresetItem("badges", renderBadges(), true)}
                    </div>
                    {renderPresetItem("links", renderSocials())}
                  </div>
                </div>

                {profile.showViewCounter && profile.viewCounterPosition === "footer" && (
                  <div className="flex w-full items-center justify-start">
                    {renderPresetItem("views", renderViewCounter({ ignorePosition: true }), true)}
                  </div>
                )}

                {renderPresetItem("bio", renderBio())}
                {renderPresetItem("meta", renderMetaChips())}
                {renderWidgetsSlot("top")}
                {renderCta()}

                {profile.footerText && (
                  <div className="text-left font-mono text-[10px] text-zinc-500">
                    {profile.footerText}
                  </div>
                )}
              </div>

              {music.showPlayer && (
                <div
                  className="mt-auto pt-4 overflow-hidden"
                  style={{
                    marginLeft: `-${lyricsCardPadPx}px`,
                    marginRight: `-${lyricsCardPadPx}px`,
                    width: `calc(100% + ${lyricsCardPadPx * 2}px)`,
                    borderBottomLeftRadius: `${Math.max(0, appearance.borderRadius - 1)}px`,
                    borderBottomRightRadius: `${Math.max(0, appearance.borderRadius - 1)}px`,
                  }}
                >
                  {renderLyricsBlock()}
                </div>
              )}
            </div>
          ) : isMosaicLayout ? (
            /* MOSAIC LAYOUT (full-width identity header + two-column body) */
            <div className="flex flex-col gap-4">
              <div
                className={`flex ${
                  isCentered
                    ? "flex-col items-center gap-3"
                    : isRight
                      ? "flex-row-reverse items-center gap-4"
                      : "items-center gap-4"
                }`}
              >
                {renderPresetItem("avatar", renderAvatar(), true)}
                <div
                  className={`min-w-0 flex-1 flex flex-col gap-1.5 ${
                    isCentered ? "items-center" : isRight ? "items-end" : ""
                  }`}
                >
                  <div className={`flex flex-wrap items-baseline gap-2 ${justifyCls}`}>
                    {renderPresetItem("name", renderDisplayName(), true)}
                  </div>
                  {renderPresetItem("badges", renderBadges(), true)}
                </div>
              </div>

              {renderSeparatorRow("mosaicHeader")}

              <div className="grid grid-cols-12 gap-4 items-start">
                <div
                  className={`col-span-5 min-w-0 flex flex-col gap-3 ${
                    isCentered
                      ? "items-center text-center"
                      : isRight
                        ? "items-end text-right"
                        : "items-start text-left"
                  }`}
                >
                  {renderWidgetsSlot("top")}
                  {renderPresetItem("bio", renderBio())}
                  {renderPresetItem("meta", renderMetaChips())}
                  {renderInlineMusicPlayer()}
                </div>

                <div
                  className={`col-span-7 min-w-0 flex flex-col gap-3 ${
                    isCentered
                      ? "items-center text-center"
                      : isRight
                        ? "items-end text-right"
                        : "items-start text-left"
                  }`}
                >
                  {renderCta()}
                  {renderPresetItem("links", renderSocials())}
                  {profile.showViewCounter && profile.viewCounterPosition === "footer" && (
                    <div className={`flex w-full ${justifyCls}`}>
                      {renderPresetItem("views", renderViewCounter(), true)}
                    </div>
                  )}
                  {profile.footerText && (
                    <div className="font-mono text-[10px] text-zinc-500">
                      {profile.footerText}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : isWide ? (
            /* WIDE SPLIT LAYOUT (2 columns on desktop) */
            <div className="grid grid-cols-12 gap-6 items-start">
              <div className={`relative col-span-5 flex flex-col gap-3.5 pr-5 ${isCentered ? "items-center text-center" : isRight ? "items-end text-right" : "items-start text-left"}`}>
                {renderVerticalSeparator("splitColumn")}
                {renderPresetItem("avatar", renderAvatar(), true)}

                <div>
                  {renderPresetItem("name", renderDisplayName(), true)}
                </div>

                {profile.showViewCounter && profile.viewCounterPosition === "footer" && (
                  <div className="inline-flex items-center gap-1.5 mt-1">
                    {renderPresetItem("views", renderViewCounter(), true)}
                  </div>
                )}
              </div>

              <div className="col-span-7 flex flex-col gap-4">
                {renderPresetItem("badges", renderBadges(), true)}
                {renderWidgetsSlot("top")}
                {renderPresetItem("bio", renderBio())}
                {renderPresetItem("meta", renderMetaChips())}
                {renderInlineMusicPlayer()}
                {renderCta()}
                {renderSeparatorRow("splitSocials")}
                <div className="pt-1">{renderPresetItem("links", renderSocials())}</div>
                {profile.footerText && (
                  <div className="font-mono text-[10px] text-zinc-500 pt-1">{profile.footerText}</div>
                )}
              </div>
            </div>
          ) : (
            /* CLASSIC GLASS / MINIMAL / CENTERED LAYOUTS */
            <div className={`flex flex-col gap-4 ${isCentered ? "items-center text-center" : isRight ? "text-right" : ""}`}>
              {/* Header Identity Row */}
              <div
                className={`flex ${
                  isCentered
                    ? "flex-col items-center gap-3"
                    : isRight
                      ? "flex-row-reverse items-center gap-4"
                      : "items-center gap-4"
                }`}
              >
                {renderPresetItem("avatar", renderAvatar(), true)}

                <div className={`min-w-0 flex-1 flex flex-col gap-1.5 ${isCentered ? "items-center" : isRight ? "items-end" : ""}`}>
                  <div className={`flex flex-wrap items-baseline gap-2 ${justifyCls}`}>
                    {renderPresetItem("name", renderDisplayName(), true)}
                  </div>
                  {renderPresetItem("badges", renderBadges(), true)}
                </div>
              </div>

              {/* Widgets placed in Top (inside profile header) */}
              {renderWidgetsSlot("top")}

              {/* Bio */}
              {renderPresetItem("bio", renderBio())}

              {/* Location + Live Clock + Tags */}
              {renderPresetItem("meta", renderMetaChips())}

              {/* Inline Music Player (when Position = Inline) */}
              {renderInlineMusicPlayer()}

              {/* Optional Pinned CTA Button */}
              {renderCta()}

              {/* Social Links + View Counter Footer */}
              {renderFooter()}

              {profile.footerText && (
                <div
                  className={`font-mono text-[10px] text-zinc-500 ${
                    isCentered ? "text-center" : isRight ? "text-right" : "text-left"
                  }`}
                >
                  {profile.footerText}
                </div>
              )}
            </div>
          )}
          </div>
        </div>)}

        {useMobilePresetOffsets && renderPresetCharacter("minecraft")}
        {useMobilePresetOffsets && renderPresetCharacter("roblox")}

        {/* Compact capsule: view counter renders outside the pill container so it stays
            visible without breaking the slim capsule shape. */}
        {isCompact && profile.showViewCounter && (
          <div className={`mt-3 flex w-full ${justifyCls}`}>
            {renderPresetItem("views", renderViewCounter({ ignorePosition: true }), true)}
          </div>
        )}

        {/* Widgets placed BELOW the main profile card (Full-width stack + 2-column grid) */}
        {!isCompact && !cardOnly && (() => {
          const bottomEl = renderWidgetsSlot("bottom");
          const splitEl = renderWidgetsSlot("bottom-split");
          if (!bottomEl && !splitEl) return null;
          return (
            <div className="mt-3 w-full flex flex-col gap-3">
              {bottomEl}
              {splitEl}
            </div>
          );
        })()}
      </motion.main>
      )}

      {/* Working Floating / Background Music Player (Upload Playlist OR Audio-Only Multi-Track YouTube/Spotify/SoundCloud) */}
      {!presetHidden("music") && !cardOnly && !customCanvasActive && music.showPlayer && !isInlineMusic &&
        (() => {
          const currentEmbed =
            embedListForPlayer.length > 0
              ? embedListForPlayer[embedIdx % embedListForPlayer.length]
              : null;
          const hiddenAudioIframe =
            !previewMode &&
            currentEmbed?.parsed &&
            currentEmbed.parsed.provider === "youtube" ? (
              <div className="sr-only pointer-events-none" aria-hidden="true">
                <iframe
                  key={currentEmbed.id}
                  src={`${currentEmbed.parsed.embedSrc}${currentEmbed.parsed.embedSrc.includes("?") ? "&" : "?"}autoplay=${entered ? 1 : 0}`}
                  width={1}
                  height={1}
                  allow="autoplay; encrypted-media"
                  className="w-px h-px opacity-0 border-0"
                  title={currentEmbed.title || currentEmbed.parsed.label}
                />
              </div>
            ) : null;

          return (
            <>
              {hiddenAudioIframe}
              <MusicPlayerDock
                playlists={effectivePlaylists}
                activePlaylistId={effectiveActivePlaylistId}
                playerStyle={music.playerStyle ?? "dock"}
                playerPosition={
                  isCompact && music.playerPosition === "inline"
                    ? "bottom-left"
                    : (music.playerPosition ?? "bottom-left")
                }
                playerGap={resolvedPlayerGap}
                playerOpacity={music.playerOpacity ?? 0.78}
                startingVolumeMode={music.startingVolumeMode ?? "auto"}
                coverArtBg={musicCoverArtActive}
                accentSource={musicCoverArtActive ? "cover" : "theme"}
                hideVolumeButton={Boolean(music.hideVolumeButton)}
                showVisualizer={resolvedShowVisualizer}
                showPlaylistHeader={resolvedShowPlaylistHeader}
                showScrubber={resolvedShowScrubber}
                startCollapsed={resolvedStartCollapsed}
                clipStartSec={music.clipStartSec ?? 0}
                clipLengthSec={music.clipLengthSec}
                surfaceOverride={musicSurfaceOverride}
                surfaceFx={resolvedMusicStyle?.surfaceFx}
                entryAnimation={music.style ? resolvedMusicStyle?.entryAnimation : undefined}
          tiltEnabled={resolvedMusicStyle?.tiltEnabled ?? false}
                tiltStrength={resolvedMusicStyle?.tiltStrength ?? 5}
                tiltDisabled={disableContainerTilt || presetDraggingId === "music" || (presetEdit && presetSelected === "music") || (mobileCanvasPreview && mobileSelection === "music")}
                accentColor={musicAccentColor}
                playButtonColor={musicPlayButtonColor}
                progressBarColor={musicProgressBarColor}
                secondaryAccent={appearance.secondaryAccent}
                autoPlaySignal={autoPlaySignal}
                contained={previewMode}
                staticPreview={staticPreview}
                audioReactive={Boolean(appearance.audioReactive)}
                beatTargetRef={beatContainerRef}
                presetContainerId={presetEdit ? "music" : undefined}
                presetContainerSelected={presetSelected === "music"}
                presetOffset={presetOffsets?.music}
                lyricsContainerHeight={presetOffsets?.music?.height}
                lyricsVisibleLines={lyricsPlayerCfg?.lyricsVisibleLines}
                hideLyricsTime={lyricsPlayerCfg?.hideLyricsTime}
                lyricsBarHeight={lyricsPlayerCfg?.lyricsBarHeight}
                hideLyricsCover={lyricsPlayerCfg?.hideLyricsCover}
                hideLyricsInfo={lyricsPlayerCfg?.hideLyricsInfo}
                lyricsTopProgress={lyricsPlayerCfg?.lyricsTopProgress}
                lyricsTopProgressColor={lyricsPlayerCfg?.lyricsTopProgressColor}
                lyricsBarBorder={lyricsPlayerCfg?.lyricsBarBorder}
                lyricsBarBorderColor={lyricsPlayerCfg?.lyricsBarBorderColor}
                lyricsBarBorderOpacity={lyricsPlayerCfg?.lyricsBarBorderOpacity}
                lyricsBarBorderWidth={lyricsPlayerCfg?.lyricsBarBorderWidth}
                lyricsAnimation={lyricsPlayerCfg?.lyricsAnimation}
                lyricsGlow={lyricsPlayerCfg?.lyricsGlow}
                lyricsGlowColor={lyricsPlayerCfg?.lyricsGlowColor}
                lyricsGlowIntensity={lyricsPlayerCfg?.lyricsGlowIntensity}
          onLyricsLineCountChange={onLyricsLineCountChange}
              />
            </>
          );
        })()}
    </>
  );

  if (useScaledStage) {
    return (
      <div
        data-no-i18n="true"
        data-dl-no-container-shadows={appearance.hideContainerShadows || undefined}
        ref={(node) => { beatContainerRef.current = node; mobilePreviewViewportRef.current = node; }}
        className={`relative w-full overflow-hidden ${lockProfileInteractions ? "select-none" : ""}`}
        data-dl-hide-cursor={hidesNativeCursor(appearance) || undefined}
        style={{ height: mobileCanvasPreview ? "100%" : "100dvh", fontFamily, cursor: cursorStyle }}
      >
        {renderBackground && (
          <div className="absolute inset-0 z-0 isolate pointer-events-none overflow-hidden">
            <BackgroundCanvas
              background={background}
              accentColor={effectiveAccent}
              secondaryAccent={appearance.secondaryAccent}
              contained
              videoUnmuted={!previewMode && entered && background.videoAudio && !videoMuted}
              videoVolume={videoVol}
              unmuteSignal={autoPlaySignal}
            />
            <ProfileShaderLayer
              shader={appearance.profileShader ?? "none"}
              accentColor={effectiveAccent}
              contained
            />
            <ProfileOverlayFx
              effect={appearance.overlayEffect ?? "none"}
              opacity={appearance.overlayOpacity ?? 0.7}
              accentColor={appearance.overlayColor || effectiveAccent}
              secondaryColor={appearance.overlaySecondaryColor || (appearance.overlayEffect === "grid" ? appearance.overlayColor || effectiveAccent : undefined)}
              gridSpacing={appearance.overlayGridSpacing}
              contained
            />
          </div>
        )}
        {mouseEffects}
        <div
          className="relative z-10 origin-top-left"
          style={{
            width: stageScale < 1 ? stageWidth : "100%",
            height: `${Math.ceil(stageViewport.h / stageScale)}px`,
            transform: `scale(${stageScale})`,
            transformOrigin: "top left",
            overflowY: entered ? "auto" : "hidden",
            overflowX: "hidden",
            overscrollBehavior: "contain",
          }}
        >
          <div
            className={`relative min-h-full w-full flex flex-col items-center justify-center ${
              customCanvasActive ? "p-0" : "p-8"
            }`}
          >
            {profileContent}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={beatContainerRef}
      data-no-i18n="true"
      data-dl-no-container-shadows={appearance.hideContainerShadows || undefined}
      data-preset-preview-root
      className={`relative ${
        cardOnly
          ? "w-full min-h-[260px] flex items-center justify-center p-5 overflow-hidden"
          : `${
              previewMode
                ? fullScreenPreview
                  ? `min-h-full h-full flex-1 ${presetOverflowVisible ? "overflow-visible" : "overflow-hidden"}`
                  : "min-h-[620px] h-full rounded-2xl overflow-hidden"
                : "min-h-[100dvh]"
            } w-full flex flex-col items-center justify-center p-8`
      } ${lockProfileInteractions ? "select-none" : ""}`}
      data-dl-hide-cursor={!cardOnly && hidesNativeCursor(appearance) || undefined}
      style={{ fontFamily, cursor: cardOnly ? undefined : cursorStyle }}
    >
      {mouseEffects}
      {profileContent}
    </div>
  );
}
