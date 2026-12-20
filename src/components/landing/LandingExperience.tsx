"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { ArrowRight, Plus } from "lucide-react";
import type { ShowcaseProfileItem } from "@/lib/member-store";
import { SiteFooter, SiteHeader } from "@/components/layout/SiteChrome";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { DISCORD_INVITE_URL } from "@/components/help/helpDocsData";
import { DiagonalShowcaseWall } from "./DiagonalShowcaseWall";
import type { ScrollMotionBus } from "./DeathlogWebGLScene";

const DeathlogWebGLScene = dynamic(
  () => import("./DeathlogWebGLScene").then((m) => m.DeathlogWebGLScene),
  { ssr: false }
);

interface Props {
  ownerUsername: string;
  isSignedIn: boolean;
  showcaseProfiles?: ShowcaseProfileItem[];
  totalUsers?: number;
  totalViews?: number;
}

const QUESTIONS = [
  {
    q: "How does the visual studio in /custom work?",
    a: "Pick from curated card architectures like Lyrics Card, Classic Glass, Wide Split, or Mosaic — or switch to Freeform mode to place and resize every container, layer surface FX, and tune frosted glass live.",
  },
  {
    q: "Can I play SoundCloud or Spotify tracks with synced lyrics?",
    a: "Yes. Drop a SoundCloud URL, Spotify track, or audio upload in /music and pair it with timestamped LRC lyrics that highlight and glow in real time inside your profile card.",
  },
  {
    q: "How does live Discord presence appear on my page?",
    a: "Link your Discord account with official OAuth once and your status, custom activity, and Spotify listening widget update automatically on your public deathlog.lol profile.",
  },
  {
    q: "What is free versus Lifetime Premium?",
    a: "Handles, all card layouts, surface effects (Stars, Shooting, Rain, Lightning, Glitch, Retro), Discord sync, and background audio are free forever. Lifetime Premium ($3.99 one-time) unlocks 70+ fonts, animated browser tabs, HD video backgrounds, and music embeds.",
  },
  {
    q: "Will switching card designs erase my links or tracks?",
    a: "Never. Your links, badges, bio, and playlist stay synced across every card design so you can experiment freely and publish whenever you are ready.",
  },
  {
    q: "How quickly can I publish my profile?",
    a: "In under a minute — claim your deathlog.lol handle, tweak your card layout and colors in /custom, and hit save to push your page live immediately.",
  },
];

export function LandingExperience({
  isSignedIn,
  showcaseProfiles = [],
}: Props) {
  const router = useRouter();
  const motionBus = useRef<ScrollMotionBus>({
    scrollProgress: 0,
    scrollVelocity: 0,
    pointerX: 0,
    pointerY: 0,
  });

  const [claimHandle, setClaimHandle] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  // Lightweight pointer tracking for subtle ambient WebGL snowfield depth (no scroll animations)
  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      motionBus.current.pointerX = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      motionBus.current.pointerY = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = claimHandle.trim().replace(/^@+/, "").replace(/[^a-zA-Z0-9._-]/g, "");
    router.push(cleaned ? `/register?u=${encodeURIComponent(cleaned)}` : "/register");
  };

  return (
    <div className="min-h-[100dvh] bg-black text-[#f4f4f6] relative overflow-x-hidden selection:bg-white/25 selection:text-white">
      {/* Monochrome Obsidian Ambient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background:
            "radial-gradient(ellipse 72% 45% at 50% -10%, rgba(255, 255, 255, 0.095), transparent 64%), radial-gradient(ellipse 48% 36% at 82% 20%, rgba(255, 255, 255, 0.045), transparent 60%), linear-gradient(180deg, #040406 0%, #000000 54%, #020204 100%)",
        }}
      />

      {/* Subtle Architectural Conic Light Ray */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[780px] z-[1] overflow-hidden"
        style={{
          maskImage: "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
          WebkitMaskImage: "linear-gradient(to bottom, black 0%, black 55%, transparent 100%)",
        }}
      >
        <div
          className="absolute -top-36 left-1/2 -translate-x-1/2 w-[1240px] h-[580px] opacity-35"
          style={{
            background:
              "conic-gradient(from 195deg at 50% 0%, transparent 0deg, rgba(255,255,255,0.16) 24deg, transparent 54deg, rgba(255,255,255,0.08) 78deg, transparent 112deg)",
            filter: "blur(38px)",
          }}
        />
      </div>

      {/* Monochrome WebGL Depth Snowfield */}
      <DeathlogWebGLScene motionBus={motionBus} />

      {/* Shared Fixed Header */}
      <SiteHeader isSignedIn={isSignedIn} />

      {/* HERO SECTION */}
      <section className="relative z-10 mx-auto max-w-5xl px-5 sm:px-6 pt-30 sm:pt-36 pb-14 sm:pb-20">
        <div className="mx-auto max-w-2xl text-center">
          <h1
            className="font-brand font-semibold tracking-[-0.038em] leading-[1.03] text-white dl-glow-text"
            style={{
              fontSize: "clamp(2.45rem, 5.4vw, 4.15rem)",
              textWrap: "balance",
            }}
          >
            <span className="block">Leave your mark.</span>
            <span className="font-serif-accent bg-gradient-to-t from-zinc-300 via-white to-white bg-clip-text text-transparent dl-glow-strong inline-block pr-1.5">
              Make it yours.
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-[520px] text-[14.5px] sm:text-[16px] leading-relaxed text-zinc-400">
            Custom dark bio pages with synced lyrics, live Discord &amp; Spotify presence,
            animated surface effects, and pixel-level layout control.
          </p>

          {/* Handle Claim Bar — Elevated specular glass matching Lifetime Premium */}
          <form onSubmit={handleClaimSubmit} className="mx-auto mt-8 max-w-[448px]">
            <div className="group dl-glass-elevated relative overflow-hidden rounded-3xl p-2 transition duration-300 hover:border-white/30 focus-within:border-white/35">
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-70 group-hover:opacity-100 group-focus-within:opacity-100 transition" />
              <div className="relative flex items-center gap-2">
                <label className="flex flex-1 min-w-0 items-center pl-3.5 h-10 cursor-text">
                  <span className="shrink-0 font-mono text-[13.5px] leading-none text-zinc-400 select-none">
                    deathlog.lol/
                  </span>
                  <input
                    type="text"
                    value={claimHandle}
                    onChange={(e) => setClaimHandle(e.target.value)}
                    placeholder="you"
                    aria-label="Claim username"
                    className="min-w-0 flex-1 h-10 bg-transparent p-0 font-mono text-[13.5px] leading-none text-white placeholder:text-zinc-600 focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  className="inline-flex h-10 shrink-0 items-center justify-center rounded-2xl bg-white px-5 text-[13px] font-semibold text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_24px_rgba(255,255,255,0.22)] transition hover:bg-zinc-200 active:scale-[0.98] cursor-pointer whitespace-nowrap"
                >
                  Claim handle
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11.5px] text-zinc-500">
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
      </section>

      {/* 3D DIAGONAL SHOWCASE GRID / COMMUNITY GALLERY */}
      <DiagonalShowcaseWall realProfiles={showcaseProfiles} isSignedIn={isSignedIn} />

      {/* CLEAN 2-COLUMN SPOTLIGHT: UPGRADES & HELP DOCS */}
      <section className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 pt-18 sm:pt-24 pb-12 sm:pb-16">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Link
            href="/upgrades"
            className="group dl-glass-elevated relative rounded-3xl p-7 overflow-hidden transition duration-300 hover:border-white/30 hover:-translate-y-1 flex flex-col justify-between gap-6"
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
                Compare Free vs Premium side by side, unlock animated browser tabs, music embeds,
                all 70+ fonts, HD video backgrounds, and standalone badges.
              </p>
            </div>
          </Link>

          <Link
            href="/help"
            className="group dl-glass-elevated relative rounded-3xl p-7 overflow-hidden transition duration-300 hover:border-white/30 hover:-translate-y-1 flex flex-col justify-between gap-6"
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
                Step-by-step walkthroughs for Discord OAuth, synced lyrics, custom favicons,
                invisible audio, verification tickets, and troubleshooting.
              </p>
            </div>
          </Link>
        </div>
      </section>

      {/* QUESTIONS & ANSWERS — Original DEATHLOG Obsidian Split (Questions LEFT, Header & Actions RIGHT) */}
      <section id="faq" className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 pt-12 sm:pt-20 pb-24 sm:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: Elevated Specular Obsidian Glass Accordion */}
          <div className="lg:col-span-7 order-2 lg:order-1 dl-glass-elevated relative overflow-hidden rounded-3xl">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-75"
            />
            <div className="divide-y divide-white/[0.07]">
              {QUESTIONS.map((item, idx) => {
                const isOpen = openFaq === idx;
                const indexLabel = String(idx + 1).padStart(2, "0");
                return (
                  <div
                    key={item.q}
                    className={`relative transition-colors duration-200 ${
                      isOpen ? "bg-white/[0.035]" : "hover:bg-white/[0.02]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute left-0 top-3 bottom-3 w-[2px] rounded-full bg-white transition-opacity duration-200 ${
                        isOpen ? "opacity-90" : "opacity-0"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="group w-full px-6 sm:px-7 py-5 sm:py-6 flex items-center gap-4 text-left cursor-pointer focus:outline-none"
                    >
                      <span
                        className={`font-mono text-[11px] tabular-nums transition-colors ${
                          isOpen ? "text-white" : "text-zinc-600 group-hover:text-zinc-400"
                        }`}
                      >
                        {indexLabel}
                      </span>
                      <span className="flex-1 text-[14.5px] sm:text-[15.5px] font-medium tracking-[-0.012em] text-zinc-100 transition-colors group-hover:text-white">
                        {item.q}
                      </span>
                      <span
                        aria-hidden="true"
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-all duration-200 ${
                          isOpen
                            ? "border-white bg-white text-black"
                            : "border-white/[0.09] bg-white/[0.03] text-zinc-400 group-hover:border-white/25 group-hover:text-white"
                        }`}
                      >
                        <Plus
                          className={`h-3.5 w-3.5 transition-transform duration-200 ${
                            isOpen ? "rotate-45" : ""
                          }`}
                        />
                      </span>
                    </button>
                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-250 ease-out ${
                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <p className="pl-[3.25rem] sm:pl-[3.75rem] pr-6 sm:pr-10 pb-6 text-[13.5px] leading-relaxed text-zinc-400">
                          {item.a}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Sticky Editorial Heading & Direct Support Actions */}
          <div className="lg:col-span-5 order-1 lg:order-2 lg:sticky lg:top-28 lg:pl-2">
            <h2 className="font-brand text-4xl sm:text-[2.85rem] font-semibold tracking-[-0.035em] leading-[1.04] text-white dl-glow-text">
              <span className="block">Questions &amp;</span>
              <span className="font-serif-accent bg-gradient-to-t from-zinc-300 via-white to-white bg-clip-text text-transparent inline-block pr-1.5">
                Answers
              </span>
            </h2>
            <p className="mt-4 max-w-sm text-[14px] sm:text-[14.5px] leading-relaxed text-zinc-400">
              Everything about custom card layouts, synced lyrics, live Discord presence, and
              personalizing your page on deathlog.lol.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2.5 rounded-2xl bg-white px-5 text-[13px] font-semibold text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_24px_rgba(255,255,255,0.18)] transition hover:bg-zinc-200 active:scale-[0.98]"
              >
                <SocialPlatformIcon platform="discord" className="w-4 h-4 text-black" />
                <span>Join our Discord</span>
              </a>
              <Link
                href="/help"
                className="inline-flex h-11 items-center gap-2 rounded-2xl border border-white/[0.12] bg-white/[0.03] px-4 text-[13px] font-medium text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.07] hover:text-white"
              >
                <span>Help Center</span>
                <ArrowRight className="h-3.5 w-3.5 text-zinc-400" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
