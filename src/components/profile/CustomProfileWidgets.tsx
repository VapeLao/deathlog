"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { ArrowUpLeft, ArrowUpRight, BadgeCheck, Timer } from "lucide-react";
import type { ProfileConfig } from "@/lib/types";
import {
  findCountryByCode,
  findLocationByTimezone,
  getFlagUrl,
} from "@/lib/world-timezones";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { MinecraftSkin3D } from "@/components/profile/MinecraftSkin3D";
import {
  blendHexColors,
  colorWithAlpha,
  readableButtonTextColor,
  resolvePlatformCardButton,
} from "@/lib/platform-card-button";

type WidgetsConfig = NonNullable<ProfileConfig["widgets"]>;

/* -------------------------------------------------------------------------- */
/*  1. REALISTIC ANALOG + 100% CUSTOMIZABLE LIVE CLOCK WIDGET                 */
/* -------------------------------------------------------------------------- */

function getZonedClockParts(date: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
      hour12: false,
    }).formatToParts(date);
    const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
    return {
      hours: get("hour") % 24,
      minutes: get("minute"),
      seconds: get("second"),
    };
  } catch {
    return {
      hours: date.getUTCHours(),
      minutes: date.getUTCMinutes(),
      seconds: date.getUTCSeconds(),
    };
  }
}

function AnalogWatchFace({
  hours,
  minutes,
  seconds,
  size = 44,
  accentColor = "#FFFFFF",
}: {
  hours: number;
  minutes: number;
  seconds: number;
  size?: number;
  accentColor?: string;
}) {
  const secDeg = seconds * 6;
  const minDeg = minutes * 6 + seconds * 0.1;
  const hrDeg = (hours % 12) * 30 + minutes * 0.5;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0 drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="dlWatchDial" cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#1e1e24" />
          <stop offset="70%" stopColor="#0d0d11" />
          <stop offset="100%" stopColor="#070709" />
        </radialGradient>
        <linearGradient id="dlWatchBezel" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.32)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0.22)" />
        </linearGradient>
      </defs>

      {/* Outer metallic bezel */}
      <circle cx="32" cy="32" r="30.5" fill="url(#dlWatchDial)" stroke="url(#dlWatchBezel)" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="27.5" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="0.6" />

      {/* 12 hour markers */}
      {Array.from({ length: 12 }).map((_, i) => {
        const major = i % 3 === 0;
        const angle = i * 30;
        return (
          <line
            key={i}
            x1="32"
            y1={major ? "6.5" : "7.5"}
            x2="32"
            y2={major ? "11.5" : "10"}
            stroke={major ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.28)"}
            strokeWidth={major ? "1.6" : "0.9"}
            strokeLinecap="round"
            transform={`rotate(${angle} 32 32)`}
          />
        );
      })}

      {/* Hour hand */}
      <line
        x1="32"
        y1="34"
        x2="32"
        y2="17"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        transform={`rotate(${hrDeg} 32 32)`}
      />

      {/* Minute hand */}
      <line
        x1="32"
        y1="35"
        x2="32"
        y2="11.5"
        stroke="rgba(255,255,255,0.9)"
        strokeWidth="1.6"
        strokeLinecap="round"
        transform={`rotate(${minDeg} 32 32)`}
      />

      {/* Second hand */}
      <line
        x1="32"
        y1="38"
        x2="32"
        y2="9.5"
        stroke={accentColor === "#FFFFFF" ? "#FF453A" : accentColor}
        strokeWidth="0.9"
        strokeLinecap="round"
        transform={`rotate(${secDeg} 32 32)`}
      />

      {/* Center pin */}
      <circle cx="32" cy="32" r="2.2" fill="#FFFFFF" />
      <circle cx="32" cy="32" r="1" fill="#09090c" />
    </svg>
  );
}

export function LiveClockWidget({
  profile,
  accentColor = "#FFFFFF",
  centered = false,
}: {
  profile: ProfileConfig["profile"];
  accentColor?: string;
  centered?: boolean;
}) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const tz = profile.timezone || "UTC";
  const matched = findLocationByTimezone(tz);
  const countryObj = findCountryByCode(profile.clockCountry) ?? matched?.country;
  const countryCode = countryObj?.code;
  const countryName = countryObj?.name ?? (tz === "UTC" ? "UTC" : tz.split("/").pop()?.replace(/_/g, " ") ?? tz);
  const stateName = profile.clockState?.trim() || matched?.region.state || "";
  const flagUrl = getFlagUrl(countryCode);

  const showCountry = profile.clockShowCountry ?? true;
  const showFlag = profile.clockShowFlag ?? true;
  const showState = profile.clockShowState ?? false;
  const showTime = profile.clockShowTime ?? true;
  const showSeconds = Boolean(profile.clockShowSeconds);
  const showDate = Boolean(profile.clockShowDate);
  const analogMode = profile.clockAnalogMode ?? "left";

  const { hours, minutes, seconds } = getZonedClockParts(now, tz);

  const timeStr = (() => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        hour: "2-digit",
        minute: "2-digit",
        ...(showSeconds ? { second: "2-digit" } : {}),
        hour12: profile.clockFormat === "12h",
      }).format(now);
    } catch {
      return now.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
        ...(showSeconds ? { second: "2-digit" } : {}),
        hour12: profile.clockFormat === "12h",
      });
    }
  })();

  const dateStr = (() => {
    if (!showDate) return "";
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: tz,
        weekday: "short",
        month: "short",
        day: "numeric",
      }).format(now);
    } catch {
      return "";
    }
  })();

  const hasLocationRow = (showFlag && Boolean(flagUrl)) || showCountry || (showState && Boolean(stateName));
  const hasDigitalBlock = showTime || showDate;

  const locationEl = hasLocationRow ? (
    <div className="flex items-center gap-2 min-w-0">
      {showFlag && flagUrl && (
        <img
          src={flagUrl}
          alt={countryName}
          draggable={false}
          className="w-5 h-3.5 rounded-[3px] object-cover border border-white/15 shrink-0"
        />
      )}
      <div className="min-w-0">
        {showCountry && (
          <div className="text-xs font-medium text-white truncate leading-tight">
            {countryName}
          </div>
        )}
        {showState && stateName && (
          <div
            className={`truncate leading-tight ${
              showCountry ? "text-[11px] text-zinc-400 mt-0.5" : "text-xs font-medium text-white"
            }`}
          >
            {stateName}
          </div>
        )}
      </div>
    </div>
  ) : null;

  const digitalEl = hasDigitalBlock ? (
    <div className={hasLocationRow ? "text-right shrink-0" : "text-center"}>
      {showTime && (
        <div className="font-mono text-base sm:text-lg font-semibold text-white tracking-tight tabular-nums leading-none">
          {timeStr}
        </div>
      )}
      {showDate && dateStr && (
        <div className="text-[11px] text-zinc-400 mt-1 tabular-nums leading-none">{dateStr}</div>
      )}
    </div>
  ) : null;

  // Analog-only mode
  if (analogMode === "only") {
    return (
      <div
        className={`dl-widget-surface w-full rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-3.5 flex items-center justify-center gap-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
          centered ? "max-w-md mx-auto" : ""
        }`}
      >
        <AnalogWatchFace
          hours={hours}
          minutes={minutes}
          seconds={seconds}
          size={54}
          accentColor={accentColor}
        />
        {locationEl}
      </div>
    );
  }

  return (
    <div
      className={`dl-widget-surface w-full rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-3 flex items-center justify-between gap-3.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
        centered ? "max-w-md mx-auto" : ""
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {analogMode === "left" && (
          <AnalogWatchFace
            hours={hours}
            minutes={minutes}
            seconds={seconds}
            size={42}
            accentColor={accentColor}
          />
        )}
        {locationEl ?? (analogMode === "none" ? digitalEl : null)}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {(locationEl || analogMode !== "none") && digitalEl}
        {analogMode === "right" && (
          <AnalogWatchFace
            hours={hours}
            minutes={minutes}
            seconds={seconds}
            size={42}
            accentColor={accentColor}
          />
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  2. QUOTE WIDGET                                                           */
/* -------------------------------------------------------------------------- */

export const QUOTE_ICON_MIN_SIZE = 20;
export const QUOTE_ICON_MAX_SIZE = 64;
export const QUOTE_ICON_MIN_OFFSET = -24;
export const QUOTE_ICON_MAX_OFFSET = 24;

export function quoteIconSizeFor(
  style: WidgetsConfig["quote"]["style"],
  iconSize?: number
): number {
  const fallback = style === "pill" ? 20 : 36;
  const raw = typeof iconSize === "number" && Number.isFinite(iconSize) ? iconSize : fallback;
  return Math.max(QUOTE_ICON_MIN_SIZE, Math.min(QUOTE_ICON_MAX_SIZE, Math.round(raw)));
}

export function quoteIconOffsetFor(iconOffsetY?: number): number {
  const raw =
    typeof iconOffsetY === "number" && Number.isFinite(iconOffsetY) ? iconOffsetY : 0;
  return Math.max(QUOTE_ICON_MIN_OFFSET, Math.min(QUOTE_ICON_MAX_OFFSET, Math.round(raw)));
}

export function formatQuoteIconOffset(offset: number): string {
  if (offset === 0) return "0px";
  return `${offset > 0 ? "+" : ""}${offset}px`;
}

function NotesAppIcon({
  className = "",
  style,
}: {
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <svg viewBox="0 0 24 24" className={className} style={style} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5.2" fill="#FFFDF6" />
      <path
        d="M2 7.2A5.2 5.2 0 0 1 7.2 2h9.6A5.2 5.2 0 0 1 22 7.2v1.3H2V7.2Z"
        fill="#FFC83D"
      />
      <rect x="2" y="8.2" width="20" height="0.9" fill="#E8A917" opacity="0.55" />
      <path
        d="M6.2 12.4h11.6M6.2 15.4h11.6M6.2 18.4h7.4"
        stroke="#CFC8B8"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function QuoteNoteWidget({
  config,
  centered = false,
}: {
  config: WidgetsConfig["quote"];
  centered?: boolean;
}) {
  if (!config?.enabled || !config.text.trim()) return null;

  const showLabel = config.showLabel !== false && Boolean(config.label.trim());
  const showAuthor = config.showAuthor !== false && Boolean(config.author.trim());
  const style = config.style ?? "glass";
  const iconSize = quoteIconSizeFor(style, config.iconSize);
  const iconOffsetY = quoteIconOffsetFor(config.iconOffsetY);
  const iconStyle: CSSProperties = {
    width: iconSize,
    height: iconSize,
    transform: `translateY(${iconOffsetY}px)`,
  };

  if (style === "pill") {
    return (
      <div
        className={`inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-1.5 text-xs text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
          centered ? "mx-auto" : ""
        }`}
      >
        <NotesAppIcon className="shrink-0" style={iconStyle} />
        {showLabel && (
          <span className="text-[11px] text-zinc-400">{config.label}</span>
        )}
        <span className="text-white font-medium truncate max-w-[260px]">{config.text}</span>
        {showAuthor && (
          <span className="text-[11px] text-zinc-500 shrink-0">— {config.author}</span>
        )}
      </div>
    );
  }

  if (style === "minimal") {
    return (
      <div
        className={`w-full border-l-2 border-white/30 pl-3.5 py-1 text-left ${
          centered ? "max-w-md mx-auto" : ""
        }`}
      >
        {showLabel && (
          <div className="text-[11px] text-zinc-500">{config.label}</div>
        )}
        <p className="text-xs text-zinc-200 leading-relaxed mt-0.5">{config.text}</p>
        {showAuthor && (
          <div className="text-[11px] text-zinc-500 mt-0.5">— {config.author}</div>
        )}
      </div>
    );
  }

  return (
    <div
      data-dl-depth-surface
      className={`relative w-full rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-3 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_12px_32px_-16px_rgba(0,0,0,0.85)] ${
        centered ? "max-w-md mx-auto" : ""
      }`}
    >
      <div className="flex items-center gap-3">
        <NotesAppIcon className="shrink-0" style={iconStyle} />
        <div className="min-w-0 flex-1">
          {showLabel && (
            <div className="text-[11px] text-zinc-400">{config.label}</div>
          )}
          <p className="text-[12.5px] text-white leading-relaxed mt-0.5 break-words">
            {config.text}
          </p>
          {showAuthor && (
            <div className="text-[11px] text-zinc-400 mt-1">— {config.author}</div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  3. 100X UPGRADED COUNTDOWN WIDGET                                         */
/* -------------------------------------------------------------------------- */

function computeCountdownParts(targetDate: string, nowMs: number) {
  const targetMs = Date.parse(targetDate);
  if (!Number.isFinite(targetMs)) return null;
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return { done: true, days: 0, hours: 0, minutes: 0, seconds: 0, targetMs };
  }
  const totalSec = Math.floor(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { done: false, days, hours, minutes, seconds, targetMs };
}

export function CountdownWidget({
  config,
  centered = false,
}: {
  config: WidgetsConfig["countdown"];
  centered?: boolean;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!config?.enabled || !config.targetDate.trim()) return;
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, [config?.enabled, config?.targetDate]);

  if (!config?.enabled || !config.targetDate.trim()) return null;
  const parts = computeCountdownParts(config.targetDate, nowMs);
  if (!parts) return null;

  const pad = (n: number) => String(n).padStart(2, "0");
  const targetLabel = (() => {
    try {
      return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(parts.targetMs));
    } catch {
      return "";
    }
  })();

  const showTitle = config.showTitle !== false;
  const showTargetDate = config.showTargetDate !== false;

  if (config.style === "compact") {
    return (
      <div
        className={`w-full rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-2.5 flex items-center justify-between gap-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] ${
          centered ? "max-w-md mx-auto" : ""
        }`}
      >
        {showTitle && (
          <div className="inline-flex items-center gap-2 min-w-0">
            <Timer className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="text-xs font-medium text-white truncate">
              {config.title.trim() || "Countdown"}
            </span>
          </div>
        )}
        {parts.done ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-black shrink-0 ml-auto">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            {config.completedText.trim() || "LIVE NOW"}
          </span>
        ) : (
          <span className="font-mono text-xs font-semibold text-white tabular-nums tracking-tight shrink-0 ml-auto">
            {parts.days > 0 ? `${parts.days}d ` : ""}
            {pad(parts.hours)}:{pad(parts.minutes)}:{pad(parts.seconds)}
          </span>
        )}
      </div>
    );
  }

  const headerVisible = showTitle || parts.done || (showTargetDate && Boolean(targetLabel));

  return (
    <div
      className={`dl-widget-surface relative overflow-hidden w-full rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-3.5 text-left space-y-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.09),0_14px_36px_-18px_rgba(0,0,0,0.88)] ${
        centered ? "max-w-md mx-auto" : ""
      }`}
    >
      {headerVisible && (
        <div className="flex items-center justify-between gap-2">
          {showTitle && (
            <div className="inline-flex items-center gap-2 min-w-0">
              <Timer className="w-4 h-4 text-zinc-300 shrink-0" />
              <span className="text-xs font-semibold text-white truncate">
                {config.title.trim() || "Countdown"}
              </span>
            </div>
          )}
          {parts.done ? (
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white text-black shrink-0 ml-auto">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {config.completedText.trim() || "LIVE NOW"}
            </span>
          ) : (
            showTargetDate &&
            targetLabel && (
              <span className="font-mono text-[10.5px] text-zinc-500 tabular-nums shrink-0 ml-auto">
                {targetLabel}
              </span>
            )
          )}
        </div>
      )}

      {!parts.done && (
        <div className="grid grid-cols-4 gap-2">
          {[
            { v: String(parts.days).padStart(2, "0"), l: "Days" },
            { v: pad(parts.hours), l: "Hours" },
            { v: pad(parts.minutes), l: "Min" },
            { v: pad(parts.seconds), l: "Sec" },
          ].map((cell) => (
            <div
              key={cell.l}
              className="relative rounded-xl border border-white/[0.08] bg-gradient-to-b from-white/[0.06] to-white/[0.02] py-2.5 px-1 text-center shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
            >
              <div className="font-mono text-base sm:text-lg font-semibold text-white leading-none tabular-nums">
                {cell.v}
              </div>
              <div className="text-[10px] text-zinc-500 mt-1.5 leading-none">{cell.l}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function VisualizerWidget({
  title,
  color = "#FFFFFF",
  barsStyle = "bars",
}: {
  title: string;
  color?: string;
  barsStyle?: "bars" | "wave" | "pulse";
}) {
  const bars = [45, 92, 58, 100, 38, 84, 52, 76];
  return (
    <div className="w-full rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-3 flex items-center justify-between gap-3">
      <span className="text-xs font-medium text-white truncate">{title || "Now Vibing"}</span>
      {barsStyle === "wave" ? (
        <svg viewBox="0 0 64 24" className="h-6 w-16 shrink-0 overflow-visible" aria-hidden="true">
          <path
            d="M1 12 Q 9 2 17 12 T 33 12 T 49 12 T 63 12"
            fill="none"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            className="animate-pulse"
          />
          <path
            d="M1 17 Q 9 9 17 17 T 33 17 T 49 17 T 63 17"
            fill="none"
            stroke={color}
            strokeWidth="1.1"
            strokeLinecap="round"
            opacity="0.35"
          />
        </svg>
      ) : barsStyle === "pulse" ? (
        <div className="flex items-center gap-1.5 h-5 shrink-0" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="block h-1.5 w-1.5 rounded-full animate-pulse"
              style={{
                backgroundColor: color,
                animationDelay: `${i * 120}ms`,
                opacity: 0.45 + i * 0.12,
              }}
            />
          ))}
        </div>
      ) : (
        <div className="flex items-end gap-1 h-5 shrink-0" aria-hidden="true">
          {bars.map((h, i) => (
            <span
              key={i}
              className="w-1 rounded-full animate-pulse"
              style={{
                height: `${h}%`,
                backgroundColor: color,
                animationDelay: `${i * 90}ms`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function MilestoneWidget({
  label,
  platform,
  current,
  goal,
  color = "#FFFFFF",
  cardStyle = "default",
  showLabel = true,
  showCounts = true,
  showProgress = true,
}: {
  label: string;
  platform?: "views" | "youtube" | "tiktok" | "instagram" | "twitch" | "github" | "x" | "discord";
  current: number;
  goal: number;
  color?: string;
  cardStyle?: "default" | "minimal" | "anchor";
  showLabel?: boolean;
  showCounts?: boolean;
  showProgress?: boolean;
}) {
  const safeGoal = Math.max(1, goal);
  const pct = Math.min(100, Math.round((current / safeGoal) * 100));
  const isSocial = Boolean(platform && platform !== "views");
  const labelEl = showLabel ? (
    <span className="text-zinc-200 font-medium truncate flex items-center gap-1.5 text-xs">
      {isSocial && platform && (
        <SocialPlatformIcon platform={platform} className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
      )}
      <span className="truncate">{label || "Goal Tracker"}</span>
    </span>
  ) : null;
  const countText = `${current.toLocaleString()} / ${safeGoal.toLocaleString()} (${pct}%)`;
  const countsEl = showCounts ? (
    <span className="font-mono text-[11px] text-zinc-400 shrink-0 tabular-nums">{countText}</span>
  ) : null;
  const progressEl = showProgress ? (
    <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${Math.max(3, pct)}%`, backgroundColor: color }}
      />
    </div>
  ) : null;

  if (cardStyle === "minimal") {
    return (
      <div className="w-full px-1 py-2 space-y-2">
        {(labelEl || countsEl) && (
          <div className="flex items-center justify-between gap-2">
            {labelEl}
            {countsEl}
          </div>
        )}
        {progressEl}
      </div>
    );
  }

  if (cardStyle === "anchor") {
    return (
      <div className="w-full rounded-xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-2.5 flex items-center gap-3">
        {labelEl}
        {showProgress && <div className="flex-1 min-w-6">{progressEl}</div>}
        {countsEl}
      </div>
    );
  }

  return (
    <div className="w-full rounded-2xl border border-white/[0.1] bg-black/55 backdrop-blur-xl px-4 py-3 space-y-2">
      {(labelEl || countsEl) && (
        <div className="flex items-center justify-between gap-2">
          {labelEl}
          {countsEl}
        </div>
      )}
      {progressEl}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  4. UNIFIED PLATFORM CARD WIDGET (YouTube, NameMC, GitHub, Twitch, etc.)   */
/* -------------------------------------------------------------------------- */

export type PlatformCardConfig = NonNullable<
  NonNullable<WidgetsConfig["platformCards"]>[keyof NonNullable<WidgetsConfig["platformCards"]>]
>;

const PLATFORM_BRAND_LABELS: Record<string, string> = {
  github: "GitHub",
  youtube: "YouTube",
  twitch: "Twitch",
  steam: "Steam",
  roblox: "Roblox",
  valorant: "Valorant",
  minecraft: "NameMC",
  lastfm: "Last.fm",
};

const AUTO_STATS_PLATFORMS = new Set(["youtube", "twitch", "github", "roblox"]);
type LivePlatformStats = {
  text: string;
  count?: number;
  countLabel?: string;
  secondaryCount?: number;
  secondaryLabel?: string;
  createdAt?: string;
  description?: string;
  verified?: boolean;
  followingCount?: number;
};
const statsCache = new Map<string, { data: LivePlatformStats; fetchedAt: number }>();
const statsRequests = new Map<string, Promise<LivePlatformStats | null>>();
const STATS_REFRESH_MS = 60 * 1000;

export async function loadPlatformStats(platform: string, handle: string): Promise<LivePlatformStats | null> {
  const key = `${platform}:${handle.toLowerCase()}`;
  const cached = statsCache.get(key);
  if (platform !== "youtube" && cached && Date.now() - cached.fetchedAt < STATS_REFRESH_MS) return cached.data;
  const pending = statsRequests.get(key);
  if (pending) return pending;
  const request = fetch(`/api/public/social-stats?platform=${encodeURIComponent(platform)}&handle=${encodeURIComponent(handle)}`, { cache: "no-store" })
    .then(async (response) => {
      if (!response.ok) return null;
      const data = await response.json();
      if (!data.ok) return null;
      const parts: string[] = [];
      if (typeof data.count === "number" && Number.isFinite(data.count) && data.count >= 0) {
        parts.push(`${data.count.toLocaleString()} ${data.countLabel || "followers"}`);
      }
      if (typeof data.secondaryCount === "number" && data.secondaryLabel) {
        parts.push(`${data.secondaryCount.toLocaleString()} ${data.secondaryLabel}`);
      }
      const result: LivePlatformStats = {
        text: parts.join(" · "),
        count:
          typeof data.count === "number" && Number.isFinite(data.count) && data.count >= 0
            ? data.count
            : undefined,
        countLabel: typeof data.countLabel === "string" ? data.countLabel : undefined,
        secondaryCount: typeof data.secondaryCount === "number" ? data.secondaryCount : undefined,
        secondaryLabel: typeof data.secondaryLabel === "string" ? data.secondaryLabel : undefined,
        createdAt: typeof data.createdAt === "string" ? data.createdAt : undefined,
        description: typeof data.description === "string" ? data.description : undefined,
        verified: data.verified === true,
        followingCount: typeof data.followingCount === "number" ? data.followingCount : undefined,
      };
      statsCache.set(key, { data: result, fetchedAt: Date.now() });
      return result;
    })
    .catch(() => null)
    .finally(() => statsRequests.delete(key));
  statsRequests.set(key, request);
  return request;
}

export function PlatformCardWidget({
  platformKey,
  card,
  previewMode = false,
}: {
  platformKey: string;
  card: PlatformCardConfig;
  previewMode?: boolean;
}) {
  const statsHandle = card.handle?.trim() || "";
  const [liveStats, setLiveStats] = useState<{ key: string; data: LivePlatformStats } | null>(null);
  const statsKey = `${platformKey}:${statsHandle.toLowerCase()}`;
  const showAvatar = card.showAvatar !== false;
  const showName = card.showName !== false;
  const showSubtitle = card.showSubtitle !== false;
  const showFollowers = card.showFollowers !== false;
  const showFriends = card.showFriends !== false;
  const showDescription = card.showDescription !== false;
  const showJoined = card.showJoined !== false;
  const showFollowing = card.showFollowing !== false;
  const showVerified = card.showVerified !== false;
  const actionDisplay = card.actionDisplay ?? "icon";
  const wantsCounts =
    card.showStats && card.autoSyncStats !== false && (showFollowers || showFriends);
  const wantsRobloxDetails = platformKey === "roblox" && card.showRobloxDetails !== false;
  const wantsYoutubeDetails =
    platformKey === "youtube" &&
    card.autoSyncStats !== false &&
    (showJoined || showDescription);
  useEffect(() => {
    if (
      !card.enabled ||
      (!wantsCounts && !wantsRobloxDetails && !wantsYoutubeDetails) ||
      !statsHandle ||
      !AUTO_STATS_PLATFORMS.has(platformKey)
    )
      return;
    let active = true;
    const refresh = () => {
      if (document.visibilityState === "hidden") return;
      void loadPlatformStats(platformKey, statsHandle).then((data) => {
        if (active && data !== null) setLiveStats({ key: statsKey, data });
      });
    };
    refresh();
    const timer = window.setInterval(refresh, STATS_REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [platformKey, statsHandle, statsKey, card.enabled, wantsCounts, wantsRobloxDetails, wantsYoutubeDetails]);

  const usesLiveStats = card.autoSyncStats !== false && AUTO_STATS_PLATFORMS.has(platformKey) && Boolean(statsHandle);
  const currentStats = liveStats?.key === statsKey ? liveStats.data : null;
  const statsText = usesLiveStats
    ? (() => {
        if (!currentStats) return "";
        const parts: string[] = [];
        if (showFollowers && typeof currentStats.count === "number") {
          parts.push(`${currentStats.count.toLocaleString()} ${currentStats.countLabel || "followers"}`);
        }
        if (showFriends && typeof currentStats.secondaryCount === "number" && currentStats.secondaryLabel) {
          parts.push(`${currentStats.secondaryCount.toLocaleString()} ${currentStats.secondaryLabel}`);
        }
        return parts.join(" · ");
      })()
    : (showFollowers || showFriends ? card.statsText : "");
  const isNameMC = platformKey === "minecraft";
  const iconKey = isNameMC ? "namemc" : platformKey;
  const cleanUser = card.handle?.trim().replace(/^@/, "") || "";
  const title = card.displayName?.trim() || cleanUser || PLATFORM_BRAND_LABELS[platformKey] || platformKey;
  const subtitleText = showSubtitle ? card.subtitle?.trim() || "" : "";
  const handleVisible = Boolean(card.showIdentity && cleanUser);
  const handleShownInHeader =
    handleVisible && (!showName || cleanUser.toLowerCase() !== title.toLowerCase());
  const robloxDetailsEnabled = platformKey === "roblox" && card.showRobloxDetails !== false;
  const detailsEnabled = platformKey === "roblox" ? robloxDetailsEnabled : true;
  const joinedDate = currentStats?.createdAt ? new Date(currentStats.createdAt) : null;
  const joinedText =
    detailsEnabled && showJoined && joinedDate && Number.isFinite(joinedDate.getTime())
      ? `Joined ${new Intl.DateTimeFormat("en", { month: "short", year: "numeric", timeZone: "UTC" }).format(joinedDate)}`
      : "";
  const followingText =
    robloxDetailsEnabled && showFollowing && typeof currentStats?.followingCount === "number"
      ? `${currentStats.followingCount.toLocaleString()} following`
      : "";
  const descriptionText =
    detailsEnabled && showDescription && currentStats?.description ? currentStats.description : "";
  const detailsEl =
    descriptionText || joinedText || followingText ? (
      <>
        {descriptionText && (
          <div className="mt-1 whitespace-pre-line break-words text-[11px] leading-4 text-zinc-300 line-clamp-3">
            {descriptionText}
          </div>
        )}
        {(joinedText || followingText) && (
          <div className="mt-1 truncate text-[11px] leading-4 text-zinc-400 tabular-nums">
            {[joinedText, followingText].filter(Boolean).join(" · ")}
          </div>
        )}
      </>
    ) : null;
  const verifiedBadge = robloxDetailsEnabled && showVerified && currentStats?.verified
    ? <BadgeCheck className="ml-1 inline-block h-3.5 w-3.5 align-[-2px] text-[#3b82f6]" aria-label="Roblox verified" />
    : null;
  const href =
    card.url?.trim() ||
    (isNameMC && cleanUser ? `https://namemc.com/profile/${encodeURIComponent(cleanUser)}` : "");
  const styleMode = card.cardStyle ?? "default";
  const iconStyle = card.avatarIconStyle ?? "face";
  const [failedAvatarSrc, setFailedAvatarSrc] = useState("");
  const minecraftView = iconStyle === "head" ? "head" : iconStyle === "body" ? "body" : "avatar";
  const minecraftAvatar = isNameMC && cleanUser && iconStyle !== "logo"
    ? `https://mc-heads.net/${minecraftView}/${encodeURIComponent(cleanUser)}/96`
    : "";
  const robloxAvatar = platformKey === "roblox" && cleanUser && iconStyle !== "logo"
    ? `/api/public/roblox-avatar?username=${encodeURIComponent(cleanUser)}&view=headshot`
    : "";
  const avatarSrc = minecraftAvatar || robloxAvatar;
  const avatarSide: "left" | "right" = card.avatarSide === "right" ? "right" : "left";
  const avatarSize = Math.max(20, Math.min(48, card.avatarSize ?? 32));
  const robloxAvatarActive =
    platformKey === "roblox" && Boolean(robloxAvatar) && failedAvatarSrc !== robloxAvatar;
  const showAvatarFrame = card.avatarFrame === true;

  const iconEl = (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center${
        robloxAvatarActive ? " overflow-hidden rounded-lg" : ""
      }${
        robloxAvatarActive && showAvatarFrame ? " bg-white/[0.04] ring-1 ring-inset ring-white/[0.08]" : ""
      }`}
      style={
        robloxAvatarActive
          ? { width: avatarSize, height: avatarSize }
          : undefined
      }
      data-avatar-side={platformKey === "roblox" ? avatarSide : undefined}
      data-avatar-size={platformKey === "roblox" ? avatarSize : undefined}
      data-avatar-frame={platformKey === "roblox" ? (showAvatarFrame ? "on" : "off") : undefined}
    >
      {robloxAvatarActive ? (
        <span className="block h-full w-full overflow-hidden">
          <img
            src={robloxAvatar}
            alt={title}
            draggable={false}
            onError={() => setFailedAvatarSrc(robloxAvatar)}
            className="h-full w-full object-contain"
            style={{ transform: "scale(1.35)", transformOrigin: "center bottom" }}
          />
        </span>
      ) : avatarSrc && failedAvatarSrc !== avatarSrc ? (
        <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-white/[0.04] ring-1 ring-inset ring-white/[0.08]">
          <img
            src={avatarSrc}
            alt={title}
            draggable={false}
            onError={() => setFailedAvatarSrc(avatarSrc)}
            className={`h-full w-full ${iconStyle === "body" ? "object-contain" : "object-cover"}`}
            style={platformKey === "roblox" ? { transform: "scale(1.8)", transformOrigin: "center 42%" } : undefined}
          />
        </span>
      ) : platformKey === "valorant" ? (
        <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#FF4655" aria-hidden="true">
          <path d="M23.792 2.152a.252.252 0 0 0-.098.083c-3.384 4.23-6.769 8.46-10.15 12.69-.107.093-.025.288.119.265 2.439.003 4.877 0 7.316.001a.66.66 0 0 0 .552-.25c.774-.967 1.55-1.934 2.324-2.903a.72.72 0 0 0 .144-.49c-.002-3.077 0-6.153-.003-9.23.016-.11-.1-.206-.204-.166zM.077 2.166c-.082.04-.08.144-.077.221v9.158c.002.18.06.357.175.497 2.573 3.214 5.144 6.43 7.717 9.644a.65.65 0 0 0 .513.246h7.326c.148.015.22-.182.104-.274-5.197-6.495-10.394-12.99-15.59-19.485a.18.18 0 0 0-.168-.007z" />
        </svg>
      ) : (
        <SocialPlatformIcon platform={iconKey} colored className="w-6 h-6" />
      )}
    </span>
  );

  const actionLabel = card.buttonLabel?.trim() || "View profile";
  const hasActionTarget = Boolean(href) || previewMode;
  // The text button obeys "Show action button"; the arrow icon is the action itself
  // and must stay visible even when the text button toggle is off.
  const showTextAction = actionDisplay === "button" && card.showButton;
  const showArrowAction = actionDisplay === "icon";
  const actionButton = resolvePlatformCardButton(card);
  // Judge text contrast against what is actually visible: the (possibly translucent)
  // button fill composited over the card background, not the raw opaque color.
  const actionButtonTextColor = readableButtonTextColor(
    blendHexColors(actionButton.color, card.bgColor || "#0A0A0D", actionButton.opacity)
  );
  const actionButtonStyle: CSSProperties = {
    backgroundColor: colorWithAlpha(actionButton.color, actionButton.opacity),
    color: actionButtonTextColor,
    ...(actionButton.blur > 0
      ? {
          backdropFilter: `blur(${actionButton.blur}px)`,
          WebkitBackdropFilter: `blur(${actionButton.blur}px)`,
        }
      : {}),
    ...(actionButton.border
      ? {
          border: `${actionButton.borderWidth}px solid ${colorWithAlpha(
            actionButton.borderColor,
            actionButton.borderOpacity
          )}`,
        }
      : {}),
  };
  const actionEl =
    hasActionTarget && (showTextAction || showArrowAction) ? (
      actionDisplay === "button" ? (
        <a
          href={previewMode || !href ? undefined : href}
          target={previewMode || !href ? undefined : "_blank"}
          rel={previewMode || !href ? undefined : "noopener noreferrer"}
          onClick={(e) => {
            if (previewMode || !href) e.preventDefault();
          }}
          title={actionLabel}
          aria-label={actionLabel}
          data-action-surface={actionButton.surface}
          className="inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[11px] font-semibold shadow-sm transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
          style={actionButtonStyle}
        >
          {actionLabel}
        </a>
      ) : (
        <a
          href={previewMode || !href ? undefined : href}
          target={previewMode || !href ? undefined : "_blank"}
          rel={previewMode || !href ? undefined : "noopener noreferrer"}
          onClick={(e) => {
            if (previewMode || !href) e.preventDefault();
          }}
          title={actionLabel}
          aria-label={actionLabel}
          data-action-surface="icon"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40"
        >
          {avatarSide === "right" ? (
            <ArrowUpLeft className="h-4 w-4" strokeWidth={1.5} />
          ) : (
            <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} />
          )}
        </a>
      )
    ) : null;
  const rowReverseCls = avatarSide === "right" ? "flex-row-reverse" : "";
  const textAlignCls = avatarSide === "right" ? "text-right" : "";
  // Keep extra breathing room on the action side so the button never hugs a
  // rounded widget container corner, even when the row is reversed.
  const rowPadCls = avatarSide === "right" ? "ps-6 pe-5" : "ps-5 pe-6";
  const minimalPadCls = avatarSide === "right" ? "ps-4 pe-3" : "ps-3 pe-4";

  // Minimal mode: NO outer mother container box — only the clean icon + floating metadata & button
  if (styleMode === "minimal") {
    return (
      <div className={`flex w-full items-center justify-between gap-3 ${minimalPadCls} py-2 ${rowReverseCls}`}>
        <div className={`flex min-w-0 items-center gap-3 ${rowReverseCls}`}>
          {showAvatar && iconEl}
          <div className={`min-w-0 ${textAlignCls}`}>
            {handleShownInHeader && (
              <div className="truncate font-mono text-[11px] leading-4 text-zinc-400">@{cleanUser}</div>
            )}
            {showName && (
              <div className="truncate text-[13px] font-medium leading-4 text-white">{title}{verifiedBadge}</div>
            )}
            {subtitleText && (
              <div className="truncate text-[11px] leading-4 text-zinc-400">{subtitleText}</div>
            )}
            {card.showStats && statsText && (
              <div className="mt-1 truncate font-mono text-[11px] leading-4 text-zinc-300 tabular-nums">
                {statsText}
              </div>
            )}
            {detailsEl}
          </div>
        </div>
        {actionEl}
      </div>
    );
  }

  // Anchor mode: compact slim horizontal bar
  if (styleMode === "anchor") {
    return (
      <div
        className={`flex w-full items-center justify-between gap-3 rounded-xl border border-white/[0.1] ${rowPadCls} py-3 backdrop-blur-xl ${rowReverseCls}`}
        style={{
          backgroundColor: card.bgColor || "#0A0A0D",
          opacity: card.opacity ?? 0.78,
        }}
      >
        <div className={`flex min-w-0 items-center gap-3 ${rowReverseCls}`}>
          {showAvatar && iconEl}
          <div className={`min-w-0 ${textAlignCls}`}>
            {(showName || handleShownInHeader) && (
              <div className={`flex min-w-0 items-center gap-2 ${avatarSide === "right" ? "justify-end" : ""}`}>
                {showName && (
                  <span className="truncate text-[13px] font-medium leading-4 text-white">{title}{verifiedBadge}</span>
                )}
                {handleShownInHeader && (
                  <span className="truncate font-mono text-[11px] leading-4 text-zinc-400">@{cleanUser}</span>
                )}
              </div>
            )}
            {subtitleText && (
              <div className="truncate text-[11px] leading-4 text-zinc-400">{subtitleText}</div>
            )}
            {card.showStats && statsText && (
              <div className="mt-1 truncate font-mono text-[11px] leading-4 text-zinc-300 tabular-nums">
                {statsText}
              </div>
            )}
            {detailsEl}
          </div>
        </div>
        {actionEl}
      </div>
    );
  }

  // Default mode: single crisp card with bare icon (no icon box, no platform label on right)
  return (
    <div
      className={`dl-widget-surface flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.1] ${rowPadCls} py-3 backdrop-blur-xl transition-colors hover:border-white/20 ${rowReverseCls}`}
      style={{
        backgroundColor: card.bgColor || "#0A0A0D",
        opacity: card.opacity ?? 0.78,
      }}
    >
      <div className={`flex min-w-0 items-center gap-3 ${rowReverseCls}`}>
        {showAvatar && iconEl}
        <div className={`min-w-0 ${textAlignCls}`}>
          {showName && (
            <div className="truncate text-[13px] font-medium leading-4 text-white">{title}{verifiedBadge}</div>
          )}
          {subtitleText && (
            <div className="mt-0.5 truncate text-[11px] leading-4 text-zinc-400">{subtitleText}</div>
          )}
          {handleShownInHeader && (
            <div className="mt-0.5 truncate font-mono text-[11px] leading-4 text-zinc-400">@{cleanUser}</div>
          )}
          {card.showStats && statsText && (
            <div className="mt-1 truncate font-mono text-[11px] leading-4 text-zinc-300 tabular-nums">
              {statsText}
            </div>
          )}
          {detailsEl}
        </div>
      </div>
      {actionEl}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  5. REAL INTERACTIVE 3D NAMEMC / MINECRAFT PLAYER CHARACTER                */
/* -------------------------------------------------------------------------- */

export function NameMCCharacter({
  username,
  yawDeg = -22,
  interactive = true,
  height = 190,
  className = "",
}: {
  username: string;
  yawDeg?: number;
  interactive?: boolean;
  height?: number;
  className?: string;
}) {
  const clean = username.trim().replace(/^@/, "");
  if (!clean) return null;

  return (
    <div className={`flex flex-col items-center justify-end ${className}`}>
      <MinecraftSkin3D
        username={clean}
        yawDeg={yawDeg}
        interactive={interactive}
        height={height}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  6. ROBLOX AVATAR CHARACTER                                                */
/* -------------------------------------------------------------------------- */

export function RobloxCharacter({
  username,
  height = 200,
  className = "",
}: {
  username: string;
  yawDeg?: number;
  interactive?: boolean;
  height?: number;
  className?: string;
}) {
  const clean = username.trim().replace(/^@/, "");
  if (!clean) return null;

  return (
    <div className={`flex flex-col items-center justify-end ${className}`}>
      <img
        src={`/api/public/roblox-avatar?username=${encodeURIComponent(clean)}`}
        alt={`${clean} Roblox avatar`}
        draggable={false}
        style={{ height }}
        className="w-auto object-contain select-none drop-shadow-[0_18px_28px_rgba(0,0,0,0.85)]"
      />
    </div>
  );
}
