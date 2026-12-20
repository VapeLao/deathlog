"use client";

import React, { useEffect, useState } from "react";
import { Check, Eye, ListMusic, Lock, MousePointer2, Music, Play, Repeat, Shuffle, SkipBack, SkipForward, Volume2 } from "lucide-react";
import type { ProfileConfig } from "@/lib/types";
import { MouseEffectsLayer } from "@/components/profile/MouseEffectsLayer";
import { ProfileExperience } from "@/components/profile/ProfileExperience";
import { PremiumLockOverlay } from "@/components/studio/PremiumLockOverlay";

const LAYOUT_META: Record<
  ProfileConfig["appearance"]["layout"],
  { label: string; tag: string }
> = {
  "wide-split": { label: "Split", tag: "2 columns" },
  centered: { label: "Centered", tag: "Stacked" },
  "classic-glass": { label: "Modern", tag: "Glass card" },
  minimal: { label: "Classic", tag: "No card" },
  compact: { label: "Compact", tag: "Pill" },
  mosaic: { label: "Mosaic", tag: "Grid" },
  "lyrics-card": { label: "Lyrics Card", tag: "Player" },
};

type AlignValue = "left" | "center" | "right";

export function LayoutWireframe({
  layoutId,
  active,
  align = "auto",
  bioAlign = "auto",
  shape = "circle",
}: {
  layoutId: ProfileConfig["appearance"]["layout"];
  active: boolean;
  align?: AlignValue | "auto";
  bioAlign?: AlignValue | "auto";
  shape?: "circle" | "rounded" | "square";
}) {
  const meta = LAYOUT_META[layoutId] ?? LAYOUT_META["classic-glass"];
  const eff: AlignValue = align !== "auto" ? align : layoutId === "centered" ? "center" : "left";
  const bioEff: AlignValue = bioAlign !== "auto" ? bioAlign : eff;

  const itemsOf = (a: AlignValue) =>
    a === "center" ? "items-center" : a === "right" ? "items-end" : "items-start";
  const justifyOf = (a: AlignValue) =>
    a === "center" ? "justify-center" : a === "right" ? "justify-end" : "justify-start";
  const headerOf = (a: AlignValue) =>
    a === "center" ? "flex-col items-center" : a === "right" ? "flex-row-reverse items-center" : "items-center";

  const avatarR =
    shape === "square" ? "rounded-[3px]" : shape === "rounded" ? "rounded-md" : "rounded-full";
  const avatarTone = active
    ? "bg-gradient-to-br from-white via-zinc-200 to-zinc-400 ring-white/30"
    : "bg-gradient-to-br from-zinc-300/55 to-zinc-600/45 ring-white/15";
  const bright = active ? "bg-white/85" : "bg-white/40";
  const mid = active ? "bg-white/30" : "bg-white/[0.16]";
  const dim = active ? "bg-white/15" : "bg-white/[0.08]";
  const cardTone = active
    ? "border-white/[0.16] bg-white/[0.055]"
    : "border-white/[0.10] bg-white/[0.035]";

  const Avatar = ({ size = 20 }: { size?: number }) => (
    <div
      className={`${avatarR} ${avatarTone} shrink-0 ring-1`}
      style={{ width: size, height: size }}
    />
  );
  const NameBar = ({ a, w = "w-11" }: { a: AlignValue; w?: string }) => (
    <div className={`flex items-center gap-1 ${justifyOf(a)}`}>
      <span className={`${w} h-1.5 rounded-full ${bright}`} />
      <span className={`w-1.5 h-1.5 rounded-full ${mid}`} />
    </div>
  );
  const Badges = ({ a }: { a: AlignValue }) => (
    <div className={`flex items-center gap-[3px] ${justifyOf(a)}`}>
      {[0, 1, 2].map((i) => (
        <span key={i} className={`w-2 h-2 rounded-[2.5px] ${mid}`} />
      ))}
    </div>
  );
  const Bio = ({ a }: { a: AlignValue }) => (
    <div className={`flex flex-col gap-[2px] w-full ${itemsOf(a)}`}>
      <span className={`h-[3px] w-[78%] rounded-full ${mid}`} />
      <span className={`h-[3px] w-[52%] rounded-full ${mid}`} />
    </div>
  );
  const Socials = ({ a }: { a: AlignValue }) => (
    <div className={`flex items-center gap-1 w-full ${justifyOf(a)}`}>
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`w-2.5 h-2.5 rounded-[3.5px] ${dim}`} />
      ))}
    </div>
  );
  const Counter = () => (
    <span className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.08] bg-white/[0.04] px-1 py-[2px] shrink-0">
      <span className={`w-1 h-1 rounded-full ${mid}`} />
      <span className={`w-1.5 h-[2px] rounded-full ${mid}`} />
    </span>
  );
  const Header = ({
    a,
    avatar = 20,
    badges = true,
    nameWidth,
  }: {
    a: AlignValue;
    avatar?: number;
    badges?: boolean;
    nameWidth?: string;
  }) => (
    <div className={`flex gap-1 w-full ${headerOf(a)}`}>
      <Avatar size={avatar} />
      <div
        className={`min-w-0 flex flex-col gap-1 ${
          a === "center" ? "items-center" : `flex-1 ${itemsOf(a)}`
        }`}
      >
        <NameBar a={a} w={nameWidth} />
        {badges && <Badges a={a} />}
      </div>
    </div>
  );

  return (
    <div
      className={`relative h-[150px] rounded-xl bg-[#070709] border ${
        active ? "border-white/30" : "border-white/[0.07]"
      } overflow-hidden flex flex-col select-none transition-colors`}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: active
            ? "radial-gradient(circle at 50% 15%, rgba(255,255,255,0.10), transparent 65%)"
            : "radial-gradient(circle at 50% 15%, rgba(255,255,255,0.04), transparent 65%)",
        }}
      />

      <div className="relative z-10 flex-1 min-h-0 min-w-0 flex items-center justify-center p-2">
        {layoutId === "classic-glass" && (
          <div className={`w-full max-w-[170px] min-w-0 rounded-xl border ${cardTone} p-2 flex flex-col gap-1`}>
            <Header a={eff} />
            <Bio a={bioEff} />
            <div className="h-px w-full bg-white/[0.07]" />
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 min-w-0">
                <Socials a={eff} />
              </div>
              <Counter />
            </div>
          </div>
        )}

        {layoutId === "centered" && (
          <div className={`w-full max-w-[150px] min-w-0 rounded-xl border ${cardTone} p-2 flex flex-col gap-1`}>
            <Header a={eff} avatar={eff === "center" ? 24 : 20} />
            <Bio a={bioEff} />
            <div className="h-px w-full bg-white/[0.07]" />
            <div className="flex items-center gap-2 w-full">
              <div className="flex-1 min-w-0">
                <Socials a={eff} />
              </div>
              <Counter />
            </div>
          </div>
        )}

        {layoutId === "minimal" && (
          <div className="w-full max-w-[170px] min-w-0 flex flex-col gap-1 px-1">
            <Header a={eff} />
            <Bio a={bioEff} />
            <Socials a={eff} />
            <div className="h-px w-full bg-white/[0.08]" />
          </div>
        )}

        {layoutId === "compact" && (
          <div
            className={`w-full max-w-[168px] min-w-0 rounded-full border ${cardTone} px-3 py-2 flex items-center gap-2.5 ${
              eff === "right" ? "flex-row-reverse" : ""
            }`}
          >
            <Avatar size={24} />
            <div className={`min-w-0 flex-1 flex flex-col gap-1 ${itemsOf(eff)}`}>
              <NameBar a={eff} />
              <Socials a={eff} />
            </div>
          </div>
        )}

        {layoutId === "mosaic" && (
          <div className={`w-full max-w-[180px] min-w-0 rounded-xl border ${cardTone} p-2 flex flex-col gap-1`}>
            <Header a={eff} avatar={18} />
            <div className="h-px w-full bg-white/[0.07]" />
            <div className="grid grid-cols-12 gap-2 w-full items-start">
              <div className={`col-span-5 min-w-0 flex flex-col gap-1 ${itemsOf(bioEff)}`}>
                <Bio a={bioEff} />
              </div>
              <div className={`col-span-7 min-w-0 flex flex-col gap-1 ${itemsOf(eff)}`}>
                <span className={`w-full h-2.5 rounded-[4px] ${active ? "bg-white/30" : "bg-white/[0.12]"}`} />
                <Socials a={eff} />
                <div className={`flex w-full ${justifyOf(eff)}`}>
                  <Counter />
                </div>
              </div>
            </div>
          </div>
        )}

        {layoutId === "wide-split" && (
          <div className={`w-full max-w-[190px] min-w-0 rounded-xl border ${cardTone} p-2 grid grid-cols-12 gap-2`}>
            <div className={`col-span-5 min-w-0 flex flex-col gap-1 border-r border-white/[0.08] pr-1.5 ${itemsOf(eff)}`}>
              <Avatar size={20} />
              <span className={`w-9 max-w-full h-1.5 rounded-full ${bright}`} />
              <Counter />
            </div>
            <div className={`col-span-7 min-w-0 flex flex-col gap-1 justify-center ${itemsOf(eff)}`}>
              <Badges a={eff} />
              <Bio a={bioEff} />
              <div className="h-px w-full bg-white/[0.07]" />
              <Socials a={eff} />
            </div>
          </div>
        )}

        {layoutId === "lyrics-card" && (
          <div className={`relative w-full max-w-[170px] min-w-0 rounded-xl border ${cardTone} overflow-hidden flex flex-col`}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-gradient-to-b from-white/[0.16] to-transparent" />
            <div className="relative flex flex-col gap-1 p-2 pt-4">
              <div className={`flex items-center gap-1.5 ${eff === "center" ? "flex-col" : eff === "right" ? "flex-row-reverse" : ""}`}>
                <Avatar size={20} />
                <div className={`min-w-0 flex-1 flex flex-col gap-1 ${itemsOf(eff)}`}>
                  <NameBar a={eff} />
                  <Badges a={eff} />
                </div>
              </div>
              <div className="flex items-center gap-1">
                {[0, 1, 2].map((i) => (
                  <span key={i} className={`w-2.5 h-2.5 rounded-[4px] ${dim}`} />
                ))}
              </div>
              <div className={`min-h-[22px] rounded-md bg-black/30 px-1.5 py-1 flex flex-col gap-[3px] ${itemsOf(eff)}`}>
                <span className={`h-[3px] w-[72%] rounded-full ${active ? "bg-white/70" : "bg-white/25"}`} />
                <span className={`h-[2px] w-[48%] rounded-full ${mid}`} />
              </div>
              <div className="flex items-center justify-between gap-1 rounded-md border border-white/[0.06] bg-black/25 px-1.5 py-1">
                <span className={`w-3 h-3 rounded-[3px] ${dim}`} />
                <span className={`h-[3px] flex-1 rounded-full ${mid}`} />
                <span className={`w-2 h-2 rounded-full ${bright}`} />
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="relative z-10 flex items-center justify-between gap-1.5 px-2.5 py-1 border-t border-white/[0.05] min-w-0">
        <span className={`min-w-0 truncate whitespace-nowrap text-[10.5px] font-medium ${active ? "text-white" : "text-zinc-400"}`}>
          {meta.label}
        </span>
        <span className="shrink-0 whitespace-nowrap font-mono text-[9.5px] text-zinc-600">{meta.tag}</span>
      </div>
    </div>
  );
}

const MUSIC_PLAYER_STYLES: {
  id: ProfileConfig["music"]["playerStyle"];
  label: string;
  premium?: boolean;
}[] = [
  { id: "invisible", label: "Background Audio" },
  { id: "volume-only", label: "Volume Only" },
  { id: "controls-only", label: "Controls Only" },
  { id: "mini", label: "Compact Player" },
  { id: "vinyl", label: "Vinyl Player", premium: true },
  { id: "lyrics", label: "Lyrics Player", premium: true },
  { id: "dock", label: "Playlist Player" },
  { id: "waveform", label: "Waveform Player", premium: true },
  { id: "marquee", label: "Marquee Player", premium: true },
];

function getPlayButtonText(hex: string): string {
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

export function MusicPlayerStyleGrid({
  value,
  onChange,
  hasPremium = true,
  previewTrack,
  previewTracks,
  previewCovers,
  spotifyBlocksLyrics = false,
  playButtonColor,
  progressBarColor,
  accentColor,
  hasPlaylist = true,
  showTrackNav = false,
  compact = false,
  lockedByLyricsCard = false,
}: {
  value: ProfileConfig["music"]["playerStyle"];
  onChange: (next: ProfileConfig["music"]["playerStyle"]) => void;
  hasPremium?: boolean;
  previewTrack?: { title?: string; artist?: string; coverUrl?: string };
  previewTracks?: Array<{ title?: string; artist?: string; isSpotify?: boolean }>;
  previewCovers?: string[];
  spotifyBlocksLyrics?: boolean;
  playButtonColor?: string;
  progressBarColor?: string;
  accentColor?: string;
  hasPlaylist?: boolean;
  showTrackNav?: boolean;
  compact?: boolean;
  lockedByLyricsCard?: boolean;
}) {
  const playBg =
    playButtonColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(playButtonColor.trim())
      ? playButtonColor.trim()
      : "#FFFFFF";
  const playFg = getPlayButtonText(playBg);
  const barBg =
    progressBarColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(progressBarColor.trim())
      ? progressBarColor.trim()
      : "#FFFFFF";
  const vinylLabelBg =
    accentColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(accentColor.trim())
      ? accentColor.trim()
      : "#FFFFFF";
  const sampleTitle = previewTrack?.title?.trim() || "Night Rotation";
  const sampleArtist = previewTrack?.artist?.trim() || "deathlog.lol";
  const sampleCover = previewTrack?.coverUrl?.trim() || "";

  // Lyrics Player is only allowed for non-Spotify tracks (uploaded audio or SoundCloud)
  // that actually have lyrics. Spotify 30s previews are disallowed.
  const lyricCandidatesKey = spotifyBlocksLyrics
    ? ""
    : (
        previewTracks && previewTracks.length > 0
          ? previewTracks.filter((tr) => !tr.isSpotify)
          : previewTrack
            ? [previewTrack]
            : []
      )
        .slice(0, 5)
        .map((tr) => `${(tr.title || "").trim()}|${(tr.artist || "").trim()}`)
        .filter((entry) => !entry.startsWith("|"))
        .join("\n");

  const [lyricsAvailable, setLyricsAvailable] = useState<boolean | null>(null);
  useEffect(() => {
    if (!lyricCandidatesKey || lockedByLyricsCard) {
      setLyricsAvailable(false);
      return;
    }
    let cancelled = false;
    setLyricsAvailable(null);
    const candidates = lyricCandidatesKey.split("\n").map((line) => {
      const [title, artist] = line.split("|");
      return { title, artist: artist || "" };
    });

    (async () => {
      for (const cand of candidates) {
        if (cancelled) return;
        const params = new URLSearchParams({ title: cand.title });
        if (cand.artist) params.set("artist", cand.artist);
        try {
          const r = await fetch(`/api/public/lyrics?${params.toString()}`);
          const data = (r.ok ? await r.json() : null) as {
            ok?: boolean;
            found?: boolean;
            syncedLyrics?: string | null;
            plainLyrics?: string | null;
          } | null;
          if (cancelled) return;
          const hasLyrics = Boolean(
            data &&
              data.ok &&
              data.found &&
              ((typeof data.syncedLyrics === "string" && data.syncedLyrics.trim().length > 0) ||
                (typeof data.plainLyrics === "string" && data.plainLyrics.trim().length > 0))
          );
          if (hasLyrics) {
            setLyricsAvailable(true);
            return;
          }
        } catch {
          // try next candidate
        }
      }
      if (!cancelled) setLyricsAvailable(false);
    })();

    return () => {
      cancelled = true;
    };
  }, [lyricCandidatesKey, lockedByLyricsCard]);

  const renderThumb = (cls: string) =>
    sampleCover ? (
      <img src={sampleCover} alt={sampleTitle} className={`${cls} object-cover border border-white/20 shrink-0`} />
    ) : (
      <div className={`${cls} bg-gradient-to-br from-white/40 to-white/10 border border-white/15 shrink-0`} />
    );
  return (
    <div
      className={
        compact
          ? "grid grid-cols-2 sm:grid-cols-3 gap-2.5"
          : "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      }
    >
      {MUSIC_PLAYER_STYLES.map((style) => {
        const active = !lockedByLyricsCard && value === style.id;
        const spotifyLyricsLocked = !lockedByLyricsCard && style.id === "lyrics" && spotifyBlocksLyrics;
        const lyricsLocked = !lockedByLyricsCard && style.id === "lyrics" && (spotifyLyricsLocked || lyricsAvailable === false);
        const playlistLocked = !lockedByLyricsCard && style.id === "dock" && !hasPlaylist;
        const premiumLocked = !lockedByLyricsCard && Boolean(style.premium && !hasPremium);
        const locked = lockedByLyricsCard || premiumLocked || lyricsLocked || playlistLocked;
        const card = (
          <button
            type="button"
            disabled={locked}
            data-selected={active ? "true" : undefined}
            data-locked={locked ? "true" : undefined}
            aria-pressed={active}
            title={
              lockedByLyricsCard
                ? "Locked while Lyrics Card is active in /custom"
                : premiumLocked
                  ? "Premium player style"
                  : playlistLocked
                    ? "Playlist Player needs a playlist with at least 2 tracks — add tracks in /music first"
                    : spotifyLyricsLocked
                      ? "Lyrics Player is not available for Spotify links — upload audio or use SoundCloud"
                      : lyricsLocked
                        ? "No lyrics available for this track"
                        : undefined
            }
            onClick={() => !locked && onChange(style.id)}
            className={`dl-style-tile group relative w-full h-full text-left transition flex flex-col overflow-hidden ${
              compact ? "rounded-xl p-3" : "rounded-2xl p-4"
            } ${
              locked && !premiumLocked
                ? "dl-studio-subcard opacity-55 cursor-not-allowed"
                : active
                  ? "dl-studio-subcard !border-white/60 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] cursor-pointer"
                  : "dl-studio-subcard hover:border-white/30 hover:bg-white/[0.04] cursor-pointer"
            }`}
          >
            <div className={`flex items-center justify-between gap-1.5 ${compact ? "mb-2 min-h-[16px]" : "mb-3 min-h-[20px]"}`}>
              <span
                className={`${compact ? "text-xs" : "text-sm"} font-medium truncate ${
                  active ? "text-white" : lockedByLyricsCard ? "text-zinc-400" : "text-zinc-200"
                }`}
              >
                {style.label}
                {!lockedByLyricsCard && !premiumLocked && spotifyLyricsLocked && (
                  <span className="ml-1.5 text-[10.5px] font-normal text-zinc-500">No Spotify</span>
                )}
                {!lockedByLyricsCard && !premiumLocked && !spotifyLyricsLocked && lyricsLocked && (
                  <span className="ml-1.5 text-[10.5px] font-normal text-zinc-500">No lyrics</span>
                )}
                {!lockedByLyricsCard && !premiumLocked && playlistLocked && (
                  <span className="ml-1.5 text-[10.5px] font-normal text-zinc-500">No playlist</span>
                )}
              </span>
              {!premiumLocked && locked ? (
                <Lock className={`${compact ? "w-3.5 h-3.5" : "w-4 h-4"} text-zinc-500 shrink-0`} />
              ) : active ? (
                <span className={`${compact ? "w-3.5 h-3.5" : "w-4 h-4"} rounded-full bg-white text-black flex items-center justify-center shrink-0`}>
                  <Check className="w-2.5 h-2.5 stroke-[3]" />
                </span>
              ) : null}
            </div>

            <div className={`${compact ? "h-24 px-1" : "h-36 px-2"} w-full flex items-center justify-center overflow-hidden`}>
              <div className={`w-full max-w-[244px] flex items-center justify-center ${compact ? "scale-[0.86] origin-center" : ""}`}>
              {/* 1. Background Audio — centered pulsing audio-wave equalizer */}
              {style.id === "invisible" && (
                <div className="flex items-center justify-center gap-[3px] h-9">
                  {[34, 62, 82, 28, 42, 68, 52, 26, 22, 76, 94, 50, 64, 38, 30, 54].map((h, idx) => (
                    <span
                      key={idx}
                      className={`dl-eq-bar w-[2.5px] rounded-full transition-colors ${
                        active ? "bg-white/80" : "bg-white/30 group-hover:bg-white/60"
                      }`}
                      style={{
                        height: `${h}%`,
                        animationDelay: `${(idx % 7) * 0.11}s`,
                      }}
                    />
                  ))}
                </div>
              )}

              {/* 1b. Volume Only — exact match to IosVolumeControl pill */}
              {style.id === "volume-only" && (
                <div className="dl-glass rounded-full h-10 w-10 flex items-center justify-center transition-transform duration-200 group-hover:-translate-y-0.5">
                  <Volume2 className="w-4 h-4 text-white" />
                </div>
              )}

              {/* 1c. Controls Only — prev, play/pause, next, and volume with no text or cover art */}
              {style.id === "controls-only" && (
                <div className="rounded-full border border-white/[0.12] bg-[#0e0e12]/90 px-3 py-2 inline-flex items-center gap-1.5 shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5">
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-300">
                    <SkipBack className="w-3.5 h-3.5" />
                  </span>
                  <span
                    className="dl-mock-play w-8 h-8 rounded-full flex items-center justify-center shadow transition-transform duration-200 group-hover:scale-105"
                    style={{ backgroundColor: playBg, color: playFg }}
                  >
                    <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                  </span>
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-300">
                    <SkipForward className="w-3.5 h-3.5" />
                  </span>
                  <span className="w-px h-4 bg-white/[0.12] mx-0.5" aria-hidden="true" />
                  <span className="w-7 h-7 rounded-full flex items-center justify-center text-zinc-300">
                    <Volume2 className="w-3.5 h-3.5" />
                  </span>
                </div>
              )}

              {/* 2. Compact Player — floating horizontal dark pill with cover, progress & play */}
              {style.id === "mini" && (
                <div className="w-full rounded-xl border border-white/[0.11] bg-[#0e0e12]/90 p-2 flex items-center gap-2 shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5">
                  {renderThumb("w-8 h-8 rounded-lg")}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center gap-1">
                      <span className="flex items-end gap-[1.5px] h-2 shrink-0">
                        {[55, 100, 70].map((h, idx) => (
                          <span
                            key={idx}
                            className="dl-eq-bar w-[1.5px] rounded-full"
                            style={{
                              height: `${h}%`,
                              backgroundColor: barBg,
                              animationDelay: `${idx * 0.16}s`,
                            }}
                          />
                        ))}
                      </span>
                      <div className="text-[8.5px] font-semibold text-white truncate leading-none">
                        {sampleTitle}
                      </div>
                    </div>
                    <div className="text-[7px] text-zinc-400 truncate leading-none">{sampleArtist}</div>
                    <div className="flex items-center gap-1 text-[6.5px] font-mono text-zinc-500 pt-0.5">
                      <span>0:00</span>
                      <div className="h-[2.5px] flex-1 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full w-2/5 rounded-full transition-all duration-300 group-hover:w-3/5"
                          style={{ backgroundColor: barBg }}
                        />
                      </div>
                      <span>3:25</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {showTrackNav && <SkipBack className="w-2.5 h-2.5 text-zinc-400" />}
                    <span
                      className="dl-mock-play w-5 h-5 rounded-full flex items-center justify-center shadow transition-transform duration-200 group-hover:scale-110"
                      style={{ backgroundColor: playBg, color: playFg }}
                    >
                      <Play className="w-2 h-2 fill-current ml-0.5" />
                    </span>
                    {showTrackNav && <SkipForward className="w-2.5 h-2.5 text-zinc-400" />}
                    <Volume2 className="w-2.5 h-2.5 text-zinc-500 ml-0.5" />
                  </div>
                </div>
              )}

              {/* 3. Vinyl Player — centered spinning vinyl record, laid out like the rendered player */}
              {style.id === "vinyl" && (
                <div className="w-full rounded-xl border border-white/[0.11] bg-[#0e0e12]/90 p-2 space-y-1.5 shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 shrink-0 flex items-center justify-center">
                      <div className="relative w-9 h-9 rounded-full dl-vinyl-disc overflow-hidden flex items-center justify-center">
                        <div className="absolute inset-0 rounded-full dl-vinyl-grooves flex items-center justify-center animate-[spin_3.6s_linear_infinite]">
                          <div
                            className="relative w-3.5 h-3.5 rounded-full overflow-hidden flex items-center justify-center border"
                            style={{
                              borderColor: vinylLabelBg,
                              backgroundColor: vinylLabelBg,
                            }}
                          >
                            {sampleCover && (
                              <img src={sampleCover} alt="" className="absolute inset-0 w-full h-full object-cover" />
                            )}
                            <span className="relative z-10 w-[3.5px] h-[3.5px] rounded-full bg-[#07070a] ring-1 ring-white/40" />
                          </div>
                        </div>
                        <div className="pointer-events-none absolute inset-0 rounded-full dl-vinyl-sheen" />
                      </div>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[9px] font-semibold text-white truncate leading-tight">
                        {sampleTitle}
                      </div>
                      <div className="text-[7.5px] text-zinc-400 truncate leading-tight">{sampleArtist}</div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {showTrackNav && <SkipBack className="w-2.5 h-2.5 text-zinc-300" />}
                      <span
                        className="dl-mock-play w-[22px] h-[22px] rounded-full flex items-center justify-center shadow transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: playBg, color: playFg }}
                      >
                        <Play className="w-2.5 h-2.5 fill-current ml-0.5" />
                      </span>
                      {showTrackNav && <SkipForward className="w-2.5 h-2.5 text-zinc-300" />}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 text-[7px] font-mono text-zinc-400">
                    <span>0:00</span>
                    <div className="h-[3px] flex-1 rounded-full bg-white/15 overflow-hidden">
                      <div
                        className="h-full w-1/2 rounded-full transition-all duration-300 group-hover:w-2/3"
                        style={{ backgroundColor: barBg }}
                      />
                    </div>
                    <span>3:25</span>
                    <Volume2 className="w-2.5 h-2.5 text-zinc-400" />
                  </div>
                </div>
              )}

              {/* 4. Lyrics Player — taller dark stage with animated lyrics + slim bottom bar */}
              {style.id === "lyrics" && (
                <div className="w-full rounded-xl border border-white/[0.11] bg-[#0e0e12]/90 overflow-hidden flex flex-col shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5">
                  <div className="relative px-2.5 pt-2.5 pb-2 text-left">
                    <div className="h-[28px] overflow-hidden dl-lyrics-mask">
                      <div className="dl-lyrics-reel space-y-0.5">
                        <div className="text-[8.5px] font-bold text-white leading-[14px] truncate">
                          {sampleTitle}
                        </div>
                        <div className="text-[7.5px] font-medium text-zinc-400 leading-[14px] truncate">
                          {sampleArtist}
                        </div>
                        <div className="text-[7.5px] font-medium text-zinc-500 leading-[14px] truncate">
                          Synced live lyrics
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="h-[2px] w-full bg-white/10">
                    <div
                      className="h-full w-1/3 transition-all duration-300 group-hover:w-3/5"
                      style={{ backgroundColor: barBg }}
                    />
                  </div>
                  <div className="px-2 py-1.5 bg-black/45 flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {renderThumb("w-4 h-4 rounded")}
                      <span className="text-[7.5px] font-semibold text-white truncate">{sampleTitle}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-[6.5px] font-mono text-zinc-500">0:05</span>
                      <span
                        className="dl-mock-play w-4 h-4 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: playBg, color: playFg }}
                      >
                        <Play className="w-1.5 h-1.5 fill-current ml-0.5" />
                      </span>
                      <Volume2 className="w-2 h-2 text-zinc-500" />
                    </div>
                  </div>
                </div>
              )}

              {/* 5. Playlist Player — fanned 3-cover stack + queue pill + scrubber & centered transport */}
              {style.id === "dock" && (
                <div className="w-full rounded-xl border border-white/[0.11] bg-[#0e0e12]/90 overflow-hidden shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5">
                  <div className="p-2 flex items-center gap-2">
                    <div className="relative w-8 h-7 shrink-0">
                      <div className="absolute inset-0 w-7 h-7 translate-x-2 -translate-y-0.5 rotate-12 rounded overflow-hidden bg-white/10 border border-white/15 transition-transform duration-300 group-hover:translate-x-2.5 group-hover:rotate-[16deg]">
                        {previewCovers?.[2] ? (
                          <img src={previewCovers[2]} alt="" className="w-full h-full object-cover opacity-75" />
                        ) : null}
                      </div>
                      <div className="absolute inset-0 w-7 h-7 translate-x-1 -translate-y-0.5 rotate-6 rounded overflow-hidden bg-white/15 border border-white/20 transition-transform duration-300 group-hover:translate-x-1.5 group-hover:rotate-[9deg]">
                        {previewCovers?.[1] ? (
                          <img src={previewCovers[1]} alt="" className="w-full h-full object-cover opacity-85" />
                        ) : null}
                      </div>
                      {renderThumb("relative w-7 h-7 rounded")}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[8.5px] font-semibold text-white truncate leading-tight">
                        {sampleTitle}
                      </div>
                      <div className="text-[7px] text-zinc-400 truncate leading-tight">{sampleArtist}</div>
                    </div>
                    <div className="inline-flex items-center gap-0.5 px-1 py-0.5 rounded bg-white/[0.08] text-[6px] font-mono text-zinc-300 shrink-0">
                      <ListMusic className="w-2 h-2" />
                      <span>01/03</span>
                    </div>
                  </div>
                  <div className="px-2 py-1.5 border-t border-white/[0.06] bg-black/35 space-y-1">
                    <div className="flex items-center gap-1 text-[6px] font-mono text-zinc-500">
                      <span>0:00</span>
                      <div className="h-[2px] flex-1 rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full w-2/5 rounded-full transition-all duration-300 group-hover:w-3/5"
                          style={{ backgroundColor: barBg }}
                        />
                      </div>
                      <span>3:25</span>
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <Volume2 className="w-2 h-2 text-zinc-500 shrink-0" />
                      <div className="flex items-center gap-1">
                        <SkipBack className="w-2 h-2 text-zinc-400" />
                        <span
                          className="dl-mock-play w-4 h-4 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
                          style={{ backgroundColor: playBg, color: playFg }}
                        >
                          <Play className="w-1.5 h-1.5 fill-current ml-0.5" />
                        </span>
                        <SkipForward className="w-2 h-2 text-zinc-400" />
                      </div>
                      <div className="flex items-center gap-0.5 text-zinc-500">
                        <Shuffle className="w-2 h-2" />
                        <Repeat className="w-2 h-2" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 6. Waveform Player — top track row + 28-bar waveform + bottom timestamps/volume */}
              {style.id === "waveform" && (
                <div className="w-full rounded-xl border border-white/[0.11] bg-[#0e0e12]/90 p-2 space-y-1.5 shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5">
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {renderThumb("w-6 h-6 rounded-md")}
                      <div className="min-w-0">
                        <div className="text-[8px] font-semibold text-white truncate leading-tight">
                          {sampleTitle}
                        </div>
                        <div className="text-[6.5px] text-zinc-400 truncate leading-tight">
                          {sampleArtist}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      {showTrackNav && <SkipBack className="w-2 h-2 text-zinc-400" />}
                      <span
                        className="dl-mock-play w-4 h-4 rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: playBg, color: playFg }}
                      >
                        <Play className="w-1.5 h-1.5 fill-current ml-0.5" />
                      </span>
                      {showTrackNav && <SkipForward className="w-2 h-2 text-zinc-400" />}
                    </div>
                  </div>
                  <div className="flex items-center gap-[1.5px] h-6">
                    {[
                      24, 48, 36, 72, 46, 86, 58, 96, 62, 44, 78, 52, 88, 40, 68, 92, 50, 74, 38,
                      60, 44, 66, 32, 54, 70, 42, 56, 30,
                    ].map((h, i) => (
                      <span
                        key={i}
                        className="dl-wave-bar flex-1 rounded-full"
                        style={{
                          height: `${h}%`,
                          backgroundColor: i < 11 ? barBg : "rgba(255,255,255,0.22)",
                          animationDelay: `${(i % 8) * 0.09}s`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[6px] font-mono text-zinc-500">
                    <span>0:00</span>
                    <div className="flex items-center gap-1">
                      <Volume2 className="w-2 h-2 text-zinc-500" />
                      <span>3:25</span>
                    </div>
                  </div>
                </div>
              )}

              {/* 7. Marquee Player — same capsule as the rendered player (circular cover, title — artist, ring play, volume) scaled to card width */}
              {style.id === "marquee" && (
                <div
                  className="dl-music-surface w-full rounded-full border border-white/[0.12] bg-[#0e0e12]/90 pl-[6px] pr-[7px] py-[5px] flex items-center gap-[7px] shadow-lg transition-transform duration-200 group-hover:-translate-y-0.5"
                  style={{ "--dl-c-text": "#FFFFFF" } as React.CSSProperties}
                >
                  <div className="relative w-[21px] h-[21px] rounded-full overflow-hidden bg-white/[0.08] border border-white/15 shrink-0 flex items-center justify-center shadow-md">
                    {sampleCover ? (
                      <img src={sampleCover} alt={sampleTitle} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-white/40 to-white/10" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 overflow-hidden">
                    <div className="text-[7px] font-semibold text-white whitespace-nowrap truncate">
                      {sampleTitle} <span className="text-zinc-400 font-normal">— {sampleArtist}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-[3px] shrink-0">
                    {showTrackNav && (
                      <span className="p-[2px] text-zinc-300">
                        <SkipBack className="w-[7px] h-[7px]" />
                      </span>
                    )}
                    <span className="relative w-[19px] h-[19px] flex items-center justify-center shrink-0">
                      <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none" viewBox="0 0 32 32">
                        <circle cx="16" cy="16" r="13" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2" />
                        <circle
                          cx="16"
                          cy="16"
                          r="13"
                          fill="none"
                          stroke={barBg}
                          strokeWidth="2"
                          strokeDasharray={2 * Math.PI * 13}
                          strokeDashoffset={2 * Math.PI * 13 * 0.55}
                          strokeLinecap="round"
                        />
                      </svg>
                      <span
                        className="dl-mock-play relative w-[14px] h-[14px] rounded-full flex items-center justify-center transition-transform duration-200 group-hover:scale-110"
                        style={{ backgroundColor: playBg, color: playFg }}
                      >
                        <Play className="w-[6px] h-[6px] fill-current ml-[1px]" />
                      </span>
                    </span>
                    {showTrackNav && (
                      <span className="p-[2px] text-zinc-300">
                        <SkipForward className="w-[7px] h-[7px]" />
                      </span>
                    )}
                    <span className="p-[2px] text-zinc-400">
                      <Volume2 className="w-[7px] h-[7px]" />
                    </span>
                  </div>
                </div>
              )}
              </div>
            </div>
          </button>
        );
        return (
          <div key={style.id}>
            <PremiumLockOverlay
              locked={premiumLocked}
              className="rounded-2xl overflow-hidden h-full"
            >
              {card}
            </PremiumLockOverlay>
          </div>
        );
      })}
    </div>
  );
}

export function MusicPositionGrid({
  value,
  onChange,
  playerStyle = "dock",
  accentColor,
  inlineDisabled = false,
  inlineDisabledReason = "Disable 3D Card to use Inline position",
  playerGap = 16,
  onGapChange,
  compact = false,
}: {
  value: ProfileConfig["music"]["playerPosition"];
  onChange: (next: ProfileConfig["music"]["playerPosition"]) => void;
  playerStyle?: ProfileConfig["music"]["playerStyle"];
  accentColor?: string;
  inlineDisabled?: boolean;
  inlineDisabledReason?: string;
  playerGap?: number;
  onGapChange?: (next: number) => void;
  compact?: boolean;
}) {
  const accent =
    accentColor && /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(accentColor.trim())
      ? accentColor.trim()
      : "#FFFFFF";

  const items: {
    id: NonNullable<ProfileConfig["music"]["playerPosition"]>;
    label: string;
    placementCls: string;
  }[] = [
    { id: "inline", label: "Inline", placementCls: "" },
    { id: "above-container", label: "Above Container", placementCls: "" },
    { id: "below-container", label: "Below Container", placementCls: "" },
    { id: "top-left", label: "Top Left", placementCls: "top-2.5 left-2.5" },
    { id: "top-center", label: "Top Center", placementCls: "top-2.5 left-1/2 -translate-x-1/2" },
    { id: "top-right", label: "Top Right", placementCls: "top-2.5 right-2.5" },
    { id: "bottom-left", label: "Bottom Left", placementCls: "bottom-2.5 left-2.5" },
    { id: "bottom-center", label: "Bottom Center", placementCls: "bottom-2.5 left-1/2 -translate-x-1/2" },
    { id: "bottom-right", label: "Bottom Right", placementCls: "bottom-2.5 right-2.5" },
  ];

  const safeGap = Math.max(0, Math.min(120, Math.round(Number.isFinite(playerGap) ? playerGap : 16)));
  const miniContainerGap = Math.max(4, Math.min(10, Math.round(safeGap * 0.1)));

  const renderMiniWidget = (active: boolean) => {
    const tone = active ? accent : "rgba(255,255,255,0.65)";
    const shellCls = `border transition-colors ${
      active
        ? "bg-[#121217] border-white/45 shadow-[0_2px_10px_rgba(0,0,0,0.6)]"
        : "bg-[#101014]/90 border-white/15"
    }`;

    if (playerStyle === "volume-only") {
      return (
        <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full ${shellCls}`}>
          <Volume2 className="w-3 h-3" style={{ color: tone }} />
        </span>
      );
    }

    if (playerStyle === "controls-only") {
      return (
        <span className={`inline-flex items-center gap-1 rounded-full px-1.5 py-1 ${shellCls}`}>
          <SkipBack className="w-2 h-2 text-white/60" />
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: tone }} />
          <SkipForward className="w-2 h-2 text-white/60" />
          <span className="w-px h-2 bg-white/15" />
          <Volume2 className="w-2 h-2 text-white/65" />
        </span>
      );
    }

    if (playerStyle === "marquee") {
      return (
        <span className={`inline-flex items-center gap-1 rounded-full px-1 py-0.5 w-14 ${shellCls}`}>
          <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tone }} />
          <span className="h-[2px] flex-1 rounded-full bg-white/55" />
          <span
            className="w-2 h-2 rounded-full border shrink-0"
            style={{ borderColor: tone }}
          />
        </span>
      );
    }

    if (playerStyle === "lyrics") {
      return (
        <span className={`flex flex-col w-14 rounded-md overflow-hidden ${shellCls}`}>
          <span className="px-1.5 py-1 space-y-[2.5px]">
            <span className="block h-[2px] w-8 rounded-full bg-white/85" />
            <span className="block h-[1.5px] w-6 rounded-full bg-white/30" />
          </span>
          <span className="h-[1.5px] w-full bg-white/10">
            <span className="block h-full w-1/2" style={{ backgroundColor: tone }} />
          </span>
          <span className="px-1 py-0.5 bg-black/45 flex items-center justify-between gap-1">
            <span className="w-1.5 h-1.5 rounded-[2px] bg-white/50" />
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tone }} />
          </span>
        </span>
      );
    }

    if (playerStyle === "vinyl") {
      return (
        <span className={`inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 w-14 ${shellCls}`}>
          <span className="w-2.5 h-2.5 shrink-0 flex items-center justify-center">
            <span className="relative w-2.5 h-2.5 rounded-full bg-zinc-950 border border-white/40 overflow-hidden flex items-center justify-center animate-[spin_3.6s_linear_infinite]">
              <span className="w-1 h-1 rounded-full" style={{ backgroundColor: tone }} />
              <span className="pointer-events-none absolute inset-0 rounded-full dl-vinyl-sheen" />
            </span>
          </span>
          <span className="flex-1 flex flex-col gap-[2px]">
            <span className="h-[2px] w-full rounded-full bg-white/75" />
            <span className="h-[1.5px] w-2/3 rounded-full bg-white/25" />
          </span>
        </span>
      );
    }

    if (playerStyle === "waveform") {
      return (
        <span className={`flex flex-col gap-1 rounded-md px-1.5 py-1 w-14 ${shellCls}`}>
          <span className="flex items-center justify-between gap-1">
            <span className="h-[2px] w-6 rounded-full bg-white/75" />
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tone }} />
          </span>
          <span className="flex items-center gap-[1.5px] h-2">
            {[45, 90, 60, 100, 50, 80, 40, 65].map((h, i) => (
              <span
                key={i}
                className="flex-1 rounded-full"
                style={{
                  height: `${h}%`,
                  backgroundColor: i < 4 ? tone : "rgba(255,255,255,0.22)",
                }}
              />
            ))}
          </span>
        </span>
      );
    }

    if (playerStyle === "dock") {
      return (
        <span className={`flex flex-col gap-1 rounded-md px-1.5 py-1 w-14 ${shellCls}`}>
          <span className="flex items-center gap-1">
            <span className="relative w-3 h-2.5 shrink-0">
              <span className="absolute right-0 top-0 w-2 h-2 rounded-[2px] bg-white/25 rotate-12" />
              <span className="relative z-10 block w-2.5 h-2.5 rounded-[2px]" style={{ backgroundColor: tone }} />
            </span>
            <span className="flex-1 flex flex-col gap-[2px]">
              <span className="h-[2px] w-full rounded-full bg-white/75" />
              <span className="h-[1.5px] w-2/3 rounded-full bg-white/30" />
            </span>
          </span>
          <span className="h-[1.5px] w-full rounded-full bg-white/15 overflow-hidden">
            <span className="block h-full w-1/2 rounded-full" style={{ backgroundColor: tone }} />
          </span>
        </span>
      );
    }

    // Compact (mini) / default
    return (
      <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-1 w-14 ${shellCls}`}>
        <span className="w-2.5 h-2.5 rounded-[2px] shrink-0" style={{ backgroundColor: tone }} />
        <span className="flex-1 flex flex-col gap-[2px]">
          <span className="h-[2px] w-full rounded-full bg-white/75" />
          <span className="h-[1.5px] w-2/3 rounded-full bg-white/25" />
        </span>
        <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: tone }} />
      </span>
    );
  };

  const gapPct = Math.round((safeGap / 120) * 100);

  return (
    <div className="space-y-4">
      <div className={compact ? "grid grid-cols-3 gap-2" : "grid grid-cols-1 sm:grid-cols-3 gap-4"}>
        {items.map((pos) => {
          const active = value === pos.id;
          const isLocked = pos.id === "inline" && inlineDisabled;
          return (
            <button
              key={pos.id}
              type="button"
              disabled={isLocked}
              title={isLocked ? inlineDisabledReason : undefined}
              onClick={() => !isLocked && onChange(pos.id)}
              className={`dl-style-tile group relative text-left transition flex flex-col ${
                compact ? "rounded-xl p-2.5 gap-2" : "rounded-2xl p-4 gap-3"
              } ${
                isLocked
                  ? "dl-studio-subcard opacity-55 cursor-not-allowed"
                  : active
                    ? "dl-studio-subcard !border-white/60 bg-white/[0.06] shadow-[inset_0_1px_0_rgba(255,255,255,0.14)] cursor-pointer"
                    : "dl-studio-subcard hover:border-white/30 hover:bg-white/[0.04] cursor-pointer"
              }`}
            >
              <div className={`flex items-center justify-between gap-1 ${compact ? "min-h-[15px]" : "min-h-[20px]"}`}>
                <span className={`${compact ? "text-[11px]" : "text-sm"} font-medium truncate ${active ? "text-white" : "text-zinc-300"}`}>
                  {pos.label}
                </span>
                {isLocked ? (
                  <Lock className={`${compact ? "w-3 h-3" : "w-4 h-4"} text-zinc-500 shrink-0`} />
                ) : active ? (
                  <span className={`${compact ? "w-3.5 h-3.5" : "w-4 h-4"} rounded-full bg-white text-black flex items-center justify-center shrink-0`}>
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                ) : null}
              </div>

              {/* Mini viewport showing the selected player style in this exact position */}
              <div
                className={`relative ${
                  compact ? "h-16 rounded-lg px-2" : "h-28 rounded-xl px-3"
                } w-full bg-[#08080b] border border-white/[0.08] overflow-hidden flex items-center justify-center`}
              >
                {pos.id === "inline" ? (
                  <div className="w-[120px] rounded-xl bg-[#131318] border border-white/[0.12] p-2 flex flex-col items-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-transform duration-200 group-hover:scale-105">
                    <div className="w-full flex items-center gap-1.5 px-0.5">
                      <span className="w-3 h-3 rounded-full bg-white/20 border border-white/15 shrink-0" />
                      <span className="h-[2px] w-10 rounded-full bg-white/35" />
                    </div>
                    {renderMiniWidget(active)}
                  </div>
                ) : pos.id === "above-container" || pos.id === "below-container" ? (
                  <div
                    className="flex flex-col items-center justify-center transition-transform duration-200 group-hover:scale-105"
                    style={{ gap: `${miniContainerGap}px` }}
                  >
                    {pos.id === "above-container" && (
                      <div className="scale-[0.9] origin-bottom">{renderMiniWidget(active)}</div>
                    )}
                    <div className="w-[116px] h-[34px] rounded-xl bg-[#131318] border border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] flex items-center gap-2 px-2.5 shrink-0">
                      <span className="w-3.5 h-3.5 rounded-full bg-white/20 border border-white/15 shrink-0" />
                      <span className="flex-1 flex flex-col gap-[3px]">
                        <span className="h-[2.5px] w-3/4 rounded-full bg-white/40" />
                        <span className="h-[2px] w-1/2 rounded-full bg-white/20" />
                      </span>
                    </div>
                    {pos.id === "below-container" && (
                      <div className="scale-[0.9] origin-top">{renderMiniWidget(active)}</div>
                    )}
                  </div>
                ) : (
                  <div className={`absolute ${pos.placementCls} transition-transform duration-200 group-hover:scale-105`}>
                    {renderMiniWidget(active)}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
      {onGapChange && (
        <div className="pt-4 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-sm font-medium text-white">Container gap</div>
            <p className="text-[13px] text-zinc-400 mt-0.5">
              Space between the player and your profile card.
            </p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-64 shrink-0">
            <div className="relative flex-1 h-5 flex items-center">
              <div className="pointer-events-none absolute inset-x-0 h-[4px] rounded-full bg-white/[0.1] overflow-hidden">
                <div
                  className="h-full rounded-full bg-white transition-[width] duration-75"
                  style={{ width: `${gapPct}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={120}
                step={2}
                value={safeGap}
                onChange={(e) => onGapChange(Number(e.target.value))}
                aria-label="Gap between player and profile container"
                className="relative z-10 w-full h-5 appearance-none bg-transparent cursor-pointer dl-scrubber"
                style={{ "--dl-scrubber-color": "#ffffff" } as React.CSSProperties}
              />
            </div>
            <span className="font-mono text-xs text-zinc-300 tabular-nums w-11 text-right shrink-0">
              {safeGap}px
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function GlassTiltPreview({
  config,
  totalViews,
  profileSlug,
  previewApiBase,
}: {
  config: ProfileConfig;
  totalViews?: number;
  profileSlug?: string;
  previewApiBase?: string;
  username?: string;
}) {
  return (
    <div className="group relative dl-glass-elevated rounded-3xl overflow-hidden flex items-center justify-center min-h-[260px]">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition z-30" />
      <div className="relative z-10 w-full flex items-center justify-center">
        <ProfileExperience
          config={config}
          totalViews={totalViews ?? 0}
          previewMode
          cardOnly
          profileSlug={profileSlug}
          previewApiBase={previewApiBase}
        />
      </div>
    </div>
  );
}

export function IntroMiniPreview({
  intro,
  accentColor,
}: {
  intro: ProfileConfig["intro"];
  accentColor: string;
}) {
  return (
    <div className="relative h-32 rounded-xl border border-white/[0.07] overflow-hidden bg-gradient-to-br from-[#141418] via-[#0C0C10] to-[#08080A] flex items-center justify-center">
      {/* Background hint */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accentColor}55, transparent 62%)`,
        }}
      />
      {/* Overlay simulating intro blur + opacity */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center text-center px-4"
        style={{
          backgroundColor: `rgba(4, 4, 8, ${intro.opacity})`,
          backdropFilter: `blur(${Math.min(intro.blur, 18)}px)`,
          WebkitBackdropFilter: `blur(${Math.min(intro.blur, 18)}px)`,
        }}
      >
        <div
          className="font-medium tracking-[0.2em] uppercase text-white truncate max-w-full"
          style={{ fontSize: `${Math.max(11, Math.min(22, Math.round((intro.fontSize ?? 18) * 0.8)))}px` }}
        >
          {intro.title || "click to enter"}
        </div>
        {intro.subtitle && (
          <div className="font-mono text-[10px] text-zinc-400 mt-1 truncate max-w-full">
            {intro.subtitle}
          </div>
        )}
      </div>
      {!intro.enabled && (
        <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded bg-black/70 border border-white/10 text-[10px] font-mono text-zinc-400">
          Disabled
        </span>
      )}
    </div>
  );
}

export function MouseStudioSandbox({
  mode,
  color,
  size,
  opacity,
  clickRipple,
  hideNativeCursor,
  hoverTilt,
  tiltStrength,
  displayName,
  config,
  totalViews,
  profileSlug,
  previewApiBase,
}: {
  mode: NonNullable<ProfileConfig["appearance"]["mouseEffect"]>;
  color: string;
  size: number;
  opacity: number;
  clickRipple: boolean;
  hideNativeCursor: boolean;
  hoverTilt?: boolean;
  tiltStrength?: number;
  displayName?: string;
  config?: ProfileConfig;
  totalViews?: number;
  profileSlug?: string;
  previewApiBase?: string;
}) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [hovered, setHovered] = useState(false);

  const customCursorCss =
    config?.appearance.customCursorEnabled && config?.appearance.customCursorUrl
      ? `url("${config.appearance.customCursorUrl}") 16 16, auto`
      : hideNativeCursor && mode !== "none"
        ? "none"
        : "default";

  return (
    <div
      className={`group relative min-h-[260px] dl-glass-elevated rounded-3xl overflow-hidden select-none flex flex-col items-center justify-center ${
        config ? "" : "px-4 py-6"
      }`}
      style={{
        cursor: customCursorCss,
        perspective: "900px",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseMove={(e) => {
        if (!hoverTilt || config) return;
        const rect = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        const s = tiltStrength ?? 5;
        setTilt({ rx: -py * s * 2.2, ry: px * s * 2.2 });
      }}
      onMouseLeave={() => {
        setHovered(false);
        setTilt({ rx: 0, ry: 0 });
      }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition z-30" />
      {!config && (
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            backgroundImage:
              "radial-gradient(rgba(255,255,255,0.09) 1px, transparent 1px)",
            backgroundSize: "18px 18px",
          }}
        />
      )}

      {config ? (
        <div className="relative z-10 w-full flex items-center justify-center">
          <ProfileExperience
            config={{
              ...config,
              appearance: {
                ...config.appearance,
                hoverTilt: Boolean(hoverTilt),
                tiltStrength: tiltStrength ?? config.appearance.tiltStrength,
              },
            }}
            totalViews={totalViews ?? 0}
            previewMode
            cardOnly
            profileSlug={profileSlug}
            previewApiBase={previewApiBase}
          />
        </div>
      ) : (
        <div
          className="pointer-events-none relative z-10 w-full max-w-[260px] rounded-2xl border border-white/[0.12] bg-black/75 backdrop-blur-xl px-4 py-3.5 shadow-[0_20px_45px_-18px_rgba(0,0,0,0.9)] transition-transform duration-150 ease-out"
          style={{
            transform: hoverTilt
              ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) ${hovered ? "scale(1.02)" : "scale(1)"}`
              : undefined,
          }}
        >
          <div className="flex items-center gap-3 text-left">
            <div className="w-9 h-9 rounded-xl border border-white/15 bg-white/[0.06] flex items-center justify-center text-white shrink-0">
              <MousePointer2 className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-white truncate">
                {displayName || "Interactive Preview"}
              </div>
              <div className="text-[10.5px] text-zinc-400 truncate">
                {mode === "none" && !hoverTilt
                  ? "Pick an effect or enable 3D Card"
                  : "Move & click cursor here to test"}
              </div>
            </div>
          </div>
          <div className="mt-2.5 pt-2 border-t border-white/[0.07] flex items-center justify-between font-mono text-[9.5px] text-zinc-500">
            <span>FX: {mode === "none" ? "OFF" : mode.toUpperCase()}</span>
            <span>3D CARD: {hoverTilt ? `${tiltStrength ?? 5}×` : "OFF"}</span>
          </div>
        </div>
      )}

      <MouseEffectsLayer
        mode={mode}
        color={color}
        size={size}
        opacity={opacity}
        clickRipple={clickRipple}
        contained
      />
    </div>
  );
}

export function StyleStudioPreview({
  config,
  totalViews,
  profileSlug,
  previewApiBase,
  introReplayKey,
  introDismissed,
  onIntroDismissedChange,
  discordVerified,
  discordAvatarUrl,
  allowManualStatusDot,
}: {
  config: ProfileConfig;
  totalViews?: number;
  profileSlug?: string;
  previewApiBase?: string;
  introReplayKey?: string | number;
  /** Controlled intro state: parent renders the Replay intro control in its own header. */
  introDismissed?: boolean;
  onIntroDismissedChange?: (dismissed: boolean) => void;
  discordVerified?: boolean;
  discordAvatarUrl?: string;
  allowManualStatusDot?: boolean;
}) {
  const isIntroControlled = introDismissed !== undefined;
  const [internalIntroDismissed, setInternalIntroDismissed] = useState(false);
  const dismissed = isIntroControlled ? introDismissed : internalIntroDismissed;
  const setDismissed = (next: boolean) => {
    onIntroDismissedChange?.(next);
    if (!isIntroControlled) setInternalIntroDismissed(next);
  };

  useEffect(() => {
    if (!isIntroControlled) setInternalIntroDismissed(false);
  }, [config.intro.enabled, introReplayKey, isIntroControlled]);

  const customCursorCss =
    config.appearance.customCursorEnabled && config.appearance.customCursorUrl
      ? `url("${config.appearance.customCursorUrl}") 16 16, auto`
      : config.appearance.hideNativeCursor && (config.appearance.mouseEffect ?? "none") !== "none"
        ? "none"
        : "default";

  const showIntro = config.intro.enabled && !dismissed;

  return (
    <div
      className="group relative w-full min-h-[clamp(240px,32vh,360px)] dl-glass-elevated rounded-3xl overflow-hidden select-none flex items-center justify-center"
      style={{ cursor: customCursorCss }}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition z-30" />

      <div className="relative z-10 w-full flex items-center justify-center [&>div]:min-h-[clamp(240px,32vh,360px)]">
        <ProfileExperience
          config={config}
          totalViews={totalViews ?? 0}
          previewMode
          cardOnly
          profileSlug={profileSlug}
          previewApiBase={previewApiBase}
          discordVerified={discordVerified}
          discordAvatarUrl={discordAvatarUrl}
          allowManualStatusDot={allowManualStatusDot}
        />
      </div>

      <MouseEffectsLayer
        mode={config.appearance.mouseEffect ?? "none"}
        color={config.appearance.mouseEffectColor || config.appearance.accentColor}
        size={config.appearance.mouseEffectSize ?? 36}
        opacity={config.appearance.mouseEffectOpacity ?? 0.75}
        clickRipple={config.appearance.mouseClickRipple ?? false}
        contained
      />

      {showIntro && (
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Enter profile preview"
          className="dl-preview-intro absolute inset-0 z-40 flex flex-col items-center justify-center gap-3 text-center px-6"
          style={{
            backgroundColor: `rgba(4, 4, 8, ${config.intro.opacity})`,
            backdropFilter: `blur(${config.intro.blur}px)`,
            WebkitBackdropFilter: `blur(${config.intro.blur}px)`,
            cursor: customCursorCss,
          }}
        >
          <span
            className="font-medium tracking-[0.22em] uppercase"
            style={{
              fontSize: `${config.intro.fontSize ?? 18}px`,
              color: config.appearance.textColor,
              textShadow: `0 0 28px ${config.appearance.accentColor}88`,
            }}
          >
            {config.intro.title || "click to enter"}
          </span>
          {config.intro.subtitle && (
            <span className="font-mono text-[11px] tracking-[0.28em] uppercase text-zinc-400">
              {config.intro.subtitle}
            </span>
          )}
        </button>
      )}

      {!isIntroControlled && config.intro.enabled && dismissed && (
        <button
          type="button"
          onClick={() => setDismissed(false)}
          className="absolute top-3 right-3 z-40 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-white/15 bg-black/70 backdrop-blur-md text-[10px] font-medium text-white hover:bg-black/85 transition cursor-pointer"
        >
          <Play className="w-3 h-3 fill-current" />
          Replay intro
        </button>
      )}
    </div>
  );
}
