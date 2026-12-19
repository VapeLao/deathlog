"use client";

import React, { useEffect, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import type { DiscordInviteInfo } from "@/app/api/public/discord-invite/route";

interface Props {
  inviteCode: string;
  accentColor: string;
  centered?: boolean;
  layout?: "compact" | "card";
  showDescription?: boolean;
  showBanner?: boolean;
  buttonLabel?: string;
  buttonPosition?: number;
  actionDisplay?: "button" | "icon";
  showStats?: boolean;
  showOnline?: boolean;
  showMembers?: boolean;
  showIcon?: boolean;
  showName?: boolean;
  bgColor?: string;
  textColor?: string;
  buttonColor?: string;
  buttonTextColor?: string;
  opacity?: number;
  contrast?: number;
  borderOpacity?: number;
  onStatusChange?: (status: "idle" | "loading" | "ok" | "error") => void;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = (hex || "").replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((c) => c + c)
          .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return `rgba(10, 10, 13, ${alpha})`;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function DiscordServerCard({
  inviteCode,
  centered = false,
  layout = "compact",
  showDescription = false,
  showBanner = true,
  buttonLabel = "Join",
  buttonPosition = 0,
  actionDisplay = "button",
  showStats = true,
  showOnline = true,
  showMembers = true,
  showIcon = true,
  showName = true,
  bgColor = "#0A0A0D",
  textColor = "#FFFFFF",
  buttonColor = "#FFFFFF",
  buttonTextColor = "#000000",
  opacity = 0.6,
  contrast = 100,
  borderOpacity = 0.12,
  onStatusChange,
}: Props) {
  const clean = inviteCode.trim();
  const [info, setInfo] = useState<DiscordInviteInfo | null>(null);

  useEffect(() => {
    if (!clean) {
      setInfo(null);
      onStatusChange?.("idle");
      return;
    }
    let cancelled = false;
    onStatusChange?.("loading");
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/public/discord-invite?code=${encodeURIComponent(clean)}`
        );
        const data: DiscordInviteInfo = await res.json();
        if (!cancelled && data.ok) {
          setInfo(data);
          onStatusChange?.("ok");
        } else if (!cancelled) {
          setInfo(null);
          onStatusChange?.("error");
        }
      } catch {
        if (!cancelled) {
          setInfo(null);
          onStatusChange?.("error");
        }
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [clean]);

  if (!clean || !info?.ok) return null;

  const label = buttonLabel.trim() || "Join";
  const clampedPos = Number.isFinite(buttonPosition)
    ? Math.max(0, Math.min(100, buttonPosition))
    : 0;
  const showOnlineStat = showStats && showOnline;
  const showMembersStat = showStats && showMembers;
  const hasStats = showOnlineStat || showMembersStat;
  const bannerVisible = Boolean(showBanner && info.bannerUrl);
  const actionStyle: React.CSSProperties = {
    backgroundColor: buttonColor,
    color: buttonTextColor,
  };
  const isIconAction = actionDisplay === "icon";

  if (layout === "card") {
    return (
      <div
        data-dl-depth-surface
        className={`group relative w-full overflow-hidden rounded-[26px] backdrop-blur-xl ${
          centered ? "mx-auto max-w-md text-left" : ""
        }`}
        style={{
          backgroundColor: hexToRgba(bgColor, opacity),
          border: `1px solid rgba(255,255,255,${borderOpacity})`,
          filter: contrast !== 100 ? `contrast(${contrast}%)` : undefined,
        }}
      >
        {bannerVisible && (
          <div className="aspect-[16/5] max-h-28 w-full overflow-hidden border-b border-white/[0.07] bg-white/[0.03]">
            <img src={info.bannerUrl} alt="" className="h-full w-full object-cover" />
          </div>
        )}

        <div className="flex items-center gap-4 py-4 pl-4 pr-6">
          {showIcon &&
            (info.iconUrl ? (
              <img
                src={info.iconUrl}
                alt={info.name}
                className="h-16 w-16 shrink-0 rounded-[10px] border border-white/10 object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[10px] border border-white/10 bg-white/[0.05]">
                <SocialPlatformIcon platform="discord" colored className="h-7 w-7" />
              </div>
            ))}

          <div className="min-w-0 flex-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-3">
            <div className="min-w-0 flex-1 basis-40">
              {showName && (
                <a
                  href={info.inviteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block truncate text-sm font-medium leading-5 hover:underline focus-visible:underline focus-visible:outline-none"
                  style={{ color: textColor }}
                >
                  {info.name}
                </a>
              )}
              {hasStats && (
                <div
                  className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs leading-4 ${
                    showName ? "mt-1" : ""
                  }`}
                  style={{ color: textColor }}
                >
                  {showOnlineStat && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400"
                        aria-hidden="true"
                      />
                      <span className="font-medium tabular-nums">
                        {info.onlineCount.toLocaleString()}
                      </span>
                      <span className="opacity-55">online</span>
                    </span>
                  )}
                  {showOnlineStat && showMembersStat && (
                    <span className="opacity-30" aria-hidden="true">
                      ·
                    </span>
                  )}
                  {showMembersStat && (
                    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                      <span className="font-medium tabular-nums">
                        {info.memberCount.toLocaleString()}
                      </span>
                      <span className="opacity-55">members</span>
                    </span>
                  )}
                </div>
              )}
              {showDescription && info.description && (
                <p
                  className="mt-2 line-clamp-2 text-[13px] leading-5 opacity-65"
                  style={{ color: textColor }}
                >
                  {info.description}
                </p>
              )}
            </div>

            <a
              href={info.inviteUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isIconAction ? label : undefined}
              title={isIconAction ? label : undefined}
              className={`ml-auto inline-flex h-9 shrink-0 items-center justify-center rounded-[10px] text-xs font-medium transition-[opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-90 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50 ${
                isIconAction ? "w-9 p-0" : "px-4"
              }`}
              style={actionStyle}
            >
              {isIconAction ? (
                <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <span className="whitespace-nowrap">{label}</span>
              )}
            </a>
          </div>
        </div>
      </div>
    );
  }

  // Compact layout: avatar on left, name + counts + Join button stacked underneath
  return (
    <div
      data-dl-depth-surface
      className={`group relative overflow-hidden w-full rounded-[26px] backdrop-blur-xl p-3 flex items-center gap-3.5 transition-all duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_-16px_rgba(0,0,0,0.85)] ${
        centered ? "max-w-md mx-auto text-left" : ""
      }`}
      style={{
        backgroundColor: hexToRgba(bgColor, opacity),
        border: `1.5px solid rgba(255,255,255,${borderOpacity})`,
        filter: contrast !== 100 ? `contrast(${contrast}%)` : undefined,
      }}
    >
      {showIcon &&
        (info.iconUrl ? (
          <img
            src={info.iconUrl}
            alt={info.name}
            className="w-14 h-14 rounded-[18px] object-cover border border-white/15 shadow-md shrink-0"
          />
        ) : (
          <div className="w-14 h-14 rounded-[18px] bg-white/[0.06] border border-white/[0.12] flex items-center justify-center shrink-0">
            <SocialPlatformIcon platform="discord" colored className="w-6 h-6" />
          </div>
        ))}

      <div className="min-w-0 flex-1 space-y-1">
        {showName && (
          <a
            href={info.inviteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[13.5px] font-semibold truncate block hover:underline leading-tight"
            style={{ color: textColor }}
          >
            {info.name}
          </a>
        )}

        {hasStats && (
          <div
            className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px]"
            style={{ color: textColor }}
          >
            {showOnlineStat && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="relative flex w-1.5 h-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full w-1.5 h-1.5 bg-emerald-400" />
                </span>
                <strong>{info.onlineCount.toLocaleString()}</strong>
                <span className="opacity-70">online</span>
              </span>
            )}
            {showMembersStat && (
              <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-zinc-400" />
                <strong>{info.memberCount.toLocaleString()}</strong>
                <span className="opacity-70">members</span>
              </span>
            )}
          </div>
        )}

        <div className="flex min-h-7 w-full items-center">
          <span
            aria-hidden="true"
            style={{ flex: `${clampedPos} 1 0px` }}
          />
          <a
            href={info.inviteUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={isIconAction ? label : undefined}
            title={isIconAction ? label : undefined}
            className={`inline-flex shrink-0 items-center justify-center rounded-lg text-[11px] font-semibold transition hover:opacity-85 shadow-sm ${
              isIconAction ? "h-7 w-7" : "px-3 py-1"
            }`}
            style={actionStyle}
          >
            {isIconAction ? (
              <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <span className="whitespace-nowrap">{label}</span>
            )}
          </a>
          {showDescription && info.description ? (
            <p
              className="ml-2 min-w-0 line-clamp-2 text-[11px] leading-4 opacity-75"
              style={{ color: textColor }}
            >
              {info.description}
            </p>
          ) : null}
          <span
            aria-hidden="true"
            style={{ flex: `${100 - clampedPos} 1 0px` }}
          />
        </div>
      </div>
    </div>
  );
}
