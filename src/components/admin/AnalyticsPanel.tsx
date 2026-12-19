"use client";

import React, { useMemo, useState } from "react";
import { Check, Copy, RefreshCw, Search } from "lucide-react";
import { AnalyticsSummary } from "@/lib/types";
import { VisitorWorldMap } from "./VisitorWorldMap";

interface Props {
  initial: AnalyticsSummary;
  apiBase?: string;
  showVisitorLog?: boolean;
  accent?: "mono" | "crimson";
}

export function AnalyticsPanel({
  initial,
  apiBase = "/admin/api",
  showVisitorLog = false,
  accent = "mono",
}: Props) {
  const isCrimson = accent === "crimson";
  const [data, setData] = useState<AnalyticsSummary>(initial);
  const [days, setDays] = useState<7 | 14 | 30>(14);
  const [loading, setLoading] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [copiedIp, setCopiedIp] = useState<string | null>(null);
  const [ipFilter, setIpFilter] = useState("");

  const loadRange = async (nextDays: 7 | 14 | 30) => {
    setDays(nextDays);
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/analytics?days=${nextDays}`);
      const json = await res.json();
      if (res.ok && json.analytics) setData(json.analytics);
    } finally {
      setLoading(false);
    }
  };

  const maxDaily = Math.max(1, ...data.daily.map((d) => d.views));

  const filteredVisitors = useMemo(() => {
    const list = data.recentVisitors ?? [];
    const q = ipFilter.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (v) =>
        v.ip.toLowerCase().includes(q) ||
        v.country.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q) ||
        v.region.toLowerCase().includes(q) ||
        v.browser.toLowerCase().includes(q) ||
        v.referrer.toLowerCase().includes(q)
    );
  }, [data.recentVisitors, ipFilter]);

  const copyIp = (id: string, ip: string) => {
    navigator.clipboard?.writeText(ip).catch(() => {});
    setCopiedIp(id);
    setTimeout(() => setCopiedIp((c) => (c === id ? null : c)), 1400);
  };

  return (
    <div className="space-y-4">
      {/* Compact KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Total Views", val: data.totalViews },
          { label: "Today", val: data.todayViews },
          { label: "Last 7 Days", val: data.last7DaysViews },
          { label: "Unique (30d)", val: data.uniqueVisitors30d },
        ].map((k) => (
          <div
            key={k.label}
            className="rounded-xl border border-white/[0.08] bg-[#111115] p-4"
          >
            <div className="text-[11px] font-medium text-zinc-500">{k.label}</div>
            <div className="mt-1.5 font-mono text-2xl font-semibold tracking-tight text-white">
              {k.val.toLocaleString()}
            </div>
          </div>
        ))}
      </div>

      {/* Owner-Only World Visitor Map with Dots */}
      {showVisitorLog && <VisitorWorldMap points={data.countryMap ?? []} />}

      {/* Owner-Only Visitor IP Log */}
      {showVisitorLog && (
        <div className="rounded-2xl border border-white/[0.08] bg-[#111114] p-4 sm:p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h3 className="text-[14px] font-semibold text-white">Visitor IPs</h3>
              <p className="text-[11px] text-zinc-500">
                {filteredVisitors.length} logged · Your own visits are excluded
              </p>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={ipFilter}
                onChange={(e) => setIpFilter(e.target.value)}
                placeholder="Filter IP, city, country..."
                className="dl-input pl-8 py-1.5 text-xs"
              />
            </div>
          </div>

          {filteredVisitors.length === 0 ? (
            <p className="text-xs text-zinc-500 py-3">
              {ipFilter ? "No matching visitors." : "No external visitors recorded yet."}
            </p>
          ) : (
            <>
              {/* Mobile Stacked List */}
              <div className="md:hidden space-y-2 max-h-[420px] overflow-y-auto pr-0.5">
                {filteredVisitors.map((v) => {
                  const loc = [v.city, v.region, v.country].filter(Boolean).join(", ") || "Unknown";
                  return (
                    <div
                      key={v.id}
                      className="rounded-xl bg-white/[0.025] border border-white/[0.06] p-3 space-y-1.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => copyIp(v.id, v.ip)}
                          className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white bg-white/[0.06] hover:bg-white/[0.12] px-2 py-0.5 rounded-md transition cursor-pointer"
                        >
                          <span>{v.ip}</span>
                          {copiedIp === v.id ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3 text-zinc-400" />
                          )}
                        </button>
                        <span className="font-mono text-[10px] text-zinc-500">
                          {new Date(v.visitedAt).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-zinc-300">
                        <span>{loc}</span>
                        <span className="text-zinc-500">
                          {v.device}
                          {v.browser ? ` · ${v.browser}` : ""}
                        </span>
                        {v.referrer && v.referrer !== "Direct" && (
                          <span className="font-mono text-[10px] text-zinc-500 truncate max-w-full">
                            {v.referrer}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto max-h-[380px] overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#111114] z-10">
                    <tr className="border-b border-white/[0.07] text-[10px] uppercase tracking-wider text-zinc-500">
                      <th className="py-2 pr-3 font-medium">IP</th>
                      <th className="py-2 pr-3 font-medium">Location</th>
                      <th className="py-2 pr-3 font-medium">Device</th>
                      <th className="py-2 pr-3 font-medium">Referrer</th>
                      <th className="py-2 font-medium text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-xs">
                    {filteredVisitors.map((v) => {
                      const loc = [v.city, v.region, v.country].filter(Boolean).join(", ") || "Unknown";
                      return (
                        <tr key={v.id} className="hover:bg-white/[0.025] transition">
                          <td className="py-2 pr-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => copyIp(v.id, v.ip)}
                              className="inline-flex items-center gap-1.5 font-mono text-[11px] text-white bg-white/[0.05] hover:bg-white/[0.11] px-2 py-0.5 rounded-md transition cursor-pointer"
                              title="Copy IP"
                            >
                              <span>{v.ip}</span>
                              {copiedIp === v.id ? (
                                <Check className="w-2.5 h-2.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-2.5 h-2.5 text-zinc-500" />
                              )}
                            </button>
                          </td>
                          <td className="py-2 pr-3 text-zinc-200 whitespace-nowrap">{loc}</td>
                          <td className="py-2 pr-3 text-zinc-400 whitespace-nowrap">
                            {v.device}
                            {v.browser ? ` · ${v.browser}` : ""}
                          </td>
                          <td className="py-2 pr-3 font-mono text-[11px] text-zinc-500 max-w-[140px] truncate">
                            {v.referrer}
                          </td>
                          <td className="py-2 text-right font-mono text-[10px] text-zinc-500 whitespace-nowrap">
                            {new Date(v.visitedAt).toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {/* Daily Activity Bar Chart */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 ${
          isCrimson
            ? "border-white/[0.07] bg-[#0E0D12]"
            : "border-white/[0.08] bg-[#111114]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-[14px] font-semibold text-white">Daily Traffic</h3>
            <p className="text-[11px] text-zinc-500">
              {hoverIdx !== null && data.daily[hoverIdx]
                ? `${data.daily[hoverIdx].label} · ${data.daily[hoverIdx].views} views`
                : "Select a bar to inspect"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-0.5 rounded-lg bg-white/[0.06]">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => loadRange(d)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                    days === d
                      ? isCrimson
                        ? "bg-[#DC2626] text-white"
                        : "bg-white/15 text-white"
                      : "text-zinc-500 hover:text-white"
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => loadRange(days)}
              className="p-1.5 rounded-lg bg-white/[0.06] text-zinc-400 hover:text-white transition cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="h-36 flex items-end gap-1.5 pt-2">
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
                        ? isCrimson
                          ? active
                            ? "#EF4444"
                            : "linear-gradient(180deg, #DC2626 0%, rgba(127,29,29,0.55) 100%)"
                          : active
                            ? "#FFFFFF"
                            : "rgba(255,255,255,0.45)"
                        : "rgba(255,255,255,0.07)",
                  }}
                />
                {(i === 0 || i === Math.floor(data.daily.length / 2) || i === data.daily.length - 1) && (
                  <span className="font-mono text-[9px] text-zinc-500 whitespace-nowrap">
                    {d.label}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <BreakdownCard title="Devices" items={data.devices} isCrimson={isCrimson} />
        <BreakdownCard title="Referrers" items={data.referrers} isCrimson={isCrimson} />
        <BreakdownCard title="Countries" items={data.countries} isCrimson={isCrimson} />

        <div
          className={`rounded-2xl border p-4 ${
            isCrimson ? "border-white/[0.07] bg-[#0E0D12]" : "border-white/[0.08] bg-[#111114]"
          }`}
        >
          <h4 className="text-[12px] font-medium text-zinc-400 mb-3">Top Links</h4>
          {data.topLinks.length === 0 ? (
            <p className="text-xs text-zinc-600">No clicks yet.</p>
          ) : (
            <div className="divide-y divide-white/[0.05]">
              {data.topLinks.map((l) => (
                <div key={l.linkId} className="py-2 flex items-center justify-between text-xs">
                  <span className="text-zinc-200 truncate">{l.label}</span>
                  <span className={`font-mono ${isCrimson ? "text-[#F87171]" : "text-white"}`}>
                    {l.clicks}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function BreakdownCard({
  title,
  items,
  isCrimson = false,
}: {
  title: string;
  items: { label: string; count: number; pct: number }[];
  isCrimson?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 ${
        isCrimson ? "border-white/[0.07] bg-[#0E0D12]" : "border-white/[0.08] bg-[#111114]"
      }`}
    >
      <h4 className="text-[12px] font-medium text-zinc-400 mb-3">{title}</h4>
      {items.length === 0 ? (
        <p className="text-xs text-zinc-600">No data yet.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-200 truncate">{item.label}</span>
                <span className="font-mono text-zinc-400">
                  {item.count} ({item.pct}%)
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                <div
                  className={`h-full rounded-full ${isCrimson ? "bg-[#DC2626]" : "bg-white/75"}`}
                  style={{ width: `${Math.max(4, item.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
