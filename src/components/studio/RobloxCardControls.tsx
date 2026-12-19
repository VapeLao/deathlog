"use client";

import React from "react";
import type { PlatformCardConfig } from "@/components/profile/CustomProfileWidgets";
import { StudioCheckbox } from "@/components/studio/StudioSelect";

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

export function RobloxCardControls({
  card,
  onChange,
  compact = false,
}: {
  card: PlatformCardConfig;
  onChange: (updates: Partial<PlatformCardConfig>) => void;
  compact?: boolean;
}) {
  const avatarSide = card.avatarSide === "right" ? "right" : "left";
  const avatarSize = clamp(card.avatarSize ?? 32, 20, 48);
  const sizePct = Math.round(((avatarSize - 20) / (48 - 20)) * 100);
  const labelCls = "text-[11px] leading-4 text-zinc-400";

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <span className={labelCls}>Avatar side</span>
        <div role="group" aria-label="Avatar side" className="grid grid-cols-2 gap-1">
          {(
            [
              { id: "left", label: "Left" },
              { id: "right", label: "Right" },
            ] as const
          ).map((side) => {
            const active = avatarSide === side.id;
            const surface = compact
              ? active
                ? "dl-glass-btn dl-glass-btn-on text-white"
                : "dl-glass-btn text-zinc-300 hover:text-white"
              : active
                ? "bg-white text-black"
                : "bg-white/[0.04] text-zinc-300 hover:bg-white/[0.08] hover:text-white";
            return (
              <button
                key={side.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ avatarSide: side.id })}
                className={`h-8 rounded-lg text-xs font-medium transition-colors cursor-pointer ${surface}`}
              >
                {side.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className={labelCls}>Avatar size</span>
          <span className="font-mono text-[11px] leading-4 text-zinc-200 tabular-nums">{avatarSize}px</span>
        </div>
        <div className="relative flex h-4 items-center">
          <div className="pointer-events-none absolute inset-x-0 h-1 overflow-hidden rounded-full bg-white/[0.12]">
            <div className="h-full rounded-full bg-white" style={{ width: `${sizePct}%` }} />
          </div>
          <input
            type="range"
            aria-label="Avatar size"
            min={20}
            max={48}
            step={2}
            value={avatarSize}
            onChange={(e) => onChange({ avatarSize: Number(e.target.value) })}
            className="relative z-10 h-4 w-full cursor-pointer appearance-none bg-transparent dl-scrubber"
            style={{ "--dl-scrubber-color": "#ffffff" } as React.CSSProperties}
          />
        </div>
      </div>

      <label className="flex items-center justify-between gap-3 cursor-pointer">
        <span className={labelCls}>Container</span>
        <StudioCheckbox
          checked={card.avatarFrame === true}
          onChange={(checked) => onChange({ avatarFrame: checked })}
        />
      </label>
    </div>
  );
}
