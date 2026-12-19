"use client";

import React, { useEffect, useState } from "react";
import { ExternalLink, Gamepad2, Headphones, Radio } from "lucide-react";
import { DiscordPresenceData, ProfileConfig } from "@/lib/types";

interface Props {
  presence: DiscordPresenceData;
  discordConfig: ProfileConfig["discord"];
  accentColor: string;
  centered?: boolean;
  previewMode?: boolean;
}

function activityVerb(type: number): string {
  switch (type) {
    case 0:
      return "Playing";
    case 1:
      return "Streaming";
    case 3:
      return "Watching";
    case 5:
      return "Competing in";
    default:
      return "Active";
  }
}

function fmtMmSs(ms: number): string {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Formats a non-negative millisecond duration as `M:SS` or `H:MM:SS`. */
function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function formatElapsed(startedAt: number | undefined, now: number): string {
  if (!startedAt) return "";
  return `${formatDuration(now - startedAt)} elapsed`;
}

/** Accepts only explicit http(s) URLs for activity links. */
function safeHttpUrl(raw?: string): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.href : undefined;
  } catch {
    return undefined;
  }
}

function MiniEqualizer({ color }: { color: string }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setStep((s) => (s + 1) % 60), 180);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex items-end gap-[2px] h-3.5 shrink-0" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => {
        const h = 30 + Math.round(68 * (0.5 + 0.5 * Math.sin(step * 0.75 + i * 1.45)));
        return (
          <span
            key={i}
            className="w-[2.5px] rounded-full transition-all duration-150"
            style={{ height: `${h}%`, backgroundColor: color }}
          />
        );
      })}
    </div>
  );
}

export function LiveActivityStrip({
  presence,
  discordConfig,
  accentColor,
  centered = false,
  previewMode = false,
}: Props) {
  const [now, setNow] = useState(() => Date.now());

  const activeMusic = discordConfig.showSpotify && presence.spotify ? presence.spotify : null;
  const activeGame = discordConfig.showActivities && presence.activity ? presence.activity : null;

  useEffect(() => {
    if (!activeMusic?.start && !activeGame?.startedAt && !activeGame?.endedAt) return;
    const id = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(id);
  }, [activeMusic?.start, activeGame?.startedAt, activeGame?.endedAt]);

  if (!presence.ok || (!activeMusic && !activeGame)) return null;

  const spStyle = discordConfig.spotifyStyle || "glass";
  const spColor = discordConfig.spotifyColor || "#1DB954";
  const spLabel = discordConfig.spotifyLabel?.trim() || "Listening to Spotify";
  const showCover = discordConfig.spotifyShowCover ?? true;
  const showProgress = discordConfig.spotifyShowProgress ?? true;
  const showEq = discordConfig.spotifyShowEqualizer ?? true;
  const clickable = (discordConfig.spotifyClickable ?? true) && !previewMode && Boolean(activeMusic?.trackId);

  const hasMusicProgress = Boolean(
    showProgress && activeMusic?.start && activeMusic?.end && activeMusic.end > activeMusic.start
  );
  const musicElapsed = hasMusicProgress
    ? Math.min(activeMusic!.end! - activeMusic!.start!, Math.max(0, now - activeMusic!.start!))
    : 0;
  const musicTotal = hasMusicProgress ? activeMusic!.end! - activeMusic!.start! : 0;
  const musicPct = musicTotal > 0 ? Math.min(100, Math.max(0, (musicElapsed / musicTotal) * 100)) : 0;

  const renderMusicCard = () => {
    if (!activeMusic) return null;

    const spotifyHref = activeMusic.trackId
      ? `https://open.spotify.com/track/${activeMusic.trackId}`
      : undefined;

    const content =
      spStyle === "minimal" ? (
        <div className="dl-widget-card relative overflow-hidden rounded-xl bg-white/[0.035] border border-white/[0.08] px-3 py-2">
          <div className="flex items-center gap-2.5">
            {showCover && (
              activeMusic.albumArtUrl ? (
                <img
                  src={activeMusic.albumArtUrl}
                  alt={activeMusic.song}
                  className="w-7 h-7 rounded-md object-cover border border-white/10 shrink-0"
                />
              ) : (
                <Headphones className="w-4 h-4 shrink-0" style={{ color: spColor }} />
              )
            )}
            <div className="min-w-0 flex-1 flex items-baseline gap-1.5 truncate">
              <span className="text-xs font-semibold text-white truncate">{activeMusic.song}</span>
              {activeMusic.artist && (
                <span className="text-[11px] text-zinc-400 truncate">· {activeMusic.artist}</span>
              )}
            </div>
            {showEq && <MiniEqualizer color={spColor} />}
          </div>
          {hasMusicProgress && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-white/[0.07]">
              <div
                className="h-full transition-all duration-500"
                style={{ width: `${musicPct}%`, backgroundColor: spColor }}
              />
            </div>
          )}
        </div>
      ) : (
        <div
          className="dl-widget-card relative overflow-hidden rounded-2xl border backdrop-blur-xl px-3.5 py-3 flex items-center gap-3.5 transition-all duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_-16px_rgba(0,0,0,0.85)]"
          style={{
            backgroundColor: spStyle === "banner" ? "rgba(8,8,12,0.75)" : "rgba(10,10,14,0.58)",
            borderColor:
              spStyle === "banner" ? `${spColor}44` : "rgba(255,255,255,0.11)",
          }}
        >
          {/* Blurred Album Art Backdrop for "banner" style */}
          {spStyle === "banner" && activeMusic.albumArtUrl && (
            <>
              <img
                src={activeMusic.albumArtUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-125 opacity-30 blur-xl"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-black/70" />
            </>
          )}

          {/* Cover Art (Square or Spinning Vinyl) */}
          {showCover && (
            <div className="relative z-10 shrink-0">
              {activeMusic.albumArtUrl ? (
                spStyle === "vinyl" ? (
                  <div
                    className="relative w-12 h-12 rounded-full overflow-hidden border border-white/20 animate-[spin_9s_linear_infinite]"
                    style={{ boxShadow: `0 0 18px -4px ${spColor}66` }}
                  >
                    <img
                      src={activeMusic.albumArtUrl}
                      alt={activeMusic.song}
                      className="w-full h-full object-cover"
                    />
                    <span className="absolute inset-0 m-auto w-3 h-3 rounded-full bg-[#09090d] border border-white/30" />
                  </div>
                ) : (
                  <img
                    src={activeMusic.albumArtUrl}
                    alt={activeMusic.song}
                    className="w-12 h-12 rounded-lg object-cover border border-white/15"
                  />
                )
              ) : (
                <div
                  className="w-11 h-11 rounded-lg flex items-center justify-center border"
                  style={{ backgroundColor: `${spColor}1a`, borderColor: `${spColor}44` }}
                >
                  <Headphones className="w-4 h-4" style={{ color: spColor }} />
                </div>
              )}
            </div>
          )}

          {/* Metadata & Live Progress */}
          <div className="relative z-10 min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <div
                className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-semibold truncate"
                style={{ color: spColor }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse shrink-0"
                  style={{ backgroundColor: spColor }}
                />
                <span className="truncate">{spLabel}</span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                {showEq && <MiniEqualizer color={spColor} />}
                {clickable && <ExternalLink className="w-3 h-3 text-zinc-400" />}
              </div>
            </div>

            <div className="text-[13px] font-semibold text-white truncate leading-tight mt-0.5">
              {activeMusic.song}
            </div>
            {activeMusic.artist && (
              <div className="text-[11px] text-zinc-300/80 truncate">{activeMusic.artist}</div>
            )}

            {hasMusicProgress && (
              <div className="mt-1.5 flex items-center gap-2">
                <span className="font-mono text-[9px] text-zinc-400">{fmtMmSs(musicElapsed)}</span>
                <div className="flex-1 h-1 rounded-full bg-white/12 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${musicPct}%`, backgroundColor: spColor }}
                  />
                </div>
                <span className="font-mono text-[9px] text-zinc-400">{fmtMmSs(musicTotal)}</span>
              </div>
            )}
          </div>
        </div>
      );

    if (clickable && spotifyHref) {
      return (
        <a
          href={spotifyHref}
          target="_blank"
          rel="noopener noreferrer"
          className="block hover:brightness-110 transition"
          title="Open track in Spotify"
        >
          {content}
        </a>
      );
    }

    return content;
  };

  const renderActivityCard = () => {
    if (!activeGame) return null;

    const activityHref = previewMode ? undefined : safeHttpUrl(activeGame.url);
    const details = activeGame.details?.trim();
    const state = activeGame.state?.trim();
    const elapsedText = activeGame.startedAt ? formatElapsed(activeGame.startedAt, now) : "";
    const remainingText =
      activeGame.endedAt && activeGame.endedAt > now
        ? `${formatDuration(activeGame.endedAt - now)} left`
        : "";

    const card = (
      <div className="dl-widget-card relative overflow-hidden rounded-2xl bg-black/55 backdrop-blur-xl border border-white/[0.1] px-3.5 py-3 flex items-center gap-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_-16px_rgba(0,0,0,0.85)]">
        <div className="relative shrink-0">
          {activeGame.imageUrl ? (
            <img
              src={activeGame.imageUrl}
              alt={activeGame.name}
              className="w-12 h-12 rounded-xl object-cover border border-white/15 shadow-md"
            />
          ) : (
            <div className="w-12 h-12 rounded-xl bg-white/[0.06] border border-white/[0.12] flex items-center justify-center">
              {activeGame.type === 1 ? (
                <Radio className="w-4 h-4 text-white animate-pulse" />
              ) : (
                <Gamepad2 className="w-4 h-4 text-white" />
              )}
            </div>
          )}
          {activeGame.imageUrl && activeGame.smallImageUrl && (
            <img
              src={activeGame.smallImageUrl}
              alt=""
              className="pointer-events-none absolute -bottom-1 -right-1 w-5 h-5 rounded-full object-cover border-2 border-[#0b0c14] bg-[#0b0c14] shadow-md"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10px] uppercase tracking-wider text-zinc-400 font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-pulse shrink-0" />
            <span className="break-words [overflow-wrap:anywhere]">{activityVerb(activeGame.type)}</span>
            {activityHref && <ExternalLink className="w-3 h-3 text-zinc-500 shrink-0" aria-hidden="true" />}
          </div>
          <div className="text-[13px] font-semibold text-white leading-snug mt-0.5 break-words whitespace-normal [overflow-wrap:anywhere]">
            {activeGame.name}
          </div>
          {details && (
            <div className="text-[11px] font-medium text-zinc-200 leading-snug mt-1 break-words whitespace-normal [overflow-wrap:anywhere]">
              {details}
            </div>
          )}
          {state && (
            <div className="text-[11px] text-zinc-400 leading-snug mt-0.5 break-words whitespace-normal [overflow-wrap:anywhere]">
              {state}
            </div>
          )}
          {(elapsedText || remainingText) && (
            <div className="font-mono text-[10px] text-zinc-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 break-words">
              {elapsedText && <span>{elapsedText}</span>}
              {remainingText && <span>{remainingText}</span>}
            </div>
          )}
        </div>
      </div>
    );

    if (activityHref) {
      return (
        <a
          href={activityHref}
          target="_blank"
          rel="noopener noreferrer"
          className="block min-w-0 rounded-2xl hover:brightness-110 transition"
          title="Open activity"
        >
          {card}
        </a>
      );
    }

    return card;
  };

  return (
    <div className={`w-full space-y-2 text-left ${centered ? "max-w-md mx-auto" : ""}`}>
      {renderMusicCard()}

      {/* Automatic Live Game / App Activity Row */}
      {renderActivityCard()}
    </div>
  );
}
