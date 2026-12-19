"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  Activity,
  BarChart3,
  Eye,
  Globe,
  Monitor,
  MousePointerClick,
  RefreshCw,
  Smartphone,
  Tablet,
  Users,
} from "lucide-react";
import type { AnalyticsSummary } from "@/lib/types";
import { VisitorWorldMap } from "@/components/admin/VisitorWorldMap";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { useStudioLang } from "@/lib/studio-i18n";

const CHART_LABELS = {
  en: { title: "Statistics", views: "views", unique: "unique" },
  es: { title: "Estadísticas", views: "vistas", unique: "únicos" },
  pt: { title: "Estatísticas", views: "visualizações", unique: "únicos" },
} as const;

interface Props {
  initial: AnalyticsSummary;
  profileLabel: string;
  apiBase?: string;
}

const RANGES = [3, 7, 14, 30] as const;
type RangeDays = (typeof RANGES)[number];

export function MemberAnalyticsPanel({
  initial,
  profileLabel,
  apiBase = "/studio/api",
}: Props) {
  const { lang } = useStudioLang();
  const chartLabels = CHART_LABELS[lang] ?? CHART_LABELS.en;
  const [data, setData] = useState<AnalyticsSummary>(initial);
  const [days, setDays] = useState<RangeDays>(14);
  const [chartMode, setChartMode] = useState<"curve" | "bars">("curve");
  const [loading, setLoading] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [chartMouse, setChartMouse] = useState<{ x: number; y: number; width: number } | null>(null);
  const chartBoxRef = useRef<HTMLDivElement | null>(null);

  const loadRange = async (nextDays: RangeDays) => {
    setDays(nextDays);
    setHoverIdx(null);
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/analytics?days=${nextDays}`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.analytics) {
        setData(json.analytics);
      }
    } finally {
      setLoading(false);
    }
  };

  const rangeViews = useMemo(
    () => data.daily.reduce((sum, d) => sum + d.views, 0),
    [data.daily]
  );
  const rangeClicks = useMemo(
    () => data.topLinks.reduce((sum, l) => sum + l.clicks, 0),
    [data.topLinks]
  );
  const ctrPct = rangeViews > 0 ? ((rangeClicks / rangeViews) * 100).toFixed(1) : "0.0";
  const avgDaily = data.daily.length > 0 ? (rangeViews / data.daily.length).toFixed(1) : "0.0";
  const maxDaily = Math.max(1, ...data.daily.map((d) => d.views));

  // Smooth SVG curve coordinates
  const chartW = 720;
  const chartH = 210;
  const padX = 16;
  const padY = 20;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const points = useMemo(
    () =>
      data.daily.map((d, i) => {
        const x =
          padX + (data.daily.length > 1 ? (i / (data.daily.length - 1)) * innerW : innerW / 2);
        const y = padY + innerH - (d.views / maxDaily) * innerH;
        return { x, y, ...d };
      }),
    [data.daily, innerW, innerH, maxDaily]
  );

  // Smooth cubic spline path
  const curvePath = useMemo(() => {
    if (points.length === 0) return "";
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = ((p0.x + p1.x) / 2).toFixed(1);
      d += ` C ${cx} ${p0.y.toFixed(1)}, ${cx} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
    return d;
  }, [points]);

  const areaPath = useMemo(() => {
    if (!curvePath || points.length === 0) return "";
    const last = points[points.length - 1];
    const first = points[0];
    return `${curvePath} L ${last.x.toFixed(1)} ${(chartH - padY).toFixed(1)} L ${first.x.toFixed(1)} ${(chartH - padY).toFixed(1)} Z`;
  }, [curvePath, points]);

  const inspectedDay = hoverIdx !== null ? data.daily[hoverIdx] : null;
  const totalDeviceCount = data.devices.reduce((s, d) => s + d.count, 0);

  // 2 Additional Insights: Peak Day + Engagement / Retention
  const peakDay = useMemo(() => {
    if (data.daily.length === 0) return null;
    return data.daily.reduce((best, cur) => (cur.views > best.views ? cur : best), data.daily[0]);
  }, [data.daily]);

  const viewsPerVisitor = useMemo(() => {
    if (data.uniqueVisitors30d <= 0) return "1.0";
    return (Math.max(data.totalViews, data.uniqueVisitors30d) / data.uniqueVisitors30d).toFixed(1);
  }, [data.totalViews, data.uniqueVisitors30d]);

  const topLink = data.topLinks[0] ?? null;

  const kpiTiles = [
    {
      label: "Link Clicks",
      value: rangeClicks.toLocaleString(),
      sub: `in ${days}d`,
      icon: MousePointerClick,
    },
    {
      label: "Click Rate",
      value: `${ctrPct}%`,
      sub: "CTR",
      icon: Activity,
    },
    {
      label: "Avg / Day",
      value: avgDaily,
      sub: "Views per day",
      icon: BarChart3,
    },
    {
      label: "Unique Visitors",
      value: data.uniqueVisitors30d.toLocaleString(),
      sub: `${data.totalViews.toLocaleString()} total views`,
      icon: Users,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Header + Range / Chart Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
            Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Range Pills: 3D, 7D, 14D, 30D */}
          <div className="inline-flex items-center gap-1.5">
            {RANGES.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => loadRange(d)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-mono font-medium transition cursor-pointer ${
                  days === d
                    ? "bg-white text-black font-semibold shadow-sm"
                    : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                {d}D
              </button>
            ))}
          </div>

          {/* Curve vs Bars Switch */}
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setChartMode("curve")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-medium transition cursor-pointer ${
                chartMode === "curve"
                  ? "bg-white text-black font-semibold shadow-sm"
                  : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              }`}
              title="Curve view"
            >
              <Activity className="w-3 h-3" />
              <span>Curve</span>
            </button>
            <button
              type="button"
              onClick={() => setChartMode("bars")}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-[11px] font-medium transition cursor-pointer ${
                chartMode === "bars"
                  ? "bg-white text-black font-semibold shadow-sm"
                  : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
              }`}
              title="Bar view"
            >
              <BarChart3 className="w-3 h-3" />
              <span>Bars</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => loadRange(days)}
            className="dl-studio-subcard p-2 rounded-xl text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white transition cursor-pointer"
            title="Refresh metrics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Bento Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-4 items-stretch">
        {/* KPI Row: Profile Views (narrower) + 4 compact tiles (wider) */}
        <div className="min-w-0 md:col-span-2 xl:col-span-12 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.6fr_1fr_1fr_1fr_1fr] gap-4 items-stretch">
          {/* Featured KPI Tile: Profile Views */}
          <div className="dl-studio-card overflow-hidden p-5 flex flex-col justify-between gap-4 min-w-0 md:col-span-2 xl:col-span-1">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Eye className="w-4 h-4 text-zinc-500 shrink-0" />
                <span className="text-[13px] font-medium text-zinc-400 truncate">Profile Views</span>
              </div>
              <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 shrink-0">
                {days}D
              </span>
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-mono text-3xl font-bold tracking-tight text-white">
                  {rangeViews.toLocaleString()}
                </span>
                <span className="font-mono text-[11px] text-white">
                  +{data.todayViews.toLocaleString()} today
                </span>
              </div>
              <p className="mt-1 text-xs text-zinc-500">
                {data.daily.length} days tracked · last {days} days
              </p>
            </div>
          </div>

          {/* Compact KPI Tiles */}
          {kpiTiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <div
                key={tile.label}
                className="dl-studio-card overflow-hidden p-4 flex flex-col justify-between gap-3 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-medium text-zinc-400 leading-snug">
                    {tile.label}
                  </span>
                  <Icon className="w-4 h-4 text-zinc-500 shrink-0" />
                </div>
                <div className="min-w-0">
                  <div className="font-mono text-2xl font-bold tracking-tight text-white">
                    {tile.value}
                  </div>
                  <div className="mt-1 font-mono text-[10.5px] text-zinc-500 truncate">
                    {tile.sub}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Interactive Traffic Chart */}
        <div className="dl-studio-card overflow-hidden p-5 flex flex-col justify-between min-w-0 md:col-span-2 xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-white shrink-0" />
              <span>{chartLabels.title}</span>
            </h2>
            <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              Last {days} days
            </span>
          </div>

          <div
            ref={chartBoxRef}
            className="relative select-none"
            onMouseMove={(e) => {
              if (!chartBoxRef.current) return;
              const rect = chartBoxRef.current.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              setChartMouse({ x, y, width: rect.width });
              if (points.length > 0 && rect.width > 0) {
                const ratio = Math.min(1, Math.max(0, x / rect.width));
                const nearestIdx = Math.min(
                  points.length - 1,
                  Math.max(0, Math.round(ratio * (points.length - 1)))
                );
                setHoverIdx(nearestIdx);
              }
            }}
            onMouseDown={(e) => {
              if (!chartBoxRef.current || points.length === 0) return;
              const rect = chartBoxRef.current.getBoundingClientRect();
              const x = e.clientX - rect.left;
              const y = e.clientY - rect.top;
              setChartMouse({ x, y, width: rect.width });
              const ratio = Math.min(1, Math.max(0, x / rect.width));
              const nearestIdx = Math.min(
                points.length - 1,
                Math.max(0, Math.round(ratio * (points.length - 1)))
              );
              setHoverIdx(nearestIdx);
            }}
            onMouseLeave={() => {
              setChartMouse(null);
              setHoverIdx(null);
            }}
          >
          {inspectedDay && chartMouse && (() => {
            const nearLeft = chartMouse.x < 95;
            const nearRight = chartMouse.x > chartMouse.width - 95;
            const nearTop = chartMouse.y < 76;
            const translateX = nearLeft ? "0%" : nearRight ? "-100%" : "-50%";
            const translateY = nearTop ? "0%" : "-100%";
            const leftPx = nearLeft
              ? Math.max(8, chartMouse.x + 10)
              : nearRight
                ? Math.min(chartMouse.width - 8, chartMouse.x - 10)
                : chartMouse.x;
            const topPx = nearTop ? chartMouse.y + 14 : Math.max(8, chartMouse.y - 12);
            return (
              <div
                className="pointer-events-none z-20 w-max dl-tooltip-obsidian rounded-xl px-2.5 py-1.5"
                style={{
                  position: "absolute",
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  transform: `translate(${translateX}, ${translateY})`,
                }}
              >
                <div className="pointer-events-none absolute inset-x-2 top-0 h-px dl-specular-line opacity-70" />
                <div className="font-brand text-[11px] font-semibold text-white whitespace-nowrap">
                  {inspectedDay.label}
                </div>
                <div className="mt-1 flex items-baseline gap-1 whitespace-nowrap">
                  <span className="font-mono text-xs font-bold text-white leading-none">
                    {inspectedDay.views.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-zinc-400">{chartLabels.views}</span>
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-zinc-400 whitespace-nowrap">
                  +{inspectedDay.unique.toLocaleString()} {chartLabels.unique}
                </div>
              </div>
            );
          })()}

          {chartMode === "curve" ? (
            <div className="w-full">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-[210px] overflow-visible"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="dlAnalyticsArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
                  </linearGradient>
                </defs>
                {[0.25, 0.5, 0.75, 1].map((g) => (
                  <line
                    key={g}
                    x1={padX}
                    x2={chartW - padX}
                    y1={padY + innerH * g}
                    y2={padY + innerH * g}
                    stroke="rgba(255,255,255,0.05)"
                    strokeWidth="1"
                  />
                ))}
                {areaPath && <path d={areaPath} fill="url(#dlAnalyticsArea)" />}
                {curvePath && (
                  <path
                    d={curvePath}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                )}
                {/* Hover crosshair + interactive hit zones */}
                {points.map((p, idx) => {
                  const active = hoverIdx === idx;
                  const bandW = innerW / Math.max(1, points.length);
                  return (
                    <g key={p.date}>
                      {active && (
                        <line
                          x1={p.x}
                          x2={p.x}
                          y1={padY}
                          y2={chartH - padY}
                          stroke="rgba(255,255,255,0.35)"
                          strokeDasharray="3 3"
                          strokeWidth="1"
                        />
                      )}
                      {(p.views > 0 || active) && (
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r={active ? 4.5 : 3}
                          fill={active ? "#FFFFFF" : "#D4D4D8"}
                          stroke={active ? "#000000" : "#FFFFFF"}
                          strokeWidth={active ? 2 : 1}
                        />
                      )}
                      <rect
                        x={p.x - bandW / 2}
                        y={0}
                        width={bandW}
                        height={chartH}
                        fill="transparent"
                        className="cursor-pointer"
                        onMouseEnter={() => setHoverIdx(idx)}
                        onClick={() => setHoverIdx(idx)}
                      />
                    </g>
                  );
                })}
              </svg>
              <div className="flex items-center justify-between px-2 pt-1 font-mono text-[10px] text-zinc-500">
                <span>{data.daily[0]?.label ?? ""}</span>
                <span>{data.daily[Math.floor(data.daily.length / 2)]?.label ?? ""}</span>
                <span>{data.daily[data.daily.length - 1]?.label ?? ""}</span>
              </div>
            </div>
          ) : (
            <div className="h-[224px] flex items-end gap-1.5 pt-4">
              {data.daily.map((d, i) => {
                const pct = d.views > 0 ? Math.max(8, Math.round((d.views / maxDaily) * 100)) : 4;
                const active = hoverIdx === i;
                return (
                  <div
                    key={d.date}
                    onMouseEnter={() => setHoverIdx(i)}
                    onMouseLeave={() => setHoverIdx(null)}
                    onClick={() => setHoverIdx((cur) => (cur === i ? null : i))}
                    className="flex-1 h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer"
                  >
                    <div
                      className="w-full rounded-t-[4px] transition-all duration-150"
                      style={{
                        height: `${pct}%`,
                        background:
                          d.views > 0
                            ? active
                              ? "#FFFFFF"
                              : "#E4E4E7"
                            : "rgba(255,255,255,0.06)",
                      }}
                    />
                    {(i === 0 ||
                      i === Math.floor(data.daily.length / 2) ||
                      i === data.daily.length - 1) && (
                      <span className="font-mono text-[9.5px] text-zinc-500 whitespace-nowrap">
                        {d.label}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
          </div>
        </div>

        {/* Insight Stack: Peak Activity + Engagement */}
        <div className="min-w-0 md:col-span-2 xl:col-span-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 xl:grid-rows-2 gap-4">
          <div className="dl-studio-card overflow-hidden p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-white shrink-0" />
                <span>Peak Activity</span>
              </h3>
              <div className="shrink-0 text-right">
                <div className="font-mono text-xl font-bold leading-none text-white">{avgDaily}</div>
                <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                  Avg / Day
                </div>
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-white truncate">
                {peakDay && peakDay.views > 0
                  ? `${peakDay.views.toLocaleString()} views on ${peakDay.label}`
                  : "No traffic spike yet"}
              </div>
              <p className="mt-1 text-[11px] text-zinc-500 leading-relaxed">
                {peakDay && peakDay.views > 0
                  ? `${peakDay.unique.toLocaleString()} unique visitors on your best day`
                  : "Share your deathlog.lol link to start recording daily peaks"}
              </p>
            </div>
          </div>

          <div className="dl-studio-card overflow-hidden p-4 sm:p-5 flex flex-col justify-between gap-3 min-w-0">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
                <MousePointerClick className="w-3.5 h-3.5 text-white shrink-0" />
                <span>Engagement</span>
              </h3>
              <div className="shrink-0 text-right">
                <div className="font-mono text-xl font-bold leading-none text-white">{ctrPct}%</div>
                <div className="mt-0.5 font-mono text-[9px] uppercase tracking-wider text-zinc-500">
                  CTR
                </div>
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold text-white truncate">
                {topLink ? `${topLink.label} (${topLink.clicks} clicks)` : "No link clicks yet"}
              </div>
              <p className="mt-1 text-[11px] text-zinc-500 leading-relaxed">
                {viewsPerVisitor}× views per visitor · {ctrPct}% click-through rate
              </p>
            </div>
          </div>
        </div>

        {/* Full-Width Crimson 176-Country World Map (FREE for every user) */}
        <div className="min-w-0 md:col-span-2 xl:col-span-12">
          <VisitorWorldMap points={data.countryMap ?? []} theme="crimson" />
        </div>

        {/* Bottom Bento Row: Top Links | Traffic Sources | Device Split */}
        {/* 1) Most Clicked Links */}
        <div className="dl-studio-card overflow-hidden p-5 space-y-3.5 min-w-0 md:col-span-2 xl:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
              <MousePointerClick className="w-3.5 h-3.5 text-white" />
              <span>Most Clicked Links</span>
            </h3>
            <span className="font-mono text-[11px] text-zinc-500">{rangeClicks} total</span>
          </div>

          {data.topLinks.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              No link clicks recorded in this period.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.topLinks.map((l) => {
                const share = rangeClicks > 0 ? Math.round((l.clicks / rangeClicks) * 100) : 0;
                return (
                  <div key={l.linkId} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-2 text-zinc-200 truncate">
                        <SocialPlatformIcon
                          platform={l.platform}
                          className="w-3.5 h-3.5 text-zinc-400 shrink-0"
                        />
                        <span className="truncate">{l.label}</span>
                      </span>
                      <span className="font-mono text-zinc-300 shrink-0">
                        {l.clicks} <span className="text-zinc-500">({share}%)</span>
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-white"
                        style={{ width: `${Math.max(4, share)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 2) Traffic Sources (Referrers) */}
        <div className="dl-studio-card overflow-hidden p-5 space-y-3.5 min-w-0 md:col-span-2 xl:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-white" />
              <span>Traffic Sources</span>
            </h3>
            <span className="font-mono text-[11px] text-zinc-500">{days}D</span>
          </div>

          {data.referrers.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              No referrers recorded in this period.
            </p>
          ) : (
            <div className="space-y-2.5">
              {data.referrers.map((r) => (
                <div key={r.label} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-zinc-200 truncate">{r.label}</span>
                    <span className="font-mono text-zinc-400 shrink-0">
                      {r.count} ({r.pct}%)
                    </span>
                  </div>
                  <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-white"
                      style={{ width: `${Math.max(4, r.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3) Segmented Device Split (Cleaner & sharper than a donut) */}
        <div className="dl-studio-card overflow-hidden p-5 space-y-4 min-w-0 md:col-span-2 xl:col-span-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 inline-flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-white shrink-0" />
              <span>Device Split</span>
            </h3>
            <span className="font-mono text-[11px] text-zinc-500">
              {totalDeviceCount} visits
            </span>
          </div>

          {data.devices.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              No device data recorded yet.
            </p>
          ) : (
            <>
              {/* Proportional Segmented Bar */}
              <div className="h-3 w-full rounded-full bg-white/[0.06] overflow-hidden flex gap-0.5">
                {data.devices.map((d, idx) => (
                  <div
                    key={d.label}
                    className="h-full transition-all"
                    style={{
                      width: `${Math.max(4, d.pct)}%`,
                      backgroundColor:
                        idx === 0 ? "#E4E4E7" : idx === 1 ? "#E4E4E7" : "#52525B",
                    }}
                    title={`${d.label}: ${d.count} (${d.pct}%)`}
                  />
                ))}
              </div>

              <div className="space-y-2">
                {data.devices.map((d, idx) => {
                  const Icon =
                    d.label.toLowerCase() === "mobile"
                      ? Smartphone
                      : d.label.toLowerCase() === "tablet"
                        ? Tablet
                        : Monitor;
                  const dotColor =
                    idx === 0 ? "#E4E4E7" : idx === 1 ? "#E4E4E7" : "#52525B";
                  return (
                    <div
                      key={d.label}
                      className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-[#0B0B0E] px-3 py-2 text-xs"
                    >
                      <span className="inline-flex items-center gap-2 text-zinc-200">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <Icon className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{d.label}</span>
                      </span>
                      <span className="font-mono text-zinc-300">
                        {d.count} <span className="text-zinc-500">({d.pct}%)</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
