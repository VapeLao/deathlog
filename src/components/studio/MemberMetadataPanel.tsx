"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Globe, Monitor, Share2, Sparkles } from "lucide-react";
import type { MediaAsset, ProfileConfig } from "@/lib/types";
import { FileUploadSlot } from "@/components/admin/FileUploadSlot";
import { PremiumLockOverlay } from "@/components/studio/PremiumLockOverlay";

export interface MemberMetadataPanelProps {
  config: ProfileConfig;
  profileSlug: string;
  hasPremium: boolean;
  apiBase: string;
  onPatch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  onUploaded: (asset: MediaAsset) => void;
}

export function MemberMetadataPanel({
  config,
  profileSlug,
  hasPremium,
  apiBase,
  onPatch,
  onUploaded,
}: MemberMetadataPanelProps) {
  const [previewMode, setPreviewMode] = useState<"tab" | "embed">("tab");

  const title = config.seo.title ?? "";
  const awayTitle = config.seo.awayTitle ?? "";
  const faviconUrl = config.seo.faviconUrl ?? "";
  const siteName = config.seo.siteName ?? "deathlog.lol";
  const description = config.seo.description ?? "";
  const ogImageUrl = config.seo.ogImageUrl ?? "";
  const ogImageSize: "compact" | "large" = config.seo.ogImageSize ?? "large";
  const animatedTabTitle = Boolean(config.appearance.animatedTabTitle);

  const previewTitle = title.trim() || `${config.profile.displayName || profileSlug} — DEATHLOG`;
  const previewSite = siteName.trim() || "deathlog.lol";
  const previewDesc =
    description.trim() || config.profile.bio?.trim() || `Personal profile on deathlog.lol/${profileSlug}`;
  const previewThumb = ogImageUrl.trim() || config.profile.avatarUrl || "/logo.png?v=6";

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
            Metadata Studio
          </h1>
        </div>
        {!hasPremium && (
          <Link
            href="/upgrades#compare-plans"
            className="dl-studio-subcard inline-flex items-center gap-2 px-3.5 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-zinc-200 hover:text-white text-xs font-semibold transition"
          >
            <img src="/icons/upgrade-arrow.png" alt="" className="w-4 h-4 object-contain" />
            <span>Upgrade · $3.99</span>
          </Link>
        )}
      </div>

      {/* Unified Interactive Preview Stage (Original DEATHLOG Switcher) */}
      <div className="ios-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPreviewMode("tab")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                previewMode === "tab"
                  ? "bg-white text-black font-semibold shadow-sm"
                  : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white font-medium"
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Browser Tab</span>
            </button>
            <button
              type="button"
              onClick={() => setPreviewMode("embed")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                previewMode === "embed"
                  ? "bg-white text-black font-semibold shadow-sm"
                  : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white font-medium"
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Link Share Card</span>
            </button>
          </div>
        </div>

        <div className="relative dl-studio-subcard rounded-2xl p-6 flex items-center justify-center min-h-[168px]">
          {previewMode === "tab" ? (
            <div className="w-full max-w-lg rounded-xl border border-white/[0.1] bg-[#0D0D11] overflow-hidden shadow-2xl">
              {/* Browser Window Top Bar */}
              <div className="flex items-center gap-2 px-3 pt-2.5 pb-0 bg-black/60 border-b border-white/[0.06]">
                <div className="flex items-center gap-1.5 pb-2 pr-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                  <span className="w-2.5 h-2.5 rounded-full bg-white/15" />
                </div>
                <div className="inline-flex items-center gap-2 rounded-t-lg border-t border-x border-white/[0.1] bg-[#0D0D11] px-3 py-1.5 max-w-[240px]">
                  <img
                    src={faviconUrl || "/favicon.png?v=6"}
                    alt=""
                    className="w-3.5 h-3.5 rounded-sm object-contain shrink-0"
                  />
                  <span className="text-[11.5px] text-white truncate">
                    {previewTitle}
                    {animatedTabTitle ? "|" : ""}
                  </span>
                </div>
                {awayTitle.trim() && (
                  <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[10.5px] text-zinc-500 truncate">
                    <span>Away: {awayTitle}</span>
                  </div>
                )}
              </div>
              {/* Address Bar */}
              <div className="px-3 py-2 flex items-center gap-2 text-[11px] font-mono text-zinc-400">
                <Globe className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                <span className="truncate">https://deathlog.lol/{profileSlug}</span>
              </div>
            </div>
          ) : (
            <div className="w-full max-w-md rounded-xl border border-white/[0.1] border-l-2 border-l-white bg-[#0D0D11] p-4 space-y-3 shadow-2xl">
              <div className={ogImageSize === "compact" ? "flex items-start justify-between gap-3" : "space-y-3"}>
                <div className="min-w-0 space-y-1">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
                    {previewSite}
                  </div>
                  <div className="text-sm font-semibold text-white truncate">{previewTitle}</div>
                  <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed">{previewDesc}</p>
                </div>
                {ogImageSize === "compact" && (
                  <img
                    src={previewThumb}
                    alt=""
                    className="w-16 h-16 rounded-lg object-cover border border-white/10 shrink-0"
                  />
                )}
              </div>
              {ogImageSize === "large" && (
                <div className="w-full h-36 rounded-lg overflow-hidden border border-white/[0.08] bg-black flex items-center justify-center">
                  <img
                    src={previewThumb}
                    alt=""
                    className={
                      previewThumb.includes("/logo.png")
                        ? "w-20 h-20 object-contain"
                        : "w-full h-full object-cover object-center"
                    }
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 2-Column Original Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left: Browser Tab Settings */}
        <PremiumLockOverlay locked={!hasPremium} className="rounded-3xl overflow-hidden">
          <section className="ios-card p-5 space-y-4 h-full">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Browser Tab</h2>
              </div>
            </div>

            <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-zinc-400">Tab Title</label>
                <span className="font-mono text-[10px] text-zinc-500">{title.length}/90</span>
              </div>
              <input
                type="text"
                maxLength={90}
                disabled={!hasPremium}
                value={title}
                onChange={(e) =>
                  onPatch((p) => ({ ...p, seo: { ...p.seo, title: e.target.value } }))
                }
                placeholder={`${profileSlug} — DEATHLOG`}
                className="dl-input text-xs disabled:opacity-45 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Away Tab Title</label>
              <input
                type="text"
                maxLength={90}
                disabled={!hasPremium}
                value={awayTitle}
                onChange={(e) =>
                  onPatch((p) => ({ ...p, seo: { ...p.seo, awayTitle: e.target.value } }))
                }
                placeholder="Come back soon..."
                className="dl-input text-xs disabled:opacity-45 disabled:cursor-not-allowed"
              />
            </div>

            <div className={!hasPremium ? "opacity-45 pointer-events-none" : ""}>
              <FileUploadSlot
                apiBase={apiBase}
                compact
                label="Custom Favicon (.PNG / .ICO / .WEBP)"
                category="favicon"
                accept="image/*"
                value={faviconUrl}
                onChange={(url) =>
                  onPatch((p) => ({ ...p, seo: { ...p.seo, faviconUrl: url } }))
                }
                onUploaded={onUploaded}
              />
            </div>

            <button
              type="button"
              disabled={!hasPremium}
              onClick={() =>
                onPatch((p) => ({
                  ...p,
                  appearance: { ...p.appearance, animatedTabTitle: !animatedTabTitle },
                }))
              }
              className="dl-studio-subcard w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs hover:border-white/25 hover:bg-white/[0.08] transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <span className="text-zinc-200">Animated typewriter tab title</span>
              <span
                className={`inline-flex h-6 w-10 shrink-0 items-center rounded-full border p-[2px] transition-colors duration-200 ${
                  animatedTabTitle ? "bg-white border-white" : "bg-white/[0.08] border-white/[0.12]"
                }`}
              >
                <span
                  className={`block h-[18px] w-[18px] rounded-full shadow-xs transition-transform duration-200 ${
                    animatedTabTitle ? "translate-x-4 bg-black" : "translate-x-0 bg-zinc-200"
                  }`}
                />
              </span>
            </button>
          </div>
          </section>
        </PremiumLockOverlay>

        {/* Right: Link Share & OpenGraph Settings */}
        <PremiumLockOverlay locked={!hasPremium} className="rounded-3xl overflow-hidden">
          <section className="ios-card p-5 space-y-4 h-full">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-white">Link Share &amp; Embed</h2>
              </div>
            </div>

            <div className="space-y-3">
            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Site Name</label>
              <input
                type="text"
                maxLength={60}
                disabled={!hasPremium}
                value={siteName}
                onChange={(e) =>
                  onPatch((p) => ({ ...p, seo: { ...p.seo, siteName: e.target.value } }))
                }
                placeholder="deathlog.lol"
                className="dl-input text-xs disabled:opacity-45 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] text-zinc-400">Description</label>
                <span className="font-mono text-[10px] text-zinc-500">{description.length}/220</span>
              </div>
              <textarea
                rows={2}
                maxLength={220}
                disabled={!hasPremium}
                value={description}
                onChange={(e) =>
                  onPatch((p) => ({ ...p, seo: { ...p.seo, description: e.target.value } }))
                }
                placeholder="Write a custom preview description..."
                className="dl-input text-xs resize-none disabled:opacity-45 disabled:cursor-not-allowed"
              />
            </div>

            <div className={!hasPremium ? "opacity-45 pointer-events-none" : ""}>
              <FileUploadSlot
                apiBase={apiBase}
                compact
                label="Custom Share Image"
                category="og"
                accept="image/*"
                value={ogImageUrl}
                onChange={(url) =>
                  onPatch((p) => ({ ...p, seo: { ...p.seo, ogImageUrl: url } }))
                }
                onUploaded={onUploaded}
              />
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Preview Image Layout</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(["compact", "large"] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    disabled={!hasPremium}
                    onClick={() =>
                      onPatch((p) => ({ ...p, seo: { ...p.seo, ogImageSize: sz } }))
                    }
                    className={`py-2 rounded-xl text-xs font-medium capitalize transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      ogImageSize === sz
                        ? "bg-white text-black font-semibold shadow-sm"
                        : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>
          </section>
        </PremiumLockOverlay>
      </div>
    </div>
  );
}
