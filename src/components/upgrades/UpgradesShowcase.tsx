"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Loader2, Minus, Plus, X } from "lucide-react";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";

interface CheckoutItem {
  id: string;
  name: string;
  price: string;
  originalPrice?: string;
  summary: string;
}

const PREMIUM_ITEM: CheckoutItem = {
  id: "premium",
  name: "Lifetime Premium",
  price: "$3.99",
  originalPrice: "$6.99",
  summary:
    "All effects, music embeds, custom browser tab & favicon, 70+ custom fonts, HD video backgrounds, and Premium badge.",
};

const HERO_HIGHLIGHTS = [
  {
    num: "01",
    title: "All effects and audio glow",
    desc: "60fps audio-reactive border glow, Click Ripple shockwaves, and full shader controls.",
  },
  {
    num: "02",
    title: "Music embeds & animated bios",
    desc: "Embed Spotify, SoundCloud, or YouTube tracks and use Typewriter or Slide bios.",
  },
  {
    num: "03",
    title: "Custom fonts & HD media",
    desc: "Unlock all 14 aesthetic fonts, custom static cursors, larger uploads, and HD video backgrounds.",
  },
  {
    num: "04",
    title: "Browser tab & favicon control",
    desc: "Customize your top browser tab title, animated typewriter tab text, custom favicon, and social embed.",
  },
];

const COMPARE_GROUPS: {
  title: string;
  rows: {
    feature: string;
    detail: string;
    free: string | null;
    premium: string;
  }[];
}[] = [
  {
    title: "PROFILE LOOK & EFFECTS",
    rows: [
      {
        feature: "Frosted Glass & Card Layouts",
        detail: "Control card blur, transparency, and switch between Centered, Split, Minimal, or Compact.",
        free: "Included",
        premium: "Included",
      },
      {
        feature: "Profile Shaders & Ambient FX",
        detail: "Layer Stars, Shooting Stars, Rain, Lightning, Glitch, Retro, Snow, Embers, or Matrix Rain.",
        free: "Core ambient effects",
        premium: "All effects + Lightning, Glitch, Retro & custom speed",
      },
      {
        feature: "60fps Audio-Reactive Glow",
        detail: "Your profile border and halo pulse in real time with the beat of your background song.",
        free: null,
        premium: "Full 60fps reactive glow",
      },
      {
        feature: "Avatar Sparkles & Animated Banners",
        detail: "Add animated monochrome banners, floating sparkle overlays, and glowing rim borders.",
        free: "Static banner",
        premium: "Animated GIF banners + sparkle & aura overlays",
      },
      {
        feature: "Animated Bio Styles",
        detail: "Choose how your bio text appears under your username.",
        free: "Static & Fade",
        premium: "Static, Fade, Typewriter & Slide",
      },
      {
        feature: "Click-to-Enter Intro Screen",
        detail: "Custom welcome screen visitors click once to reveal your page and start music.",
        free: "Standard curtain",
        premium: "Custom blur, font size, subtitle & entrance animations",
      },
      {
        feature: "Custom Social Icon Glow & Layout",
        detail: "Customize icon size, corner radius, spacing, monochrome tint, and magnetic hover effects.",
        free: "Standard icon row",
        premium: "Full glow, sizing, spacing & hover physics",
      },
    ],
  },
  {
    title: "FONTS, CURSORS & BROWSER TAB",
    rows: [
      {
        feature: "Profile Typography",
        detail: "Change the font used across your display name, bio, and profile labels.",
        free: "70+ curated fonts",
        premium: "All 70+ fonts + custom effects",
      },
      {
        feature: "Custom Browser Tab Name",
        detail: "Edit the text shown at the very top of the visitor's browser tab.",
        free: null,
        premium: "Included",
      },
      {
        feature: "Custom Favicon Icon",
        detail: "Upload your own .PNG, .ICO, or .WEBP icon to replace the default tab icon.",
        free: null,
        premium: "Included",
      },
      {
        feature: "Animated Typewriter Tab Title",
        detail: "Make the text at the top of the browser tab type and loop dynamically.",
        free: null,
        premium: "Animated tab title",
      },
      {
        feature: "Custom Cursors & Click Ripple",
        detail: "Upload static .CUR/.PNG/.ICO/.WEBP cursors and trigger shockwave ripples on click.",
        free: "Static custom cursors",
        premium: "Static cursors + Click Ripple FX",
      },
    ],
  },
  {
    title: "MUSIC & LIVE DISCORD",
    rows: [
      {
        feature: "4-Mode Background Audio & Playlists",
        detail: "Upload MP3/WAV tracks and choose Full Dock, Mini Pill, Volume Button, or Hidden mode.",
        free: "1 playlist · all 4 modes",
        premium: "Unlimited playlists, shuffle/repeat & smooth volume fade",
      },
      {
        feature: "Spotify, SoundCloud & YouTube Embeds",
        detail: "Paste any song or playlist link to render a live player directly on your profile.",
        free: null,
        premium: "Full link embeds",
      },
      {
        feature: "Official Discord OAuth & Live Presence",
        detail: "1-click Discord link showing real-time online status, avatar decoration, game & Spotify.",
        free: "Included",
        premium: "Included + priority sync",
      },
      {
        feature: "Pinned Featured Button (CTA)",
        detail: "Highlight one main button above your social icons for your Discord, shop, or channel.",
        free: null,
        premium: "Custom pinned button",
      },
    ],
  },
  {
    title: "MEDIA, ANALYTICS & IDENTITY",
    rows: [
      {
        feature: "Background Media & Storage",
        detail: "Upload custom avatars, banners, images, and looping video backgrounds.",
        free: "Images & standard audio",
        premium: "HD looping videos & expanded storage",
      },
      {
        feature: "Real Visitor & Click Analytics",
        detail: "See deduplicated unique views, clicks per social link, referrers, and 176-country map.",
        free: "Included",
        premium: "Included",
      },
      {
        feature: "Custom Social Embed Preview",
        detail: "Control the title, description, and preview card shown when sharing your link in Discord.",
        free: "Basic preview",
        premium: "Full custom OpenGraph embed",
      },
      {
        feature: "Official Premium Badge & Discord Role",
        detail: "Permanent Lifetime Premium badge on your profile plus automatic Discord server role.",
        free: null,
        premium: "Included forever",
      },
    ],
  },
];

/* Crisp Vector Starburst Verified SVG (from reference) */
function VerifiedStarSvg({ className = "w-5 h-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="m8.6 22.5-1.9-3.2-3.6-.8.35-3.7L1 12l2.45-2.8-.35-3.7 3.6-.8 1.9-3.2L12 2.95l3.4-1.45 1.9 3.2 3.6.8-.35 3.7L23 12l-2.45 2.8.35 3.7-3.6.8-1.9 3.2-3.4-1.45zm2.35-6.95L16.6 9.9l-1.4-1.45-4.25 4.25-2.15-2.1L7.4 12z" />
    </svg>
  );
}

function DiamondBadgeSvg({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.2 3h11.6L22 8.7 12 21 2 8.7 6.2 3zm1.4 2L5.1 8.4h13.8L16.4 5H7.6z" />
    </svg>
  );
}

function FlameBadgeSvg({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z" />
    </svg>
  );
}

/* Shared Profile Card Interior so Before (Free) and After (Premium) align pixel-for-pixel */
function SplitProfileSurface({ variant }: { variant: "free" | "premium" }) {
  const isPro = variant === "premium";

  return (
    <div className="relative h-full w-full flex flex-col justify-between p-6 sm:p-7 overflow-hidden">
      {/* Premium Atmospheric Light-Streaks & Micro-Grid Backdrop (No Butterfly!) */}
      {isPro ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line"
          />
          <img
            src="/fx/light-streaks.png"
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover grayscale contrast-150 opacity-40"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{ backgroundImage: "url('/fx/dots.png')" }}
          />
          <img
            src="/fx/flying-stars.gif"
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35 mix-blend-screen"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 right-4 w-72 h-72 rounded-full bg-white/[0.16] blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-20 left-6 w-60 h-60 rounded-full bg-white/[0.08] blur-3xl"
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/[0.02] to-transparent"
        />
      )}

      {/* Top Window Dots — Clean minimal bar without old red-hat tab pill */}
      <div className="relative z-10 h-7 flex items-center justify-between gap-2 pb-2 border-b border-white/[0.06]">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-white/15 shrink-0" />
          <span className="w-2 h-2 rounded-full bg-white/15 shrink-0" />
          <span className="w-2 h-2 rounded-full bg-white/15 shrink-0" />
        </div>
        <span className={`font-mono text-[10.5px] tracking-wide ${isPro ? "text-zinc-300" : "text-zinc-600"}`}>
          deathlog.lol/light
        </span>
      </div>

      {/* Middle Identity Row — Exact same height, font family & coordinates on both sides */}
      <div className="relative z-10 h-[96px] flex flex-row-reverse items-start justify-between gap-4">
        {/* Right Square-Rounded Avatar (User's own B&W portrait) */}
        <div className="relative w-[92px] h-[92px] shrink-0">
          <img
            src="/fx/deathlog-avatar.jpg"
            alt="light"
            draggable={false}
            className={`w-full h-full object-cover rounded-[16px] ${
              isPro
                ? "contrast-110 border border-white/30 shadow-[0_0_28px_rgba(255,255,255,0.22)]"
                : "opacity-65 border border-white/10"
            }`}
          />
          {isPro && (
            <img
              src="/fx/white_sparkles.gif"
              alt=""
              draggable={false}
              className="pointer-events-none absolute -inset-2 w-[calc(100%+16px)] h-[calc(100%+16px)] object-cover mix-blend-screen opacity-90"
            />
          )}
        </div>

        {/* Left Name + Song Chip (No midnight audio / tokyo!) */}
        <div className="min-w-0 flex-1 flex flex-col justify-between h-[88px]">
          <div className="relative inline-flex items-center h-9">
            <span
              className={`font-brand text-[28px] leading-9 font-semibold tracking-tight whitespace-nowrap ${
                isPro ? "text-white" : "text-zinc-400"
              }`}
              style={
                isPro
                  ? {
                      textShadow: "0 0 18px rgba(255,255,255,0.85)",
                    }
                  : undefined
              }
            >
              light
            </span>
            {isPro && (
              <img
                src="/fx/white_sparkles.gif"
                alt=""
                draggable={false}
                className="pointer-events-none absolute -inset-x-1 -inset-y-1 w-[calc(100%+8px)] h-[calc(100%+8px)] object-cover mix-blend-screen opacity-75"
              />
            )}
          </div>

          <div
            className={`flex items-center justify-between gap-2.5 h-10 rounded-xl px-2.5 max-w-[235px] ${
              isPro
                ? "border border-white/20 bg-white/[0.07] backdrop-blur-md shadow-[0_0_20px_rgba(255,255,255,0.1)]"
                : "border border-white/[0.06] bg-white/[0.02]"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <img
                src="/fx/track-fakemink.png"
                alt=""
                draggable={false}
                className={`w-6 h-6 rounded-full object-cover shrink-0 ${
                  isPro ? "border border-white/30" : "grayscale opacity-50 border border-white/10"
                }`}
              />
              <div className="min-w-0">
                <div
                  className={`text-[11px] font-medium leading-tight truncate ${
                    isPro ? "text-white" : "text-zinc-400"
                  }`}
                >
                  Night, Blooming Jasmine.
                </div>
                <div className="text-[9.5px] text-zinc-500 leading-tight truncate">fakemink</div>
              </div>
            </div>
            {isPro && (
              <div className="flex items-end gap-[2px] h-3 shrink-0" aria-hidden="true">
                <span className="w-[2px] h-3 bg-white rounded-full dl-eq-bar" />
                <span
                  className="w-[2px] h-3 bg-white/80 rounded-full dl-eq-bar"
                  style={{ animationDelay: "180ms" }}
                />
                <span
                  className="w-[2px] h-3 bg-white/60 rounded-full dl-eq-bar"
                  style={{ animationDelay: "340ms" }}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Upgraded Glowing App Icons Row — Identical 36px height & coordinates */}
      <div className="relative z-10 h-9 flex items-center gap-2.5">
        {["discord", "spotify", "instagram", "tiktok", "x"].map((platform) => (
          <span
            key={platform}
            className={`w-9 h-9 rounded-xl border inline-flex items-center justify-center ${
              isPro
                ? "border-white/20 bg-white/[0.08] text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.8)]"
                : "border-white/[0.07] bg-white/[0.02] text-zinc-500"
            }`}
          >
            <SocialPlatformIcon platform={platform} className="w-[17px] h-[17px]" />
          </span>
        ))}
      </div>

      {/* Bottom Row — Fixed 28px height, 12.345 views */}
      <div className="relative z-10 h-7 flex items-center justify-between">
        <div
          className={`inline-flex items-center gap-1.5 text-xs font-mono font-medium ${
            isPro ? "text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.6)]" : "text-zinc-500"
          }`}
        >
          <svg viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
            <path
              fillRule="evenodd"
              d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z"
              clipRule="evenodd"
            />
          </svg>
          <span>12.345</span>
        </div>

        <div className="flex items-center gap-1.5">
          {isPro ? (
            <>
              <span className="w-7 h-7 rounded-xl border border-white/20 bg-white/[0.08] backdrop-blur-md flex items-center justify-center text-white shadow-[0_0_12px_rgba(255,255,255,0.2)]">
                <VerifiedStarSvg className="w-4 h-4" />
              </span>
              <span className="w-7 h-7 rounded-xl border border-white/20 bg-white/[0.08] backdrop-blur-md flex items-center justify-center text-white shadow-[0_0_12px_rgba(255,255,255,0.2)]">
                <DiamondBadgeSvg className="w-3.5 h-3.5" />
              </span>
              <span className="w-7 h-7 rounded-xl border border-white/20 bg-white/[0.08] backdrop-blur-md flex items-center justify-center text-white shadow-[0_0_12px_rgba(255,255,255,0.2)]">
                <FlameBadgeSvg className="w-3.5 h-3.5" />
              </span>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function UpgradesShowcase({
  isSignedIn,
  signedInHandle,
}: {
  isSignedIn: boolean;
  signedInHandle: string;
}) {
  const [splitPct, setSplitPct] = useState(50);
  const splitBoxRef = useRef<HTMLDivElement | null>(null);
  const draggingRef = useRef(false);

  const [compareOpen, setCompareOpen] = useState(false);

  // Live animated Custom Badge & Donator Tier Wheel states (matching frail.lol More products)
  const [customBadgeIdx, setCustomBadgeIdx] = useState(0);
  const [donatorTierIdx, setDonatorTierIdx] = useState(1);

  const CUSTOM_BADGE_SLIDES = [
    { name: "heart.exe", sub: "CUSTOM UPLOAD", icon: "heart" as const },
    { name: "moonchild", sub: "ANY COLOR", icon: "diamond" as const },
    { name: "obsidian", sub: "CUSTOM ICON", icon: "flame" as const },
  ];

  const DONATOR_TIERS = [
    { label: "Supporter", price: "$4.99", icon: "heart" as const },
    { label: "Patron", price: "$14.99", icon: "diamond" as const },
    { label: "Founder", price: "$29.99", icon: "flame" as const },
  ];

  useEffect(() => {
    const t1 = setInterval(() => setCustomBadgeIdx((i) => (i + 1) % 3), 2400);
    const t2 = setInterval(() => setDonatorTierIdx((i) => (i + 1) % 3), 2800);
    return () => {
      clearInterval(t1);
      clearInterval(t2);
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const h = window.location.hash;
    if (h === "#compare-plans" || h === "#compare") {
      setCompareOpen(true);
      requestAnimationFrame(() => {
        document.getElementById("compare-plans")?.scrollIntoView({ behavior: "smooth" });
      });
    }
  }, []);

  const [checkoutItem, setCheckoutItem] = useState<CheckoutItem | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cashapp" | "btc" | "ltc" | "eth" | "sol" | "ticket">("cashapp");
  const [handleInput, setHandleInput] = useState(signedInHandle);
  const [submitting, setSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [needsTicketFallback, setNeedsTicketFallback] = useState(false);
  const [cashAppInvoice, setCashAppInvoice] = useState<{
    orderId: string;
    cashtag: string;
    payUrl: string;
    usdAmount: string;
    note: string;
  } | null>(null);
  const [ticketOrder, setTicketOrder] = useState<{
    orderId: string;
    shortCode: string;
    usdAmount: string;
  } | null>(null);
  const [cashAppPendingMsg, setCashAppPendingMsg] = useState("");
  const [cryptoInvoice, setCryptoInvoice] = useState<{
    orderId: string;
    coin: string;
    address: string;
    cryptoAmount: string;
    usdAmount: string;
  } | null>(null);
  const [txHashInput, setTxHashInput] = useState("");
  const [verifyingTx, setVerifyingTx] = useState(false);
  const [cryptoSuccess, setCryptoSuccess] = useState(false);

  const openCheckout = (item: CheckoutItem) => {
    setCheckoutItem(item);
    setPaymentMethod("cashapp");
    setCheckoutError("");
    setNeedsTicketFallback(false);
    setCashAppInvoice(null);
    setTicketOrder(null);
    setCashAppPendingMsg("");
    setCryptoInvoice(null);
    setTxHashInput("");
    setCryptoSuccess(false);
    if (!handleInput && signedInHandle) {
      setHandleInput(signedInHandle);
    }
  };

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutItem) return;
    setSubmitting(true);
    setCheckoutError("");
    setNeedsTicketFallback(false);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: checkoutItem.id,
          handle: handleInput,
          method: paymentMethod,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        type?: "cashapp" | "crypto" | "ticket";
        orderId?: string;
        cashtag?: string;
        payUrl?: string;
        note?: string;
        shortCode?: string;
        coin?: string;
        address?: string;
        cryptoAmount?: string;
        usdAmount?: string;
        error?: string;
        fallbackTicket?: boolean;
      } | null;

      if (res.ok && data?.type === "cashapp" && data.orderId && data.cashtag) {
        setCashAppInvoice({
          orderId: data.orderId,
          cashtag: data.cashtag,
          payUrl: data.payUrl || `https://cash.app/${data.cashtag}`,
          usdAmount: data.usdAmount || checkoutItem.price,
          note: data.note || `@${handleInput}`,
        });
        return;
      }

      if (res.ok && data?.type === "crypto" && data.orderId && data.address) {
        setCryptoInvoice({
          orderId: data.orderId,
          coin: data.coin || paymentMethod.toUpperCase(),
          address: data.address,
          cryptoAmount: data.cryptoAmount || "0",
          usdAmount: data.usdAmount || checkoutItem.price,
        });
        return;
      }

      if (res.ok && data?.type === "ticket" && data.orderId) {
        setTicketOrder({
          orderId: data.orderId,
          shortCode: data.shortCode || `DL-${data.orderId.slice(-6).toUpperCase()}`,
          usdAmount: data.usdAmount || checkoutItem.price,
        });
        return;
      }

      if (data?.fallbackTicket) {
        setNeedsTicketFallback(true);
      }
      setCheckoutError(data?.error || "Could not start checkout.");
    } catch {
      setCheckoutError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyCryptoTx = async (e: React.FormEvent) => {
    e.preventDefault();
    const activeOrderId = cryptoInvoice?.orderId || cashAppInvoice?.orderId;
    if (!activeOrderId || !txHashInput.trim()) return;
    setVerifyingTx(true);
    setCheckoutError("");
    setNeedsTicketFallback(false);
    try {
      const res = await fetch("/api/payments/crypto/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: activeOrderId,
          txHash: txHashInput.trim(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        paid?: boolean;
        pendingTicket?: boolean;
        message?: string;
        error?: string;
        fallbackTicket?: boolean;
      } | null;
      if (res.ok && data?.paid) {
        setCryptoSuccess(true);
      } else if (res.ok && data?.pendingTicket) {
        setCashAppPendingMsg(
          data.message || "Receipt saved! Open a Purchase ticket in Discord for instant approval."
        );
      } else {
        if (data?.fallbackTicket) setNeedsTicketFallback(true);
        setCheckoutError(data?.error || "Payment not detected yet — open a ticket in Discord.");
      }
    } catch {
      setCheckoutError("Network error verifying payment.");
    } finally {
      setVerifyingTx(false);
    }
  };

  return (
    <main className="relative z-10 mx-auto max-w-6xl px-5 sm:px-6 pt-32 sm:pt-36 pb-20">
      {/* HERO: CLEAN LIFETIME PREMIUM HEADER (Before/After split card removed) */}
      <section className="mx-auto max-w-3xl text-center space-y-5">
        <h1 className="font-brand text-4xl sm:text-[56px] font-semibold tracking-[-0.035em] leading-[1.04] text-white dl-glow-text">
          Get Premium
        </h1>

        <p className="mx-auto text-[15px] leading-relaxed text-zinc-400 max-w-xl">
          Unlock every effect, custom browser tab &amp; favicon controls, music embeds, all 71
          fonts, and automatic Discord role assignment with one payment.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => openCheckout(PREMIUM_ITEM)}
            className="inline-flex h-11 items-center gap-2.5 rounded-xl bg-white px-6 text-[13.5px] font-semibold text-black shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_28px_rgba(255,255,255,0.18)] transition hover:bg-zinc-200 active:scale-[0.99] cursor-pointer"
          >
            <img src="/icons/upgrade-arrow.png" alt="" className="w-4 h-4 object-contain" />
            <span>Get Premium for $3.99</span>
            <span className="text-xs font-normal text-zinc-500 line-through">$6.99</span>
          </button>

          <a
            href="#compare-plans"
            onClick={() => setCompareOpen(true)}
            className="inline-flex h-11 items-center rounded-xl border border-white/[0.12] bg-white/[0.04] px-5 text-[13.5px] font-medium text-zinc-200 transition hover:bg-white/[0.08] hover:text-white"
          >
            Compare plans
          </a>
        </div>

        <p className="text-xs text-zinc-500">
          Pay with <span className="text-zinc-300">Stripe</span> ·{" "}
          <span className="text-zinc-300">PayPal</span> ·{" "}
          <span className="text-zinc-300">Bitcoin (BTC)</span> ·{" "}
          <span className="text-zinc-300">Litecoin (LTC)</span> — role &amp; badge unlock automatically.
        </p>
      </section>

      {/* 4 NUMBERED HIGHLIGHTS */}
      <section className="mt-14 grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-7 border-t border-white/[0.08] pt-10">
        {HERO_HIGHLIGHTS.map((item) => (
          <div key={item.num} className="flex items-start gap-4">
            <span className="font-mono text-[11px] text-zinc-600 pt-0.5 shrink-0">{item.num}</span>
            <div>
              <h2 className="text-[14.5px] font-semibold text-white">{item.title}</h2>
              <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">{item.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* COMPARE EVERY PLAN DETAIL */}
      <section id="compare-plans" className="mt-16">
        <button
          type="button"
          onClick={() => setCompareOpen((v) => !v)}
          aria-expanded={compareOpen}
          className="group w-full dl-glass-elevated rounded-3xl overflow-hidden px-6 py-5 flex items-center justify-between gap-4 text-left transition duration-300 hover:border-white/30 cursor-pointer"
        >
          <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition pointer-events-none" />
          <div>
            <h2 className="font-brand text-xl sm:text-2xl font-semibold text-white">
              Compare every plan detail
            </h2>
            <p className="mt-1 text-xs sm:text-[13px] text-zinc-400">
              Free includes the core profile tools. Premium unlocks every visual, tab, and audio
              upgrade.
            </p>
          </div>
          <span className="w-8 h-8 rounded-full border border-white/10 bg-white/[0.04] flex items-center justify-center text-zinc-300 shrink-0">
            {compareOpen ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          </span>
        </button>

        {compareOpen && (
          <div className="group mt-4 dl-glass-elevated rounded-3xl overflow-hidden p-6 sm:p-9 transition duration-300 hover:border-white/30">
            <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition pointer-events-none" />
            {/* 3-Column Table Header */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pb-7 border-b border-white/[0.09] items-end">
              <div className="lg:col-span-5">
                <span className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-zinc-500">
                  FEATURE BREAKDOWN
                </span>
                <p className="mt-1.5 text-sm text-zinc-300">
                  Every capability explained clearly so you know exactly what is free and what
                  Premium adds.
                </p>
              </div>
              <div className="lg:col-span-3">
                <div className="text-xs font-medium text-zinc-400">Free Plan</div>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="font-brand text-3xl font-semibold text-white">$0</span>
                  <span className="text-xs text-zinc-500">/forever</span>
                </div>
              </div>
              <div className="lg:col-span-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-white">Premium Plan</span>
                  <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-black">
                    PROMO
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="font-brand text-3xl font-semibold text-white dl-glow-text">
                    $3.99
                  </span>
                  <span className="text-sm text-zinc-500 line-through">$6.99</span>
                  <span className="text-xs text-zinc-400">/once</span>
                </div>
              </div>
            </div>

            {/* Expanded 3-Column Dashed Comparison Rows */}
            <div className="mt-8 space-y-10">
              {COMPARE_GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-400 mb-3">
                    {group.title}
                  </p>
                  <div className="divide-y divide-dashed divide-white/[0.08]">
                    {group.rows.map((row) => (
                      <div
                        key={row.feature}
                        className="grid grid-cols-1 lg:grid-cols-12 gap-3 lg:gap-6 py-4 items-center"
                      >
                        {/* Feature Name & Plain Explanation */}
                        <div className="lg:col-span-5">
                          <div className="text-[14px] font-medium text-white">{row.feature}</div>
                          <p className="mt-0.5 text-xs text-zinc-500 leading-relaxed">
                            {row.detail}
                          </p>
                        </div>

                        {/* Free Column */}
                        <div className="lg:col-span-3 flex items-center gap-2 text-[13px]">
                          {row.free ? (
                            <>
                              <Check className="w-4 h-4 text-zinc-400 shrink-0" />
                              <span className="text-zinc-300">{row.free}</span>
                            </>
                          ) : (
                            <>
                              <Minus className="w-4 h-4 text-zinc-700 shrink-0" />
                              <span className="text-zinc-600">Not included</span>
                            </>
                          )}
                        </div>

                        {/* Premium Column */}
                        <div className="lg:col-span-4 flex items-center gap-2 text-[13px]">
                          <Check className="w-4 h-4 text-white shrink-0" />
                          <span className="text-white font-medium">{row.premium}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* MORE PRODUCTS (Clean 3-card row — NO Alias Slot, NO Custom Domain, NO Server Booster) */}
      <section className="mt-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-brand text-3xl font-semibold text-white">More products</h2>
          </div>
          <p className="text-xs text-zinc-400 max-w-[240px] sm:text-right">
            Select a standalone badge to unlock it on your profile.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* 1. Custom Badge — Interactive Obsidian Stage */}
          <article className="group dl-glass-elevated relative flex flex-col overflow-hidden rounded-3xl p-6 transition duration-300 hover:border-white/30 hover:-translate-y-0.5">
            <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition pointer-events-none" />
            <div className="relative flex h-48 flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.09),transparent_70%),#040406] overflow-hidden">
              <div className="flex items-center gap-2.5">
                <span className="font-brand text-3xl font-semibold text-white tracking-tight">you</span>
                <span className="inline-flex items-center justify-center text-white drop-shadow-[0_0_14px_rgba(255,255,255,0.7)] transition-all duration-300">
                  {CUSTOM_BADGE_SLIDES[customBadgeIdx].icon === "heart" ? (
                    <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  ) : CUSTOM_BADGE_SLIDES[customBadgeIdx].icon === "diamond" ? (
                    <DiamondBadgeSvg className="w-5 h-5" />
                  ) : (
                    <FlameBadgeSvg className="w-5 h-5" />
                  )}
                </span>
              </div>
              <p className="mt-3 flex items-center gap-2 whitespace-nowrap text-xs">
                <span className="text-white font-medium">
                  {CUSTOM_BADGE_SLIDES[customBadgeIdx].name}
                </span>
                <span className="text-zinc-600">·</span>
                <span className="font-mono text-[10px] tracking-[0.2em] text-zinc-400 uppercase">
                  {CUSTOM_BADGE_SLIDES[customBadgeIdx].sub}
                </span>
              </p>
              {/* Interactive slide dots */}
              <div className="mt-3.5 flex items-center gap-1.5">
                {CUSTOM_BADGE_SLIDES.map((s, i) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => setCustomBadgeIdx(i)}
                    aria-label={s.name}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      customBadgeIdx === i ? "w-5 bg-white" : "w-1.5 bg-white/20 hover:bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-brand text-white mt-5 text-xl font-semibold">Custom Badge</h3>
              <p className="text-zinc-400 mt-2 text-xs leading-5">
                Choose the icon, label, description and color.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 mt-5 pt-4 border-t border-white/[0.08]">
              <div className="text-white text-2xl font-semibold tracking-tight">$4.99</div>
              <button
                type="button"
                onClick={() =>
                  openCheckout({
                    id: "custom-badge",
                    name: "Custom Badge",
                    price: "$4.99",
                    summary: "Choose the icon, label, description and color on your profile.",
                  })
                }
                className="dl-studio-subcard inline-flex items-center gap-2 px-3.5 py-2 rounded-xl hover:border-white/30 hover:bg-white hover:text-black text-xs font-medium text-white transition cursor-pointer"
              >
                <span>Buy now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>

          {/* 2. Verified Badge — Clean generic user + Verified Checkmark */}
          <article className="group dl-glass-elevated relative flex flex-col overflow-hidden rounded-3xl p-6 transition duration-300 hover:border-white/30 hover:-translate-y-0.5">
            <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition pointer-events-none" />
            <div className="relative flex h-48 flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.09),transparent_70%),#040406] px-4 overflow-hidden">
              <div className="flex items-center gap-2.5">
                <span className="font-brand text-3xl font-semibold text-white tracking-tight">user</span>
                <VerifiedStarSvg className="w-6 h-6 text-white drop-shadow-[0_0_14px_rgba(255,255,255,0.85)]" />
              </div>
              <p className="mt-2.5 text-xs text-zinc-400">Verified on deathlog.lol</p>
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-brand text-white mt-5 text-xl font-semibold">Verified Badge</h3>
              <p className="text-zinc-400 mt-2 text-xs leading-5">
                Add a Verified checkmark to your profile and get the matching Discord role.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 mt-5 pt-4 border-t border-white/[0.08]">
              <div className="text-white text-2xl font-semibold tracking-tight">$9.99</div>
              <button
                type="button"
                onClick={() =>
                  openCheckout({
                    id: "verified-badge",
                    name: "Verified Badge",
                    price: "$9.99",
                    summary: "Add the official Verified badge to your profile and Discord role.",
                  })
                }
                className="dl-studio-subcard inline-flex items-center gap-2 px-3.5 py-2 rounded-xl hover:border-white/30 hover:bg-white hover:text-black text-xs font-medium text-white transition cursor-pointer"
              >
                <span>Buy now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>

          {/* 3. Donator Badge — Single Animated Donator Emblem (No Supporter/Founder tiers) */}
          <article className="group dl-glass-elevated relative flex flex-col overflow-hidden rounded-3xl p-6 transition duration-300 hover:border-white/30 hover:-translate-y-0.5">
            <div className="absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition pointer-events-none" />
            <div className="relative flex h-48 flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.09),transparent_70%),#040406] overflow-hidden">
              <div className="relative flex items-center gap-3">
                <span className="font-brand text-3xl font-semibold text-white tracking-tight">user</span>
                <img
                  src="/badges/donor.webp"
                  alt="Donator badge"
                  className="w-9 h-9 object-contain grayscale brightness-125 contrast-125 drop-shadow-[0_0_16px_rgba(255,255,255,0.65)] animate-pulse"
                />
              </div>
              <p className="mt-3 text-xs text-zinc-400">Animated Donator badge + Discord role</p>
            </div>

            <div className="min-w-0 flex-1">
              <h3 className="font-brand text-white mt-5 text-xl font-semibold">Donator Badge</h3>
              <p className="text-zinc-400 mt-2.5 text-xs leading-5">
                Support deathlog.lol and unlock the animated Donator badge and automatic Discord role.
              </p>
            </div>

            <div className="flex items-center justify-between gap-4 mt-5 pt-4 border-t border-white/[0.08]">
              <div className="text-white text-2xl font-semibold tracking-tight">$4.99</div>
              <button
                type="button"
                onClick={() =>
                  openCheckout({
                    id: "donator-badge",
                    name: "Donator Badge",
                    price: "$4.99",
                    summary: "Support deathlog.lol and receive the Donator badge and Discord role.",
                  })
                }
                className="dl-studio-subcard inline-flex items-center gap-2 px-3.5 py-2 rounded-xl hover:border-white/30 hover:bg-white hover:text-black text-xs font-medium text-white transition cursor-pointer"
              >
                <span>Buy now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* CLEAN, MINIMAL IN-WEB CHECKOUT DIALOG (Zero AI fluff) */}
      {checkoutItem && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          role="dialog"
          aria-modal="true"
          aria-label={checkoutItem.name}
        >
          <div className="w-full max-w-[400px] rounded-2xl border border-white/[0.12] bg-[#0b0b0e] p-6 shadow-[0_32px_90px_rgba(0,0,0,0.9)]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img src="/logo.png?v=6" alt="" className="w-6 h-6 object-contain" />
                <span className="text-sm font-semibold text-white">{checkoutItem.name}</span>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutItem(null)}
                aria-label="Close"
                className="w-7 h-7 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] flex items-center justify-center transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">{checkoutItem.summary}</p>

            {/* Clean Receipt Line */}
            <div className="mt-5 flex items-center justify-between border-y border-white/[0.08] py-3.5">
              <span className="text-xs text-zinc-400">One-time payment</span>
              <div className="flex items-baseline gap-2">
                {checkoutItem.originalPrice && (
                  <span className="text-xs text-zinc-500 line-through">
                    {checkoutItem.originalPrice}
                  </span>
                )}
                <span className="text-lg font-semibold text-white">{checkoutItem.price}</span>
              </div>
            </div>

            {cryptoSuccess ? (
              <div className="mt-5 rounded-xl border border-white/15 bg-white/[0.04] p-4 text-center space-y-2">
                <div className="text-sm font-semibold text-white">Payment Confirmed</div>
                <p className="text-xs text-zinc-400">
                  Your {checkoutItem.name} and Discord role have been activated automatically.
                </p>
                <button
                  type="button"
                  onClick={() => setCheckoutItem(null)}
                  className="mt-2 px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : cashAppPendingMsg ? (
              <div className="mt-5 rounded-xl border border-white/15 bg-white/[0.04] p-4 space-y-3 text-center">
                <div className="text-sm font-semibold text-white">Proof Saved — Open Ticket</div>
                <p className="text-xs text-zinc-300 leading-relaxed">{cashAppPendingMsg}</p>
                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition"
                >
                  <span>Open Purchase Ticket in Discord</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : cashAppInvoice ? (
              <form onSubmit={handleVerifyCryptoTx} className="mt-5 space-y-3.5">
                <div className="rounded-xl border border-white/[0.1] bg-[#070709] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Send via Cash App</span>
                    <span className="font-mono font-semibold text-white">{cashAppInvoice.usdAmount}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg border border-white/[0.08] bg-black px-3 py-2">
                    <span className="font-mono text-sm font-semibold text-white select-all">
                      {cashAppInvoice.cashtag}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(cashAppInvoice.cashtag)}
                      className="text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Copy
                    </button>
                  </div>
                  <div className="text-[11px] text-zinc-400">
                    Include note:{" "}
                    <span className="font-mono text-white select-all">{cashAppInvoice.note}</span>
                  </div>
                  <a
                    href={cashAppInvoice.payUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-1.5 py-2 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition"
                  >
                    <span>Open Cash App ({cashAppInvoice.cashtag})</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Your $Cashtag or Cash App Receipt ID
                  </label>
                  <input
                    type="text"
                    required
                    value={txHashInput}
                    onChange={(e) => setTxHashInput(e.target.value)}
                    placeholder="e.g. $yourtag or receipt number"
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070709] px-3 py-2 text-xs font-mono text-white outline-none focus:border-white/30"
                  />
                </div>

                {checkoutError && (
                  <p className="text-xs text-zinc-300 bg-white/[0.04] border border-white/10 rounded-xl p-2.5">
                    {checkoutError}
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCashAppInvoice(null)}
                    className="px-3.5 py-2.5 rounded-xl border border-white/10 text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={verifyingTx || !txHashInput.trim()}
                    className="flex-1 h-10 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    {verifyingTx ? "Saving..." : "Submit & Open Ticket"}
                  </button>
                </div>
              </form>
            ) : ticketOrder ? (
              <div className="mt-5 rounded-xl border border-white/[0.12] bg-[#070709] p-4 space-y-3 text-center">
                <div className="text-xs font-mono text-zinc-400">ORDER {ticketOrder.shortCode}</div>
                <div className="text-sm font-semibold text-white">Finish in Discord Ticket</div>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Open a <strong className="text-white">Purchase</strong> ticket in our Discord server and mention{" "}
                  <span className="font-mono text-white">{ticketOrder.shortCode}</span> to pay with Apple Pay, Zelle, Gift Cards, or any other method.
                </p>
                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition"
                >
                  <span>Open Purchase Ticket</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setTicketOrder(null)}
                  className="text-[11px] text-zinc-500 hover:text-white cursor-pointer"
                >
                  Choose another method
                </button>
              </div>
            ) : cryptoInvoice ? (
              <form onSubmit={handleVerifyCryptoTx} className="mt-5 space-y-3.5">
                <div className="rounded-xl border border-white/[0.1] bg-[#070709] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">Send exact {cryptoInvoice.coin}</span>
                    <span className="font-mono font-semibold text-white">
                      {cryptoInvoice.cryptoAmount} {cryptoInvoice.coin}
                    </span>
                  </div>
                  <div className="rounded-lg border border-white/[0.08] bg-black px-2.5 py-2 font-mono text-[11px] text-zinc-200 break-all select-all">
                    {cryptoInvoice.address}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(cryptoInvoice.address)}
                    className="w-full py-1.5 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.1] text-[11px] text-zinc-200 transition cursor-pointer"
                  >
                    Copy {cryptoInvoice.coin} Address
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Transaction Hash / Signature (TXID)
                  </label>
                  <input
                    type="text"
                    required
                    value={txHashInput}
                    onChange={(e) => setTxHashInput(e.target.value)}
                    placeholder="Paste your TXID for automatic detection..."
                    className="w-full rounded-xl border border-white/[0.1] bg-[#070709] px-3 py-2 text-xs font-mono text-white outline-none focus:border-white/30"
                  />
                </div>

                {checkoutError && (
                  <div className="text-xs text-zinc-300 bg-white/[0.04] border border-white/10 rounded-xl p-2.5 space-y-1.5">
                    <p>{checkoutError}</p>
                    {needsTicketFallback && (
                      <a
                        href={DISCORD_INVITE_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-white underline underline-offset-4"
                      >
                        <span>Open Purchase Ticket in Discord</span>
                        <ArrowRight className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setCryptoInvoice(null)}
                    className="px-3.5 py-2.5 rounded-xl border border-white/10 text-xs text-zinc-400 hover:text-white cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={verifyingTx || !txHashInput.trim()}
                    className="flex-1 h-10 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold disabled:opacity-45 cursor-pointer"
                  >
                    {verifyingTx ? "Detecting on-chain..." : "Auto-Verify & Unlock"}
                  </button>
                </div>
              </form>
            ) : (
            <form onSubmit={handleCheckoutSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Account</label>
                <div className="flex items-center rounded-xl border border-white/[0.1] bg-[#070709] px-3 focus-within:border-white/30 transition">
                  <span className="text-xs text-zinc-500 select-none">deathlog.lol/</span>
                  <input
                    type="text"
                    required
                    value={handleInput}
                    onChange={(e) =>
                      setHandleInput(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))
                    }
                    placeholder="username"
                    className="w-full bg-transparent py-2.5 px-0.5 text-xs text-white outline-none placeholder:text-zinc-600"
                  />
                </div>
              </div>

              {/* Payment Methods: Cash App ($lightopx), BTC, LTC, ETH, SOL, Discord Ticket */}
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Payment Method</label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: "cashapp", label: "Cash App ($lightopx)" },
                      { id: "btc", label: "Bitcoin (BTC)" },
                      { id: "ltc", label: "Litecoin (LTC)" },
                      { id: "eth", label: "Ethereum (ETH)" },
                      { id: "sol", label: "Solana (SOL)" },
                      { id: "ticket", label: "Other / Ticket" },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setPaymentMethod(m.id);
                        setCheckoutError("");
                        setNeedsTicketFallback(false);
                      }}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        paymentMethod === m.id
                          ? "border-white bg-white text-black font-semibold"
                          : "border-white/[0.08] bg-[#070709] text-zinc-300 hover:border-white/20 hover:text-white"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {checkoutError && (
                <div className="rounded-xl border border-white/[0.1] bg-white/[0.03] p-3 text-xs text-zinc-300 space-y-2">
                  <p>{checkoutError}</p>
                  {needsTicketFallback && (
                    <a
                      href={DISCORD_INVITE_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-white underline underline-offset-4"
                    >
                      <span>Open Purchase Ticket in Discord</span>
                      <ArrowRight className="w-3 h-3" />
                    </a>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !handleInput.trim()}
                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-white text-[13px] font-semibold text-black transition hover:bg-zinc-200 disabled:opacity-45 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating order...</span>
                  </>
                ) : (
                  <span>
                    {paymentMethod === "cashapp"
                      ? `Pay ${checkoutItem.price} with Cash App`
                      : paymentMethod === "ticket"
                        ? "Open Discord Purchase Ticket"
                        : `Pay ${checkoutItem.price} with ${paymentMethod.toUpperCase()}`}
                  </span>
                )}
              </button>

              <p className="text-center text-[11px] text-zinc-500">
                Crypto confirms automatically on-chain. Any other payment opens a fast Discord ticket.
              </p>
            </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
