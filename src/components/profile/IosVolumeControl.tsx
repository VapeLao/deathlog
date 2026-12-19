"use client";

import React, { useRef, useState } from "react";
import { Volume1, Volume2, VolumeX } from "lucide-react";

interface Props {
  volume: number; // 0..1
  muted: boolean;
  onVolumeChange: (nextVol: number) => void;
  onToggleMute: () => void;
  accentColor: string;
  compact?: boolean;
  surfaceStyle?: React.CSSProperties;
  surfaceClass?: string;
}

// iOS Control Center / Dynamic Island style tactile frosted volume pill
export function IosVolumeControl({
  volume,
  muted,
  onVolumeChange,
  onToggleMute,
  accentColor,
  compact = false,
  surfaceStyle,
  surfaceClass = "",
}: Props) {
  const [expanded, setExpanded] = useState(false);
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement | null>(null);

  const effectiveVol = muted ? 0 : Math.max(0, Math.min(1, volume));
  const pct = Math.round(effectiveVol * 100);

  const updateFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    onVolumeChange(ratio);
  };

  const SpeakerIcon =
    effectiveVol === 0 ? VolumeX : effectiveVol < 0.5 ? Volume1 : Volume2;

  if (compact) {
    return (
      <div className="flex items-center gap-2 w-[112px] select-none">
        <button
          type="button"
          onClick={onToggleMute}
          className="text-zinc-300 hover:text-white transition cursor-pointer shrink-0"
          title={muted ? "Unmute" : "Mute"}
        >
          <SpeakerIcon className="w-4 h-4" />
        </button>
        <div
          ref={trackRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            updateFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging) updateFromClientX(e.clientX);
          }}
          onPointerUp={() => setDragging(false)}
          className="relative flex-1 h-2.5 rounded-full bg-white/15 overflow-hidden cursor-pointer touch-none"
        >
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${pct}%`,
              backgroundColor: accentColor === "#000000" ? "#ffffff" : accentColor,
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => {
        if (!dragging) setExpanded(false);
      }}
      className={`rounded-full h-10 flex items-center select-none transition-all duration-300 ${
        expanded || dragging ? "px-3 gap-2.5" : "w-10 justify-center px-0"
      } ${surfaceStyle ? surfaceClass : "dl-glass"}`}
      style={
        surfaceStyle
          ? {
              ...surfaceStyle,
              borderRadius: "9999px",
            }
          : {
              boxShadow:
                expanded || dragging
                  ? `0 12px 32px -10px rgba(0,0,0,0.85), 0 0 24px -10px ${accentColor}66`
                  : "0 8px 24px -10px rgba(0,0,0,0.7)",
            }
      }
    >
      <button
        type="button"
        onClick={onToggleMute}
        className="w-5 h-5 flex items-center justify-center hover:scale-110 active:scale-95 transition cursor-pointer shrink-0"
        title={muted ? "Unmute audio" : "Mute audio"}
      >
        <SpeakerIcon
          className="w-4 h-4"
          style={{ color: effectiveVol > 0 ? "var(--dl-c-text, #ffffff)" : "#71717a" }}
        />
      </button>

      {/* Expandable tactile iOS pill slider */}
      <div
        className={`flex items-center gap-2.5 overflow-hidden transition-all duration-300 ${
          expanded || dragging ? "w-32 opacity-100" : "w-0 opacity-0 pointer-events-none"
        }`}
      >
        <div
          ref={trackRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            setExpanded(true);
            updateFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (dragging) updateFromClientX(e.clientX);
          }}
          onPointerUp={() => {
            setDragging(false);
          }}
          className="relative flex-1 h-3 rounded-full bg-white/15 overflow-hidden cursor-pointer touch-none"
        >
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${pct}%`,
              background: `linear-gradient(90deg, rgba(255,255,255,0.88), ${
                accentColor === "#000000" ? "#ffffff" : accentColor
              })`,
            }}
          />
        </div>
        <span className="font-mono text-[10px] text-zinc-200 w-7 text-right shrink-0 tabular-nums">
          {pct}%
        </span>
      </div>
    </div>
  );
}
