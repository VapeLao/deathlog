"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Eye } from "lucide-react";
import type { ShowcaseProfileItem } from "@/lib/member-store";
import { DEFAULT_PROFILE_CONFIG, type ProfileConfig } from "@/lib/types";
import { officialBadgesToProfileBadges, type OfficialBadgeId } from "@/lib/badges";
import { ProfileExperience } from "@/components/profile/ProfileExperience";

const LAYOUT_LABELS: Record<string, string> = {
  "classic-glass": "Classic Glass",
  "lyrics-card": "Lyrics Card",
  "wide-split": "Wide Split",
  mosaic: "Mosaic",
  centered: "Centered",
  compact: "Compact",
  minimal: "Minimal",
  custom: "Freeform",
};

type SurfaceFxKind = "none" | "stars" | "shooting" | "rain" | "lightning" | "glitch" | "retro";

interface CuratedPresetSpec {
  slug: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  bannerUrl?: string;
  layout: ProfileConfig["appearance"]["layout"];
  cardColor?: string;
  glassOpacity?: number;
  borderRadius?: number;
  surfaceFx: SurfaceFxKind;
  surfaceFxSparkles?: boolean;
  bgColor?: string;
  bgGradientEnd?: string;
  socialStyle?: ProfileConfig["appearance"]["socialStyle"];
  badges: OfficialBadgeId[];
  socials: Array<{ platform: string; label: string; color: string }>;
  views: number;
  track?: {
    title: string;
    artist: string;
    coverUrl: string;
  };
}

function buildCuratedShowcaseItem(spec: CuratedPresetSpec): ShowcaseProfileItem {
  const isLyrics = spec.layout === "lyrics-card";
  const hasTrack = Boolean(spec.track);

  const config: ProfileConfig = {
    ...DEFAULT_PROFILE_CONFIG,
    profile: {
      ...DEFAULT_PROFILE_CONFIG.profile,
      username: spec.slug,
      displayName: spec.displayName,
      bio: spec.bio,
      avatarUrl: spec.avatarUrl,
      bannerUrl: spec.bannerUrl || "",
      showViewCounter: true,
      viewCounterPosition: "footer",
      viewCounterStyle: "minimal",
      viewCounterShowIcon: true,
      baseViews: spec.views,
    },
    intro: {
      ...DEFAULT_PROFILE_CONFIG.intro,
      enabled: false,
    },
    background: {
      ...DEFAULT_PROFILE_CONFIG.background,
      type: "gradient",
      color: spec.bgColor || "#06060A",
      gradientEnd: spec.bgGradientEnd || "#101018",
      effect: "none",
      mediaUrl: "",
      videoAudio: false,
    },
    appearance: {
      ...DEFAULT_PROFILE_CONFIG.appearance,
      layout: spec.layout,
      accentColor: "#FFFFFF",
      secondaryAccent: "#A1A1AA",
      cardColor: spec.cardColor || "#09090D",
      textColor: "#FFFFFF",
      iconColor: "#E4E4E7",
      glassOpacity: spec.glassOpacity ?? 0.72,
      glassBlur: 18,
      borderRadius: spec.borderRadius ?? 20,
      socialStyle: spec.socialStyle ?? (isLyrics ? "glass-pill" : "glass-icon"),
      hoverTilt: false,
      cardMotion: "none",
      mouseEffect: "none",
      customCursorEnabled: false,
      animatedTabTitle: false,
      audioReactive: false,
      overlayEffect: "none",
      profileShader: "none",
      cardSurface: {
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
        surfaceFx: spec.surfaceFx,
        surfaceFxOpacity: spec.surfaceFx === "shooting" ? 0.6 : spec.surfaceFx === "retro" ? 0.5 : 0.42,
        surfaceFxSparkles: Boolean(spec.surfaceFxSparkles),
      },
    },
    badges: officialBadgesToProfileBadges(spec.badges, []),
    socials: spec.socials.map((s, idx) => ({
      id: `cur-${spec.slug}-${s.platform}-${idx}`,
      platform: s.platform,
      label: s.label,
      url: "https://deathlog.lol",
      iconUrl: "",
      color: s.color,
      subtitle: "",
      visible: true,
      order: idx,
    })),
    music: {
      ...DEFAULT_PROFILE_CONFIG.music,
      showPlayer: hasTrack,
      sourceMode: "upload",
      playerStyle: isLyrics ? "lyrics" : "dock",
      playerPosition: "inline",
      showVisualizer: false,
      showPlaylistHeader: false,
      showScrubber: true,
      startCollapsed: false,
      styleSettings: isLyrics
        ? {
            lyrics: {
              lyricsVisibleLines: 4,
              lyricsTopProgress: true,
              lyricsAnimation: "smooth",
              lyricsGlow: true,
              lyricsGlowColor: "#FFFFFF",
              lyricsGlowIntensity: 0.9,
            },
          }
        : undefined,
      activePlaylistId: `pl-${spec.slug}`,
      playlists: hasTrack && spec.track
        ? [
            {
              id: `pl-${spec.slug}`,
              name: "Rotation",
              enabled: true,
              defaultVolume: 0.6,
              shuffle: false,
              repeat: "all",
              tracks: [
                {
                  id: `tr-${spec.slug}`,
                  title: spec.track.title,
                  artist: spec.track.artist,
                  audioUrl: "",
                  coverUrl: spec.track.coverUrl,
                  order: 0,
                },
              ],
            },
          ]
        : [],
    },
    discord: {
      ...DEFAULT_PROFILE_CONFIG.discord,
      enabled: false,
    },
  };

  return {
    slug: spec.slug,
    displayName: spec.displayName,
    layout: spec.layout,
    surfaceFx: spec.surfaceFx,
    views: spec.views,
    uid: 12,
    discordVerified: false,
    allowManualStatusDot: false,
    config,
    isReal: false,
  };
}

const CURATED_DESIGN_SHOWCASE: ShowcaseProfileItem[] = [
  buildCuratedShowcaseItem({
    slug: "lyrics-card",
    displayName: "vesper",
    bio: "midnight archive · synced lyrics & ambient glass",
    avatarUrl: "/fx/bw-avatar.webp",
    layout: "lyrics-card",
    surfaceFx: "shooting",
    badges: ["verified", "early", "donor"],
    socials: [
      { platform: "discord", label: "Discord", color: "#5865F2" },
      { platform: "github", label: "GitHub", color: "#E4E4E7" },
      { platform: "x", label: "X", color: "#E4E4E7" },
      { platform: "spotify", label: "Spotify", color: "#1DB954" },
    ],
    views: 4820,
    track: {
      title: "Starboy",
      artist: "The Weeknd",
      coverUrl: "/fx/track-fakemink.png",
    },
  }),
  buildCuratedShowcaseItem({
    slug: "classic-glass",
    displayName: "kuro",
    bio: "visual engineer · dark typography & sound design",
    avatarUrl: "/fx/drift-avatar.webp",
    bannerUrl: "/fx/drift-banner.gif",
    layout: "classic-glass",
    surfaceFx: "stars",
    surfaceFxSparkles: true,
    badges: ["verified", "early", "booster"],
    socials: [
      { platform: "discord", label: "Discord", color: "#5865F2" },
      { platform: "instagram", label: "Instagram", color: "#E1306C" },
      { platform: "tiktok", label: "TikTok", color: "#FFFFFF" },
      { platform: "spotify", label: "Spotify", color: "#1DB954" },
      { platform: "x", label: "X", color: "#E4E4E7" },
    ],
    views: 12340,
    track: {
      title: "Blue Bands",
      artist: "Weiland",
      coverUrl: "/fx/track-weiland.png",
    },
  }),
  buildCuratedShowcaseItem({
    slug: "wide-split",
    displayName: "sable",
    bio: "3D motion & shaders. building quiet corners of the web.",
    avatarUrl: "/fx/minimal-avatar.webp",
    layout: "wide-split",
    surfaceFx: "rain",
    badges: ["verified", "developer"],
    socials: [
      { platform: "github", label: "GitHub", color: "#E4E4E7" },
      { platform: "discord", label: "Discord", color: "#5865F2" },
      { platform: "x", label: "X", color: "#E4E4E7" },
      { platform: "youtube", label: "YouTube", color: "#FF0000" },
    ],
    views: 7490,
    track: {
      title: "Fever - Slowed",
      artist: "sweetiele",
      coverUrl: "/fx/track-sweetiele.png",
    },
  }),
  buildCuratedShowcaseItem({
    slug: "mosaic",
    displayName: "noctis",
    bio: "collector · soundcloud edits & pixel skins",
    avatarUrl: "/fx/deathlog-avatar.jpg",
    layout: "mosaic",
    surfaceFx: "retro",
    badges: ["donor", "booster"],
    socials: [
      { platform: "spotify", label: "Spotify", color: "#1DB954" },
      { platform: "discord", label: "Discord", color: "#5865F2" },
      { platform: "steam", label: "Steam", color: "#E4E4E7" },
      { platform: "twitch", label: "Twitch", color: "#9146FF" },
    ],
    views: 3190,
    track: {
      title: "Queen St",
      artist: "twentythree",
      coverUrl: "/fx/track-twentythree.png",
    },
  }),
  buildCuratedShowcaseItem({
    slug: "centered",
    displayName: "mira",
    bio: "monochrome photography · nocturnal playlists",
    avatarUrl: "/fx/bw-avatar.webp",
    layout: "centered",
    surfaceFx: "lightning",
    badges: ["verified", "early", "donor"],
    socials: [
      { platform: "instagram", label: "Instagram", color: "#E1306C" },
      { platform: "spotify", label: "Spotify", color: "#1DB954" },
      { platform: "discord", label: "Discord", color: "#5865F2" },
      { platform: "x", label: "X", color: "#E4E4E7" },
    ],
    views: 9120,
    track: {
      title: "Hush",
      artist: "archive",
      coverUrl: "/fx/cover-hush.jpg",
    },
  }),
  buildCuratedShowcaseItem({
    slug: "compact",
    displayName: "ryu",
    bio: "minimal links · lossless audio",
    avatarUrl: "/fx/minimal-avatar.webp",
    layout: "compact",
    surfaceFx: "glitch",
    badges: ["early", "booster"],
    socials: [
      { platform: "discord", label: "Discord", color: "#5865F2" },
      { platform: "github", label: "GitHub", color: "#E4E4E7" },
      { platform: "x", label: "X", color: "#E4E4E7" },
      { platform: "spotify", label: "Spotify", color: "#1DB954" },
    ],
    views: 2650,
    track: {
      title: "Patches",
      artist: "late shift",
      coverUrl: "/fx/cover-patches.jpeg",
    },
  }),
  buildCuratedShowcaseItem({
    slug: "minimal",
    displayName: "solis",
    bio: "editorial layouts · clean hairlines & silence",
    avatarUrl: "/fx/drift-avatar.webp",
    layout: "minimal",
    glassOpacity: 0.48,
    borderRadius: 16,
    surfaceFx: "none",
    badges: ["verified"],
    socials: [
      { platform: "x", label: "X", color: "#E4E4E7" },
      { platform: "instagram", label: "Instagram", color: "#E1306C" },
      { platform: "spotify", label: "Spotify", color: "#1DB954" },
    ],
    views: 5410,
  }),
];

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

/** Exact 17:14 aspect ratio stage dimensions per card layout so the real ProfileExperience fills cleanly. */
function getStageDims(layout: string): { w: number; h: number } {
  if (layout === "wide-split" || layout === "mosaic" || layout === "custom") {
    return { w: 918, h: 756 };
  }
  if (layout === "compact") {
    return { w: 578, h: 476 };
  }
  return { w: 748, h: 616 };
}

const ShowcasePreviewCard = React.memo(function ShowcasePreviewCard({
  item,
  isSignedIn,
  upright = false,
}: {
  item: ShowcaseProfileItem;
  isSignedIn: boolean;
  upright?: boolean;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [frameWidth, setFrameWidth] = useState(372);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const layoutLabel = LAYOUT_LABELS[item.layout] || "Classic Glass";
  const href = item.isReal
    ? `/${encodeURIComponent(item.slug)}`
    : isSignedIn
      ? "/custom"
      : "/register";

  const stage = getStageDims(item.layout);
  const scale = frameWidth / stage.w;

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      if (w > 40) setFrameWidth(w);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!upright) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: -ny * 9, ry: nx * 11 });
  };

  return (
    <Link
      href={href}
      onMouseMove={handleMove}
      onMouseLeave={() => upright && setTilt({ rx: 0, ry: 0 })}
      className={`group relative block text-left select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 rounded-[22px] ${
        upright ? "w-full" : "dl-showcase-card-3d w-[340px] sm:w-[376px] shrink-0"
      }`}
    >
      <div
        className={`relative overflow-hidden rounded-[22px] border border-white/[0.12] bg-[#060609] ${
          upright
            ? "transition-[transform,border-color,box-shadow] duration-300 ease-out group-hover:border-white/30 group-hover:shadow-[0_32px_70px_-20px_rgba(0,0,0,0.95),0_0_28px_-10px_rgba(255,255,255,0.16)]"
            : "dl-showcase-card-inner"
        }`}
        style={{
          boxShadow:
            "0 24px 60px -18px rgba(0,0,0,0.94), inset 0 1px 0 rgba(255,255,255,0.14)",
          ...(upright && (tilt.rx !== 0 || tilt.ry !== 0)
            ? {
                transform: `perspective(1000px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translate3d(0, -4px, 0)`,
              }
            : {}),
        }}
      >
        {/* Top Specular Hairline */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-30 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent opacity-65 transition-opacity duration-300 group-hover:opacity-100"
        />

        {/* REAL Live ProfileExperience Scaled Viewport (Pixel-Identical to /<slug> & /custom) */}
        <div
          ref={frameRef}
          className="relative w-full aspect-[17/14] overflow-hidden bg-[#050508]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none select-none absolute left-0 top-0 overflow-hidden"
            style={{
              width: `${stage.w}px`,
              height: `${stage.h}px`,
              transform: `scale(${scale.toFixed(4)})`,
              transformOrigin: "top left",
            }}
          >
            <ProfileExperience
              config={item.config}
              totalViews={item.views}
              previewMode
              fullScreenPreview
              staticPreview
              disableContainerTilt
              profileSlug={item.isReal ? item.slug : undefined}
              uid={item.uid}
              discordVerified={item.discordVerified}
              allowManualStatusDot={item.allowManualStatusDot}
            />
          </div>
        </div>

        {/* Clean Unboxed Metadata Footer */}
        <div className="relative z-20 flex items-center justify-between gap-2 border-t border-white/[0.08] bg-[#07070B]/95 px-4 py-2.5 text-[11px]">
          <div className="flex items-center gap-1.5 min-w-0 text-zinc-400">
            <span className="truncate font-mono text-zinc-100">
              {item.isReal ? `/${item.slug}` : layoutLabel}
            </span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span className="truncate text-zinc-500">
              {item.isReal
                ? layoutLabel
                : item.surfaceFx !== "none"
                  ? `${item.surfaceFx} fx`
                  : "card design"}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 text-zinc-400 tabular-nums">
            {item.views > 0 && (
              <span className="inline-flex items-center gap-1 font-mono text-[10.5px]">
                <Eye className="h-3 w-3 text-zinc-500" />
                {formatCompactCount(item.views)}
              </span>
            )}
            <ArrowUpRight className="h-3.5 w-3.5 text-zinc-500 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-white" />
          </div>
        </div>
      </div>
    </Link>
  );
});

export function DiagonalShowcaseWall({
  realProfiles,
  isSignedIn,
}: {
  realProfiles: ShowcaseProfileItem[];
  isSignedIn: boolean;
}) {
  // Combine real published community profiles first, then fill with curated card design previews
  const galleryItems = useMemo(() => {
    const merged: ShowcaseProfileItem[] = [...realProfiles];
    for (const design of CURATED_DESIGN_SHOWCASE) {
      if (merged.length >= 10) break;
      merged.push(design);
    }
    return merged;
  }, [realProfiles]);

  // Split items cleanly across 2 rich counter-drifting diagonal lanes (5 cards × 2 = 10 per lane)
  const lanes = useMemo(() => {
    const src = galleryItems.length > 0 ? galleryItems : CURATED_DESIGN_SHOWCASE;
    const buildLane = (offset: number) => {
      const base: ShowcaseProfileItem[] = [];
      for (let i = 0; i < 5; i++) {
        base.push(src[(i + offset) % src.length]);
      }
      return [...base, ...base];
    };
    return [buildLane(0), buildLane(3)];
  }, [galleryItems]);

  return (
    <section
      id="showcase"
      data-showcase-section
      className="relative z-10 mt-6 sm:mt-10 w-full"
    >
      {/* FULL-BLEED 3D DIAGONAL PERSPECTIVE STAGE */}
      <div
        className="dl-showcase-stage relative w-full overflow-hidden py-14 sm:py-20"
        style={{
          perspective: "1750px",
          maskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, black 7%, black 93%, transparent 100%)",
        }}
      >
        {/* Ambient Center Glow behind the 3D wall */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[420px] w-[780px] rounded-full opacity-25 blur-[110px]"
          style={{
            background:
              "radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 55%, transparent 75%)",
          }}
        />

        {/* Top & Bottom Edge Fade Masks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-20 bg-gradient-to-b from-black via-black/60 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-24 bg-gradient-to-t from-black via-black/70 to-transparent"
        />

        {/* 3D Tilted Diagonal Plane */}
        <div
          className="relative mx-auto -my-2 flex flex-col gap-6 sm:gap-7"
          style={{
            transform: "rotateX(15deg) rotateY(-8.5deg) rotateZ(-8deg) scale(1.05)",
          }}
        >
          {/* Lane 1 — Drifts Left (pauses independently on hover) */}
          <div className="flex w-max gap-5 sm:gap-6 dl-showcase-lane-left">
            {lanes[0].map((item, idx) => (
              <ShowcasePreviewCard
                key={`l1-${item.slug}-${idx}`}
                item={item}
                isSignedIn={isSignedIn}
              />
            ))}
          </div>

          {/* Lane 2 — Drifts Right (pauses independently on hover) */}
          <div className="flex w-max gap-5 sm:gap-6 dl-showcase-lane-right">
            {lanes[1].map((item, idx) => (
              <ShowcasePreviewCard
                key={`l2-${item.slug}-${idx}`}
                item={item}
                isSignedIn={isSignedIn}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
