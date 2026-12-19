"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Check, Search, Type } from "lucide-react";
import {
  FONT_CATEGORIES,
  PROFILE_FONTS,
  getGoogleFontHref,
  getProfileFont,
  type FontCategory,
  type ProfileFontId,
} from "@/lib/fonts";

const LOADED_HREFS = new Set<string>();

export function useLoadProfileFonts(fontIds: readonly string[]) {
  const href = useMemo(() => getGoogleFontHref(fontIds), [fontIds]);
  useEffect(() => {
    if (!href || typeof document === "undefined") return;
    if (LOADED_HREFS.has(href)) return;
    LOADED_HREFS.add(href);
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = href;
    document.head.appendChild(link);
  }, [href]);
}

export function ProfileFontLoader({ fontId }: { fontId: string }) {
  const ids = useMemo(() => [fontId], [fontId]);
  useLoadProfileFonts(ids);
  return null;
}

export function FontPicker({
  value,
  onChange,
  previewText = "deathlog",
}: {
  value: ProfileFontId;
  onChange: (next: ProfileFontId) => void;
  previewText?: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"All" | FontCategory>("All");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROFILE_FONTS.filter((f) => {
      if (category !== "All" && f.category !== category) return false;
      if (!q) return true;
      return f.label.toLowerCase().includes(q) || f.category.toLowerCase().includes(q);
    });
  }, [query, category]);

  // Load visible Google Fonts in chunks of 16 so every card previews in its real typeface
  const visibleIds = useMemo(() => filtered.slice(0, 32).map((f) => f.id), [filtered]);
  const extraIds = useMemo(() => filtered.slice(32).map((f) => f.id), [filtered]);
  useLoadProfileFonts(visibleIds);
  useLoadProfileFonts(extraIds);

  const current = getProfileFont(value);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs text-zinc-300">
          <Type className="w-3.5 h-3.5 text-zinc-400" />
          <span className="font-medium text-white">Typography</span>
          <span className="font-mono text-[10px] px-2 py-0.5 rounded-full border border-white/10 bg-white/[0.04] text-zinc-400">
            {PROFILE_FONTS.length} fonts
          </span>
        </div>
        <span className="text-[11px] text-zinc-400">
          Active:{" "}
          <strong className="text-white" style={{ fontFamily: current.css }}>
            {current.label}
          </strong>
        </span>
      </div>

      {/* Search + Category Pills */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${PROFILE_FONTS.length} fonts...`}
            className="dl-input !pl-9 py-2 text-xs"
          />
        </div>
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {(["All", ...FONT_CATEGORIES] as const).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-2.5 py-1.5 rounded-xl border text-[11px] whitespace-nowrap transition cursor-pointer ${
                  active
                    ? "border-transparent bg-white text-black font-semibold shadow-sm"
                    : "border-white/[0.07] bg-transparent text-zinc-300 font-medium hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Font Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 max-h-[280px] overflow-y-auto pr-1">
        {filtered.map((f) => {
          const active = f.id === value;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onChange(f.id)}
              className={`group text-left p-2.5 rounded-xl border transition cursor-pointer ${
                active
                  ? "border-transparent bg-white text-black shadow-sm"
                  : "border-white/[0.07] bg-transparent text-zinc-200 hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className={`text-[10px] font-mono uppercase tracking-wider truncate ${active ? "text-zinc-600" : "text-zinc-500"}`}>
                  {f.category}
                </span>
                {active && <Check className="w-3 h-3 text-black shrink-0" />}
              </div>
              <div
                className={`text-[15px] truncate leading-snug ${active ? "text-black font-semibold" : "text-white"}`}
                style={{ fontFamily: f.css }}
              >
                {previewText || f.label}
              </div>
              <div className={`text-[10.5px] truncate mt-0.5 ${active ? "text-zinc-700" : "text-zinc-500"}`}>{f.label}</div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="col-span-full py-6 text-center text-xs text-zinc-500">
            No fonts match &ldquo;{query}&rdquo;.
          </div>
        )}
      </div>
    </div>
  );
}
