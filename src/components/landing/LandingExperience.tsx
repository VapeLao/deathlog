"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowRight,
  BarChart3,
  Link2,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Sparkles,
  User,
  Volume2,
  VolumeX,
} from "lucide-react";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { PROFILE_FONTS, type ProfileFontOption } from "@/lib/fonts";
import { ProfileFontLoader } from "@/components/studio/FontPicker";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteChrome";
import type { ScrollMotionBus } from "./DeathlogWebGLScene";

const DeathlogWebGLScene = dynamic(
  () => import("./DeathlogWebGLScene").then((m) => m.DeathlogWebGLScene),
  { ssr: false }
);

interface Props {
  ownerUsername: string;
  isSignedIn: boolean;
}

type StudioTab = "profile" | "appearance" | "music" | "links" | "analytics";
type AudioMode = "Dock" | "Mini" | "Volume" | "Hidden";

const FAQS = [
  {
    q: "What is deathlog.lol?",
    a: "A dark-aesthetic bio page platform built for custom profiles with live Discord & Spotify presence, 4-mode background audio, custom browser tab & favicon, 14 fonts, and real visitor analytics.",
  },
  {
    q: "Is deathlog.lol free to use?",
    a: "Yes. Creating your account, claiming your handle, syncing Discord, using frosted glass, shaders, ambient effects, and uploading background audio are free forever.",
  },
  {
    q: "How does Discord presence sync work?",
    a: "Connect your Discord account inside Settings with one click. You automatically join the official server and your live status, avatar decoration, game activity, and Spotify track stay synced.",
  },
  {
    q: "What is included in Lifetime Premium?",
    a: "Lifetime Premium is currently $3.99 one-time (down from $6.99) and unlocks 60fps audio-reactive glow, Spotify/SoundCloud/YouTube embeds, animated bios, all 14 fonts, animated browser tabs, pinned CTA buttons, and HD video backgrounds.",
  },
  {
    q: "Can I make my background music invisible?",
    a: "Yes. Pick Hidden mode in the Music Player tab to play background audio cleanly with zero visible player bars on your page.",
  },
  {
    q: "Can I customize my browser tab icon and name?",
    a: "Yes. Inside Interface you can upload your own custom favicon (.PNG/.ICO/.WEBP), set any top tab title, and enable animated typewriter tab text.",
  },
];

const DEMO_TRACKS = [
  {
    title: "Night, Blooming Jasmine.",
    artist: "fakemink",
    len: "2:34",
    cover: "/fx/track-fakemink.png",
  },
  {
    title: "Fever - Slowed",
    artist: "sweetiele",
    len: "3:12",
    cover: "/fx/track-sweetiele.png",
  },
  {
    title: "Queen St",
    artist: "twentythree",
    len: "2:48",
    cover: "/fx/track-twentythree.png",
  },
  {
    title: "Blue Bands",
    artist: "Weiland",
    len: "2:55",
    cover: "/fx/track-weiland.png",
  },
];

type CardFxMode = "stars" | "shooting" | "rain" | "lightning" | "glitch" | "retro";

const CARD_FX_OPTIONS: { id: CardFxMode; label: string }[] = [
  { id: "stars", label: "Stars" },
  { id: "shooting", label: "Shooting" },
  { id: "rain", label: "Rain" },
  { id: "lightning", label: "Lightning" },
  { id: "glitch", label: "Glitch" },
  { id: "retro", label: "Retro" },
];

const STUDIO_FONTS: readonly ProfileFontOption[] = PROFILE_FONTS;

function VerifiedStarIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="m8.6 22.5-1.9-3.2-3.6-.8.35-3.7L1 12l2.45-2.8-.35-3.7 3.6-.8 1.9-3.2L12 2.95l3.4-1.45 1.9 3.2 3.6.8-.35 3.7L23 12l-2.45 2.8.35 3.7-3.6.8-1.9 3.2-3.4-1.45zm2.35-6.95L16.6 9.9l-1.4-1.45-4.25 4.25-2.15-2.1L7.4 12z" />
    </svg>
  );
}

function CrownBadgeIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
    </svg>
  );
}

function DiamondBadgeIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.2 3h11.6L22 8.7 12 21 2 8.7 6.2 3zm1.4 2L5.1 8.4h13.8L16.4 5H7.6z" />
    </svg>
  );
}

function BoltBadgeIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13 2L4 14h7l-1 8 10-12h-7l0-8z" />
    </svg>
  );
}

export function LandingExperience({ isSignedIn }: Props) {
  const router = useRouter();
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [claimHandle, setClaimHandle] = useState("");
  const [bottomHandle, setBottomHandle] = useState("");

  // Interactive Studio State
  const [studioTab, setStudioTab] = useState<StudioTab>("profile");
  const [audioMode, setAudioMode] = useState<AudioMode>("Dock");
  const [activeTrackIdx, setActiveTrackIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [volumePct, setVolumePct] = useState(75);
  const [trackProgress, setTrackProgress] = useState(42);
  const [cardBlur, setCardBlur] = useState(24);
  const [glowStrength, setGlowStrength] = useState(72);
  const [activeLayout, setActiveLayout] = useState<"Centered" | "Split">("Centered");
  const [activeFont, setActiveFont] = useState(STUDIO_FONTS[0]);
  const [cardFx, setCardFx] = useState<CardFxMode>("stars");
  const [sparklesOn, setSparklesOn] = useState(true);
  const [publishedFlash, setPublishedFlash] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stageInnerRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const motionBus = useRef<ScrollMotionBus>({
    scrollProgress: 0,
    scrollVelocity: 0,
    pointerX: 0,
    pointerY: 0,
  });

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      motionBus.current.pointerX = (e.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      motionBus.current.pointerY = -(e.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          motionBus.current.scrollProgress = self.progress;
          motionBus.current.scrollVelocity = Math.max(-2, Math.min(2, self.getVelocity() / 1600));
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${self.progress})`;
          }
        },
      });

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const intro = gsap.timeline({ defaults: { ease: "power4.out" } });
        intro
          .from("[data-hero-line]", {
            y: 26,
            opacity: 0,
            duration: 0.72,
            stagger: 0.08,
            clearProps: "all",
          })
          .from(
            "[data-hero-copy]",
            { y: 16, opacity: 0, duration: 0.58, stagger: 0.06, clearProps: "all" },
            "-=0.45"
          )
          .from(
            "[data-stage-studio]",
            { y: 26, opacity: 0, duration: 0.7, clearProps: "opacity,transform" },
            "-=0.4"
          )
          .from(
            "[data-stage-front]",
            { y: 32, opacity: 0, duration: 0.7, clearProps: "opacity,transform" },
            "-=0.58"
          );

        mm.add("(min-width: 1024px)", () => {
          const heroParallax = gsap.timeline({
            scrollTrigger: {
              trigger: "[data-hero-section]",
              start: "top top",
              end: "bottom top",
              scrub: 0.8,
            },
          });

          heroParallax
            .to("[data-stage-studio]", { y: -20, ease: "none" }, 0)
            .to("[data-stage-front]", { y: -32, ease: "none" }, 0);
        });
      });
    }, root);

    return () => ctx.revert();
  }, []);

  // Advance demo progress bar smoothly while playing
  useEffect(() => {
    if (!isPlaying) return;
    const t = setInterval(() => {
      setTrackProgress((p) => (p >= 100 ? 0 : p + 1));
    }, 600);
    return () => clearInterval(t);
  }, [isPlaying]);

  const handlePrevTrack = () => {
    setActiveTrackIdx((i) => (i - 1 + DEMO_TRACKS.length) % DEMO_TRACKS.length);
    setTrackProgress(0);
    setIsPlaying(true);
  };

  const handleNextTrack = () => {
    setActiveTrackIdx((i) => (i + 1) % DEMO_TRACKS.length);
    setTrackProgress(0);
    setIsPlaying(true);
  };

  const handleStageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    const inner = stageInnerRef.current;
    if (!rect || !inner) return;
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    inner.style.transform = `perspective(1500px) rotateY(${(nx * 2.8).toFixed(2)}deg) rotateX(${(-ny * 2).toFixed(2)}deg)`;
  };

  const handleStageLeave = () => {
    if (stageInnerRef.current) {
      stageInnerRef.current.style.transform = "perspective(1500px) rotateY(0deg) rotateX(0deg)";
    }
  };

  const handleClaimSubmit = (raw: string) => (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = raw.trim().replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "");
    router.push(cleaned ? `/register?u=${encodeURIComponent(cleaned)}` : "/register");
  };

  const triggerPublishFlash = () => {
    setPublishedFlash(true);
    setTimeout(() => setPublishedFlash(false), 1400);
  };

  const currentTrack = DEMO_TRACKS[activeTrackIdx];
  const previewHandle =
    claimHandle.trim().replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "") || "user";

  return (
    <div
      ref={rootRef}
      className="min-h-[100dvh] bg-black text-[#f4f4f6] relative overflow-x-hidden selection:bg-white/25 selection:text-white"
    >
      {/* Ultra-thin White Scroll Progress Hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 right-0 h-[1.5px] z-[60] bg-white/[0.04]"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full bg-gradient-to-r from-zinc-600 via-zinc-200 to-white origin-left"
          style={{ transform: "scaleX(0)" }}
        />
      </div>

      {/* Pure Monochrome Ambient Light Beams */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 68% 42% at 50% -8%, rgba(255, 255, 255, 0.085), transparent 64%), radial-gradient(ellipse 46% 32% at 80% 18%, rgba(255, 255, 255, 0.04), transparent 60%), linear-gradient(180deg, #040405 0%, #000000 55%, #020203 100%)",
        }}
      />

      {/* Subtle Diagonal Light Ray in Hero */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[760px] z-[1] overflow-hidden"
        style={{
          maskImage: "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
        }}
      >
        <div
          className="absolute -top-32 left-1/2 -translate-x-1/2 w-[1100px] h-[560px] opacity-35"
          style={{
            background:
              "conic-gradient(from 195deg at 50% 0%, transparent 0deg, rgba(255,255,255,0.14) 24deg, transparent 52deg, rgba(255,255,255,0.08) 78deg, transparent 110deg)",
            filter: "blur(36px)",
          }}
        />
      </div>

      {/* Monochrome WebGL Snowfall */}
      <DeathlogWebGLScene motionBus={motionBus} />

      {/* Shared Fixed Header + Gradual Blur */}
      <SiteHeader isSignedIn={isSignedIn} />

      {/* HERO SECTION */}
      <section
        data-hero-section
        className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 pt-32 sm:pt-36 pb-16"
      >
        <div className="mx-auto max-w-2xl text-center">
          {/* Glowing Editorial Headline */}
          <h1 className="font-brand text-[38px] sm:text-[58px] font-semibold tracking-[-0.035em] leading-[1.04] text-white dl-glow-text">
            <span data-hero-line className="block">
              Leave your mark.
            </span>
            <span
              data-hero-line
              className="font-serif-accent text-[42px] sm:text-[62px] leading-[1.04] bg-gradient-to-t from-zinc-300 via-white to-white bg-clip-text text-transparent dl-glow-strong inline-block pr-1.5"
            >
              Make it yours.
            </span>
          </h1>

          <p
            data-hero-copy
            className="mx-auto mt-5 max-w-[490px] text-[14.5px] sm:text-[16px] leading-relaxed text-zinc-400"
          >
            Build a monochrome bio page with live Discord &amp; Spotify presence, custom browser
            tabs, and 4-mode audio — <span className="text-zinc-200 italic">completely free</span>.
          </p>

          {/* Inline Glass Claim Bar */}
          <form
            data-hero-copy
            onSubmit={handleClaimSubmit(claimHandle)}
            className="mx-auto mt-8 max-w-[410px]"
          >
            <div className="dl-glass-pill flex items-center rounded-full p-1.5 transition focus-within:border-white/30 focus-within:bg-white/[0.07]">
              <span className="shrink-0 pl-3.5 font-mono text-[13px] text-zinc-400 select-none">
                deathlog.lol/
              </span>
              <input
                type="text"
                value={claimHandle}
                onChange={(e) => setClaimHandle(e.target.value)}
                placeholder="you"
                aria-label="Claim username"
                className="min-w-0 flex-1 bg-transparent px-1 text-[13.5px] text-white placeholder:text-zinc-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-white px-4 text-[13px] font-semibold text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_24px_rgba(255,255,255,0.22)] transition hover:bg-zinc-200 active:scale-[0.98] cursor-pointer"
              >
                Claim
              </button>
            </div>
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11.5px] text-zinc-500">
              <span>Free forever</span>
              <span aria-hidden="true">·</span>
              <span>No card needed</span>
              <span aria-hidden="true">·</span>
              <Link
                href="/upgrades"
                className="text-zinc-300 underline decoration-white/20 underline-offset-4 transition hover:text-white hover:decoration-white/60"
              >
                Lifetime Premium $3.99
              </Link>
            </div>
          </form>
        </div>

        {/* 3D INTERACTIVE MONOCHROME GLASS STAGE */}
        <div
          ref={stageRef}
          onMouseMove={handleStageMove}
          onMouseLeave={handleStageLeave}
          className="relative mt-14 sm:mt-18"
        >
          <div
            ref={stageInnerRef}
            className="relative grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-6 items-center transition-transform duration-300 ease-out"
            style={{ transform: "perspective(1500px) rotateY(0deg) rotateX(0deg)" }}
          >
            {/* LEFT 7 COLS: Interactive Glass Studio Window (No boring 3 stat tiles!) */}
            <div
              data-stage-studio
              className="lg:col-span-7 relative z-10 select-none lg:[transform:perspective(1200px)_rotateY(6deg)_rotateX(2deg)] transition-transform duration-500 hover:lg:[transform:perspective(1200px)_rotateY(1.5deg)_rotateX(0deg)]"
            >
              <div className="dl-glass-elevated rounded-3xl overflow-hidden">
                {/* Window Chrome */}
                <div className="px-4 py-3 border-b border-white/[0.08] bg-black/55 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src="/logo.png?v=6"
                      alt=""
                      className="w-5 h-5 object-contain shrink-0"
                    />
                    <span className="text-xs font-semibold text-white">deathlog.lol</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] text-zinc-500 hidden sm:inline">
                      Live Studio Editor
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-white/15" />
                      <span className="w-2 h-2 rounded-full bg-white/30" />
                      <span className="w-2 h-2 rounded-full bg-white" />
                    </div>
                  </div>
                </div>

                {/* Dashboard Body — Responsive horizontal tab bar on mobile, left sidebar on sm+ */}
                <div className="flex flex-col sm:grid sm:grid-cols-12 min-h-[370px]">
                  {/* Sidebar / Mobile Tab Strip */}
                  <div className="sm:col-span-3 border-b sm:border-b-0 sm:border-r border-white/[0.08] p-2.5 sm:p-3 flex sm:flex-col justify-between gap-2 bg-black/35">
                    <div className="flex sm:flex-col gap-1 overflow-x-auto no-scrollbar sm:space-y-1">
                      {(
                        [
                          { id: "profile", label: "Profile", icon: User },
                          { id: "appearance", label: "Glass & Font", icon: Palette },
                          { id: "music", label: "Music", icon: Music },
                          { id: "links", label: "Links", icon: Link2 },
                          { id: "analytics", label: "Analytics", icon: BarChart3 },
                        ] as const
                      ).map((item) => {
                        const Icon = item.icon;
                        const active = studioTab === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setStudioTab(item.id)}
                            className={`shrink-0 sm:w-full flex items-center gap-2 px-2.5 py-2 rounded-xl text-[11.5px] font-medium transition cursor-pointer focus:outline-none ${
                              active
                                ? "bg-white/[0.12] text-white border border-white/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                                : "text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent"
                            }`}
                          >
                            <Icon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                active ? "text-white" : "text-zinc-500"
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </button>
                        );
                      })}
                    </div>

                    <button
                      type="button"
                      onClick={triggerPublishFlash}
                      className={`hidden sm:block mt-4 w-full rounded-xl border px-2.5 py-2 text-[11px] font-semibold transition cursor-pointer focus:outline-none ${
                        publishedFlash
                          ? "bg-white border-white text-black"
                          : "border-white/20 bg-white/[0.08] hover:bg-white/[0.16] text-white"
                      }`}
                    >
                      {publishedFlash ? "Published ✓" : "Publish Live"}
                    </button>
                  </div>

                  {/* Right Dynamic Panel */}
                  <div className="sm:col-span-9 p-4 sm:p-5 flex flex-col justify-between gap-4 bg-black/20">
                    {studioTab === "profile" && (
                      <>
                        {/* Interactive Atmosphere FX & Font Controls */}
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-white">
                              Effects &amp; Typography
                            </span>
                            <button
                              type="button"
                              onClick={() => setSparklesOn((v) => !v)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-mono text-[10px] transition cursor-pointer ${
                                sparklesOn
                                  ? "border-white/30 bg-white/[0.14] text-white"
                                  : "border-white/10 bg-white/[0.02] text-zinc-500"
                              }`}
                            >
                              <Sparkles className="w-3 h-3" />
                              <span>Sparkles: {sparklesOn ? "ON" : "OFF"}</span>
                            </button>
                          </div>

                          {/* 6 Real Atmospheric Effects */}
                          <div className="grid grid-cols-3 gap-1.5">
                            {CARD_FX_OPTIONS.map((fx) => (
                              <button
                                key={fx.id}
                                type="button"
                                onClick={() => setCardFx(fx.id)}
                                className={`py-1.5 rounded-lg text-[11px] font-medium border transition cursor-pointer ${
                                  cardFx === fx.id
                                    ? "border-white bg-white text-black font-semibold"
                                    : "border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:text-white"
                                }`}
                              >
                                {fx.label}
                              </button>
                            ))}
                          </div>

                          {/* Instant Font Switcher (70+ Fonts) */}
                          <div className="space-y-1.5">
                            <ProfileFontLoader fontId={activeFont.id} />
                            <div className="grid grid-cols-4 gap-1.5">
                              {STUDIO_FONTS.slice(0, 4).map((f) => (
                                <button
                                  key={f.id}
                                  type="button"
                                  onClick={() => setActiveFont(f)}
                                  style={{ fontFamily: f.css }}
                                  className={`py-1.5 rounded-lg text-[11px] border transition cursor-pointer truncate px-1 ${
                                    activeFont.id === f.id
                                      ? "border-white/35 bg-white/[0.14] text-white font-semibold"
                                      : "border-white/[0.08] bg-white/[0.025] text-zinc-400 hover:text-white"
                                  }`}
                                >
                                  {f.label}
                                </button>
                              ))}
                            </div>
                            <select
                              aria-label="Choose from 70+ fonts"
                              value={activeFont.id}
                              onChange={(e) => {
                                const hit = STUDIO_FONTS.find((f) => f.id === e.target.value);
                                if (hit) setActiveFont(hit);
                              }}
                              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0B0E] px-2.5 py-1.5 text-[11px] text-zinc-200 outline-none focus:border-white/30 cursor-pointer"
                            >
                              {STUDIO_FONTS.map((f) => (
                                <option key={f.id} value={f.id} className="bg-[#0B0B0E] text-white">
                                  {f.label} ({f.category})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Activity Curve */}
                        <div className="rounded-xl border border-white/[0.08] bg-black/50 p-3.5 flex-1 flex flex-col justify-between">
                          <div className="flex items-center justify-between text-[11px] mb-2">
                            <span className="text-zinc-200 font-medium">Profile Activity</span>
                            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] text-zinc-300">
                              <span className="w-1.5 h-1.5 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]" />
                              Live Sync
                            </span>
                          </div>
                          <svg
                            viewBox="0 0 360 84"
                            className="w-full h-[74px] overflow-visible"
                            preserveAspectRatio="none"
                          >
                            <defs>
                              <linearGradient id="dlMonoFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
                                <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                              </linearGradient>
                            </defs>
                            <path
                              d="M0 68 C45 60, 70 42, 115 48 C155 54, 185 24, 230 28 C275 32, 305 14, 360 10 L360 84 L0 84 Z"
                              fill="url(#dlMonoFill)"
                            />
                            <path
                              d="M0 68 C45 60, 70 42, 115 48 C155 54, 185 24, 230 28 C275 32, 305 14, 360 10"
                              fill="none"
                              stroke="#ffffff"
                              strokeWidth="2"
                              strokeLinecap="round"
                            />
                            <circle cx="230" cy="28" r="3" fill="#ffffff" />
                            <circle cx="360" cy="10" r="3.5" fill="#ffffff" />
                          </svg>
                        </div>
                      </>
                    )}

                    {studioTab === "appearance" && (
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">
                            Glass, Layout &amp; Glow
                          </span>
                          <span className="font-mono text-[10px] text-zinc-400">Live Preview</span>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {(["Centered", "Split"] as const).map((layout) => (
                            <button
                              key={layout}
                              type="button"
                              onClick={() => setActiveLayout(layout)}
                              className={`py-2 rounded-xl text-[11.5px] font-medium border transition cursor-pointer ${
                                activeLayout === layout
                                  ? "border-white/35 bg-white/[0.14] text-white"
                                  : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-white"
                              }`}
                            >
                              {layout} Card
                            </button>
                          ))}
                        </div>

                        <div className="space-y-3.5 rounded-xl border border-white/[0.08] bg-black/45 p-4">
                          <label className="block space-y-1.5">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-zinc-400">Glass Blur</span>
                              <span className="font-mono text-white">{cardBlur}px</span>
                            </div>
                            <input
                              type="range"
                              min={6}
                              max={36}
                              value={cardBlur}
                              onChange={(e) => setCardBlur(Number(e.target.value))}
                              className="w-full ios-slider"
                            />
                          </label>
                          <label className="block space-y-1.5">
                            <div className="flex justify-between text-[11px]">
                              <span className="text-zinc-400">Edge Glow</span>
                              <span className="font-mono text-white">{glowStrength}%</span>
                            </div>
                            <input
                              type="range"
                              min={10}
                              max={100}
                              value={glowStrength}
                              onChange={(e) => setGlowStrength(Number(e.target.value))}
                              className="w-full ios-slider"
                            />
                          </label>
                        </div>
                      </div>
                    )}

                    {studioTab === "music" && (
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">Music Player</span>
                          <span className="font-mono text-[10px] text-zinc-400">
                            {isPlaying ? "Playing" : "Paused"} · {audioMode}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-1.5">
                          {(["Dock", "Mini", "Volume", "Hidden"] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => setAudioMode(mode)}
                              className={`py-2 rounded-lg text-[10.5px] font-medium border transition cursor-pointer ${
                                audioMode === mode
                                  ? "border-white bg-white text-black font-semibold"
                                  : "border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-white"
                              }`}
                            >
                              {mode}
                            </button>
                          ))}
                        </div>

                        {/* Interactive Volume Control inside Studio */}
                        <div className="rounded-xl border border-white/[0.08] bg-black/45 px-3 py-2 flex items-center gap-2.5">
                          <button
                            type="button"
                            onClick={() => setIsMuted((m) => !m)}
                            aria-label={isMuted ? "Unmute" : "Mute"}
                            className="text-zinc-300 hover:text-white transition cursor-pointer shrink-0"
                          >
                            {isMuted || volumePct === 0 ? (
                              <VolumeX className="w-3.5 h-3.5" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={isMuted ? 0 : volumePct}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              setVolumePct(v);
                              if (v > 0) setIsMuted(false);
                            }}
                            aria-label="Music volume"
                            className="w-full ios-slider"
                          />
                          <span className="font-mono text-[10px] text-zinc-400 w-7 text-right shrink-0">
                            {isMuted ? "0%" : `${volumePct}%`}
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          {DEMO_TRACKS.map((track, idx) => {
                            const selected = activeTrackIdx === idx;
                            return (
                              <button
                                key={track.title}
                                type="button"
                                onClick={() => {
                                  if (selected) {
                                    setIsPlaying((p) => !p);
                                  } else {
                                    setActiveTrackIdx(idx);
                                    setTrackProgress(0);
                                    setIsPlaying(true);
                                  }
                                }}
                                className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl border text-left transition cursor-pointer ${
                                  selected
                                    ? "border-white/25 bg-white/[0.09] text-white"
                                    : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:text-white"
                                }`}
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <div className="relative w-7 h-7 rounded-full overflow-hidden border border-white/15 shrink-0">
                                    <img
                                      src={track.cover}
                                      alt={track.title}
                                      className="w-full h-full object-cover"
                                    />
                                    <span className="absolute inset-0 bg-black/45 flex items-center justify-center">
                                      {selected && isPlaying ? (
                                        <Pause className="w-3 h-3 text-white fill-white" />
                                      ) : (
                                        <Play className="w-3 h-3 text-white fill-white ml-0.5" />
                                      )}
                                    </span>
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[11.5px] font-medium truncate leading-tight">
                                      {track.title}
                                    </div>
                                    <div className="text-[10px] text-zinc-500 truncate leading-tight">
                                      {track.artist}
                                    </div>
                                  </div>
                                </div>
                                <span className="font-mono text-[10px] text-zinc-500 shrink-0 pl-2">
                                  {track.len}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {studioTab === "links" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">Social Platforms</span>
                          <span className="font-mono text-[10px] text-zinc-400">
                            Original Icons
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            { p: "discord", label: "Discord", handle: "discord.gg/rJCVxDmkm" },
                            { p: "spotify", label: "Spotify", handle: "Live Now Playing" },
                            { p: "instagram", label: "Instagram", handle: "@deathlog" },
                            { p: "tiktok", label: "TikTok", handle: "@deathlog.lol" },
                          ].map((row) => (
                            <div
                              key={row.p}
                              className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-3"
                            >
                              <SocialPlatformIcon
                                platform={row.p}
                                className="w-4 h-4 text-white shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="text-[11.5px] font-medium text-white">
                                  {row.label}
                                </div>
                                <div className="text-[10px] text-zinc-500 truncate">
                                  {row.handle}
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {studioTab === "analytics" && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-white">
                            Visitor Telemetry
                          </span>
                          <span className="font-mono text-[10px] text-zinc-400">Real-Time</span>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { k: "Views", v: "Unique" },
                            { k: "Clicks", v: "Per Link" },
                            { k: "World Map", v: "176 Countries" },
                          ].map((m) => (
                            <div
                              key={m.k}
                              className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3"
                            >
                              <div className="text-[10px] text-zinc-500">{m.k}</div>
                              <div className="font-mono text-xs text-white mt-1">{m.v}</div>
                            </div>
                          ))}
                        </div>
                        <div className="rounded-xl border border-white/[0.08] bg-black/45 p-3.5 text-xs text-zinc-400 leading-relaxed">
                          Track real deduplicated page views, referrers, and outbound social link
                          clicks directly inside your dashboard.
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT 5 COLS: Rich Atmospheric Monochrome Glass Profile Card with User's B&W Avatar */}
            <div className="lg:col-span-5 relative flex items-center justify-center">
              {/* Ambient White Halo */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute w-80 h-80 rounded-full blur-3xl transition-opacity duration-300"
                style={{
                  background: "radial-gradient(circle, rgba(255,255,255,0.22), transparent 68%)",
                  opacity: glowStrength / 100,
                }}
              />

              <div
                data-stage-front
                style={{
                  fontFamily: activeFont.css,
                  backdropFilter: `blur(${cardBlur}px)`,
                  WebkitBackdropFilter: `blur(${cardBlur}px)`,
                  boxShadow: `0 32px 95px -20px rgba(0,0,0,0.96), 0 0 ${Math.round(
                    glowStrength * 0.8
                  )}px -18px rgba(255,255,255,${(glowStrength / 230).toFixed(
                    2
                  )}), inset 0 1px 0 rgba(255,255,255,0.22)`,
                }}
                className="relative z-20 w-full max-w-[385px] rounded-[30px] border border-white/20 bg-[#070709]/85 overflow-hidden transition-all duration-300 lg:[transform:perspective(1200px)_rotateY(-6deg)_rotateX(2deg)] hover:lg:[transform:perspective(1200px)_rotateY(-1.5deg)_rotateX(0deg)]"
              >
                {/* Clean Monochrome Light-Streaks Backdrop (No Butterfly!) + Selectable FX */}
                <img
                  src="/fx/light-streaks.png"
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute inset-x-0 top-0 h-44 w-full object-cover grayscale contrast-125 opacity-35"
                  style={{
                    maskImage:
                      "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.45) 60%, transparent 100%)",
                    WebkitMaskImage:
                      "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.45) 60%, transparent 100%)",
                  }}
                />
                {cardFx === "stars" && (
                  <img
                    src="/fx/flying-stars.gif"
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-screen"
                  />
                )}
                {cardFx === "shooting" && (
                  <img
                    src="/fx/shooting-stars.gif"
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-45 mix-blend-screen"
                  />
                )}
                {cardFx === "rain" && (
                  <img
                    src="/fx/rain.gif"
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-screen grayscale"
                  />
                )}
                {cardFx === "lightning" && (
                  <img
                    src="/fx/lightning.gif"
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-40 mix-blend-screen grayscale"
                  />
                )}
                {cardFx === "glitch" && (
                  <img
                    src="/fx/glitch.gif"
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-screen grayscale"
                  />
                )}
                {cardFx === "retro" && (
                  <img
                    src="/fx/retro.gif"
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30 mix-blend-screen grayscale"
                  />
                )}

                <div className="relative z-10 p-6 sm:p-7">
                  {/* Minimal Interactive Profile Preview (No light/deathlog.lol pill; editable directly) */}
                  <div
                    className={`flex ${
                      activeLayout === "Split"
                        ? "flex-row items-center gap-4 text-left"
                        : "flex-col items-center text-center"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-20 h-20 rounded-2xl border border-white/15 bg-white/[0.04] overflow-hidden flex items-center justify-center shadow-[0_0_24px_rgba(255,255,255,0.1)]">
                        <User className="w-8 h-8 text-zinc-300" />
                      </div>
                      {sparklesOn && (
                        <img
                          src="/fx/white_sparkles.gif"
                          alt=""
                          draggable={false}
                          className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] object-cover mix-blend-screen opacity-80"
                        />
                      )}
                    </div>

                    <div className={activeLayout === "Split" ? "min-w-0 flex-1" : "mt-4 w-full"}>
                      <div
                        className={`inline-flex items-center gap-1.5 ${
                          activeLayout === "Split" ? "justify-start" : "justify-center"
                        }`}
                      >
                        <input
                          type="text"
                          value={claimHandle}
                          onChange={(e) =>
                            setClaimHandle(e.target.value.replace(/[^a-zA-Z0-9._-]/g, "").slice(0, 20))
                          }
                          placeholder="user"
                          aria-label="Preview username"
                          className={`bg-transparent text-2xl font-semibold text-white placeholder:text-white outline-none w-36 border-b border-transparent focus:border-white/25 transition ${
                            activeLayout === "Split" ? "text-left" : "text-center"
                          }`}
                          style={{ textShadow: "0 0 18px rgba(255,255,255,0.65)" }}
                        />
                      </div>

                      {/* Clean Borderless Floating Badges */}
                      <div
                        className={`mt-2 flex items-center gap-2.5 ${
                          activeLayout === "Split" ? "justify-start" : "justify-center"
                        }`}
                      >
                        <span title="Verified" className="text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]">
                          <VerifiedStarIcon className="w-4 h-4" />
                        </span>
                        <span title="Early" className="text-white/90 drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">
                          <CrownBadgeIcon className="w-4 h-4" />
                        </span>
                        <span title="Premium" className="text-white/90 drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">
                          <DiamondBadgeIcon className="w-4 h-4" />
                        </span>
                        <span title="Donator" className="text-white/90 drop-shadow-[0_0_8px_rgba(255,255,255,0.4)]">
                          <BoltBadgeIcon className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Functional Audio Player Modes: Dock / Mini / Volume / Hidden */}
                  {audioMode === "Dock" && (
                    <div className="mt-5 rounded-2xl border border-white/[0.12] bg-black/55 px-3.5 py-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={currentTrack.cover}
                            alt={currentTrack.title}
                            className="w-10 h-10 rounded-full object-cover border border-white/20 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-white truncate">
                              {currentTrack.title}
                            </div>
                            <div className="text-[10.5px] text-zinc-400 truncate">
                              {currentTrack.artist}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={handlePrevTrack}
                            aria-label="Previous track"
                            className="w-7 h-7 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-white transition cursor-pointer"
                          >
                            <SkipBack className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setIsPlaying((p) => !p)}
                            aria-label={isPlaying ? "Pause" : "Play"}
                            className="w-7 h-7 rounded-lg bg-white text-black flex items-center justify-center hover:bg-zinc-200 transition cursor-pointer"
                          >
                            {isPlaying ? (
                              <Pause className="w-3.5 h-3.5 fill-black" />
                            ) : (
                              <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={handleNextTrack}
                            aria-label="Next track"
                            className="w-7 h-7 rounded-lg hover:bg-white/[0.08] flex items-center justify-center text-zinc-300 hover:text-white transition cursor-pointer"
                          >
                            <SkipForward className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Interactive Scrubber */}
                      <div className="flex items-center gap-2">
                        <div
                          onClick={(e) => {
                            const rect = e.currentTarget.getBoundingClientRect();
                            setTrackProgress(
                              Math.round(((e.clientX - rect.left) / rect.width) * 100)
                            );
                          }}
                          className="h-1.5 flex-1 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                        >
                          <div
                            className="h-full bg-white rounded-full transition-all duration-300"
                            style={{ width: `${trackProgress}%` }}
                          />
                        </div>
                        <span className="font-mono text-[9.5px] text-zinc-400 shrink-0">
                          {currentTrack.len}
                        </span>
                      </div>
                    </div>
                  )}

                  {audioMode === "Mini" && (
                    <div className="mt-5 flex justify-center">
                      <div className="inline-flex items-center gap-2.5 rounded-full border border-white/[0.14] bg-black/65 px-3 py-1.5 max-w-full">
                        <img
                          src={currentTrack.cover}
                          alt={currentTrack.title}
                          className="w-6 h-6 rounded-full object-cover border border-white/20 shrink-0"
                        />
                        <span className="text-[11px] font-medium text-white truncate max-w-[155px]">
                          {currentTrack.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsPlaying((p) => !p)}
                          aria-label={isPlaying ? "Pause" : "Play"}
                          className="w-6 h-6 rounded-full bg-white text-black flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          {isPlaying ? (
                            <Pause className="w-3 h-3 fill-black" />
                          ) : (
                            <Play className="w-3 h-3 fill-black ml-0.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {audioMode === "Volume" && (
                    <div className="mt-5 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setIsMuted((m) => !m)}
                        className="inline-flex items-center gap-2 rounded-full border border-white/[0.16] bg-black/65 hover:bg-white/[0.08] px-3.5 py-2 text-xs text-white transition cursor-pointer"
                      >
                        {isMuted || volumePct === 0 ? (
                          <VolumeX className="w-4 h-4 text-zinc-400" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-white" />
                        )}
                        <span className="font-mono text-[11px]">
                          {isMuted || volumePct === 0 ? "Muted" : `${volumePct}%`}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Upgraded Glowing App Icons Row + 12.345 Views */}
                  <div className="mt-5 pt-4 border-t border-white/[0.08] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {["discord", "spotify", "instagram", "tiktok", "x"].map((platform) => (
                        <span
                          key={platform}
                          className="w-9 h-9 rounded-xl border border-white/[0.14] bg-white/[0.05] hover:bg-white/[0.12] hover:border-white/30 flex items-center justify-center text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.55)] hover:-translate-y-0.5 transition"
                        >
                          <SocialPlatformIcon platform={platform} className="w-[17px] h-[17px]" />
                        </span>
                      ))}
                    </div>
                    <span className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-zinc-300 shrink-0">
                      <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-white/80">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                        <path
                          fillRule="evenodd"
                          d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                      <span>12.345</span>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CLEAN 2-COLUMN SPOTLIGHT: UPGRADES ($3.99 PROMO) & HELP DOCS */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 py-14 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Link
            href="/upgrades"
            className="group dl-glass-elevated rounded-3xl p-7 overflow-hidden transition duration-300 hover:border-white/30 hover:-translate-y-0.5 flex flex-col justify-between gap-6"
          >
            <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition" />
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-zinc-400">
                  LIFETIME PREMIUM · PROMO
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-white" />
              </div>
              <div className="mt-4 flex items-baseline gap-2.5">
                <h2 className="font-brand text-2xl font-semibold text-white dl-glow-text">
                  Upgrade for $3.99
                </h2>
                <span className="font-mono text-sm text-zinc-500 line-through">$6.99</span>
              </div>
              <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-zinc-400">
                Compare Free vs Premium side by side, unlock 60fps audio glow, animated browser
                tabs, music embeds, all 71 fonts, and standalone badges.
              </p>
            </div>
          </Link>

          <Link
            href="/help"
            className="group dl-glass-elevated rounded-3xl p-7 overflow-hidden transition duration-300 hover:border-white/30 hover:-translate-y-0.5 flex flex-col justify-between gap-6"
          >
            <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition" />
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-zinc-400">
                  DOCUMENTATION · 18 GUIDES
                </span>
                <ArrowRight className="w-4 h-4 text-zinc-500 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-white" />
              </div>
              <h2 className="mt-4 font-brand text-2xl font-semibold text-white dl-glow-text">
                Help Center &amp; Guides
              </h2>
              <p className="mt-2 text-xs sm:text-[13px] leading-relaxed text-zinc-400">
                Step-by-step walkthroughs with real dashboard captures for Discord OAuth, custom
                favicons, invisible audio, verification tickets, and troubleshooting.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="relative z-10 mx-auto max-w-3xl px-5 sm:px-6 py-14 sm:py-20">
        <div className="text-center mb-10">
          <h2 className="font-brand text-2xl sm:text-4xl font-semibold text-white dl-glow-text">
            Questions &amp; <span className="font-serif-accent text-zinc-200">Answers</span>
          </h2>
        </div>

        <div className="space-y-2.5">
          {FAQS.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="group dl-glass-elevated rounded-3xl overflow-hidden transition duration-300 hover:border-white/30"
              >
                <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-[13.5px] sm:text-[14.5px] font-medium text-white">
                    {item.q}
                  </span>
                  <Plus
                    className={`w-4 h-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                      isOpen ? "rotate-45 text-white" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-[13px] leading-relaxed text-zinc-400 border-t border-white/[0.06] pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* FINAL MONOCHROME GLASS CTA */}
      <section className="relative z-10 mx-auto max-w-4xl px-5 sm:px-6 pb-20">
        <div className="group dl-glass-elevated relative overflow-hidden rounded-3xl px-6 py-12 sm:px-12 sm:py-16 text-center transition duration-300 hover:border-white/30">
          <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition pointer-events-none" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[420px] h-[220px] rounded-full bg-white/[0.09] blur-3xl"
          />
          <h2 className="relative font-brand text-2xl sm:text-4xl font-semibold text-white dl-glow-text">
            Claim your <span className="font-serif-accent dl-glow-strong">username</span>
          </h2>
          <p className="relative mx-auto mt-3 max-w-md text-xs sm:text-sm text-zinc-400">
            Reserve your handle on deathlog.lol in seconds. Free forever.
          </p>

          <form
            onSubmit={handleClaimSubmit(bottomHandle)}
            className="relative mx-auto mt-7 max-w-[390px]"
          >
            <div className="dl-glass-pill flex items-center rounded-full p-1.5 focus-within:border-white/30">
              <span className="shrink-0 pl-3.5 font-mono text-[13px] text-zinc-400 select-none">
                deathlog.lol/
              </span>
              <input
                type="text"
                value={bottomHandle}
                onChange={(e) => setBottomHandle(e.target.value)}
                placeholder="you"
                aria-label="Claim username bottom"
                className="min-w-0 flex-1 bg-transparent px-1 text-[13.5px] text-white placeholder:text-zinc-600 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-white px-4 text-[13px] font-semibold text-black transition hover:bg-zinc-200 active:scale-[0.98] cursor-pointer"
              >
                Claim
              </button>
            </div>
          </form>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
