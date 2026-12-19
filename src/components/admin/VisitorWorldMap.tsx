"use client";

import React, { useMemo, useRef, useState } from "react";
import { Globe, MapPin } from "lucide-react";
import { CountryMapPoint } from "@/lib/types";
import { WORLD_COUNTRIES, type WorldCountryShape } from "@/lib/world-countries-svg";
import { useStudioLang } from "@/lib/studio-i18n";

interface Props {
  points: CountryMapPoint[];
  theme?: "mono" | "crimson";
}

const WORLD_VIEW_BOX = "10 18 980 412";

const MAP_LABELS = {
  en: { title: "Visitors", unit: "visitors", today: "today" },
  es: { title: "Visitantes", unit: "visitantes", today: "hoy" },
  pt: { title: "Visitantes", unit: "visitantes", today: "hoje" },
} as const;

const MONO_SHADES = [
  "#18181D", // 0 visits
  "#35353F", // low
  "#666675", // medium
  "#B4B4C2", // high
  "#FFFFFF", // highest
] as const;

function shadeForVisits(count: number, maxCount: number): { fill: string; tier: number } {
  if (count <= 0) return { fill: MONO_SHADES[0], tier: 0 };
  if (maxCount <= 1) return { fill: MONO_SHADES[3], tier: 3 };
  const ratio = Math.log1p(count) / Math.log1p(maxCount);
  if (ratio <= 0.3) return { fill: MONO_SHADES[1], tier: 1 };
  if (ratio <= 0.55) return { fill: MONO_SHADES[2], tier: 2 };
  if (ratio <= 0.8) return { fill: MONO_SHADES[3], tier: 3 };
  return { fill: MONO_SHADES[4], tier: 4 };
}

export function VisitorWorldMap({ points, theme }: Props) {
  const { lang } = useStudioLang();
  const labels = MAP_LABELS[lang] ?? MAP_LABELS.en;
  const [activeCode, setActiveCode] = useState<string | null>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number; width: number } | null>(null);
  const mapBoxRef = useRef<HTMLDivElement | null>(null);

  const countriesList = useMemo<WorldCountryShape[]>(() => {
    const out: WorldCountryShape[] = [];
    for (const c of WORLD_COUNTRIES) {
      if (c.code !== "US") {
        out.push(c);
        continue;
      }
      const subs = c.d.split("M").filter(Boolean);
      const alaskaSubs: string[] = [];
      const restSubs: string[] = [];
      for (const sub of subs) {
        const nums = sub.match(/[\d.]+/g)?.map(Number) ?? [];
        const ys = nums.filter((_, idx) => idx % 2 === 1);
        const maxY = ys.length > 0 ? Math.max(...ys) : 999;
        if (maxY < 110) {
          alaskaSubs.push(`M${sub}`);
        } else {
          restSubs.push(`M${sub}`);
        }
      }
      if (restSubs.length > 0) {
        out.push({ ...c, d: restSubs.join("") });
      }
      if (alaskaSubs.length > 0) {
        out.push({
          code: "US-AK",
          name: "Alaska",
          d: alaskaSubs.join(""),
          cx: 132,
          cy: 78,
        });
      }
    }
    return out;
  }, []);

  const { byCode, directLocalCount, totalGeoVisits } = useMemo(() => {
    const validCodes = new Set(countriesList.map((c) => c.code));
    const map = new Map<string, CountryMapPoint>();
    let direct = 0;
    let total = 0;

    for (const p of points) {
      if (!p || p.count <= 0) continue;
      const code = p.country.trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(code) && validCodes.has(code)) {
        const prev = map.get(code);
        if (prev) {
          map.set(code, {
            ...prev,
            count: prev.count + p.count,
            todayCount: (prev.todayCount ?? 0) + (p.todayCount ?? 0),
            cities: Array.from(new Set([...prev.cities, ...p.cities])).slice(0, 6),
          });
        } else {
          map.set(code, { ...p, country: code, todayCount: p.todayCount ?? 0 });
        }
        total += p.count;
      } else {
        direct += p.count;
      }
    }
    return { byCode: map, directLocalCount: direct, totalGeoVisits: total };
  }, [points, countriesList]);

  const sortedVisited = useMemo(() => {
    const nameByCode = new Map(countriesList.map((c) => [c.code, c.name]));
    return [...byCode.entries()]
      .map(([code, pt]) => ({
        code,
        name: nameByCode.get(code) || code,
        count: pt.count,
        todayCount: pt.todayCount ?? 0,
        share: totalGeoVisits > 0 ? Math.round((pt.count / totalGeoVisits) * 100) : 0,
        cities: pt.cities,
      }))
      .sort((a, b) => b.count - a.count);
  }, [byCode, totalGeoVisits, countriesList]);

  const maxCount = Math.max(1, ...sortedVisited.map((v) => v.count));

  const inspected = useMemo(() => {
    const code = activeCode ?? sortedVisited[0]?.code ?? null;
    if (!code) return null;
    const hit = byCode.get(code);
    const shape = countriesList.find((c) => c.code === code);
    const count = hit?.count ?? 0;
    return {
      code,
      name: shape?.name || hit?.country || code,
      count,
      todayCount: hit?.todayCount ?? 0,
      share: totalGeoVisits > 0 ? Math.round((count / totalGeoVisits) * 100) : 0,
      cities: hit?.cities ?? [],
    };
  }, [activeCode, byCode, sortedVisited, totalGeoVisits, countriesList]);

  return (
    <div
      className={
        theme === "crimson"
          ? "dl-studio-card overflow-hidden p-4 sm:p-5 space-y-4"
          : "rounded-2xl border border-white/[0.08] bg-[#0B0B0E] p-4 sm:p-5 space-y-4"
      }
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
          <Globe className="w-3.5 h-3.5 text-white shrink-0" />
          <span>{labels.title}</span>
        </h3>

        <div className="flex flex-wrap items-center gap-3">
          {directLocalCount > 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-white/[0.08] bg-white/[0.03] font-mono text-[10.5px] text-zinc-300">
              <MapPin className="w-3 h-3 text-zinc-400" />
              <span>Local / Direct: {directLocalCount}</span>
            </span>
          )}
          <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-500">
            <span>0</span>
            {MONO_SHADES.map((hex, i) => (
              <span
                key={hex}
                className="w-3 h-2 rounded-[3px] border border-white/15 inline-block"
                style={{ backgroundColor: hex }}
                title={i === 0 ? "0 visits" : `Intensity ${i}`}
              />
            ))}
            <span>More</span>
          </div>
        </div>
      </div>

      {/* Interactive Choropleth Canvas */}
      <div
        ref={mapBoxRef}
        onMouseMove={(e) => {
          if (!mapBoxRef.current) return;
          const rect = mapBoxRef.current.getBoundingClientRect();
          setMousePos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
            width: rect.width,
          });
        }}
        onMouseLeave={() => {
          setMousePos(null);
          setActiveCode(null);
        }}
        className="relative w-full rounded-xl bg-[radial-gradient(circle_at_top,rgba(255,255,255,0.04),transparent_65%),#060608] border border-white/[0.06] overflow-hidden p-2 sm:p-3"
      >
        {/* Floating Mouse-Following Tooltip */}
        {inspected && mousePos && activeCode && (() => {
          const nearLeft = mousePos.x < 115;
          const nearRight = mousePos.x > mousePos.width - 115;
          const nearTop = mousePos.y < 82;
          const translateX = nearLeft ? "0%" : nearRight ? "-100%" : "-50%";
          const translateY = nearTop ? "0%" : "-100%";
          const leftPx = nearLeft
            ? Math.max(8, mousePos.x + 10)
            : nearRight
              ? Math.min(mousePos.width - 8, mousePos.x - 10)
              : mousePos.x;
          const topPx = nearTop ? mousePos.y + 14 : Math.max(8, mousePos.y - 12);
          return (
            <div
              className="pointer-events-none z-20 w-max max-w-[200px] dl-tooltip-obsidian rounded-xl px-2.5 py-1.5"
              style={{
                position: "absolute",
                left: `${leftPx}px`,
                top: `${topPx}px`,
                transform: `translate(${translateX}, ${translateY})`,
              }}
            >
              <div className="pointer-events-none absolute inset-x-2 top-0 h-px dl-specular-line opacity-70" />
              <div className="flex items-center gap-1.5">
                <img
                  src={`https://flagcdn.com/24x18/${inspected.code.toLowerCase()}.png`}
                  alt={inspected.name}
                  className="w-4 h-3 rounded-[2px] object-cover border border-white/15 shrink-0"
                />
                <span className="font-brand text-[11px] font-semibold text-white truncate">
                  {inspected.name}
                </span>
              </div>
              <div className="mt-1 flex items-baseline gap-1 whitespace-nowrap">
                <span className="font-mono text-xs font-bold text-white leading-none">
                  {inspected.count.toLocaleString()}
                </span>
                <span className="text-[10px] text-zinc-400">{labels.unit}</span>
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-zinc-400 whitespace-nowrap">
                +{inspected.todayCount.toLocaleString()} {labels.today}
              </div>
            </div>
          );
        })()}

        <svg
          viewBox={WORLD_VIEW_BOX}
          className="w-full h-auto block select-none"
          role="img"
          aria-label="World visitor choropleth map"
        >
          <g>
            {countriesList.map((country, idx) => {
              const hit = byCode.get(country.code);
              const count = hit?.count ?? 0;
              const { fill, tier } = shadeForVisits(count, maxCount);
              const isActive = inspected?.code === country.code;

              return (
                <path
                  key={`${country.code}-${idx}`}
                  d={country.d}
                  fill={fill}
                  stroke={
                    isActive
                      ? "#FFFFFF"
                      : tier >= 3
                        ? "rgba(255,255,255,0.4)"
                        : "#060608"
                  }
                  strokeWidth={isActive ? 1.3 : tier >= 3 ? 0.75 : 0.55}
                  strokeLinejoin="round"
                  onMouseEnter={() => setActiveCode(country.code)}
                  onMouseLeave={() => setActiveCode((cur) => (cur === country.code ? null : cur))}
                  onClick={() => setActiveCode(country.code)}
                  className="cursor-pointer transition-colors duration-150"
                />
              );
            })}

            {/* Pulsing pinpoint rings on visited countries */}
            {countriesList.map((country, idx) => {
              const hit = byCode.get(country.code);
              if (!hit || hit.count <= 0) return null;
              const isActive = inspected?.code === country.code;
              return (
                <g key={`pin-${country.code}-${idx}`} className="pointer-events-none">
                  <circle
                    cx={country.cx}
                    cy={country.cy}
                    r={isActive ? 7.5 : 5}
                    fill="rgba(255,255,255,0.16)"
                  />
                  <circle
                    cx={country.cx}
                    cy={country.cy}
                    r={isActive ? 3.5 : 2.3}
                    fill="#FFFFFF"
                    stroke="#060608"
                    strokeWidth={0.9}
                  />
                </g>
              );
            })}
          </g>
        </svg>
      </div>

      {/* Top Countries Progress Breakdown */}
      {sortedVisited.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {sortedVisited.slice(0, 9).map((item) => {
            const isSelected = inspected?.code === item.code;
            return (
              <button
                key={item.code}
                type="button"
                onClick={() => setActiveCode(item.code)}
                className={`text-left rounded-xl px-3 py-2 border transition cursor-pointer space-y-1.5 ${
                  isSelected
                    ? "bg-white/[0.08] border-white/25 text-white"
                    : "bg-white/[0.02] border-white/[0.06] text-zinc-300 hover:border-white/15"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium">
                    <span className="font-mono text-[10px] text-zinc-500 mr-1.5">{item.code}</span>
                    {item.name}
                  </span>
                  <span className="font-mono text-[11px] text-white shrink-0">
                    {item.count.toLocaleString()} <span className="text-zinc-500">({item.share}%)</span>
                  </span>
                </div>
                <div className="h-1 w-full rounded-full bg-white/[0.06] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-white/80"
                    style={{ width: `${Math.max(4, item.share)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
