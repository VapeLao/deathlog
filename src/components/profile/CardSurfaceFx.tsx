"use client";

import React from "react";

export type CardSurfaceFxId =
  | "none"
  | "stars"
  | "shooting"
  | "rain"
  | "lightning"
  | "glitch"
  | "retro";

export const CARD_SURFACE_FX_OPTIONS: { id: CardSurfaceFxId; label: string }[] = [
  { id: "none", label: "None" },
  { id: "stars", label: "Stars" },
  { id: "shooting", label: "Shooting" },
  { id: "rain", label: "Rain" },
  { id: "lightning", label: "Lightning" },
  { id: "glitch", label: "Glitch" },
  { id: "retro", label: "Retro" },
];

export interface CardSurfaceFxConfig {
  effect?: CardSurfaceFxId;
  opacity?: number;
  sparkles?: boolean;
}

const SHOOTING_STREAKS = [
  { top: "10%", left: "18%", width: "92px", delay: "0s", duration: "4.6s" },
  { top: "28%", left: "58%", width: "118px", delay: "1.4s", duration: "5.4s" },
  { top: "56%", left: "26%", width: "86px", delay: "2.9s", duration: "4.9s" },
  { top: "18%", left: "78%", width: "104px", delay: "3.8s", duration: "5.8s" },
];

const TWINKLE_DOTS = [
  { top: "14%", left: "12%", size: 2, delay: "0s" },
  { top: "22%", left: "38%", size: 1.5, delay: "0.7s" },
  { top: "11%", left: "69%", size: 2.5, delay: "1.3s" },
  { top: "36%", left: "84%", size: 1.5, delay: "2.1s" },
  { top: "48%", left: "16%", size: 2, delay: "1.8s" },
  { top: "64%", left: "44%", size: 1.5, delay: "0.4s" },
  { top: "74%", left: "76%", size: 2, delay: "2.5s" },
  { top: "82%", left: "28%", size: 1.5, delay: "1.1s" },
];

/**
 * Animated atmospheric surface effect rendered inside any profile card or container.
 * Uses only existing /fx/ assets plus crisp GPU-accelerated CSS effects (zero broken files).
 */
export function CardSurfaceFx({
  effect,
  opacity = 0.45,
  sparkles = false,
  className = "",
  style,
}: {
  effect?: CardSurfaceFxId | null;
  opacity?: number;
  sparkles?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const activeEffect: CardSurfaceFxId = effect ?? "none";
  if (activeEffect === "none" && !sparkles) return null;

  const clampedOpacity = Math.min(1, Math.max(0.08, Number.isFinite(opacity) ? opacity : 0.45));

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit] ${className}`}
      style={{ margin: 0, ...style }}
    >
      {activeEffect === "stars" && (
        <>
          <img
            src="/fx/light-streaks.png"
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            className="absolute inset-x-0 top-0 h-44 w-full object-cover grayscale contrast-125"
            style={{
              opacity: clampedOpacity * 0.55,
              maskImage: "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.45) 60%, transparent 100%)",
              WebkitMaskImage:
                "linear-gradient(to bottom, black 0%, rgba(0,0,0,0.45) 60%, transparent 100%)",
            }}
          />
          <img
            src="/fx/flying-stars.gif"
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover mix-blend-screen"
            style={{ opacity: clampedOpacity }}
          />
        </>
      )}

      {activeEffect === "shooting" && (
        <span
          className="absolute inset-0 block"
          style={{ opacity: Math.min(1, clampedOpacity * 1.25) }}
        >
          {TWINKLE_DOTS.map((star, idx) => (
            <span
              key={idx}
              className="dl-cardfx-twinkle absolute rounded-full bg-white"
              style={{
                top: star.top,
                left: star.left,
                width: `${star.size}px`,
                height: `${star.size}px`,
                animationDelay: star.delay,
                boxShadow: "0 0 6px rgba(255,255,255,0.85)",
              }}
            />
          ))}
          {SHOOTING_STREAKS.map((streak, idx) => (
            <span
              key={idx}
              className="dl-cardfx-meteor absolute block h-[1.5px] rounded-full"
              style={{
                top: streak.top,
                left: streak.left,
                width: streak.width,
                animationDelay: streak.delay,
                animationDuration: streak.duration,
                background:
                  "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.35) 55%, rgba(255,255,255,0.98) 100%)",
                boxShadow: "0 0 10px rgba(255,255,255,0.65)",
              }}
            />
          ))}
        </span>
      )}

      {activeEffect === "rain" && (
        <>
          <img
            src="/fx/rain.gif"
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover mix-blend-screen grayscale"
            style={{ opacity: clampedOpacity * 0.9 }}
          />
          <span
            className="absolute inset-0 block"
            style={{
              opacity: clampedOpacity * 0.35,
              background:
                "linear-gradient(180deg, rgba(255,255,255,0.08) 0%, transparent 45%, rgba(0,0,0,0.22) 100%)",
            }}
          />
        </>
      )}

      {activeEffect === "lightning" && (
        <img
          src="/fx/lightning.gif"
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover mix-blend-screen grayscale contrast-125"
          style={{ opacity: clampedOpacity }}
        />
      )}

      {activeEffect === "glitch" && (
        <>
          <img
            src="/fx/glitch.gif"
            alt=""
            draggable={false}
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover mix-blend-screen grayscale"
            style={{ opacity: clampedOpacity * 0.78 }}
          />
          <span
            className="dl-cardfx-glitch-bar absolute inset-x-0 h-[2px] bg-white/30 mix-blend-screen"
            style={{ opacity: clampedOpacity * 0.65 }}
          />
        </>
      )}

      {activeEffect === "retro" && (
        <span
          className="absolute inset-0 block"
          style={{ opacity: Math.min(1, clampedOpacity * 1.15) }}
        >
          <span
            className="absolute inset-0 block"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 1px, transparent 1px, transparent 3px)",
            }}
          />
          <span
            className="absolute inset-0 block opacity-25 mix-blend-screen"
            style={{
              backgroundImage: "url('/fx/noise.png')",
              backgroundRepeat: "repeat",
            }}
          />
          <span className="dl-cardfx-crt-scan absolute inset-x-0 h-14 bg-gradient-to-b from-transparent via-white/[0.08] to-transparent" />
          <span
            className="absolute inset-0 block"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.52) 100%)",
            }}
          />
        </span>
      )}

      {sparkles && (
        <img
          src="/fx/white_sparkles.gif"
          alt=""
          draggable={false}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover mix-blend-screen"
          style={{ opacity: Math.min(0.9, clampedOpacity * 1.15) }}
        />
      )}
    </span>
  );
}
