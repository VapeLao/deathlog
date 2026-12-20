"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  Disc3,
  ListMusic,
  Lock,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from "lucide-react";
import { MusicPlaylist, ProfileConfig } from "@/lib/types";
import { parseLrc, splitPlainLyrics, synthesizeTimedLines, type LyricLine } from "@/lib/lyrics";
import { getProfileFontCss } from "@/lib/fonts";
import { normalizeGlowColor } from "@/lib/glow-color";
import { canvasTransformStyle } from "@/lib/canvas-transform";
import type { ResolvedContainerFx } from "@/lib/container-style";
import { CardSurfaceFx } from "@/components/profile/CardSurfaceFx";
import {
  buildSoundCloudIframeSrc,
  loadSoundCloudWidgetApi,
  SC_WIDGET_EVENTS,
  type SCWidgetInstance,
} from "@/lib/soundcloud-widget";
import { useSpotifyColor } from "@/lib/use-spotify-color";
import { IosVolumeControl } from "./IosVolumeControl";
import { useContainerTilt } from "./StyledContainer";

type MusicCfg = ProfileConfig["music"];
export type DockTrack = MusicPlaylist["tracks"][number] & {
  spotifyUrl?: string;
  soundcloudUrl?: string;
};
export type DockPlaylist = Omit<MusicPlaylist, "tracks"> & { tracks: DockTrack[] };

const spotifyPreviewMemCache = new Map<string, string | null>();

type CachedLyricsPayload = {
  ok?: boolean;
  found?: boolean;
  syncedLyrics?: string | null;
  plainLyrics?: string | null;
  trackDuration?: number | null;
};

const lyricsResponseMemCache = new Map<string, Promise<CachedLyricsPayload | null>>();

function fetchLyricsCached(query: string): Promise<CachedLyricsPayload | null> {
  const existing = lyricsResponseMemCache.get(query);
  if (existing) return existing;
  const req = fetch(`/api/public/lyrics?${query}`)
    .then((r) => (r.ok ? (r.json() as Promise<CachedLyricsPayload>) : null))
    .then((data) => {
      if (!data || !data.ok) {
        lyricsResponseMemCache.delete(query);
      }
      return data;
    })
    .catch(() => {
      lyricsResponseMemCache.delete(query);
      return null;
    });
  lyricsResponseMemCache.set(query, req);
  return req;
}

interface Props {
  playlists: DockPlaylist[];
  activePlaylistId: string;
  playerStyle?: MusicCfg["playerStyle"];
  playerPosition?: MusicCfg["playerPosition"];
  playerGap?: number;
  playerOpacity?: number;
  surfaceOverride?: React.CSSProperties;
  surfaceFx?: ResolvedContainerFx;
  entryAnimation?: "fade" | "scale" | "slide-up" | "blur-in";
  startingVolumeMode?: MusicCfg["startingVolumeMode"];
  tiltEnabled?: boolean;
  tiltStrength?: number;
  /** Pause 3D tilt while this container is being dragged/moved. */
  tiltDisabled?: boolean;
  /** Allow 3D tilt for inline players (used by the /custom freeform canvas). */
  allowInlineTilt?: boolean;
  repeatModeOverride?: "all" | "one" | "off";
  coverArtBg?: boolean;
  accentSource?: MusicCfg["accentSource"];
  hideVolumeButton?: boolean;
  showVisualizer?: boolean;
  showPlaylistHeader?: boolean;
  showScrubber?: boolean;
  startCollapsed?: boolean;
  clipStartSec?: number;
  clipLengthSec?: number;
  accentColor: string;
  playButtonColor?: string;
  progressBarColor?: string;
  secondaryAccent: string;
  autoPlaySignal: number;
  contained?: boolean;
  inline?: boolean;
  /** Bare full-bleed lyrics stage for the Lyrics Card layout (no outer box/border/radius). */
  bare?: boolean;
  lyricsContainerHeight?: number;
  lyricsVisibleLines?: number;
  /** Reports the active track's available lyric-line count (null when loading/unavailable). */
  onLyricsLineCountChange?: (count: number | null) => void;
  /** Lyrics Card player customization (bar surface, bottom strip, controls, fonts). */
  showLyricsBar?: boolean;
  showLyricsBottom?: boolean;
  hideLyricsPlay?: boolean;
  hideLyricsNav?: boolean;
  /** Height of the bare Lyrics Card player bar (40–96 px). */
  lyricsBarHeight?: number;
  hideLyricsCover?: boolean;
  hideLyricsInfo?: boolean;
  lyricsBarMode?: "card" | "custom" | "none";
  lyricsBarColor?: string;
  lyricsBarOpacity?: number;
  lyricsBarBlur?: number;
  lyricsBottomMode?: "card" | "custom" | "none";
  lyricsBottomColor?: string;
  lyricsBottomOpacity?: number;
  lyricsBottomBlur?: number;
  lyricsBottomHeight?: number;
  lyricsFontFamily?: string;
  lyricsTitleFontFamily?: string;
  lyricsArtistFontFamily?: string;
  hideLyricsTime?: boolean;
  lyricsTopProgress?: boolean;
  lyricsTopProgressColor?: string;
  lyricsBarBorder?: boolean;
  lyricsBarBorderColor?: string;
  lyricsBarBorderOpacity?: number;
  lyricsBarBorderWidth?: number;
  lyricsAnimation?: "none" | "smooth" | "blur" | "slide" | "karaoke";
  lyricsGlow?: boolean;
  lyricsGlowColor?: string;
  lyricsGlowIntensity?: number;
  /** Main card surface (background + blur) used when a lyrics zone matches the card. */
  cardSurfaceStyle?: React.CSSProperties;
  audioReactive?: boolean;
  beatTargetRef?: React.RefObject<HTMLDivElement | null>;
  /** Named preset container editing: data id, selected state, and saved translate offset. */
  presetContainerId?: string;
  presetContainerSelected?: boolean;
  presetOffset?: { x: number; y: number; width?: number; style?: { rotation?: number; scale?: number } };
  /** Silent visual-only preview (skips mounting hidden audio/SoundCloud iframes). */
  staticPreview?: boolean;
}

const WAVEFORM_BARS = [
  24, 48, 36, 68, 44, 82, 58, 94, 62, 46, 78, 54, 90, 40, 68, 96,
  50, 72, 38, 60, 44, 64, 32, 52, 74, 42, 86, 56, 48, 66, 34, 42,
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const DEFAULT_DURATION = 198;

// Clip start resolved against the loaded audio duration. When metadata is not
// available yet (duration 0) the requested start is used as-is.
function resolveClipStart(requestedStart: number, clipLength: number, duration: number): number {
  const safeStart = Math.max(0, Number.isFinite(requestedStart) ? requestedStart : 0);
  if (duration > 0) return Math.min(safeStart, Math.max(0, duration - clipLength));
  return safeStart;
}

function isHexColor(value: string | undefined): value is string {
  return Boolean(value && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim()));
}

const LYRICS_BAR_DEFAULT_COLOR = "#000000";
const LYRICS_BAR_DEFAULT_OPACITY = 0.25;
const LYRICS_BOTTOM_DEFAULT_COLOR = "#000000";
const LYRICS_BOTTOM_DEFAULT_OPACITY = 0.12;
const LYRICS_BOTTOM_DEFAULT_HEIGHT = 14;

function hexToRgbTriplet(hex: string | undefined, fallback: [number, number, number]): [number, number, number] {
  if (!hex) return fallback;
  const clean = hex.trim().replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return fallback;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function getContrastText(hex: string): string {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return "#000000";
  const channel = (start: number) => {
    const c = parseInt(full.slice(start, start + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  const luminance = 0.2126 * channel(0) + 0.7152 * channel(2) + 0.0722 * channel(4);
  return luminance > 0.42 ? "#000000" : "#FFFFFF";
}

function PlayerVolumeButton({
  volume,
  muted,
  onToggleMute,
  onVolumeChange,
  accentColor,
  dropDown = false,
  inlineExpand,
  surfaceStyle,
  buttonClassName = "p-1 text-zinc-400 hover:text-white transition cursor-pointer",
  iconClassName = "w-3.5 h-3.5",
}: {
  volume: number;
  muted: boolean;
  onToggleMute: () => void;
  onVolumeChange: (v: number) => void;
  accentColor: string;
  dropDown?: boolean;
  inlineExpand?: "left" | "right";
  surfaceStyle?: React.CSSProperties;
  buttonClassName?: string;
  iconClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const effectiveVol = muted ? 0 : Math.max(0, Math.min(1, volume));
  const pct = Math.round(effectiveVol * 100);
  const barTone = accentColor === "#000000" ? "#ffffff" : accentColor;
  const active = open || dragging;

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onVolumeChange(ratio);
  };

  const sliderTrack = (
    <div className="flex items-center gap-1.5">
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (dragging) updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        className="relative w-16 sm:w-20 h-2 rounded-full bg-white/15 overflow-hidden cursor-pointer touch-none"
      >
        <div
          className="h-full rounded-full transition-[width] duration-75"
          style={{ width: `${pct}%`, backgroundColor: barTone }}
        />
      </div>
      <span className="font-mono text-[10px] text-zinc-300 tabular-nums w-7 text-right shrink-0">
        {pct}%
      </span>
    </div>
  );

  if (inlineExpand) {
    return (
      <div
        className="inline-flex items-center shrink-0"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => {
          if (!dragging) setOpen(false);
        }}
      >
        {inlineExpand === "left" && (
          <div
            className={`overflow-hidden transition-all duration-200 flex items-center ${
              active ? "w-[116px] opacity-100 mr-1.5" : "w-0 opacity-0 pointer-events-none"
            }`}
          >
            {sliderTrack}
          </div>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted || effectiveVol === 0 ? "Unmute" : "Mute"}
          title={muted || effectiveVol === 0 ? "Unmute" : "Mute"}
          className={buttonClassName}
        >
          {muted || effectiveVol === 0 ? (
            <VolumeX className={iconClassName} />
          ) : (
            <Volume2 className={iconClassName} />
          )}
        </button>

        {inlineExpand === "right" && (
          <div
            className={`overflow-hidden transition-all duration-200 flex items-center ${
              active ? "w-[116px] opacity-100 ml-1.5" : "w-0 opacity-0 pointer-events-none"
            }`}
          >
            {sliderTrack}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => {
        if (!dragging) setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted || effectiveVol === 0 ? "Unmute" : "Mute"}
        title={muted || effectiveVol === 0 ? "Unmute" : "Mute"}
        className={buttonClassName}
      >
        {muted || effectiveVol === 0 ? (
          <VolumeX className={iconClassName} />
        ) : (
          <Volume2 className={iconClassName} />
        )}
      </button>

      {active && (
        <div
          className={`absolute right-0 z-50 ${
            dropDown ? "top-full pt-2" : "bottom-full pb-2"
          }`}
        >
          <div
            className="dl-glass rounded-full px-3 py-2 flex items-center gap-2.5 shadow-xl border border-white/15"
            style={
              surfaceStyle && surfaceStyle.background !== "transparent"
                ? {
                    background: surfaceStyle.background,
                    backdropFilter: surfaceStyle.backdropFilter,
                    WebkitBackdropFilter: surfaceStyle.WebkitBackdropFilter,
                    border: surfaceStyle.border,
                    color: surfaceStyle.color,
                  }
                : undefined
            }
          >
            {sliderTrack}
          </div>
        </div>
      )}
    </div>
  );
}

function getPositionClasses(
  position: NonNullable<MusicCfg["playerPosition"]>,
  contained: boolean
): string {
  if (position === "inline") {
    return "relative w-full z-10";
  }
  if (position === "above-container") {
    return "relative z-20 shrink-0 order-first";
  }
  if (position === "below-container") {
    return "relative z-20 shrink-0";
  }
  const mode = contained ? "absolute z-20" : "fixed z-30";
  const bottomOffset = contained ? "bottom-3" : "bottom-[max(1rem,env(safe-area-inset-bottom))]";
  const topOffset = contained ? "top-3" : "top-4";

  // Desktop positioning always (mobile renders the same composition scaled to fit the screen)
  if (position === "top-left") {
    return `${mode} ${topOffset} left-4`;
  }
  if (position === "top-center") {
    return `${mode} ${topOffset} left-1/2 -translate-x-1/2`;
  }
  if (position === "top-right") {
    return `${mode} ${topOffset} right-4`;
  }
  if (position === "bottom-right") {
    return `${mode} ${bottomOffset} right-4`;
  }
  if (position === "bottom-center") {
    return `${mode} ${bottomOffset} left-1/2 -translate-x-1/2`;
  }
  return `${mode} ${bottomOffset} left-4`;
}

function getPositionStyle(
  position: NonNullable<MusicCfg["playerPosition"]>,
  gap: number
): React.CSSProperties | undefined {
  const safeGap = Math.max(0, Math.min(120, Number.isFinite(gap) ? gap : 16));
  if (position === "above-container") return { marginBottom: `${safeGap}px` };
  if (position === "below-container") return { marginTop: `${safeGap}px` };
  return undefined;
}

export function MusicPlayerDock({
  playlists,
  activePlaylistId,
  playerStyle = "dock",
  playerPosition = "bottom-left",
  playerGap = 16,
  playerOpacity = 0.78,
  surfaceOverride,
  surfaceFx,
  entryAnimation,
  tiltEnabled = false,
  tiltStrength = 5,
  tiltDisabled = false,
  allowInlineTilt = false,
  repeatModeOverride,
  startingVolumeMode = "auto",
  coverArtBg = false,
  accentSource = "theme",
  hideVolumeButton = false,
  showVisualizer = true,
  showPlaylistHeader = true,
  showScrubber = true,
  startCollapsed = false,
  clipStartSec = 0,
  clipLengthSec,
  accentColor,
  playButtonColor,
  progressBarColor,
  secondaryAccent,
  autoPlaySignal,
  contained = false,
  inline = false,
  bare = false,
  lyricsContainerHeight,
  lyricsVisibleLines = 3,
  onLyricsLineCountChange,
  showLyricsBar = true,
  showLyricsBottom = false,
  hideLyricsPlay = false,
  hideLyricsNav = false,
  lyricsBarHeight = 56,
  hideLyricsCover = false,
  hideLyricsInfo = false,
  lyricsBarMode = "custom",
  lyricsBarColor = LYRICS_BAR_DEFAULT_COLOR,
  lyricsBarOpacity = LYRICS_BAR_DEFAULT_OPACITY,
  lyricsBarBlur = 0,
  lyricsBottomMode = "custom",
  lyricsBottomColor = LYRICS_BOTTOM_DEFAULT_COLOR,
  lyricsBottomOpacity = LYRICS_BOTTOM_DEFAULT_OPACITY,
  lyricsBottomBlur = 0,
  lyricsBottomHeight = LYRICS_BOTTOM_DEFAULT_HEIGHT,
  lyricsFontFamily,
  lyricsTitleFontFamily,
  lyricsArtistFontFamily,
  hideLyricsTime = false,
  lyricsTopProgress = false,
  lyricsTopProgressColor = "#FFFFFF",
  lyricsBarBorder = false,
  lyricsBarBorderColor = "#FFFFFF",
  lyricsBarBorderOpacity = 0.16,
  lyricsBarBorderWidth = 1,
  lyricsAnimation = "smooth",
  lyricsGlow = false,
  lyricsGlowColor = "#FFFFFF",
  lyricsGlowIntensity = 1,
  cardSurfaceStyle,
  audioReactive = false,
  beatTargetRef,
  presetContainerId,
  presetContainerSelected = false,
  presetOffset,
  staticPreview = false,
}: Props) {
  const activePlaylist = useMemo(() => {
    return playlists.find((p) => p.id === activePlaylistId) ?? playlists[0] ?? null;
  }, [playlists, activePlaylistId]);

  // Owner-configured "Override Volume". In custom mode this level always wins over
  // the visitor's saved volume (dl_vol) and over the volume slider.
  const configuredVolume = Math.max(
    0,
    Math.min(
      1,
      Number.isFinite(activePlaylist?.defaultVolume)
        ? (activePlaylist?.defaultVolume as number)
        : 0.65
    )
  );
  const customVolume = startingVolumeMode === "custom";

  const playableTracks = useMemo(
    () =>
      (activePlaylist?.tracks ?? []).filter(
        (t) =>
          t.audioUrl.trim().length > 0 ||
          (t.spotifyUrl?.trim().length ?? 0) > 0 ||
          (t.soundcloudUrl?.trim().length ?? 0) > 0
      ),
    [activePlaylist]
  );

  // In preview or when tracks exist without audio yet, still show track metadata
  const displayTracks = useMemo(() => {
    if (playableTracks.length > 0) return playableTracks;
    return activePlaylist?.tracks ?? [];
  }, [playableTracks, activePlaylist]);

  const [trackIndex, setTrackIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(activePlaylist?.shuffle ?? false);
  const [repeat, setRepeat] = useState<"off" | "all" | "one">(activePlaylist?.repeat ?? "all");
  const [volume, setVolume] = useState(configuredVolume);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [collapsed, setCollapsed] = useState(startCollapsed);
  const [queueOpen, setQueueOpen] = useState(false);
  const [bars, setBars] = useState<number[]>([24, 42, 60, 46, 72, 54, 38, 52, 32]);

  const [audioBlocked, setAudioBlocked] = useState(false);
  const [lyricData, setLyricData] = useState<{
    key: string;
    fetchKey: string;
    synced: LyricLine[];
    plain: string[];
    trackDuration: number | null;
  }>({ key: "", fetchKey: "", synced: [], plain: [], trackDuration: null });

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scIframeRef = useRef<HTMLIFrameElement | null>(null);
  const scWidgetRef = useRef<SCWidgetInstance | null>(null);
  const scReadyRef = useRef(false);
  const scPendingPlayRef = useRef(false);
  const scLoadedUrlRef = useRef("");
  const scInitialSrcRef = useRef("");
  const scClockRef = useRef<{ time: number; perf: number; advancing: boolean } | null>(null);
  const scSeekGuardRef = useRef<{ target: number; until: number } | null>(null);
  const scPendingSeekRef = useRef<number | null>(null);
  const scDurationRetryRef = useRef(false);
  const durationRef = useRef(0);
  const scClipStartRef = useRef(0);
  const scClipEndRef = useRef(25);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceAttachedRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const handleEndedRef = useRef<() => void>(() => {});
  durationRef.current = duration;

  const currentTrack = displayTracks[trackIndex] ?? displayTracks[0] ?? null;
  const spotifyUrl = (currentTrack?.spotifyUrl || "").trim();
  const [resolvedSpotifyPreview, setResolvedSpotifyPreview] = useState<{
    url: string;
    previewUrl: string | null;
  } | null>(null);

  useEffect(() => {
    const directAudio = (currentTrack?.audioUrl || "").trim();
    if (staticPreview || directAudio || !spotifyUrl) {
      setResolvedSpotifyPreview(null);
      return;
    }
    if (spotifyPreviewMemCache.has(spotifyUrl)) {
      setResolvedSpotifyPreview({
        url: spotifyUrl,
        previewUrl: spotifyPreviewMemCache.get(spotifyUrl) ?? null,
      });
      return;
    }
    let cancelled = false;
    fetch(`/api/public/spotify-preview?url=${encodeURIComponent(spotifyUrl)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { previewUrl?: string | null } | null) => {
        if (cancelled) return;
        const nextUrl = typeof data?.previewUrl === "string" && data.previewUrl.trim() ? data.previewUrl.trim() : null;
        spotifyPreviewMemCache.set(spotifyUrl, nextUrl);
        setResolvedSpotifyPreview({ url: spotifyUrl, previewUrl: nextUrl });
      })
      .catch(() => {
        if (!cancelled) setResolvedSpotifyPreview({ url: spotifyUrl, previewUrl: null });
      });
    return () => {
      cancelled = true;
    };
  }, [currentTrack?.audioUrl, spotifyUrl]);

  const effectiveAudioUrl =
    (currentTrack?.audioUrl || "").trim() ||
    (resolvedSpotifyPreview?.url === spotifyUrl ? resolvedSpotifyPreview.previewUrl || "" : "");
  const soundcloudUrl = (currentTrack?.soundcloudUrl || "").trim();
  const isSoundCloud = !effectiveAudioUrl && soundcloudUrl.length > 0;
  const hasAudio = Boolean(effectiveAudioUrl) || isSoundCloud;
  const hasPlayableAudio = hasAudio && !audioBlocked;
  const effectivePosition: NonNullable<MusicCfg["playerPosition"]> = inline ? "inline" : playerPosition;
  const basePositionStyle = getPositionStyle(effectivePosition, playerGap);
  const presetOffsetStyle: React.CSSProperties | undefined =
    presetOffset
      ? { width: presetOffset.width, translate: `${presetOffset.x}px ${presetOffset.y}px`, ...canvasTransformStyle(presetOffset.style) }
      : undefined;
  const positionStyle = presetOffsetStyle
    ? { ...(basePositionStyle ?? {}), ...presetOffsetStyle }
    : basePositionStyle;
  const presetDataProps = {
    "data-dl-music-enter": bare ? undefined : entryAnimation,
    ...(presetContainerId ? {
      "data-preset-container": presetContainerId,
      "data-preset-selected": presetContainerSelected ? "true" : undefined,
    } : {}),
  };

  const displayTitle = currentTrack?.title?.trim() || activePlaylist?.name || "Now Playing";
  const displayArtist = currentTrack?.artist?.trim() || (hasAudio ? "Audio Track" : "Add a track in /music");

  // Cover Art is a single mode: the background toggle and the "cover" accent source
  // both enable the blurred cover backdrop and the extracted cover accent.
  const coverArtMode = Boolean(coverArtBg) || accentSource === "cover";
  // Effective accent: "theme" uses the profile / container accent, "cover" extracts the dominant color of each cover
  const coverColor = useSpotifyColor(
    currentTrack?.coverUrl || undefined,
    coverArtMode,
    accentColor || "#FFFFFF"
  );
  const playerAccent = coverArtMode ? coverColor : accentColor || "#FFFFFF";
  // Cover Art accent always wins for the play button and playback bar when selected
  const playBtnBg =
    !coverArtMode && isHexColor(playButtonColor) ? playButtonColor.trim() : playerAccent;
  const playBtnText = getContrastText(playBtnBg);
  const barColor =
    !coverArtMode && isHexColor(progressBarColor) ? progressBarColor.trim() : playerAccent;
  const effectiveDuration =
    duration > 0
      ? duration
      : lyricData.trackDuration && lyricData.trackDuration > 0
        ? lyricData.trackDuration
        : DEFAULT_DURATION;
  // Clip window: applies to single non-Spotify tracks only.
  // No 25s cap — plays the full song when clipLengthSec is unset, or the user's chosen range.
  const isPlaylistMode = displayTracks.length > 1;
  const isSpotifyAudio = Boolean(spotifyUrl) || /^https:\/\/p\.scdn\.co\//i.test(effectiveAudioUrl);
  const clipDisabled = isPlaylistMode || isSpotifyAudio;
  const requestedClipStart = clipDisabled
    ? 0
    : Math.max(0, Number.isFinite(clipStartSec) ? clipStartSec : 0);
  const hasExplicitClipLen =
    !clipDisabled && typeof clipLengthSec === "number" && Number.isFinite(clipLengthSec) && clipLengthSec > 0;
  const safeClipLength = hasExplicitClipLen
    ? Math.max(1, Math.min(3600, clipLengthSec))
    : effectiveDuration;
  const clipStart = clipDisabled
    ? 0
    : hasExplicitClipLen
      ? resolveClipStart(requestedClipStart, safeClipLength, duration)
      : duration > 0
        ? Math.min(requestedClipStart, Math.max(0, duration - 1))
        : requestedClipStart;
  const clipEnd = clipDisabled
    ? effectiveDuration
    : hasExplicitClipLen
      ? duration > 0
        ? Math.min(duration, clipStart + safeClipLength)
        : clipStart + safeClipLength
      : effectiveDuration;
  const clipDuration = Math.max(0.1, clipEnd - clipStart);
  const clipElapsed = Math.max(0, Math.min(clipDuration, currentTime - clipStart));
  scClipStartRef.current = clipStart;
  scClipEndRef.current = clipEnd;
  // Prev/next transport only makes sense when there is an actual multi-track playlist.
  const showTrackNav = displayTracks.length > 1;
  // 3D Card is a floating-player effect: inline players never tilt unless a
  // host explicitly opts in (the /custom freeform canvas), and tilt pauses
  // while that container is being moved.
  const tilt = useContainerTilt(
    tiltEnabled && (!inline || allowInlineTilt) && !tiltDisabled,
    tiltStrength
  );

  const audioUrlTrimmed = effectiveAudioUrl;
  const isSpotifyPreview = /^https:\/\/p\.scdn\.co\//i.test(audioUrlTrimmed);
  const isSpotifyTrack = Boolean(spotifyUrl) || isSpotifyPreview;
  const isSameOriginAudio =
    audioUrlTrimmed.startsWith("/") ||
    (typeof window !== "undefined" &&
      audioUrlTrimmed.length > 0 &&
      audioUrlTrimmed.startsWith(window.location.origin));
  const lyricDurationSec = !isSpotifyTrack && duration > 15 ? Math.round(duration) : 0;

  const activeLyricKey = `${(currentTrack?.title || "").trim().toLowerCase()}|${(currentTrack?.artist || "").trim().toLowerCase()}`;
  const activeLyricFetchKey = `${activeLyricKey}|${lyricDurationSec}`;

  // Fetch real synced lyrics for the active track (lrclib via same-origin API).
  // Disallowed for Spotify links (30s previews start mid-song and cannot sync with LRC).
  useEffect(() => {
    const title = (currentTrack?.title || "").trim();
    const artist = (currentTrack?.artist || "").trim();
    if (!title || isSpotifyTrack) {
      setLyricData({ key: "", fetchKey: "", synced: [], plain: [], trackDuration: null });
      return;
    }
    const key = `${title.toLowerCase()}|${artist.toLowerCase()}`;
    const fetchKey = `${key}|${lyricDurationSec}`;
    if (lyricData.fetchKey === fetchKey) return;
    let cancelled = false;
    const params = new URLSearchParams({ title });
    if (artist) params.set("artist", artist);
    if (lyricDurationSec > 0) params.set("duration", String(lyricDurationSec));
    fetchLyricsCached(params.toString())
      .then((data) => {
        if (cancelled) return;
        if (!data || !data.ok) {
          // Transient API / rate-limit failure: don't lock this fetchKey permanently
          setLyricData({ key, fetchKey: "", synced: [], plain: [], trackDuration: null });
          return;
        }
        if (data.found) {
          const synced = data.syncedLyrics ? parseLrc(data.syncedLyrics) : [];
          const plain =
            synced.length === 0 && data.plainLyrics ? splitPlainLyrics(data.plainLyrics) : [];
          const trackDuration =
            typeof data.trackDuration === "number" && Number.isFinite(data.trackDuration) && data.trackDuration > 0
              ? data.trackDuration
              : null;
          setLyricData({ key, fetchKey, synced, plain, trackDuration });
        } else {
          setLyricData({ key, fetchKey, synced: [], plain: [], trackDuration: null });
        }
      })
      .catch(() => {
        if (!cancelled) setLyricData({ key, fetchKey: "", synced: [], plain: [], trackDuration: null });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.title, currentTrack?.artist, lyricDurationSec, lyricData.fetchKey, isSpotifyTrack]);

  // Report how many lyric lines the active track really has, so studio sliders
  // can range from 0 to the song's available lines instead of a fixed maximum.
  const availableLyricLineCount =
    !isSpotifyTrack && lyricData.key === activeLyricKey
      ? lyricData.synced.length > 0
        ? lyricData.synced.length
        : lyricData.plain.length
      : null;
  useEffect(() => {
    if (!onLyricsLineCountChange) return;
    onLyricsLineCountChange(availableLyricLineCount);
    return () => onLyricsLineCountChange(null);
  }, [onLyricsLineCountChange, availableLyricLineCount]);

  useEffect(() => {
    setCollapsed(startCollapsed);
  }, [startCollapsed]);

  // Sync shuffle / repeat from playlist config (repeat can be overridden from /music)
  useEffect(() => {
    if (activePlaylist) {
      setShuffle(activePlaylist.shuffle);
      setRepeat(repeatModeOverride ?? activePlaylist.repeat);
    }
  }, [activePlaylist?.shuffle, activePlaylist?.repeat, activePlaylist, repeatModeOverride]);

  // Starting Volume: "custom" overrides visitor saved volume; "auto" restores visitor dl_vol
  useEffect(() => {
    if (startingVolumeMode === "custom") {
      setVolume(configuredVolume);
      return;
    }
    try {
      const savedVol = localStorage.getItem("dl_vol");
      if (savedVol !== null) {
        const v = Number(savedVol);
        if (Number.isFinite(v) && v >= 0 && v <= 1) setVolume(v);
      }
      const savedShuf = localStorage.getItem("dl_shuffle");
      if (savedShuf !== null) setShuffle(savedShuf === "1");
    } catch {
      // ignore storage errors
    }
  }, [startingVolumeMode, configuredVolume]);

  useEffect(() => {
    if (trackIndex >= displayTracks.length && displayTracks.length > 0) setTrackIndex(0);
  }, [displayTracks.length, trackIndex]);

  // Live Studio preview: reposition the playhead when the clip window changes.
  useEffect(() => {
    const start = resolveClipStart(requestedClipStart, safeClipLength, duration);
    setCurrentTime(start);
    scClockRef.current = null;
    if (isSoundCloud && scWidgetRef.current && scReadyRef.current) {
      try {
        scSeekGuardRef.current = { target: start, until: performance.now() + 450 };
        scPendingSeekRef.current = start > 0 ? start : null;
        scWidgetRef.current.seekTo(Math.round(start * 1000));
      } catch {
        // ignore
      }
      return;
    }
    const audio = audioRef.current;
    if (audio && audio.readyState >= 1) {
      try {
        audio.currentTime = start;
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestedClipStart, safeClipLength]);

  // Effective output level for the <audio> element. Starting volume initializes
  // `volume` on load; the visitor/owner slider can still adjust it freely.
  const getEffectiveVolume = () => (muted ? 0 : volume);
  const applyAudioVolume = (audio: HTMLAudioElement) => {
    audio.volume = getEffectiveVolume();
  };

  useEffect(() => {
    if (isSoundCloud && scWidgetRef.current && scReadyRef.current) {
      try {
        scWidgetRef.current.setVolume(Math.round(getEffectiveVolume() * 100));
      } catch {
        // ignore
      }
    }
    const audio = audioRef.current;
    if (audio) applyAudioVolume(audio);
    if (startingVolumeMode !== "custom") {
      try {
        localStorage.setItem("dl_vol", String(volume));
      } catch {
        // ignore
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volume, muted, startingVolumeMode, configuredVolume, effectiveAudioUrl, soundcloudUrl]);

  // Bind official SoundCloud Widget API once per mounted iframe, and reuse it via widget.load()
  // across track switches so switching SoundCloud tracks doesn't reboot the entire iframe bundle.
  useEffect(() => {
    if (staticPreview || !isSoundCloud || !soundcloudUrl) {
      scWidgetRef.current = null;
      scReadyRef.current = false;
      scPendingPlayRef.current = false;
      scLoadedUrlRef.current = "";
      scInitialSrcRef.current = "";
      scClockRef.current = null;
      scSeekGuardRef.current = null;
      scPendingSeekRef.current = null;
      scDurationRetryRef.current = false;
      return;
    }

    // If the widget is already mounted, load the new track in-place without recreating the iframe.
    if (scWidgetRef.current && scLoadedUrlRef.current && scLoadedUrlRef.current !== soundcloudUrl) {
      const shouldAuto = Boolean(scPendingPlayRef.current || pendingPlayRef.current || playing);
      scLoadedUrlRef.current = soundcloudUrl;
      scReadyRef.current = false;
      scClockRef.current = null;
      scSeekGuardRef.current = null;
      scPendingSeekRef.current = requestedClipStart > 0 ? requestedClipStart : null;
      scDurationRetryRef.current = false;
      setDuration(0);
      setCurrentTime(requestedClipStart > 0 ? requestedClipStart : 0);
      const widget = scWidgetRef.current;
      widget.load(soundcloudUrl, {
        auto_play: shouldAuto,
        callback: () => {
          scReadyRef.current = true;
          widget.setVolume(Math.round(getEffectiveVolume() * 100));
          if (requestedClipStart > 0) {
            scPendingSeekRef.current = requestedClipStart;
            scSeekGuardRef.current = { target: requestedClipStart, until: performance.now() + 500 };
            widget.seekTo(Math.round(requestedClipStart * 1000));
            setCurrentTime(requestedClipStart);
          }
          if (shouldAuto || scPendingPlayRef.current) {
            scPendingPlayRef.current = false;
            pendingPlayRef.current = false;
            widget.play();
          }
          widget.getDuration((ms) => {
            const loadedDur = Number.isFinite(ms) && ms > 0 ? ms / 1000 : 0;
            if (loadedDur > 0) {
              setDuration(loadedDur);
              const start = resolveClipStart(requestedClipStart, safeClipLength, loadedDur);
              if (start > 0 && Math.abs(start - requestedClipStart) > 0.25) {
                scPendingSeekRef.current = start;
                scSeekGuardRef.current = { target: start, until: performance.now() + 500 };
                setCurrentTime(start);
                widget.seekTo(Math.round(start * 1000));
              }
            }
          });
        },
      });
      return;
    }

    if (scWidgetRef.current) return;

    let cancelled = false;
    scReadyRef.current = false;
    scLoadedUrlRef.current = soundcloudUrl;
    scDurationRetryRef.current = false;

    loadSoundCloudWidgetApi().then((Widget) => {
      if (cancelled || !Widget || !scIframeRef.current) return;
      const widget = Widget(scIframeRef.current);
      scWidgetRef.current = widget;

      widget.bind(Widget.Events.READY, () => {
        if (cancelled) return;
        scReadyRef.current = true;
        widget.setVolume(Math.round(getEffectiveVolume() * 100));
        // Never block play() waiting for getDuration() roundtrip — start audio immediately!
        if (requestedClipStart > 0) {
          scPendingSeekRef.current = requestedClipStart;
          scSeekGuardRef.current = { target: requestedClipStart, until: performance.now() + 500 };
          widget.seekTo(Math.round(requestedClipStart * 1000));
          setCurrentTime(requestedClipStart);
        }
        if (scPendingPlayRef.current) {
          scPendingPlayRef.current = false;
          widget.play();
        }
        widget.getDuration((ms) => {
          if (cancelled) return;
          const loadedDur = Number.isFinite(ms) && ms > 0 ? ms / 1000 : 0;
          if (loadedDur > 0) setDuration(loadedDur);
          const start = resolveClipStart(requestedClipStart, safeClipLength, loadedDur);
          if (start > 0 && Math.abs(start - requestedClipStart) > 0.25) {
            scPendingSeekRef.current = start;
            scSeekGuardRef.current = { target: start, until: performance.now() + 500 };
            setCurrentTime(start);
            widget.seekTo(Math.round(start * 1000));
          }
        });
      });

      widget.bind(Widget.Events.PLAY_PROGRESS, (ev) => {
        if (cancelled || !ev || typeof ev.currentPosition !== "number") return;
        const t = ev.currentPosition / 1000;
        const now = performance.now();

        // If a clipStart/seek was requested before streaming started and SoundCloud began at 0,
        // re-issue seekTo once playback is actually flowing so audio and lyrics stay aligned.
        const pendingSeek = scPendingSeekRef.current;
        if (pendingSeek !== null) {
          if (Math.abs(t - pendingSeek) <= 1.2) {
            scPendingSeekRef.current = null;
          } else if (t < 1.5 && pendingSeek > 1.5) {
            scPendingSeekRef.current = null;
            scSeekGuardRef.current = { target: pendingSeek, until: now + 500 };
            scClockRef.current = null;
            widget.seekTo(Math.round(pendingSeek * 1000));
            setCurrentTime(pendingSeek);
            return;
          } else {
            scPendingSeekRef.current = null;
          }
        }

        // Ignore stale in-flight PLAY_PROGRESS packets immediately after a manual seek
        const guard = scSeekGuardRef.current;
        if (guard) {
          if (now < guard.until && Math.abs(t - guard.target) > 1.2) {
            return;
          }
          if (Math.abs(t - guard.target) <= 1.2 || now >= guard.until) {
            scSeekGuardRef.current = null;
          }
        }

        // Recover exact track duration if READY getDuration() returned 0 before stream initialized
        if (durationRef.current <= 0) {
          if (!scDurationRetryRef.current) {
            scDurationRetryRef.current = true;
            widget.getDuration((ms) => {
              if (cancelled) return;
              const loadedDur = Number.isFinite(ms) && ms > 0 ? ms / 1000 : 0;
              if (loadedDur > 0) setDuration(loadedDur);
            });
          }
          if (
            typeof ev.relativePosition === "number" &&
            ev.relativePosition > 0.015 &&
            ev.currentPosition > 500
          ) {
            const estDur = t / ev.relativePosition;
            if (Number.isFinite(estDur) && estDur > 15 && estDur < 3600) {
              setDuration(estDur);
            }
          }
        }

        const prev = scClockRef.current;
        const advancing = prev !== null && t > prev.time + 0.005 && t - prev.time < 2.5;
        scClockRef.current = { time: t, perf: now, advancing };
        if (t >= scClipEndRef.current - 0.05) {
          scClockRef.current = null;
          widget.pause();
          setCurrentTime(scClipEndRef.current);
          handleEndedRef.current();
          return;
        }
        setCurrentTime(t);
      });

      widget.bind(Widget.Events.SEEK, (ev) => {
        if (cancelled) return;
        scClockRef.current = null;
        if (ev && typeof ev.currentPosition === "number") {
          const t = ev.currentPosition / 1000;
          scSeekGuardRef.current = null;
          setCurrentTime(t);
        }
      });

      widget.bind(Widget.Events.PLAY, () => {
        if (cancelled) return;
        setPlaying(true);
        const pendingSeek = scPendingSeekRef.current;
        if (pendingSeek !== null && pendingSeek > 0) {
          scSeekGuardRef.current = { target: pendingSeek, until: performance.now() + 500 };
          scClockRef.current = null;
          widget.seekTo(Math.round(pendingSeek * 1000));
          setCurrentTime(pendingSeek);
        } else {
          widget.getPosition((ms) => {
            if (cancelled || !Number.isFinite(ms) || ms < 0) return;
            const posSec = ms / 1000;
            scClockRef.current = { time: posSec, perf: performance.now(), advancing: false };
            setCurrentTime(posSec);
          });
        }
        if (durationRef.current <= 0) {
          widget.getDuration((ms) => {
            if (cancelled) return;
            const loadedDur = Number.isFinite(ms) && ms > 0 ? ms / 1000 : 0;
            if (loadedDur > 0) setDuration(loadedDur);
          });
        }
      });

      widget.bind(Widget.Events.PAUSE, () => {
        if (!cancelled) {
          scClockRef.current = null;
          setPlaying(false);
        }
      });

      widget.bind(Widget.Events.FINISH, () => {
        if (!cancelled) {
          scClockRef.current = null;
          scSeekGuardRef.current = null;
          handleEndedRef.current();
        }
      });
    });

    return () => {
      // Only tear down if leaving SoundCloud mode or unmounting.
      if (!isSoundCloud) {
        cancelled = true;
        const w = scWidgetRef.current;
        if (w) {
          try {
            w.pause();
            w.unbind(SC_WIDGET_EVENTS.READY);
            w.unbind(SC_WIDGET_EVENTS.PLAY_PROGRESS);
            w.unbind(SC_WIDGET_EVENTS.PLAY);
            w.unbind(SC_WIDGET_EVENTS.PAUSE);
            w.unbind(SC_WIDGET_EVENTS.FINISH);
            w.unbind(SC_WIDGET_EVENTS.SEEK);
          } catch {
            // ignore
          }
        }
        scWidgetRef.current = null;
        scReadyRef.current = false;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSoundCloud, soundcloudUrl]);

  // Clean up SoundCloud widget on component unmount
  useEffect(() => {
    return () => {
      const w = scWidgetRef.current;
      if (w) {
        try {
          w.pause();
          w.unbind(SC_WIDGET_EVENTS.READY);
          w.unbind(SC_WIDGET_EVENTS.PLAY_PROGRESS);
          w.unbind(SC_WIDGET_EVENTS.PLAY);
          w.unbind(SC_WIDGET_EVENTS.PAUSE);
          w.unbind(SC_WIDGET_EVENTS.FINISH);
          w.unbind(SC_WIDGET_EVENTS.SEEK);
        } catch {
          // ignore
        }
      }
      scWidgetRef.current = null;
      scReadyRef.current = false;
    };
  }, []);

  // Smooth 60fps clock interpolation for SoundCloud between widget PLAY_PROGRESS ticks (~250ms).
  // Strictly capped at <= 0.30s past the last advancing tick so buffering/stalls never push lyrics ahead of audio.
  useEffect(() => {
    if (!playing || !isSoundCloud) return;
    let raf = 0;
    const MAX_EXTRAPOLATE_SEC = 0.30;
    const step = () => {
      const anchor = scClockRef.current;
      if (anchor && anchor.advancing && !scSeekGuardRef.current) {
        const elapsed = Math.max(0, (performance.now() - anchor.perf) / 1000);
        const interpolated = anchor.time + Math.min(MAX_EXTRAPOLATE_SEC, elapsed);
        if (interpolated < scClipEndRef.current) {
          setCurrentTime(interpolated);
        }
      }
      raf = requestAnimationFrame(step);
    };
    const onVis = () => {
      if (document.hidden) scClockRef.current = null;
    };
    document.addEventListener("visibilitychange", onVis);
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [playing, isSoundCloud]);

  const ensureAnalyser = () => {
    const audio = audioRef.current;
    // Only attach Web Audio analyser for same-origin audio; attaching MediaElementSource
    // to a cross-origin element without CORS headers silences playback.
    if (!audio || !isSameOriginAudio || sourceAttachedRef.current) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const src = ctx.createMediaElementSource(audio);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      src.connect(analyser);
      analyser.connect(ctx.destination);
      audioCtxRef.current = ctx;
      analyserRef.current = analyser;
      sourceAttachedRef.current = true;
    } catch {
      // Fallback visual animation still works cleanly
    }
  };

  useEffect(() => {
    if (autoPlaySignal <= 0 || !hasAudio || contained) return;
    if (isSoundCloud) {
      const start = resolveClipStart(requestedClipStart, safeClipLength, duration);
      scClockRef.current = null;
      scPendingSeekRef.current = start > 0 ? start : null;
      setCurrentTime(start);
      if (scWidgetRef.current && scReadyRef.current) {
        scWidgetRef.current.setVolume(Math.round(getEffectiveVolume() * 100));
        if (start > 0) {
          scSeekGuardRef.current = { target: start, until: performance.now() + 500 };
          scWidgetRef.current.seekTo(Math.round(start * 1000));
        }
        scWidgetRef.current.play();
        setPlaying(true);
      } else {
        scPendingPlayRef.current = true;
      }
      return;
    }
    const audio = audioRef.current;
    if (!audio) return;
    ensureAnalyser();
    if (audioCtxRef.current?.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    const start = resolveClipStart(requestedClipStart, safeClipLength, duration);
    try {
      audio.currentTime = start;
    } catch {
      // ignore
    }
    setCurrentTime(start);
    applyAudioVolume(audio);
    audio
      .play()
      .then(() => setPlaying(true))
      .catch(() => setPlaying(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoPlaySignal]);

  useEffect(() => {
    const needBars = playing && showVisualizer && !collapsed;
    const needBeat = playing && audioReactive && Boolean(beatTargetRef?.current);

    if (!needBars && !needBeat) {
      setBars([18, 24, 20, 28, 22, 20, 26, 18, 22]);
      if (beatTargetRef?.current) {
        beatTargetRef.current.style.setProperty("--dl-beat", "0");
      }
      return;
    }

    let raf = 0;
    let smoothBeat = 0;
    const data = new Uint8Array(64);
    const binMap = [0, 1, 2, 3, 5, 7, 10, 14, 20];
    const binBoost = [0.85, 0.95, 1.05, 1.15, 1.25, 1.35, 1.45, 1.6, 1.75];

    const tick = (t: number) => {
      const analyser = analyserRef.current;
      let beatLevel = 0;

      if (analyser) {
        analyser.getByteFrequencyData(data);
        const activeEnergy = binMap.reduce((acc, idx) => acc + data[idx], 0);
        if (activeEnergy > 24) {
          const bass = (data[0] + data[1] + data[2] + data[3]) / (4 * 255);
          beatLevel = Math.min(1, Math.pow(bass, 1.15) * 1.35);

          if (needBars) {
            const next = binMap.map((idx, i) => {
              const raw = (data[idx] / 255) * 100 * binBoost[i];
              return Math.max(16, Math.min(100, Math.round(raw)));
            });
            setBars(next);
          }
        } else {
          const s = t * 0.0055;
          beatLevel = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(s * 1.35));
          if (needBars) {
            setBars(
              Array.from({ length: 9 }, (_, i) =>
                Math.round(24 + 62 * (0.5 + 0.5 * Math.sin(s * (1 + (i % 3) * 0.22) + i * 0.85)))
              )
            );
          }
        }
      } else {
        const s = t * 0.0055;
        beatLevel = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(s * 1.35));
        if (needBars) {
          setBars(
            Array.from({ length: 9 }, (_, i) =>
              Math.round(24 + 62 * (0.5 + 0.5 * Math.sin(s * (1 + (i % 3) * 0.22) + i * 0.85)))
            )
          );
        }
      }

      if (needBeat && beatTargetRef?.current) {
        const factor = beatLevel > smoothBeat ? 0.38 : 0.14;
        smoothBeat += (beatLevel - smoothBeat) * factor;
        beatTargetRef.current.style.setProperty("--dl-beat", smoothBeat.toFixed(3));
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (beatTargetRef?.current) {
        beatTargetRef.current.style.setProperty("--dl-beat", "0");
      }
    };
  }, [playing, showVisualizer, collapsed, audioReactive, beatTargetRef]);

  const togglePlay = () => {
    if (isSoundCloud) {
      if (playing) {
        scPendingPlayRef.current = false;
        scClockRef.current = null;
        scWidgetRef.current?.pause();
        setPlaying(false);
      } else {
        const needsSeek = currentTime < clipStart || currentTime >= clipEnd - 0.05;
        scClockRef.current = null;
        if (scWidgetRef.current && scReadyRef.current) {
          scWidgetRef.current.setVolume(Math.round(getEffectiveVolume() * 100));
          if (needsSeek) {
            scPendingSeekRef.current = clipStart;
            scSeekGuardRef.current = { target: clipStart, until: performance.now() + 500 };
            scWidgetRef.current.seekTo(Math.round(clipStart * 1000));
            setCurrentTime(clipStart);
          }
          scWidgetRef.current.play();
          setPlaying(true);
        } else {
          scPendingPlayRef.current = true;
          if (needsSeek && clipStart > 0) scPendingSeekRef.current = clipStart;
          // Send proactive play command in case iframe is already accepting messages
          scWidgetRef.current?.setVolume(Math.round(getEffectiveVolume() * 100));
          scWidgetRef.current?.play();
          setPlaying(true);
        }
      }
      return;
    }
    const audio = audioRef.current;
    // Tracks without a real audio URL (YouTube/SoundCloud embeds, missing previews, preview mocks)
    // still "play" via a simulated clock so progress, waveform and synced lyrics advance.
    if (!audio || !hasAudio) {
      pendingPlayRef.current = false;
      if (!playing && (currentTime < clipStart || currentTime >= clipEnd - 0.05)) {
        setCurrentTime(clipStart);
      }
      setPlaying((p) => !p);
      return;
    }
    ensureAnalyser();
    if (audioCtxRef.current?.state === "suspended") {
      audioCtxRef.current.resume().catch(() => {});
    }
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      // Resume mid-clip when paused inside the window; otherwise rewind to the clip start.
      if (audio.currentTime < clipStart || audio.currentTime >= clipEnd - 0.05) {
        try {
          audio.currentTime = clipStart;
        } catch {
          // ignore
        }
        setCurrentTime(clipStart);
      }
      applyAudioVolume(audio);
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {
          setAudioBlocked(true);
          setPlaying(true);
        });
    }
  };

  const selectTrack = (nextIdx: number, shouldPlay = true) => {
    if (displayTracks.length === 0) return;
    const wrapped = (nextIdx + displayTracks.length) % displayTracks.length;
    pendingPlayRef.current = shouldPlay;
    setTrackIndex(wrapped);
    // Approximate start; onLoadedMetadata re-clamps it once the new duration is known.
    setCurrentTime(requestedClipStart);
    setDuration(0);
    if (shouldPlay) {
      setPlaying(true);
    }
  };

  // Start (or stop) real audio when the track changes (or when a Spotify track's preview resolves)
  useEffect(() => {
    const audio = audioRef.current;
    setAudioBlocked(false);
    const start = resolveClipStart(requestedClipStart, safeClipLength, duration);
    setCurrentTime(start);
    if (isSoundCloud) {
      if (pendingPlayRef.current || playing) {
        pendingPlayRef.current = false;
        scPendingPlayRef.current = true;
      }
      return;
    }
    if (!audio) return;
    if (!effectiveAudioUrl) {
      // Always stop the previous track's audio immediately so it never bleeds into the next track
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      // Wait for Spotify preview URL to resolve before falling back
      if (spotifyUrl && resolvedSpotifyPreview?.url !== spotifyUrl) {
        return;
      }
      if (pendingPlayRef.current) {
        pendingPlayRef.current = false;
        setPlaying(true);
      }
      return;
    }
    try {
      audio.currentTime = start;
    } catch {
      // ignore
    }
    applyAudioVolume(audio);
    if (pendingPlayRef.current || playing) {
      pendingPlayRef.current = false;
      audio
        .play()
        .then(() => setPlaying(true))
        .catch(() => {
          setAudioBlocked(true);
          setPlaying(true);
        });
    } else {
      audio.pause();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trackIndex, effectiveAudioUrl, soundcloudUrl]);

  // Frame-accurate playback clock for real audio so synced lyrics never lag behind onTimeUpdate
  useEffect(() => {
    if (!playing || !hasPlayableAudio || isSoundCloud) return;
    let raf = 0;
    const syncClock = () => {
      const audio = audioRef.current;
      if (audio && !audio.paused) {
        const t = audio.currentTime;
        if (t >= clipEnd - 0.03) {
          audio.pause();
          setCurrentTime(clipEnd);
          handleEndedRef.current();
          return;
        }
        setCurrentTime(t);
      }
      raf = requestAnimationFrame(syncClock);
    };
    raf = requestAnimationFrame(syncClock);
    return () => cancelAnimationFrame(raf);
  }, [playing, hasPlayableAudio, clipEnd]);

  // Simulated playback clock for tracks without playable audio
  useEffect(() => {
    if (!playing || hasPlayableAudio) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const dt = Math.min(1, (now - last) / 1000);
      last = now;
      setCurrentTime((t) => Math.min(clipEnd, Math.max(clipStart, t) + dt));
    }, 200);
    return () => clearInterval(id);
  }, [playing, hasPlayableAudio, clipStart, clipEnd]);

  // End-of-track handling for simulated playback
  useEffect(() => {
    if (!playing || hasPlayableAudio) return;
    if (currentTime < clipEnd - 0.05) return;
    handleEndedRef.current();
  }, [currentTime, clipEnd, playing, hasPlayableAudio]);

  const handleNext = () => {
    if (displayTracks.length <= 1) {
      scClockRef.current = null;
      setCurrentTime(clipStart);
      if (isSoundCloud && scWidgetRef.current && scReadyRef.current) {
        scPendingSeekRef.current = clipStart;
        scSeekGuardRef.current = { target: clipStart, until: performance.now() + 500 };
        scWidgetRef.current.seekTo(Math.round(clipStart * 1000));
        if (playing) scWidgetRef.current.play();
        return;
      }
      if (audioRef.current) {
        try {
          audioRef.current.currentTime = clipStart;
        } catch {
          // ignore
        }
        if (playing && hasPlayableAudio) {
          applyAudioVolume(audioRef.current);
          audioRef.current.play().catch(() => {});
        }
      }
      return;
    }
    if (shuffle) {
      let rnd = trackIndex;
      while (rnd === trackIndex) rnd = Math.floor(Math.random() * displayTracks.length);
      selectTrack(rnd, true);
    } else {
      selectTrack(trackIndex + 1, true);
    }
  };

  const handlePrev = () => {
    if (currentTime - clipStart > 3) {
      scClockRef.current = null;
      setCurrentTime(clipStart);
      if (isSoundCloud && scWidgetRef.current && scReadyRef.current) {
        scPendingSeekRef.current = clipStart;
        scSeekGuardRef.current = { target: clipStart, until: performance.now() + 500 };
        scWidgetRef.current.seekTo(Math.round(clipStart * 1000));
        return;
      }
      if (audioRef.current) {
        try {
          audioRef.current.currentTime = clipStart;
        } catch {
          // ignore
        }
      }
      return;
    }
    selectTrack(trackIndex - 1, true);
  };

  const handleEnded = () => {
    if (repeat === "one") {
      scClockRef.current = null;
      setCurrentTime(clipStart);
      if (isSoundCloud && scWidgetRef.current && scReadyRef.current) {
        scPendingSeekRef.current = clipStart;
        scSeekGuardRef.current = { target: clipStart, until: performance.now() + 500 };
        scWidgetRef.current.seekTo(Math.round(clipStart * 1000));
        scWidgetRef.current.play();
        return;
      }
      if (audioRef.current) {
        try {
          audioRef.current.currentTime = clipStart;
        } catch {
          // ignore
        }
        if (hasPlayableAudio) {
          applyAudioVolume(audioRef.current);
          audioRef.current.play().catch(() => {});
        }
      }
      return;
    }
    if (repeat === "off" && !shuffle && trackIndex === displayTracks.length - 1) {
      scClockRef.current = null;
      setPlaying(false);
      if (!hasPlayableAudio) setCurrentTime(clipEnd);
      return;
    }
    handleNext();
  };
  handleEndedRef.current = handleEnded;

  const seekTo = (pct: number) => {
    const safePct = Math.max(0, Math.min(1, pct));
    const target = clipStart + safePct * clipDuration;
    scClockRef.current = null;
    setCurrentTime(target);
    if (isSoundCloud && scWidgetRef.current && scReadyRef.current) {
      scPendingSeekRef.current = target;
      scSeekGuardRef.current = { target, until: performance.now() + 500 };
      scWidgetRef.current.seekTo(Math.round(target * 1000));
      return;
    }
    if (audioRef.current && duration > 0) {
      try {
        audioRef.current.currentTime = target;
      } catch {
        // ignore
      }
    }
  };

  if (activePlaylist && !activePlaylist.enabled && !contained) return null;

  const progressRatio = clipDuration > 0 ? Math.min(1, clipElapsed / clipDuration) : 0;
  const clampedOpacity = Math.max(0, Math.min(1, playerOpacity));
  const defaultSurface: React.CSSProperties =
    clampedOpacity <= 0.02
      ? {
          backgroundColor: "transparent",
          borderColor: "transparent",
          boxShadow: "none",
          backdropFilter: "none",
          WebkitBackdropFilter: "none",
        }
      : {
          background: `rgba(14, 14, 18, ${(clampedOpacity * 0.88).toFixed(2)})`,
          border: `1px solid rgba(255, 255, 255, ${(clampedOpacity * 0.14).toFixed(2)})`,
          backdropFilter: `blur(${Math.round(clampedOpacity * 24)}px) saturate(160%)`,
          WebkitBackdropFilter: `blur(${Math.round(clampedOpacity * 24)}px) saturate(160%)`,
          boxShadow: `0 16px 42px -16px rgba(0,0,0,${(clampedOpacity * 0.78).toFixed(2)})`,
        };
  // Cover Art mode always renders the card surface transparent so the blurred cover
  // backdrop is visible edge to edge; border, radius, blur, shadow and font vars are kept.
  let baseSurface: React.CSSProperties;
  if (coverArtMode) {
    const kept: React.CSSProperties = { ...(surfaceOverride ?? defaultSurface) };
    delete kept.background;
    delete kept.backgroundColor;
    baseSurface = { ...kept, background: "transparent" };
  } else {
    baseSurface = surfaceOverride ?? defaultSurface;
  }
  const surfaceStyle: React.CSSProperties = {
    ...baseSurface,
    ...(tilt.transform
      ? {
          transform: tilt.transform,
        }
      : {}),
    transition: "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
  };
  const hasExplicitGlow = Boolean((surfaceOverride as (React.CSSProperties & { "--dl-glow-only"?: string }) | undefined)?.["--dl-glow-only"]);
  const surfaceClass = `${surfaceOverride ? "dl-music-surface" : "dl-music-shadow"}${hasExplicitGlow ? " dl-has-glow" : ""}`;

  const renderCoverBackdrop = () => {
    const fxNode = surfaceFx ? (
      <CardSurfaceFx
        effect={surfaceFx.effect}
        opacity={surfaceFx.opacity}
        sparkles={surfaceFx.sparkles}
        className="-z-10"
      />
    ) : null;
    if (!coverArtMode) return fxNode;
    return (
      <>
        {currentTrack?.coverUrl ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
            // Inline `margin: 0` counters Tailwind v4 `space-y-*` on parent stacks (waveform/vinyl),
            // which otherwise applies margin-bottom to this sibling and shrinks the backdrop at the bottom.
            style={{ margin: 0 }}
          >
            <img
              src={currentTrack.coverUrl}
              alt=""
              className="absolute inset-0 w-full h-full object-cover scale-150 blur-2xl opacity-60"
            />
            <div className="absolute inset-0 bg-black/40" />
          </div>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]"
            style={{
              margin: 0,
              backgroundColor: "rgba(10, 10, 14, 0.55)",
              backgroundImage: `radial-gradient(circle at 20% 25%, ${playerAccent}55 0%, transparent 65%)`,
            }}
          />
        )}
        {fxNode}
      </>
    );
  };

  const renderCoverThumb = (
    sizeCls = "w-11 h-11",
    roundedCls = "rounded-xl",
    style?: React.CSSProperties
  ) => (
    <div
      className={`relative ${sizeCls} ${roundedCls} overflow-hidden bg-white/[0.08] border border-white/15 shrink-0 flex items-center justify-center shadow-md`}
      style={style}
    >
      {currentTrack?.coverUrl ? (
        <img
          src={currentTrack.coverUrl}
          alt={displayTitle}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-white/40 to-white/10" />
      )}
    </div>
  );

  useEffect(() => {
    sourceAttachedRef.current = false;
    analyserRef.current = null;
  }, [isSameOriginAudio]);

  if (!staticPreview && isSoundCloud && soundcloudUrl && !scInitialSrcRef.current) {
    scInitialSrcRef.current = buildSoundCloudIframeSrc(soundcloudUrl);
  }
  const audioEl = staticPreview ? null : isSoundCloud ? (
    <iframe
      key="sc-widget"
      ref={scIframeRef}
      src={scInitialSrcRef.current || buildSoundCloudIframeSrc(soundcloudUrl)}
      width={1}
      height={1}
      loading="eager"
      allow="autoplay; encrypted-media"
      className="fixed left-0 bottom-0 w-px h-px opacity-[0.001] pointer-events-none border-0"
      aria-hidden="true"
      tabIndex={-1}
      title={displayTitle}
    />
  ) : (
    <audio
      key={isSameOriginAudio ? "same" : "ext"}
      ref={audioRef}
      src={effectiveAudioUrl || undefined}
      crossOrigin={isSameOriginAudio ? "anonymous" : undefined}
      onTimeUpdate={() => {
        const audio = audioRef.current;
        if (!audio) return;
        const t = audio.currentTime;
        if (t >= clipEnd - 0.03) {
          audio.pause();
          setCurrentTime(clipEnd);
          handleEndedRef.current();
          return;
        }
        setCurrentTime(t);
      }}
      onLoadedMetadata={() => {
        const audio = audioRef.current;
        if (!audio) return;
        applyAudioVolume(audio);
        const loadedDuration = Number.isFinite(audio.duration) ? audio.duration : 0;
        setDuration(loadedDuration);
        const start = resolveClipStart(requestedClipStart, safeClipLength, loadedDuration);
        setCurrentTime(start);
        try {
          audio.currentTime = start;
        } catch {
          // ignore
        }
      }}
      onEnded={handleEnded}
    />
  );

  // STYLE 1: Background Audio (invisible — zero visible UI)
  if (playerStyle === "invisible") {
    return <>{audioEl}</>;
  }

  // Volume Pill only
  if (playerStyle === "volume-only") {
    if (hideVolumeButton) return <>{audioEl}</>;
    return (
      <div
        className={`${getPositionClasses(effectivePosition, contained)} ${inline ? "w-fit mx-auto" : ""}`}
        style={positionStyle}
        {...tilt.handlers}
        {...presetDataProps}
      >
        {audioEl}
        <IosVolumeControl
          volume={volume}
          muted={muted}
          accentColor={playerAccent}
          surfaceStyle={surfaceStyle}
          surfaceClass={surfaceClass}
          onToggleMute={() => {
            if (!playing && hasAudio) {
              togglePlay();
              setMuted(false);
            } else {
              setMuted((m) => !m);
            }
          }}
          onVolumeChange={(v) => {
            setMuted(false);
            setVolume(v);
            if (!playing && hasAudio) togglePlay();
          }}
        />
      </div>
    );
  }

  // Minimalist Controls Only — prev, play/pause, next, and volume with no text or cover art
  if (playerStyle === "controls-only") {
    return (
      <div
        className={`${getPositionClasses(effectivePosition, contained)} ${inline ? "w-fit mx-auto" : "w-auto"}`}
        style={positionStyle}
        {...tilt.handlers}
        {...presetDataProps}
      >
        {audioEl}
        <div
          style={{ ...surfaceStyle, borderRadius: surfaceOverride?.borderRadius ?? "9999px" }}
          className={`relative isolate rounded-full px-3 py-2 inline-flex items-center gap-1.5 transition-all ${surfaceClass}`}
        >
          {renderCoverBackdrop()}

          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous track"
            className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.08] transition cursor-pointer shrink-0"
          >
            <SkipBack className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={togglePlay}
            aria-label={playing ? "Pause" : "Play"}
            className="w-8 h-8 rounded-full flex items-center justify-center shadow transition hover:scale-105 active:scale-95 cursor-pointer shrink-0"
            style={{ backgroundColor: playBtnBg, color: playBtnText }}
          >
            {playing ? (
              <Pause className="w-3.5 h-3.5 fill-current" />
            ) : (
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next track"
            className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.08] transition cursor-pointer shrink-0"
          >
            <SkipForward className="w-3.5 h-3.5" />
          </button>

          {!hideVolumeButton && (
            <>
              <span className="w-px h-4 bg-white/[0.12] mx-0.5 shrink-0" aria-hidden="true" />
              <PlayerVolumeButton
                volume={volume}
                muted={muted}
                accentColor={playerAccent}
                inlineExpand="right"
                surfaceStyle={surfaceStyle}
                onToggleMute={() => setMuted((m) => !m)}
                onVolumeChange={(v) => {
                  setMuted(false);
                  setVolume(v);
                }}
                buttonClassName="w-7 h-7 rounded-full flex items-center justify-center text-zinc-300 hover:text-white hover:bg-white/[0.08] transition cursor-pointer shrink-0"
                iconClassName="w-3.5 h-3.5"
              />
            </>
          )}
        </div>
      </div>
    );
  }

  const widthClass = inline
    ? "w-full"
    : contained
      ? "w-[290px]"
      : "w-[345px]";

  // STYLE 2: Compact Player (mini) — Matches Compact Player card exactly
  if (playerStyle === "mini") {
    return (
      <div className={`${getPositionClasses(effectivePosition, contained)} ${widthClass}`} style={positionStyle} {...tilt.handlers} {...presetDataProps}>
        {audioEl}
        <div
          style={surfaceStyle}
          className={`relative isolate rounded-[22px] p-2.5 pr-3 flex items-center gap-3 transition-all ${surfaceClass}`}
        >
          {renderCoverBackdrop()}
          {renderCoverThumb("w-11 h-11", "rounded-xl")}

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  {showVisualizer && (
                    <div className="flex items-end gap-[2px] h-2.5 shrink-0">
                      {[bars[0] ?? 40, bars[3] ?? 80, bars[6] ?? 50].map((h, i) => (
                        <span
                          key={i}
                          className="w-[2.5px] rounded-full transition-all duration-100"
                          style={{
                            height: `${Math.max(30, h)}%`,
                            backgroundColor: playerAccent,
                          }}
                        />
                      ))}
                    </div>
                  )}
                  <div className="text-[12.5px] font-semibold text-white truncate leading-tight">
                    {displayTitle}
                  </div>
                </div>
                <div className="text-[10.5px] text-zinc-400 truncate leading-tight">
                  {displayArtist}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {showTrackNav && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                    title="Previous"
                  >
                    <SkipBack className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={togglePlay}
                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 hover:scale-105 active:scale-95 transition cursor-pointer shadow"
                  style={{ backgroundColor: playBtnBg, color: playBtnText }}
                  title={playing ? "Pause" : "Play"}
                >
                  {playing ? (
                    <Pause className="w-3.5 h-3.5 fill-current" />
                  ) : (
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  )}
                </button>
                {showTrackNav && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                    title="Next"
                  >
                    <SkipForward className="w-3 h-3" />
                  </button>
                )}
                {!hideVolumeButton && (
                  <PlayerVolumeButton
                    volume={volume}
                    muted={muted}
                    accentColor={playerAccent}
                    dropDown={effectivePosition.startsWith("top-")}
                    surfaceStyle={surfaceStyle}
                    onToggleMute={() => setMuted((m) => !m)}
                    onVolumeChange={(v) => {
                      setMuted(false);
                      setVolume(v);
                    }}
                    buttonClassName="p-1 text-zinc-400 hover:text-white transition cursor-pointer"
                    iconClassName="w-3 h-3"
                  />
                )}
              </div>
            </div>

            {showScrubber && (
              <div className="flex items-center gap-1.5 text-[9.5px] font-mono text-zinc-400">
                <span>{formatTime(clipElapsed)}</span>
                <div
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    seekTo((e.clientX - rect.left) / rect.width);
                  }}
                  className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                >
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.round(progressRatio * 100)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
                <span>{formatTime(clipDuration)}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // STYLE 3: Vinyl Player — Centered spinning vinyl record (no cover sleeve)
  if (playerStyle === "vinyl") {
    return (
      <div className={`${getPositionClasses(effectivePosition, contained)} ${widthClass}`} style={positionStyle} {...tilt.handlers} {...presetDataProps}>
        {audioEl}
        <div
          style={surfaceStyle}
          className={`relative isolate overflow-hidden rounded-[22px] p-3 space-y-2.5 transition-all ${surfaceClass}`}
        >
          {renderCoverBackdrop()}
          <div className="flex items-center gap-3">
            {/* Centered spinning vinyl record where the cover sleeve used to be */}
            <div className="w-12 h-12 shrink-0 flex items-center justify-center">
              <div className="relative w-12 h-12 rounded-full dl-vinyl-disc overflow-hidden flex items-center justify-center">
                <div
                  className={`absolute inset-0 rounded-full dl-vinyl-grooves flex items-center justify-center ${
                    playing ? "animate-[spin_3.6s_linear_infinite]" : ""
                  }`}
                >
                  <div
                    className="relative w-[18px] h-[18px] rounded-full overflow-hidden flex items-center justify-center border shadow-inner"
                    style={{
                      borderColor: playerAccent,
                      backgroundColor: playerAccent,
                    }}
                  >
                    {currentTrack?.coverUrl && (
                      <img
                        src={currentTrack.coverUrl}
                        alt=""
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                    )}
                    <span className="relative z-10 w-[4.5px] h-[4.5px] rounded-full bg-[#07070a] ring-1 ring-white/40" />
                  </div>
                </div>
                <div className="pointer-events-none absolute inset-0 rounded-full dl-vinyl-sheen" />
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-white truncate">{displayTitle}</div>
              <div className="text-[11px] text-zinc-400 truncate">{displayArtist}</div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {showTrackNav && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                  title="Previous"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={togglePlay}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer shadow"
                style={{ backgroundColor: playBtnBg, color: playBtnText }}
                title={playing ? "Pause" : "Play"}
              >
                {playing ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
              {showTrackNav && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                  title="Next"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {showScrubber ? (
            <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
              <span>{formatTime(clipElapsed)}</span>
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  seekTo((e.clientX - rect.left) / rect.width);
                }}
                className="h-1 flex-1 rounded-full bg-white/15 overflow-hidden cursor-pointer"
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.round(progressRatio * 100)}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>
              <span>{formatTime(clipDuration)}</span>
              {!hideVolumeButton && (
                <PlayerVolumeButton
                  volume={volume}
                  muted={muted}
                  accentColor={playerAccent}
                  inlineExpand="left"
                  surfaceStyle={surfaceStyle}
                  onToggleMute={() => setMuted((m) => !m)}
                  onVolumeChange={(v) => {
                    setMuted(false);
                    setVolume(v);
                  }}
                  buttonClassName="text-zinc-400 hover:text-white transition cursor-pointer"
                  iconClassName="w-3.5 h-3.5"
                />
              )}
            </div>
          ) : !hideVolumeButton ? (
            <div className="flex items-center justify-end">
              <PlayerVolumeButton
                volume={volume}
                muted={muted}
                accentColor={playerAccent}
                inlineExpand="left"
                surfaceStyle={surfaceStyle}
                onToggleMute={() => setMuted((m) => !m)}
                onVolumeChange={(v) => {
                  setMuted(false);
                  setVolume(v);
                }}
                buttonClassName="text-zinc-400 hover:text-white transition cursor-pointer"
                iconClassName="w-3.5 h-3.5"
              />
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // STYLE 4: Lyrics Player — Frosted synced lyrics stage + thin progress divider + mini bottom bar.
  // `bare` (used by the Lyrics Card layout) drops the rounded outer surface so the
  // lyrics stage spans the full width of the main card as its bottom section.
  // Only real lyrics from the lyrics API are ever displayed; tracks without lyrics render a locked state.
  if (playerStyle === "lyrics") {
    const isBare = bare;
    const cardZoneSurface: React.CSSProperties = {
      ...(cardSurfaceStyle?.background !== undefined ? { background: cardSurfaceStyle.background } : {}),
      ...(cardSurfaceStyle?.backdropFilter !== undefined
        ? { backdropFilter: cardSurfaceStyle.backdropFilter }
        : {}),
      ...(cardSurfaceStyle?.WebkitBackdropFilter !== undefined
        ? { WebkitBackdropFilter: cardSurfaceStyle.WebkitBackdropFilter }
        : {}),
    };
    const buildCustomZoneSurface = (
      mode: "card" | "custom" | "none",
      color: string,
      opacity: number,
      blur: number
    ): React.CSSProperties => {
      if (mode === "none") return {};
      if (mode === "card") return cardZoneSurface;
      const rgb = hexToRgbTriplet(color, [0, 0, 0]);
      const safeOpacity = Math.max(0, Math.min(1, opacity));
      const safeBlur = Math.max(0, Math.min(40, blur));
      return {
        backgroundColor: `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${safeOpacity})`,
        ...(safeBlur > 0
          ? {
              backdropFilter: `blur(${safeBlur}px)`,
              WebkitBackdropFilter: `blur(${safeBlur}px)`,
            }
          : {}),
      };
    };
    const effectiveLyricsBarColor =
      lyricsBarColor === LYRICS_BAR_DEFAULT_COLOR &&
      showLyricsBottom &&
      lyricsBottomColor &&
      lyricsBottomColor !== LYRICS_BOTTOM_DEFAULT_COLOR
        ? lyricsBottomColor
        : lyricsBarColor;
    const lyricsBarSurface = buildCustomZoneSurface(
      lyricsBarMode,
      effectiveLyricsBarColor,
      lyricsBarOpacity,
      lyricsBarBlur
    );
    const lyricsBarBorderRgb = hexToRgbTriplet(lyricsBarBorderColor, [255, 255, 255]);
    const lyricsBarSurfaceStyle: React.CSSProperties =
      lyricsBarBorder && lyricsBarBorderWidth > 0
        ? {
            ...lyricsBarSurface,
            borderTop: `${lyricsBarBorderWidth}px solid rgba(${lyricsBarBorderRgb[0]}, ${lyricsBarBorderRgb[1]}, ${lyricsBarBorderRgb[2]}, ${Math.max(
              0,
              Math.min(1, lyricsBarBorderOpacity)
            )})`,
          }
        : lyricsBarSurface;
    const lyricsLineFontStyle: React.CSSProperties | undefined = lyricsFontFamily
      ? { fontFamily: getProfileFontCss(lyricsFontFamily) }
      : undefined;
    const lyricsTitleFontStyle: React.CSSProperties | undefined = lyricsTitleFontFamily
      ? { fontFamily: getProfileFontCss(lyricsTitleFontFamily) }
      : undefined;
    const lyricsArtistFontStyle: React.CSSProperties | undefined = lyricsArtistFontFamily
      ? { fontFamily: getProfileFontCss(lyricsArtistFontFamily) }
      : undefined;
    const showBareBar = isBare ? showLyricsBar : true;
    const safeLyricsBarHeight = Math.max(
      40,
      Math.min(96, Math.round(Number.isFinite(lyricsBarHeight) ? lyricsBarHeight : 56))
    );
    const lyricsBarScale = safeLyricsBarHeight / 56;
    const lyricsCoverPx = Math.max(24, Math.min(54, Math.round(safeLyricsBarHeight * 0.57)));
    const lyricsTitlePx = Math.max(
      10.5,
      Math.min(20, Math.round(12.5 * lyricsBarScale * 10) / 10)
    );
    const lyricsArtistPx = Math.max(
      9.5,
      Math.min(18, Math.round(11.5 * lyricsBarScale * 10) / 10)
    );
    const lyricsPlayPx = Math.max(26, Math.min(52, Math.round(32 * lyricsBarScale)));
    const lyricsPlayIconPx = Math.max(11, Math.min(22, Math.round(lyricsPlayPx * 0.4375)));
    const lyricsNavIconPx = Math.max(11, Math.min(20, Math.round(14 * lyricsBarScale)));
    const clippedBottomHeight = Math.max(
      0,
      Math.min(
        48,
        Number.isFinite(lyricsBottomHeight) ? lyricsBottomHeight : LYRICS_BOTTOM_DEFAULT_HEIGHT
      )
    );
    const bareNavVisible = isPlaylistMode && !hideLyricsNav;
    const hasLyricMatch = !isSpotifyTrack && lyricData.key === activeLyricKey;
    const lyricsLoading = !isSpotifyTrack && !hasLyricMatch && Boolean((currentTrack?.title || "").trim());
    const lyricTimelineDuration =
      lyricData.trackDuration && lyricData.trackDuration > 0
        ? lyricData.trackDuration
        : duration > 0
          ? duration
          : effectiveDuration;
    const syncedLines: LyricLine[] =
      !hasLyricMatch
        ? []
        : lyricData.synced.length > 0
          ? lyricData.synced
          : lyricData.plain.length > 0
            ? synthesizeTimedLines(lyricData.plain, lyricTimelineDuration)
            : [];
    const lyricsAvailable = syncedLines.length > 0;
    // Lyrics always follow the audio clock directly — no manual sync offset.
    const lyricTime = Math.max(0, currentTime);
    let activeLineIdx = -1;
    if (lyricsAvailable) {
      for (let i = 0; i < syncedLines.length; i += 1) {
        if (syncedLines[i].time <= lyricTime + 0.1) activeLineIdx = i;
        else break;
      }
    }
    // Always start from the very first line (index 0) even before playback begins,
    // so lyrics display from the beginning instead of skipping into the middle.
    const effectiveActiveIdx = activeLineIdx >= 0 ? activeLineIdx : 0;
    const LYRIC_LINE_H = isBare ? 36 : 22;
    const requestedLyricLines = Math.max(0, Math.round(lyricsVisibleLines));
    const LYRIC_VISIBLE = lyricsAvailable
      ? Math.min(requestedLyricLines, syncedLines.length)
      : Math.max(3, Math.min(9, requestedLyricLines || 3));
    const focusIdx = Math.max(0, effectiveActiveIdx);
    const windowOffset =
      activeLineIdx < 0
        ? 0
        : Math.max(
            0,
            Math.min(focusIdx - Math.floor(LYRIC_VISIBLE / 2), Math.max(0, syncedLines.length - LYRIC_VISIBLE))
          );
    const safeGlowIntensity = Math.max(0.2, Math.min(2, Number.isFinite(lyricsGlowIntensity) ? lyricsGlowIntensity : 1));
    const lyricGlowHex = normalizeGlowColor(lyricsGlowColor || "#FFFFFF");
    const activeGlowShadow = lyricsGlow
      ? `0 0 ${Math.round(10 * safeGlowIntensity)}px ${lyricGlowHex}dd, 0 0 ${Math.round(24 * safeGlowIntensity)}px ${lyricGlowHex}88`
      : undefined;
    const nearGlowShadow = lyricsGlow
      ? `0 0 ${Math.round(6 * safeGlowIntensity)}px ${lyricGlowHex}44`
      : undefined;
    const reelTransitionClass =
      lyricsAnimation === "none"
        ? ""
        : "will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]";
    const uniqueBase = new Set<string>();
    const keyedLines = syncedLines.map((line, i) => {
      let key = `${i}-${line.time}`;
      if (uniqueBase.has(key)) key = `${key}-${i}`;
      uniqueBase.add(key);
      return { ...line, key };
    });
    const wrapperClass = isBare
      ? "relative z-10 w-full"
      : `${getPositionClasses(effectivePosition, contained)} ${widthClass}`;
    const boxClass = isBare
      ? "relative flex w-full flex-col"
      : `relative isolate overflow-hidden rounded-[20px] transition-all flex flex-col ${surfaceClass}`;
    const lyricsPadClass = isBare
      ? `px-6 pt-5 ${showLyricsBar || lyricsTopProgress ? "pb-2" : "pb-5"} text-left`
      : "px-4 pt-3 pb-2.5 text-left";
    const lyricsProgressColor = isHexColor(lyricsTopProgressColor)
      ? lyricsTopProgressColor.trim()
      : barColor;
    const lyricsPlaybackBar = (
      <div className="flex items-center gap-2.5 text-[10.5px] font-mono tabular-nums text-zinc-400">
        {!hideLyricsTime && <span className="shrink-0">{formatTime(clipElapsed)}</span>}
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progressRatio * 100)}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            seekTo((e.clientX - rect.left) / rect.width);
          }}
          className="group relative h-[4px] flex-1 rounded-full bg-white/[0.14] cursor-pointer"
        >
          <div
            className="relative h-full rounded-full transition-[width] duration-150"
            style={{
              width: `${Math.round(progressRatio * 100)}%`,
              backgroundColor: lyricsProgressColor,
            }}
          >
            <span
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-1/2 h-2.5 w-2.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
              style={{ backgroundColor: lyricsProgressColor }}
            />
          </div>
        </div>
        {!hideLyricsTime && <span className="shrink-0">{formatTime(clipDuration)}</span>}
      </div>
    );

    return (
      <div
        className={wrapperClass}
        style={isBare ? undefined : positionStyle}
        {...(isBare ? {} : tilt.handlers)}
        {...presetDataProps}
      >
        {audioEl}
        <div style={{ ...(isBare ? undefined : surfaceStyle), minHeight: lyricsContainerHeight }} className={boxClass}>
          {!isBare && renderCoverBackdrop()}
          {/* Upper Lyrics Box — sleek synced stage */}
          <div className={`${lyricsPadClass} ${lyricsContainerHeight !== undefined ? "flex-1" : ""}`}>
            {lyricsAvailable ? (
              <div
                className={`relative overflow-hidden ${isBare ? "" : "dl-lyrics-mask"}`}
                style={{ height: `${LYRIC_LINE_H * LYRIC_VISIBLE}px`, ...lyricsLineFontStyle }}
              >
                <div
                  className={reelTransitionClass}
                  style={{ transform: `translateY(-${windowOffset * LYRIC_LINE_H}px)` }}
                >
                  {keyedLines.map((line, i) => {
                    const isCurrent = i === effectiveActiveIdx;
                    const distance = Math.abs(i - effectiveActiveIdx);
                    const lineClass = isBare
                      ? isCurrent
                        ? "text-[22px] font-bold text-white tracking-[-0.02em]"
                        : distance === 1
                          ? "text-[16px] font-medium text-white/45"
                          : "text-[15px] text-white/20"
                      : isCurrent
                        ? "text-[13px] font-bold text-white tracking-[-0.01em]"
                        : distance === 1
                          ? "text-[11.5px] font-medium text-zinc-400"
                          : "text-[11px] text-zinc-600";
                    const blurFilter =
                      lyricsAnimation === "blur" && !isCurrent
                        ? `blur(${distance === 1 ? 1.1 : 2.2}px)`
                        : undefined;
                    const scaleTransform =
                      lyricsAnimation === "smooth" && isCurrent
                        ? "scale(1.015)"
                        : undefined;
                    const animClass =
                      lyricsAnimation === "none"
                        ? ""
                        : lyricsAnimation === "slide" && isCurrent
                          ? "dl-lyric-anim-slide"
                          : "transition-all duration-300 ease-out";
                    const textAnimClass =
                      lyricsAnimation === "karaoke" && isCurrent
                        ? "dl-lyric-anim-karaoke"
                        : "";
                    const lineStyle: React.CSSProperties = {
                      height: `${LYRIC_LINE_H}px`,
                      lineHeight: `${LYRIC_LINE_H}px`,
                      transformOrigin: "left center",
                      ...(scaleTransform ? { transform: scaleTransform } : {}),
                      ...(blurFilter ? { filter: blurFilter } : {}),
                      ...(isCurrent && activeGlowShadow
                        ? { textShadow: activeGlowShadow }
                        : distance === 1 && nearGlowShadow
                          ? { textShadow: nearGlowShadow }
                          : {}),
                    };
                    return (
                      <div
                        key={isCurrent && (lyricsAnimation === "slide" || lyricsAnimation === "karaoke") ? `${line.key}-act-${effectiveActiveIdx}` : line.key}
                        className={`flex items-center truncate ${animClass} ${lineClass}`}
                        style={lineStyle}
                      >
                        <span
                          className={`truncate ${textAnimClass}`}
                          style={
                            lyricsAnimation === "karaoke" && isCurrent && lyricsGlow
                              ? { filter: `drop-shadow(0 0 ${Math.round(8 * safeGlowIntensity)}px ${lyricGlowHex}bb)` }
                              : undefined
                          }
                        >
                          {line.text || "♪"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div
                className="flex flex-col items-center justify-center gap-1 text-center"
                style={{ height: `${LYRIC_LINE_H * LYRIC_VISIBLE}px` }}
              >
                {lyricsLoading ? (
                  <span className="text-[11.5px] font-medium text-zinc-400">Loading lyrics…</span>
                ) : (
                  <>
                    <div className="flex items-center gap-1.5 text-zinc-300">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-[12px] font-semibold text-white">
                        {isSpotifyTrack ? "Lyrics unavailable for Spotify" : "Lyrics unavailable"}
                      </span>
                    </div>
                    <span className="text-[10.5px] text-zinc-500">
                      {isSpotifyTrack
                        ? "Spotify previews don't support lyrics. Upload audio or use SoundCloud."
                        : "This track has no lyrics, so the lyrics player is locked."}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Divider between lyrics stage and bottom player bar */}
          {isBare ? (
            showLyricsBar ? (
              <div className="h-px w-full bg-white/[0.08]" />
            ) : null
          ) : (
            showScrubber && showBareBar && (
              <div
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  seekTo((e.clientX - rect.left) / rect.width);
                }}
                className="h-[2px] w-full bg-white/[0.09] cursor-pointer"
              >
                <div
                  className="h-full transition-all"
                  style={{
                    width: `${Math.round(progressRatio * 100)}%`,
                    backgroundColor: barColor,
                  }}
                />
              </div>
            )
          )}

          {isBare ? (
            showLyricsBar ? (
              <>
                {/* Embedded bottom bar — cover, title + artist, transport, and optional playback bar */}
                <div
                  className={
                    lyricsTopProgress
                      ? "px-6 py-3 flex flex-col justify-center gap-2.5"
                      : "px-6 flex items-center justify-between gap-3"
                  }
                  style={{
                    ...lyricsBarSurfaceStyle,
                    ...(lyricsTopProgress
                      ? { minHeight: `${safeLyricsBarHeight}px` }
                      : { height: `${safeLyricsBarHeight}px` }),
                    boxSizing: "border-box",
                  }}
                >
                  <div className={lyricsTopProgress ? "flex items-center justify-between gap-3 w-full" : "contents"}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      {!hideLyricsCover &&
                        renderCoverThumb("", "", {
                          width: lyricsCoverPx,
                          height: lyricsCoverPx,
                          borderRadius: Math.max(6, Math.round(lyricsCoverPx * 0.25)),
                        })}
                      {!hideLyricsInfo && (
                        <div className="min-w-0 flex items-baseline gap-1.5">
                          <span
                            className="min-w-0 truncate font-semibold text-white"
                            style={{ ...lyricsTitleFontStyle, fontSize: `${lyricsTitlePx}px` }}
                          >
                            {displayTitle}
                          </span>
                          <span
                            className="min-w-0 truncate text-zinc-400"
                            style={{ ...lyricsArtistFontStyle, fontSize: `${lyricsArtistPx}px` }}
                          >
                            {displayArtist}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {!hideLyricsTime && !lyricsTopProgress && (
                        <span className="mr-0.5 text-[11px] font-mono tabular-nums text-zinc-400">
                          {formatTime(clipElapsed)}
                        </span>
                      )}
                      {bareNavVisible && (
                        <button
                          type="button"
                          onClick={handlePrev}
                          className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                          title="Previous"
                        >
                          <SkipBack style={{ width: lyricsNavIconPx, height: lyricsNavIconPx }} />
                        </button>
                      )}
                      {!hideLyricsPlay && (
                        <button
                          type="button"
                          onClick={togglePlay}
                          className="rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer"
                          style={{
                            width: lyricsPlayPx,
                            height: lyricsPlayPx,
                            backgroundColor: "#ffffff",
                            color: "#000000",
                          }}
                          title={playing ? "Pause" : "Play"}
                        >
                          {playing ? (
                            <Pause
                              className="fill-current"
                              style={{ width: lyricsPlayIconPx, height: lyricsPlayIconPx }}
                            />
                          ) : (
                            <Play
                              className="fill-current ml-0.5"
                              style={{ width: lyricsPlayIconPx, height: lyricsPlayIconPx }}
                            />
                          )}
                        </button>
                      )}
                      {bareNavVisible && (
                        <button
                          type="button"
                          onClick={handleNext}
                          className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                          title="Next"
                        >
                          <SkipForward style={{ width: lyricsNavIconPx, height: lyricsNavIconPx }} />
                        </button>
                      )}
                    </div>
                  </div>
                  {lyricsTopProgress && lyricsPlaybackBar}
                </div>
              </>
            ) : lyricsTopProgress ? (
              <div className="px-6 pb-4 pt-1">{lyricsPlaybackBar}</div>
            ) : null
          ) : (
            /* Bottom Compact Bar */
            <div className="px-3 py-2 bg-black/40 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                {!hideLyricsCover && renderCoverThumb("w-6 h-6", "rounded-md")}
                {!hideLyricsInfo && (
                  <div className="text-[11.5px] font-semibold text-white truncate">{displayTitle}</div>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {!hideLyricsTime && (
                  <span className="text-[10px] font-mono text-zinc-400 tabular-nums">
                    {formatTime(clipElapsed)}
                  </span>
                )}
                {showTrackNav && !hideLyricsNav && (
                  <button
                    type="button"
                    onClick={handlePrev}
                    className="p-0.5 text-zinc-300 hover:text-white transition cursor-pointer"
                    title="Previous"
                  >
                    <SkipBack className="w-3 h-3" />
                  </button>
                )}
                {!hideLyricsPlay && (
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer"
                    style={{ backgroundColor: playBtnBg, color: playBtnText }}
                    title={playing ? "Pause" : "Play"}
                  >
                    {playing ? (
                      <Pause className="w-2.5 h-2.5 fill-current" />
                    ) : (
                      <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                    )}
                  </button>
                )}
                {showTrackNav && !hideLyricsNav && (
                  <button
                    type="button"
                    onClick={handleNext}
                    className="p-0.5 text-zinc-300 hover:text-white transition cursor-pointer"
                    title="Next"
                  >
                    <SkipForward className="w-3 h-3" />
                  </button>
                )}
                {!hideVolumeButton && (
                  <PlayerVolumeButton
                    volume={volume}
                    muted={muted}
                    accentColor={playerAccent}
                    inlineExpand="left"
                    surfaceStyle={surfaceStyle}
                    onToggleMute={() => setMuted((m) => !m)}
                    onVolumeChange={(v) => {
                      setMuted(false);
                      setVolume(v);
                    }}
                    buttonClassName="p-0.5 text-zinc-400 hover:text-white transition cursor-pointer"
                    iconClassName="w-3 h-3"
                  />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // STYLE 5: Waveform Player — Interactive 32-bar audio waveform scrubber
  if (playerStyle === "waveform") {
    return (
      <div className={`${getPositionClasses(effectivePosition, contained)} ${widthClass}`} style={positionStyle} {...tilt.handlers} {...presetDataProps}>
        {audioEl}
        <div
          style={surfaceStyle}
          className={`relative isolate overflow-hidden rounded-[22px] p-3.5 space-y-3 transition-all ${surfaceClass}`}
        >
          {renderCoverBackdrop()}
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {renderCoverThumb("w-10 h-10", "rounded-xl")}
              <div className="min-w-0">
                <div className="text-[12.5px] font-semibold text-white truncate">{displayTitle}</div>
                <div className="text-[10.5px] text-zinc-400 truncate">{displayArtist}</div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {showTrackNav && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                >
                  <SkipBack className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={togglePlay}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer shadow"
                style={{ backgroundColor: playBtnBg, color: playBtnText }}
              >
                {playing ? (
                  <Pause className="w-3.5 h-3.5 fill-current" />
                ) : (
                  <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                )}
              </button>
              {showTrackNav && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Interactive Waveform Bars */}
          <div className="space-y-1.5">
            <div className="flex items-center gap-[2.5px] h-9">
              {WAVEFORM_BARS.map((h, i) => {
                const barPct = (i + 1) / WAVEFORM_BARS.length;
                const filled = barPct <= progressRatio;
                const liveBoost = playing ? ((bars[i % bars.length] ?? 50) - 50) * 0.25 : 0;
                const finalH = Math.max(18, Math.min(100, h + liveBoost));
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => seekTo(barPct)}
                    aria-label={`Seek to ${Math.round(barPct * 100)}%`}
                    className="flex-1 h-full flex items-center cursor-pointer group"
                  >
                    <span
                      className="w-full rounded-full transition-all duration-100 group-hover:opacity-100"
                      style={{
                        height: `${finalH}%`,
                        backgroundColor: filled ? barColor : "rgba(255,255,255,0.2)",
                      }}
                    />
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between text-[10px] font-mono text-zinc-400">
              <span>{formatTime(clipElapsed)}</span>
              <div className="flex items-center gap-2">
                {!hideVolumeButton && (
                  <PlayerVolumeButton
                    volume={volume}
                    muted={muted}
                    accentColor={playerAccent}
                    inlineExpand="left"
                    surfaceStyle={surfaceStyle}
                    onToggleMute={() => setMuted((m) => !m)}
                    onVolumeChange={(v) => {
                      setMuted(false);
                      setVolume(v);
                    }}
                    buttonClassName="text-zinc-400 hover:text-white transition cursor-pointer"
                    iconClassName="w-3 h-3"
                  />
                )}
                <span>{formatTime(clipDuration)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // STYLE 6: Marquee Player — Sleek capsule with scrolling marquee text + circular progress play button
  if (playerStyle === "marquee") {
    const ringCircumference = 2 * Math.PI * 13;
    const ringOffset = ringCircumference * (1 - progressRatio);
    return (
      <div className={`${getPositionClasses(effectivePosition, contained)} ${widthClass}`} style={positionStyle} {...tilt.handlers} {...presetDataProps}>
        {audioEl}
        <div
          style={surfaceStyle}
          className={`relative isolate rounded-full pl-2.5 pr-3 py-2 flex items-center gap-3 transition-all ${surfaceClass}`}
        >
          {renderCoverBackdrop()}
          {renderCoverThumb("w-9 h-9", "rounded-full")}

          <div className="min-w-0 flex-1 overflow-hidden">
            {playing ? (
              <div className="dl-marquee-track text-[12px] font-semibold text-white whitespace-nowrap">
                <span className="pr-8">
                  {displayTitle} <span className="text-zinc-400 font-normal">— {displayArtist}</span>
                </span>
                <span className="pr-8" aria-hidden="true">
                  {displayTitle} <span className="text-zinc-400 font-normal">— {displayArtist}</span>
                </span>
              </div>
            ) : (
              <div className="text-[12px] font-semibold text-white whitespace-nowrap truncate">
                {displayTitle} <span className="text-zinc-400 font-normal">— {displayArtist}</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {showTrackNav && (
              <button
                type="button"
                onClick={handlePrev}
                className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
              >
                <SkipBack className="w-3 h-3" />
              </button>
            )}

            <div className="relative w-8 h-8 flex items-center justify-center">
              <svg className="absolute inset-0 w-8 h-8 -rotate-90 pointer-events-none" viewBox="0 0 32 32">
                <circle cx="16" cy="16" r="13" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
                <circle
                  cx="16"
                  cy="16"
                  r="13"
                  fill="none"
                  stroke={barColor}
                  strokeWidth="2"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  strokeLinecap="round"
                />
              </svg>
              <button
                type="button"
                onClick={togglePlay}
                className="w-6 h-6 rounded-full flex items-center justify-center cursor-pointer"
                style={{ backgroundColor: playBtnBg, color: playBtnText }}
                title={playing ? "Pause" : "Play"}
              >
                {playing ? (
                  <Pause className="w-2.5 h-2.5 fill-current" />
                ) : (
                  <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                )}
              </button>
            </div>

            {showTrackNav && (
              <button
                type="button"
                onClick={handleNext}
                className="p-1 text-zinc-300 hover:text-white transition cursor-pointer"
              >
                <SkipForward className="w-3 h-3" />
              </button>
            )}

            {!hideVolumeButton && (
              <PlayerVolumeButton
                volume={volume}
                muted={muted}
                accentColor={playerAccent}
                dropDown={effectivePosition.startsWith("top-")}
                surfaceStyle={surfaceStyle}
                onToggleMute={() => setMuted((m) => !m)}
                onVolumeChange={(v) => {
                  setMuted(false);
                  setVolume(v);
                }}
                buttonClassName="p-1 text-zinc-400 hover:text-white transition cursor-pointer"
                iconClassName="w-3 h-3"
              />
            )}
          </div>
        </div>
      </div>
    );
  }

  // STYLE 7: Playlist Player (dock) — Collapsed chip state
  if (collapsed && !inline) {
    return (
      <div className={getPositionClasses(effectivePosition, contained)} style={positionStyle} {...tilt.handlers} {...presetDataProps}>
        {audioEl}
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          style={surfaceStyle}
          className={`relative isolate overflow-hidden rounded-full px-3.5 py-2 flex items-center gap-2.5 text-xs text-zinc-200 hover:brightness-110 transition cursor-pointer ${surfaceClass}`}
        >
          {renderCoverBackdrop()}
          <Disc3
            className={`w-4 h-4 ${playing ? "animate-spin" : ""}`}
            style={{ color: playerAccent }}
          />
          <span className="max-w-[140px] truncate font-medium">{displayTitle}</span>
        </button>
      </div>
    );
  }

  // STYLE 7: Playlist Player (dock) — Stacked album covers + Queue dropdown + Scrubber + Transport
  return (
    <div className={`${getPositionClasses(effectivePosition, contained)} ${widthClass}`} style={positionStyle} {...tilt.handlers} {...presetDataProps}>
      {audioEl}
      <div style={surfaceStyle} className={`relative isolate overflow-hidden rounded-[22px] transition-all ${surfaceClass}`}>
        {renderCoverBackdrop()}

        {/* Top Row: Stacked Tilted Covers + Track Info + Queue Pill */}
        <div className="p-3.5 flex items-center gap-3">
          {(() => {
            const nextCover1 =
              displayTracks.length > 1
                ? displayTracks[(trackIndex + 1) % displayTracks.length]?.coverUrl?.trim() || ""
                : "";
            const nextCover2 =
              displayTracks.length > 2
                ? displayTracks[(trackIndex + 2) % displayTracks.length]?.coverUrl?.trim() || ""
                : nextCover1;
            return (
              <div className="relative w-12 h-11 shrink-0">
                <div className="absolute inset-0 w-11 h-11 translate-x-2 -translate-y-0.5 rotate-12 rounded-xl overflow-hidden bg-white/10 border border-white/15">
                  {nextCover2 ? (
                    <img src={nextCover2} alt="" className="w-full h-full object-cover opacity-75" />
                  ) : null}
                </div>
                <div className="absolute inset-0 w-11 h-11 translate-x-1 -translate-y-0.5 rotate-6 rounded-xl overflow-hidden bg-white/15 border border-white/20">
                  {nextCover1 ? (
                    <img src={nextCover1} alt="" className="w-full h-full object-cover opacity-85" />
                  ) : null}
                </div>
                <div className="relative w-11 h-11 rounded-xl overflow-hidden bg-white/10 border border-white/20 flex items-center justify-center shadow">
                  {currentTrack?.coverUrl ? (
                    <img
                      src={currentTrack.coverUrl}
                      alt={displayTitle}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Disc3
                      className={`w-5 h-5 ${playing ? "animate-spin" : ""}`}
                      style={{ color: playerAccent }}
                    />
                  )}
                </div>
              </div>
            );
          })()}

          <div className="min-w-0 flex-1">
            {showPlaylistHeader && (
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-zinc-400">
                <span className="truncate">{shuffle ? "Shuffle" : activePlaylist?.name || "Playlist"}</span>
              </div>
            )}
            <div className="text-[13px] font-semibold text-white truncate">{displayTitle}</div>
            <div className="text-[11px] text-zinc-400 truncate">{displayArtist}</div>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {displayTracks.length > 0 && (
              <button
                type="button"
                onClick={() => setQueueOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[10px] font-mono text-zinc-200 transition cursor-pointer"
                title="Toggle queue"
              >
                <ListMusic className="w-3 h-3" />
                <span>
                  {String(trackIndex + 1).padStart(2, "0")}/{String(displayTracks.length).padStart(2, "0")}
                </span>
              </button>
            )}
            {!inline && (
              <button
                type="button"
                onClick={() => setCollapsed(true)}
                title="Minimize player"
                className="text-zinc-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Optional Expanded Queue */}
        {queueOpen && displayTracks.length > 0 && (
          <div className="px-3 pb-2.5 max-h-28 overflow-y-auto space-y-1 border-t border-white/[0.07] pt-2">
            {displayTracks.map((trk, i) => {
              const active = i === trackIndex;
              return (
                <button
                  key={trk.id}
                  type="button"
                  onClick={() => selectTrack(i, true)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] flex items-center justify-between gap-2 transition cursor-pointer ${
                    active
                      ? "bg-white/[0.12] text-white font-semibold"
                      : "text-zinc-400 hover:bg-white/[0.05] hover:text-zinc-200"
                  }`}
                >
                  <span className="truncate">
                    {String(i + 1).padStart(2, "0")}. {trk.title || "Untitled"}
                  </span>
                  {active && (
                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: playerAccent }} />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom Transport + Scrubber Bar */}
        <div className="px-3.5 py-2.5 border-t border-white/[0.07] bg-black/25 space-y-2">
          {showScrubber && (
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] text-zinc-400 w-7">
                {formatTime(clipElapsed)}
              </span>
              <div className="relative flex-1 h-4 flex items-center">
                <div className="pointer-events-none absolute inset-x-0 h-1 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${Math.round(progressRatio * 100)}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={clipDuration}
                  step={0.1}
                  value={clipElapsed}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    const target = Math.min(clipEnd, clipStart + val);
                    setCurrentTime(target);
                    if (audioRef.current) {
                      try {
                        audioRef.current.currentTime = target;
                      } catch {
                        // ignore
                      }
                    }
                  }}
                  aria-label="Playback progress"
                  className="relative z-10 w-full h-4 appearance-none bg-transparent cursor-pointer dl-scrubber"
                  style={{ "--dl-scrubber-color": barColor } as React.CSSProperties}
                />
              </div>
              <span className="font-mono text-[10px] text-zinc-400 w-7 text-right">
                {formatTime(clipDuration)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            {!hideVolumeButton ? (
              <IosVolumeControl
                compact
                volume={volume}
                muted={muted}
                accentColor={playerAccent}
                onToggleMute={() => setMuted((m) => !m)}
                onVolumeChange={(v) => {
                  setMuted(false);
                  setVolume(v);
                }}
              />
            ) : (
              <div className="w-6" />
            )}

            <div className="flex items-center gap-1.5">
              {showTrackNav && (
                <button
                  type="button"
                  onClick={handlePrev}
                  className="p-1.5 text-zinc-300 hover:text-white transition cursor-pointer"
                  title="Previous"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={togglePlay}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition cursor-pointer shadow"
                style={{ backgroundColor: playBtnBg, color: playBtnText }}
                title={playing ? "Pause" : "Play"}
              >
                {playing ? (
                  <Pause className="w-4 h-4 fill-current" />
                ) : (
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                )}
              </button>
              {showTrackNav && (
                <button
                  type="button"
                  onClick={handleNext}
                  className="p-1.5 text-zinc-300 hover:text-white transition cursor-pointer"
                  title="Next"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const next = !shuffle;
                  setShuffle(next);
                  try {
                    localStorage.setItem("dl_shuffle", next ? "1" : "0");
                  } catch {}
                }}
                className="p-1.5 rounded-lg transition cursor-pointer"
                style={{ color: shuffle ? playerAccent : "#71717a" }}
                title="Shuffle"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setRepeat((r) => (r === "all" ? "one" : r === "one" ? "off" : "all"))
                }
                className="p-1.5 rounded-lg transition cursor-pointer"
                style={{ color: repeat !== "off" ? playerAccent : "#71717a" }}
                title={`Repeat: ${repeat}`}
              >
                {repeat === "one" ? (
                  <Repeat1 className="w-3.5 h-3.5" />
                ) : (
                  <Repeat className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
