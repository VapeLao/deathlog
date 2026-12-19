"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import type {
  PublicStatusResponse,
  ServiceHealthStatus,
} from "@/app/api/public/status/route";

const BAR_COUNT = 40;

const THEME: Record<
  ServiceHealthStatus,
  {
    label: string;
    headline: string;
    dot: string;
    ping: string;
    bar: string;
    barDim: string;
    text: string;
    border: string;
    bg: string;
  }
> = {
  operational: {
    label: "Operational",
    headline: "All Systems Operational",
    dot: "bg-emerald-400",
    ping: "bg-emerald-400",
    bar: "bg-emerald-500",
    barDim: "bg-emerald-500/80",
    text: "text-emerald-400",
    border: "border-emerald-500/30",
    bg: "bg-emerald-500/[0.06]",
  },
  degraded: {
    label: "Degraded",
    headline: "Partial Degradation",
    dot: "bg-amber-400",
    ping: "bg-amber-400",
    bar: "bg-amber-400",
    barDim: "bg-emerald-500/65",
    text: "text-amber-300",
    border: "border-amber-400/35",
    bg: "bg-amber-400/[0.06]",
  },
  outage: {
    label: "Down",
    headline: "System Outage",
    dot: "bg-red-500",
    ping: "bg-red-500",
    bar: "bg-red-500",
    barDim: "bg-red-500/55",
    text: "text-red-400",
    border: "border-red-500/40",
    bg: "bg-red-500/[0.08]",
  },
};

export function SystemStatusView() {
  const [data, setData] = useState<PublicStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);

  const fetchStatus = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const res = await fetch("/api/public/status", { cache: "no-store" });
      if (!res.ok) throw new Error();
      const json = (await res.json()) as PublicStatusResponse;
      setData(json);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void fetchStatus(false);
    const id = window.setInterval(() => void fetchStatus(false), 30_000);
    return () => window.clearInterval(id);
  }, [fetchStatus]);

  const overall: ServiceHealthStatus = failed
    ? "outage"
    : data?.overall ?? "operational";
  const t = THEME[overall];

  const timeStr = data?.checkedAt
    ? new Date(data.checkedAt).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : "";

  return (
    <div className="min-h-[100dvh] bg-[#060608] text-zinc-100 flex flex-col">
      <style>{`
        @keyframes statusSweep {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(420%); }
        }
      `}</style>

      {/* Top live color bar */}
      <div className="relative h-[3px] w-full overflow-hidden bg-white/[0.06]">
        <div className={`h-full w-full transition-colors duration-500 ${t.bar}`} />
        <div
          className="pointer-events-none absolute inset-y-0 w-1/4 bg-gradient-to-r from-transparent via-white/60 to-transparent"
          style={{ animation: "statusSweep 2.2s linear infinite" }}
        />
      </div>

      {/* Minimal Header */}
      <header className="h-14 border-b border-white/[0.06] px-5">
        <div className="max-w-3xl mx-auto h-full flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2">
            <img src="/logo.png?v=6" alt="deathlog" className="w-6 h-6 object-contain" />
            <span className="font-mono text-xs text-zinc-300">deathlog.lol / status</span>
          </Link>
          <div className="flex items-center gap-4 text-xs text-zinc-400">
            <Link href="/" className="hover:text-white transition">
              Home
            </Link>
            <Link href="/help" className="hover:text-white transition">
              Help
            </Link>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-5 py-10 space-y-6">
        {/* Overall Bar */}
        <div
          className={`relative overflow-hidden rounded-xl border px-5 py-4 flex items-center justify-between gap-4 transition-colors duration-500 ${t.border} ${t.bg}`}
        >
          <div className="flex items-center gap-3">
            <span className="relative flex h-2.5 w-2.5">
              <span
                className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${t.ping}`}
              />
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${t.dot}`} />
            </span>
            <span className="text-sm sm:text-base font-medium text-white">
              {loading ? "Checking..." : t.headline}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {timeStr && (
              <span className="hidden sm:inline font-mono text-[11px] text-zinc-500">
                {timeStr}
              </span>
            )}
            <button
              type="button"
              onClick={() => void fetchStatus(true)}
              disabled={refreshing}
              className="p-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.08] text-zinc-300 transition cursor-pointer"
              aria-label="Refresh status"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Services */}
        <div className="rounded-xl border border-white/[0.07] bg-white/[0.015] divide-y divide-white/[0.06]">
          {loading
            ? Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="px-5 py-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="h-3.5 w-24 rounded bg-white/[0.08] animate-pulse" />
                    <div className="h-3.5 w-20 rounded bg-white/[0.06] animate-pulse" />
                  </div>
                  <div className="h-6 w-full rounded bg-white/[0.04] animate-pulse" />
                </div>
              ))
            : data?.services.map((s) => {
                const st = THEME[s.status];
                return (
                  <div key={s.id} className="px-5 py-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-zinc-100">{s.name}</span>
                      <div className="flex items-center gap-3 font-mono text-xs">
                        {s.latencyMs !== null && (
                          <span className="text-zinc-500 tabular-nums">{s.latencyMs}ms</span>
                        )}
                        <span className={`inline-flex items-center gap-1.5 ${st.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </div>
                    </div>

                    {/* Animated 40-segment status bar */}
                    <div className="relative flex items-center gap-[3px] h-6 overflow-hidden">
                      {Array.from({ length: BAR_COUNT }).map((_, i) => {
                        const isLatest = i === BAR_COUNT - 1;
                        const isRecent = i >= BAR_COUNT - 4;
                        const color =
                          s.status === "outage"
                            ? isRecent
                              ? "bg-red-500"
                              : st.barDim
                            : s.status === "degraded"
                              ? isRecent
                                ? "bg-amber-400"
                                : st.barDim
                              : isLatest
                                ? "bg-emerald-400"
                                : st.barDim;
                        return (
                          <div
                            key={i}
                            className={`flex-1 h-full rounded-[2px] transition-all duration-300 hover:brightness-125 ${color} ${
                              isLatest ? "animate-pulse" : ""
                            }`}
                          />
                        );
                      })}
                      <div
                        className="pointer-events-none absolute inset-y-0 w-1/5 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                        style={{ animation: "statusSweep 3.4s ease-in-out infinite" }}
                      />
                    </div>
                  </div>
                );
              })}
        </div>
      </main>
    </div>
  );
}
