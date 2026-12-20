"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { parseMusicEmbedUrl } from "@/lib/music-embed";
import {
  buildSoundCloudIframeSrc,
  loadSoundCloudWidgetApi,
  SC_WIDGET_EVENTS,
  type SCWidgetInstance,
} from "@/lib/soundcloud-widget";

interface ClipTrack {
  id: string;
  title?: string;
  audioUrl?: string;
}

interface ClipEmbedTrack {
  id: string;
  url: string;
}

export interface MusicClipPatch {
  clipStartSec?: number;
  clipLengthSec?: number;
}

function formatClock(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return "0";
  return Number.isInteger(sec) ? String(sec) : sec.toFixed(1);
}

type DragMode = "move" | "left" | "right";

export function MusicClipEditor({
  sourceMode,
  tracks,
  embedTracks,
  clipStartSec,
  clipLengthSec,
  previewVolume,
  compact = false,
  onChange,
}: {
  sourceMode: "upload" | "embed";
  tracks: ClipTrack[];
  embedTracks: ClipEmbedTrack[];
  clipStartSec: number;
  clipLengthSec?: number;
  previewVolume?: number;
  compact?: boolean;
  onChange: (patch: MusicClipPatch) => void;
}) {
  const hasExplicitLength =
    typeof clipLengthSec === "number" && Number.isFinite(clipLengthSec) && clipLengthSec > 0;
  const requestedLength = hasExplicitLength ? Math.max(1, Math.min(3600, clipLengthSec)) : null;
  const requestedStart = Math.max(0, Number.isFinite(clipStartSec) ? clipStartSec : 0);

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  // Resolve a playable audio URL for the active source so the owner can hear the exact clip.
  const uploadAudioUrl = useMemo(() => {
    if (sourceMode !== "upload") return "";
    return tracks.find((t) => (t.audioUrl ?? "").trim().length > 0)?.audioUrl?.trim() ?? "";
  }, [sourceMode, tracks]);

  const primaryEmbed = useMemo(() => {
    if (sourceMode !== "embed") return null;
    for (const t of embedTracks) {
      const trimmed = (t.url ?? "").trim();
      const parsed = parseMusicEmbedUrl(trimmed);
      if (parsed?.provider === "spotify" || parsed?.provider === "soundcloud") {
        return { provider: parsed.provider, url: trimmed };
      }
    }
    return null;
  }, [sourceMode, embedTracks]);

  const spotifyEmbedUrl = primaryEmbed?.provider === "spotify" ? primaryEmbed.url : "";
  const soundcloudEmbedUrl = primaryEmbed?.provider === "soundcloud" ? primaryEmbed.url : "";

  const [spotifyPreview, setSpotifyPreview] = useState<{
    url: string;
    previewUrl: string | null;
  } | null>(null);
  const [resolving, setResolving] = useState(false);

  useEffect(() => {
    if (!spotifyEmbedUrl) {
      setSpotifyPreview(null);
      setResolving(false);
      return;
    }
    let cancelled = false;
    setResolving(true);
    fetch(`/api/public/spotify-preview?url=${encodeURIComponent(spotifyEmbedUrl)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { previewUrl?: string | null } | null) => {
        if (cancelled) return;
        setSpotifyPreview({
          url: spotifyEmbedUrl,
          previewUrl: typeof data?.previewUrl === "string" ? data.previewUrl : null,
        });
      })
      .catch(() => {
        if (!cancelled) setSpotifyPreview({ url: spotifyEmbedUrl, previewUrl: null });
      })
      .finally(() => {
        if (!cancelled) setResolving(false);
      });
    return () => {
      cancelled = true;
    };
  }, [spotifyEmbedUrl]);

  const spotifyPreviewUrl =
    spotifyPreview?.url === spotifyEmbedUrl ? spotifyPreview.previewUrl : null;
  const isSoundCloud = primaryEmbed?.provider === "soundcloud" && soundcloudEmbedUrl.length > 0;
  const audioUrl = sourceMode === "upload" ? uploadAudioUrl : (spotifyPreviewUrl ?? "");
  const canListen = Boolean(audioUrl) || isSoundCloud;

  const [audioDuration, setAudioDuration] = useState<number | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [previewElapsed, setPreviewElapsed] = useState(0);
  const [previewError, setPreviewError] = useState("");
  const [dragging, setDragging] = useState<DragMode | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scIframeRef = useRef<HTMLIFrameElement | null>(null);
  const scWidgetRef = useRef<SCWidgetInstance | null>(null);
  const scReadyRef = useRef(false);
  const playingRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const previewStartRef = useRef(0);
  const windowAtPlayRef = useRef<{ start: number } | null>(null);
  const clipLenRef = useRef(requestedLength ?? 180);
  const previewVolumeRef = useRef(0.8);
  previewVolumeRef.current = Math.max(
    0,
    Math.min(
      1,
      typeof previewVolume === "number" && Number.isFinite(previewVolume) ? previewVolume : 0.8
    )
  );
  const trackRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    mode: DragMode;
    startX: number;
    origStart: number;
    origLen: number;
    total: number;
  } | null>(null);

  const knownDuration = audioDuration && audioDuration > 0 ? audioDuration : 0;
  // The full-line timeline represents the whole audio when its length is known.
  const timelineDuration =
    knownDuration > 0 ? knownDuration : Math.max(180, requestedStart + (requestedLength ?? 180));
  const durationKnown = knownDuration > 0;
  const selStart = clamp(requestedStart, 0, Math.max(0, timelineDuration - 1));
  const maxAvailableLen = Math.max(1, timelineDuration - selStart);
  const selLen = requestedLength !== null ? clamp(requestedLength, 1, maxAvailableLen) : maxAvailableLen;
  const previewLength =
    knownDuration > 0
      ? Math.max(0.1, Math.min(selLen, Math.max(0.1, knownDuration - Math.min(selStart, knownDuration - 0.1))))
      : selLen;
  clipLenRef.current = previewLength;

  const stopPreview = () => {
    playingRef.current = false;
    pendingPlayRef.current = false;
    windowAtPlayRef.current = null;
    const audio = audioRef.current;
    if (audio) audio.pause();
    if (scWidgetRef.current && scReadyRef.current) {
      try {
        scWidgetRef.current.pause();
      } catch {
        // ignore
      }
    }
    setPreviewing(false);
  };

  // Seek to the clip start and play. Only touches refs and stable setters so it
  // can safely be used from audio element event handlers.
  const beginPlayback = useCallback((audio: HTMLAudioElement, rawStart: number) => {
    const duration =
      Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
    const start =
      duration > 0 ? clamp(rawStart, 0, Math.max(0, duration - 0.1)) : rawStart;
    previewStartRef.current = start;
    try {
      audio.currentTime = start;
    } catch {
      // Some streams reject seeking; playback then starts from the beginning.
    }
    audio.volume = previewVolumeRef.current;
    playingRef.current = true;
    setPreviewError("");
    audio
      .play()
      .then(() => {
        if (playingRef.current) setPreviewing(true);
      })
      .catch((err: unknown) => {
        if (!playingRef.current) return;
        playingRef.current = false;
        setPreviewing(false);
        if (!(err instanceof DOMException && err.name === "AbortError")) {
          setPreviewError("Couldn't play this preview in the browser.");
        }
      });
  }, []);

  // Apply live volume changes to the preview element (e.g. while it is playing).
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) audio.volume = previewVolumeRef.current;
    if (scWidgetRef.current && scReadyRef.current) {
      try {
        scWidgetRef.current.setVolume(Math.round(previewVolumeRef.current * 100));
      } catch {
        // ignore
      }
    }
  }, [previewVolume]);

  // Bind official SoundCloud Widget API for clip preview when source is SoundCloud
  useEffect(() => {
    if (!isSoundCloud || !soundcloudEmbedUrl) {
      scWidgetRef.current = null;
      scReadyRef.current = false;
      return;
    }
    let cancelled = false;
    stopPreview();
    setPreviewElapsed(0);
    setPreviewError("");
    setAudioDuration(null);
    scReadyRef.current = false;
    scWidgetRef.current = null;

    loadSoundCloudWidgetApi().then((Widget) => {
      if (cancelled || !Widget || !scIframeRef.current) return;
      const widget = Widget(scIframeRef.current);
      scWidgetRef.current = widget;

      widget.bind(Widget.Events.READY, () => {
        if (cancelled) return;
        scReadyRef.current = true;
        widget.setVolume(Math.round(previewVolumeRef.current * 100));
        widget.getDuration((ms) => {
          if (cancelled) return;
          const dur = Number.isFinite(ms) && ms > 0 ? ms / 1000 : 0;
          if (dur > 0) setAudioDuration(dur);
          if (pendingPlayRef.current) {
            pendingPlayRef.current = false;
            const start = dur > 0 ? clamp(previewStartRef.current, 0, Math.max(0, dur - 0.1)) : previewStartRef.current;
            previewStartRef.current = start;
            playingRef.current = true;
            widget.seekTo(Math.round(start * 1000));
            widget.play();
            setPreviewing(true);
          }
        });
      });

      widget.bind(Widget.Events.PLAY_PROGRESS, (ev) => {
        if (cancelled || !playingRef.current || !ev || typeof ev.currentPosition !== "number") return;
        const elapsed = ev.currentPosition / 1000 - previewStartRef.current;
        setPreviewElapsed(Math.max(0, Math.min(clipLenRef.current, elapsed)));
        if (elapsed >= clipLenRef.current - 0.05) {
          widget.pause();
          playingRef.current = false;
          setPreviewElapsed(clipLenRef.current);
          setPreviewing(false);
        }
      });

      widget.bind(Widget.Events.PAUSE, () => {
        if (cancelled) return;
        if (playingRef.current) playingRef.current = false;
        if (!pendingPlayRef.current) setPreviewing(false);
      });

      widget.bind(Widget.Events.FINISH, () => {
        if (cancelled) return;
        playingRef.current = false;
        setPreviewing(false);
      });
    });

    return () => {
      cancelled = true;
      const w = scWidgetRef.current;
      if (w) {
        try {
          w.pause();
          w.unbind(SC_WIDGET_EVENTS.READY);
          w.unbind(SC_WIDGET_EVENTS.PLAY_PROGRESS);
          w.unbind(SC_WIDGET_EVENTS.PAUSE);
          w.unbind(SC_WIDGET_EVENTS.FINISH);
        } catch {
          // ignore
        }
      }
      scWidgetRef.current = null;
      scReadyRef.current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isSoundCloud, soundcloudEmbedUrl]);

  // Build a dedicated audio element for metadata + clip preview listening.
  useEffect(() => {
    stopPreview();
    setPreviewElapsed(0);
    setPreviewError("");
    setAudioDuration(null);
    if (!audioUrl) {
      audioRef.current = null;
      return;
    }
    // Plain <audio> playback: no crossOrigin, otherwise same-origin uploads and
    // Spotify preview URLs served without CORS headers fail to load.
    const audio = new Audio();
    audio.preload = "auto";
    audioRef.current = audio;

    const onMeta = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setAudioDuration(audio.duration);
      }
      // A play request made before metadata arrived starts now.
      if (pendingPlayRef.current) {
        pendingPlayRef.current = false;
        beginPlayback(audio, previewStartRef.current);
      }
    };
    const onCanPlay = () => {
      if (pendingPlayRef.current) {
        pendingPlayRef.current = false;
        beginPlayback(audio, previewStartRef.current);
      }
    };
    const onTime = () => {
      if (!playingRef.current) return;
      const elapsed = audio.currentTime - previewStartRef.current;
      setPreviewElapsed(Math.max(0, Math.min(clipLenRef.current, elapsed)));
      if (elapsed >= clipLenRef.current - 0.05) {
        audio.pause();
        playingRef.current = false;
        setPreviewElapsed(clipLenRef.current);
        setPreviewing(false);
      }
    };
    const onPlaying = () => {
      if (playingRef.current) setPreviewing(true);
    };
    const onPause = () => {
      if (playingRef.current) playingRef.current = false;
      if (!pendingPlayRef.current) setPreviewing(false);
    };
    const onEnded = () => {
      playingRef.current = false;
      setPreviewing(false);
    };
    const onError = () => {
      pendingPlayRef.current = false;
      playingRef.current = false;
      setPreviewing(false);
      setPreviewError("Couldn't load this audio preview in the browser.");
    };

    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("canplay", onCanPlay);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    audio.src = audioUrl;
    audio.load();

    return () => {
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("canplay", onCanPlay);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);
      playingRef.current = false;
      pendingPlayRef.current = false;
      windowAtPlayRef.current = null;
      audio.pause();
      audio.removeAttribute("src");
      audio.load();
      audioRef.current = null;
    };
  }, [audioUrl, beginPlayback]);

  // Changing the clip start (e.g. external update) stops the active preview.
  // Length changes that merely follow metadata resolution keep the preview.
  useEffect(() => {
    const active = windowAtPlayRef.current;
    if (active && Math.abs(active.start - selStart) < 0.001) return;
    stopPreview();
    setPreviewElapsed(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selStart, previewLength, audioUrl]);

  // Pointer drag for moving / resizing the clip window along the full-song line.
  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const width = trackRef.current?.getBoundingClientRect().width ?? 0;
      if (width <= 0) return;
      const deltaSec = ((e.clientX - d.startX) / width) * d.total;
      const origEnd = d.origStart + d.origLen;
      if (d.mode === "move") {
        const nextStart = clamp(d.origStart + deltaSec, 0, Math.max(0, d.total - d.origLen));
        onChangeRef.current({
          clipStartSec: roundTenth(nextStart),
          clipLengthSec: roundTenth(d.origLen),
        });
      } else if (d.mode === "right") {
        const nextLen = clamp(
          d.origLen + deltaSec,
          1,
          Math.max(1, d.total - d.origStart)
        );
        onChangeRef.current({
          clipStartSec: roundTenth(d.origStart),
          clipLengthSec: roundTenth(nextLen),
        });
      } else {
        const nextStart = clamp(
          d.origStart + deltaSec,
          0,
          Math.max(0, origEnd - 1)
        );
        const nextLen = Math.max(1, origEnd - nextStart);
        onChangeRef.current({
          clipStartSec: roundTenth(nextStart),
          clipLengthSec: roundTenth(nextLen),
        });
      }
    };
    const onUp = () => {
      dragRef.current = null;
      setDragging(null);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragging]);

  const startDrag = (e: React.PointerEvent, mode: DragMode) => {
    e.preventDefault();
    e.stopPropagation();
    stopPreview();
    dragRef.current = {
      mode,
      startX: e.clientX,
      origStart: selStart,
      origLen: selLen,
      total: timelineDuration,
    };
    setDragging(mode);
  };

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const clickSec = clamp(((e.clientX - rect.left) / rect.width) * timelineDuration, 0, timelineDuration);
    const nextStart = clamp(clickSec - selLen / 2, 0, Math.max(0, timelineDuration - selLen));
    stopPreview();
    onChangeRef.current({ clipStartSec: roundTenth(nextStart) });
    dragRef.current = {
      mode: "move",
      startX: e.clientX,
      origStart: nextStart,
      origLen: selLen,
      total: timelineDuration,
    };
    setDragging("move");
  };

  const togglePreview = () => {
    if (isSoundCloud) {
      if (previewing || pendingPlayRef.current) {
        stopPreview();
        return;
      }
      const start = knownDuration > 0 ? clamp(selStart, 0, Math.max(0, knownDuration - 0.1)) : selStart;
      previewStartRef.current = start;
      windowAtPlayRef.current = { start: selStart };
      setPreviewElapsed(0);
      setPreviewError("");
      if (scWidgetRef.current && scReadyRef.current) {
        scWidgetRef.current.setVolume(Math.round(previewVolumeRef.current * 100));
        playingRef.current = true;
        scWidgetRef.current.seekTo(Math.round(start * 1000));
        scWidgetRef.current.play();
        setPreviewing(true);
      } else {
        pendingPlayRef.current = true;
        setPreviewing(true);
      }
      return;
    }
    const audio = audioRef.current;
    if (!audio || !audioUrl) return;
    if (previewing || pendingPlayRef.current) {
      stopPreview();
      return;
    }
    const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : knownDuration;
    const start = d > 0 ? clamp(selStart, 0, Math.max(0, d - 0.1)) : selStart;
    previewStartRef.current = start;
    windowAtPlayRef.current = { start: selStart };
    setPreviewElapsed(0);
    setPreviewError("");
    if (audio.readyState < 1) {
      // Metadata is not ready yet: remember the request and start it as soon as
      // loadedmetadata / canplay fires.
      pendingPlayRef.current = true;
      setPreviewing(true);
      audio.preload = "auto";
      audio.load();
      return;
    }
    pendingPlayRef.current = false;
    beginPlayback(audio, start);
  };

  const isTracklessEmbed = sourceMode === "embed" && !canListen && !resolving;
  const hasAudioSource =
    sourceMode === "upload" ? uploadAudioUrl.length > 0 : Boolean(spotifyEmbedUrl || soundcloudEmbedUrl);
  const playheadSec = previewing || previewElapsed > 0 ? previewStartRef.current + previewElapsed : 0;
  const leftPct = timelineDuration > 0 ? (selStart / timelineDuration) * 100 : 0;
  const widthPct = timelineDuration > 0 ? (selLen / timelineDuration) * 100 : 0;
  const playheadPct = timelineDuration > 0 ? clamp((playheadSec / timelineDuration) * 100, 0, 100) : 0;

  const WAVE_HEIGHTS = [
    26, 42, 34, 62, 48, 78, 56, 88, 64, 44, 72, 52, 92, 38, 66, 84,
    50, 74, 36, 58, 44, 68, 32, 54, 76, 46, 86, 60, 48, 70, 34, 62,
    80, 52, 90, 42, 66, 54, 74, 38, 60, 46, 72, 50, 64, 36, 48, 30,
  ];

  return (
    <div className={compact ? "space-y-2" : "space-y-3.5"}>
      {isSoundCloud && soundcloudEmbedUrl && (
        <iframe
          key={soundcloudEmbedUrl}
          ref={scIframeRef}
          src={buildSoundCloudIframeSrc(soundcloudEmbedUrl)}
          width={166}
          height={166}
          allow="autoplay; encrypted-media"
          className="fixed -left-[9999px] top-0 w-[166px] h-[166px] opacity-0 pointer-events-none border-0"
          aria-hidden="true"
          tabIndex={-1}
          title="SoundCloud clip preview"
        />
      )}

      <div className="min-w-0">
        <div className={compact ? "text-xs font-medium text-white" : "text-sm font-medium text-white"}>
          Song clip
        </div>
        <p className={compact ? "text-[11px] text-zinc-500 mt-0.5" : "text-[13px] text-zinc-400 mt-0.5"}>
          Drag the handles to trim the track, or leave it full length.
        </p>
      </div>

      {/* Waveform clip selector */}
      <div
        className={`dl-studio-subcard flex items-center ${
          compact ? "rounded-xl px-3 py-2.5 gap-3" : "rounded-2xl px-4 py-4 gap-4"
        }`}
      >
        <button
          type="button"
          disabled={!canListen || resolving}
          onClick={togglePreview}
          title={
            canListen
              ? previewing
                ? "Stop preview"
                : `Listen to ${formatSeconds(selLen)}s clip`
              : "No audio preview available"
          }
          aria-label={previewing ? "Stop clip preview" : "Listen to clip preview"}
          className={`${
            compact ? "w-8 h-8" : "w-10 h-10"
          } rounded-full bg-white hover:bg-zinc-200 text-black flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed shrink-0`}
        >
          {previewing ? (
            <Pause className={compact ? "w-3.5 h-3.5 fill-current" : "w-4 h-4 fill-current"} />
          ) : (
            <Play className={compact ? "w-3.5 h-3.5 fill-current ml-0.5" : "w-4 h-4 fill-current ml-0.5"} />
          )}
        </button>

        <div
          ref={trackRef}
          onPointerDown={handleTrackPointerDown}
          className={`relative flex-1 ${
            compact ? "h-10" : "h-14"
          } select-none touch-none flex items-center ${
            dragging ? "cursor-grabbing" : "cursor-pointer"
          }`}
        >
          {/* Organic waveform bars across the full track */}
          <div
            className={`pointer-events-none absolute inset-x-0 ${
              compact ? "inset-y-1.5 gap-[2px]" : "inset-y-2 gap-[3px]"
            } flex items-center`}
          >
            {WAVE_HEIGHTS.map((h, i) => {
              const barPct = ((i + 0.5) / WAVE_HEIGHTS.length) * 100;
              const inWindow = barPct >= leftPct && barPct <= leftPct + widthPct;
              const played =
                (previewing || previewElapsed > 0) &&
                inWindow &&
                barPct <= playheadPct;
              return (
                <span
                  key={i}
                  className={`flex-1 rounded-full transition-colors duration-150 ${
                    played
                      ? "bg-white"
                      : inWindow
                        ? "bg-white/55"
                        : "bg-white/[0.12]"
                  }`}
                  style={{ height: `${h}%` }}
                />
              );
            })}
          </div>

          {/* Draggable / resizable clip window */}
          <div
            role="slider"
            aria-label="Clip start"
            aria-valuemin={0}
            aria-valuemax={Math.round(Math.max(0, timelineDuration - selLen))}
            aria-valuenow={Math.round(selStart)}
            onPointerDown={(e) => startDrag(e, "move")}
            className={`absolute inset-y-0.5 rounded-lg border transition-colors ${
              dragging === "move"
                ? "border-white/90 bg-white/[0.1] cursor-grabbing"
                : "border-white/45 bg-white/[0.06] hover:border-white/70 cursor-grab"
            }`}
            style={{ left: `${leftPct}%`, width: `${widthPct}%`, minWidth: 18 }}
          >
            {/* Left resize handle */}
            <div
              role="slider"
              aria-label="Clip length"
              aria-valuemin={1}
              aria-valuemax={Math.round(timelineDuration)}
              aria-valuenow={Math.round(selLen * 10) / 10}
              onPointerDown={(e) => startDrag(e, "left")}
              className="absolute -left-2 top-0 h-full w-4 flex items-center justify-center cursor-ew-resize group"
              title="Drag to adjust start"
            >
              <span
                className={`block w-[3px] ${
                  compact ? "h-3 group-hover:h-4" : "h-4 group-hover:h-5"
                } rounded-full bg-white shadow transition-all`}
              />
            </div>
            {/* Right resize handle */}
            <div
              onPointerDown={(e) => startDrag(e, "right")}
              className="absolute -right-2 top-0 h-full w-4 flex items-center justify-center cursor-ew-resize group"
              title="Drag to adjust length"
            >
              <span
                className={`block w-[3px] ${
                  compact ? "h-3 group-hover:h-4" : "h-4 group-hover:h-5"
                } rounded-full bg-white shadow transition-all`}
              />
            </div>
          </div>

          {/* Live playhead beam */}
          {(previewing || previewElapsed > 0) && (
            <div
              className="pointer-events-none absolute inset-y-1 w-[2px] rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
              style={{ left: `${playheadPct}%` }}
            />
          )}
        </div>

        <span
          className={`font-mono ${
            compact ? "text-[11px] w-9" : "text-xs w-11"
          } text-zinc-400 tabular-nums shrink-0 text-right`}
        >
          {durationKnown ? formatClock(knownDuration) : formatClock(timelineDuration)}
        </span>
      </div>

      {(resolving || previewError || (isTracklessEmbed && hasAudioSource)) && (
        <p className="text-xs text-zinc-400">
          {resolving
            ? "Loading audio preview…"
            : previewError
              ? previewError
              : "Preview playback works with uploaded audio, Spotify, and SoundCloud."}
        </p>
      )}
    </div>
  );
}
