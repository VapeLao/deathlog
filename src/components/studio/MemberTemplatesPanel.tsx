"use client";

import React, { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import type { ProfileConfig } from "@/lib/types";

interface TemplateItem {
  id: string;
  name: string;
  tagline: string;
  tags: string[];
  previewBg: string;
  previewAccent: string;
  apply: (prev: ProfileConfig) => ProfileConfig;
}

const TEMPLATES: TemplateItem[] = [
  {
    id: "obsidian-crimson",
    name: "Obsidian Crimson",
    tagline: "Signature deathlog.lol dark glass with blood-crimson glow & smoke shader.",
    tags: ["Obsidian Smoke", "Audio-Reactive", "Glass"],
    previewBg: "linear-gradient(135deg, #1B070B 0%, #09080C 60%, #150709 100%)",
    previewAccent: "#E4E4E7",
    apply: (p) => ({
      ...p,
      background: {
        ...p.background,
        type: "gradient",
        color: "#060406",
        gradientEnd: "#19070B",
        effect: "embers",
      },
      appearance: {
        ...p.appearance,
        layout: "classic-glass",
        accentColor: "#E4E4E7",
        secondaryAccent: "#F87171",
        cardColor: "#0D080A",
        textColor: "#FAFAFA",
        iconColor: "#F4F4F5",
        glassOpacity: 0.72,
        glassBlur: 22,
        borderStyle: "glow",
        cardGlow: true,
        audioReactive: true,
        profileShader: "obsidian-smoke",
      },
    }),
  },
  {
    id: "crt-midnight",
    name: "CRT Midnight",
    tagline: "Retro analog scanlines, deep crimson vignette, and compact centered layout.",
    tags: ["CRT Shader", "Centered", "Monospace"],
    previewBg: "linear-gradient(135deg, #0D090E 0%, #050507 100%)",
    previewAccent: "#FFFFFF",
    apply: (p) => ({
      ...p,
      background: {
        ...p.background,
        type: "gradient",
        color: "#040406",
        gradientEnd: "#12080B",
        effect: "stars",
      },
      appearance: {
        ...p.appearance,
        layout: "centered",
        accentColor: "#FFFFFF",
        secondaryAccent: "#991B1B",
        cardColor: "#08070B",
        textColor: "#F4F4F6",
        iconColor: "#E4E4E7",
        fontFamily: "jetbrains",
        glassOpacity: 0.78,
        glassBlur: 18,
        borderStyle: "subtle",
        cardGlow: true,
        profileShader: "crt",
      },
    }),
  },
  {
    id: "pure-noir",
    name: "Pure Noir",
    tagline: "Ultra-minimal monochrome black and crisp silver.",
    tags: ["Monochrome", "Minimal", "Zero Noise"],
    previewBg: "linear-gradient(135deg, #16161A 0%, #050507 100%)",
    previewAccent: "#E4E4E7",
    apply: (p) => ({
      ...p,
      background: {
        ...p.background,
        type: "gradient",
        color: "#040406",
        gradientEnd: "#0E0E12",
        effect: "none",
      },
      appearance: {
        ...p.appearance,
        layout: "minimal",
        accentColor: "#E4E4E7",
        secondaryAccent: "#A1A1AA",
        cardColor: "#09090C",
        textColor: "#FAFAFA",
        iconColor: "#E4E4E7",
        fontFamily: "inter",
        glassOpacity: 0.56,
        glassBlur: 24,
        borderStyle: "subtle",
        cardGlow: false,
        monochromeSocials: true,
        profileShader: "none",
      },
    }),
  },
  {
    id: "winter-crimson",
    name: "Winter Frost",
    tagline: "Cozy dark December snowfall, crimson holiday glow, and invisible background audio.",
    tags: ["Snow Effect", "Invisible Audio", "Holiday"],
    previewBg: "linear-gradient(135deg, #1E090E 0%, #0A090F 55%, #120B12 100%)",
    previewAccent: "#E11D2E",
    apply: (p) => ({
      ...p,
      background: {
        ...p.background,
        type: "gradient",
        color: "#09080E",
        gradientEnd: "#1A090E",
        effect: "snow",
      },
      appearance: {
        ...p.appearance,
        layout: "centered",
        accentColor: "#E11D2E",
        secondaryAccent: "#FDA4AF",
        cardColor: "#0D0A0F",
        textColor: "#F8FAFC",
        iconColor: "#F4F4F5",
        glassOpacity: 0.68,
        glassBlur: 24,
        borderStyle: "glow",
        cardGlow: true,
        audioReactive: true,
        profileShader: "none",
      },
      music: {
        ...p.music,
        playerStyle: "invisible",
      },
    }),
  },
  {
    id: "chromatic-split",
    name: "Chromatic Split",
    tagline: "Wide split obsidian showcase with chromatic edge shader and Spotify Color-Sync.",
    tags: ["Chromatic", "Spotify Sync", "Wide Split"],
    previewBg: "linear-gradient(135deg, #18080D 0%, #07070A 65%, #14101A 100%)",
    previewAccent: "#F43F5E",
    apply: (p) => ({
      ...p,
      background: {
        ...p.background,
        type: "gradient",
        color: "#050508",
        gradientEnd: "#140A0E",
        effect: "particles",
      },
      appearance: {
        ...p.appearance,
        layout: "wide-split",
        accentColor: "#F43F5E",
        secondaryAccent: "#E4E4E7",
        cardColor: "#0A090E",
        textColor: "#FAFAFA",
        iconColor: "#F4F4F5",
        glassOpacity: 0.72,
        glassBlur: 20,
        borderStyle: "gradient",
        cardGlow: true,
        profileShader: "chromatic-glitch",
      },
      discord: {
        ...p.discord,
        spotifyColorSync: true,
      },
    }),
  },
  {
    id: "compact-stealth",
    name: "Compact Stealth",
    tagline: "Tight mobile-first obsidian card with hidden audio dock and sharp white typography.",
    tags: ["Compact", "Stealth", "Fast"],
    previewBg: "linear-gradient(135deg, #111116 0%, #050507 100%)",
    previewAccent: "#E4E4E7",
    apply: (p) => ({
      ...p,
      background: {
        ...p.background,
        type: "color",
        color: "#050507",
        effect: "none",
      },
      appearance: {
        ...p.appearance,
        layout: "compact",
        accentColor: "#E4E4E7",
        secondaryAccent: "#FFFFFF",
        cardColor: "#0B0B0E",
        textColor: "#FFFFFF",
        iconColor: "#D4D4D8",
        glassOpacity: 0.85,
        glassBlur: 14,
        borderStyle: "subtle",
        cardGlow: false,
        profileShader: "none",
      },
    }),
  },
];

interface Props {
  onApplyTemplate: (updater: (prev: ProfileConfig) => ProfileConfig, templateName: string) => void;
}

export function MemberTemplatesPanel({ onApplyTemplate }: Props) {
  const [appliedId, setAppliedId] = useState<string | null>(null);

  const handleApply = (tpl: TemplateItem) => {
    onApplyTemplate(tpl.apply, tpl.name);
    setAppliedId(tpl.id);
    setTimeout(() => setAppliedId((cur) => (cur === tpl.id ? null : cur)), 2000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">Templates</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Apply a curated DEATHLOG style in one click. Your username, bio, avatar, links, and music
          stay untouched.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {TEMPLATES.map((tpl) => {
          const isApplied = appliedId === tpl.id;
          return (
            <div
              key={tpl.id}
              className="rounded-2xl border border-white/[0.08] hover:border-white/25 bg-[#0D0C10] overflow-hidden transition flex flex-col"
            >
              {/* Visual Mini Swatch */}
              <div
                className="h-32 p-4 flex items-center justify-center relative"
                style={{ background: tpl.previewBg }}
              >
                <div
                  className="w-36 rounded-xl border bg-black/60 p-3 text-center"
                  style={{
                    borderColor: `${tpl.previewAccent}55`,
                    boxShadow: `0 12px 32px -12px ${tpl.previewAccent}66`,
                  }}
                >
                  <div
                    className="w-7 h-7 rounded-full mx-auto mb-1.5 border"
                    style={{
                      borderColor: tpl.previewAccent,
                      backgroundColor: `${tpl.previewAccent}25`,
                    }}
                  />
                  <div className="h-2 w-16 rounded-full bg-white/80 mx-auto" />
                  <div className="h-1.5 w-22 rounded-full bg-white/25 mx-auto mt-1.5" />
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-white">{tpl.name}</div>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{tpl.tagline}</p>
                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {tpl.tags.map((tag) => (
                      <span
                        key={tag}
                        className="font-mono text-[10px] px-2 py-0.5 rounded-md border border-white/[0.08] bg-white/[0.03] text-zinc-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleApply(tpl)}
                  className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isApplied
                      ? "bg-white text-black"
                      : "bg-white hover:bg-zinc-200 text-black"
                  }`}
                >
                  {isApplied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Applied to Draft</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Use Template</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
