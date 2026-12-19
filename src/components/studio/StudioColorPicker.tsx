"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function normalizeHex(input: string): string {
  const clean = input.trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return (
      "#" +
      clean
        .split("")
        .map((c) => c + c)
        .join("")
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return "#" + clean.toUpperCase();
  }
  return "#FFFFFF";
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const norm = normalizeHex(hex).slice(1);
  const r = parseInt(norm.slice(0, 2), 16) / 255;
  const g = parseInt(norm.slice(2, 4), 16) / 255;
  const b = parseInt(norm.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;

  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }

  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s, v };
}

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

const QUICK_SWATCHES = [
  "#FFFFFF",
  "#D4D4D8",
  "#71717A",
  "#18181B",
  "#050508",
  "#60A5FA",
  "#A78BFA",
  "#34D399",
  "#FBBF24",
  "#FB7185",
];

export function StudioColorPicker({
  value,
  onChange,
  compact = false,
  fullWidth = false,
  className = "",
  title = "Pick color",
}: {
  value: string;
  onChange: (hex: string) => void;
  compact?: boolean;
  fullWidth?: boolean;
  className?: string;
  title?: string;
}) {
  const safeHex = normalizeHex(value || "#FFFFFF");
  const [open, setOpen] = useState(false);
  const [hsv, setHsv] = useState(() => hexToHsv(safeHex));
  const [hexDraft, setHexDraft] = useState(safeHex);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);
  const svRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean } | null>(null);

  useEffect(() => {
    const next = normalizeHex(value || "#FFFFFF");
    setHexDraft(next);
    setHsv(hexToHsv(next));
  }, [value]);

  const updatePos = () => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const popW = 240;
    const popH = 268;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popH && rect.top > spaceBelow;
    const left = clamp(rect.left, 12, window.innerWidth - popW - 12);
    setCoords({
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      left,
      openUp,
    });
  };

  useLayoutEffect(() => {
    if (!open) return;
    updatePos();
    const onMove = () => updatePos();
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const applyHsv = (nextH: number, nextS: number, nextV: number) => {
    setHsv({ h: nextH, s: nextS, v: nextV });
    const hex = hsvToHex(nextH, nextS, nextV);
    setHexDraft(hex);
    onChange(hex);
  };

  const handleSvPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = svRef.current?.getBoundingClientRect();
    if (!box) return;
    const s = clamp((e.clientX - box.left) / box.width, 0, 1);
    const v = clamp(1 - (e.clientY - box.top) / box.height, 0, 1);
    applyHsv(hsv.h, s, v);
  };

  // Whole trigger is filled with the selected color, so pick the ink and edge
  // that stay readable on light and dark swatches alike.
  const swatchIsLight = (() => {
    const raw = safeHex.slice(1);
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return 0.299 * r + 0.587 * g + 0.114 * b > 150;
  })();
  const swatchInk = swatchIsLight ? "#0A0A0C" : "#FFFFFF";
  const swatchEdge = swatchIsLight ? "rgba(0,0,0,0.16)" : "rgba(255,255,255,0.22)";

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        title={title}
        onClick={() => setOpen((o) => !o)}
        className={`rounded-xl border flex items-center transition cursor-pointer hover:brightness-105 ${
          compact
            ? "w-9 h-9 justify-center p-0 shrink-0"
            : fullWidth
              ? "w-full h-9 px-2.5 justify-between gap-2"
              : "h-9 px-2.5 gap-2 shrink-0"
        } ${open ? "ring-2 ring-white/70 ring-offset-2 ring-offset-[#0b0b0e]" : ""} ${className}`}
        style={{
          backgroundColor: safeHex,
          borderColor: swatchEdge,
          color: swatchInk,
          boxShadow: swatchIsLight
            ? "inset 0 1px 0 rgba(255,255,255,0.35)"
            : "inset 0 1px 0 rgba(255,255,255,0.18)",
        }}
      >
        {!compact && (
          <span className="font-mono text-[11px] font-medium tracking-wide uppercase truncate">
            {safeHex}
          </span>
        )}
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popRef}
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: 240,
              transform: coords.openUp ? "translateY(-100%)" : undefined,
              zIndex: 9999,
            }}
            className="dl-tooltip-obsidian rounded-2xl p-3 space-y-3 select-none"
          >
            {/* 2D Saturation / Value Canvas */}
            <div
              ref={svRef}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                handleSvPointer(e);
              }}
              onPointerMove={(e) => {
                if (e.buttons === 1) handleSvPointer(e);
              }}
              className="relative h-32 w-full rounded-xl overflow-hidden cursor-crosshair"
              style={{
                backgroundColor: `hsl(${hsv.h}, 100%, 50%)`,
                backgroundImage:
                  "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)",
                backgroundClip: "padding-box",
              }}
            >
              <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-white/15" />
              <span
                className="pointer-events-none absolute w-3.5 h-3.5 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.8)] -translate-x-1/2 -translate-y-1/2"
                style={{
                  left: `${hsv.s * 100}%`,
                  top: `${(1 - hsv.v) * 100}%`,
                  backgroundColor: safeHex,
                }}
              />
            </div>

            {/* Hue Slider */}
            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={359}
                value={Math.round(hsv.h)}
                onChange={(e) => applyHsv(Number(e.target.value), hsv.s, hsv.v)}
                className="w-full h-2.5 rounded-full appearance-none cursor-pointer"
                style={{
                  background:
                    "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
                }}
              />
            </div>

            {/* Quick Swatches */}
            <div className="grid grid-cols-10 gap-1">
              {QUICK_SWATCHES.map((sw) => (
                <button
                  key={sw}
                  type="button"
                  onClick={() => {
                    setHexDraft(sw);
                    setHsv(hexToHsv(sw));
                    onChange(sw);
                  }}
                  title={sw}
                  className={`h-4 w-full rounded-md border transition cursor-pointer ${
                    safeHex === sw
                      ? "border-white scale-110"
                      : "border-white/15 hover:border-white/40"
                  }`}
                  style={{ backgroundColor: sw }}
                />
              ))}
            </div>

            {/* Hex Input */}
            <div className="flex items-center gap-2">
              <span
                className="w-7 h-7 rounded-lg border border-white/20 shrink-0"
                style={{ backgroundColor: safeHex }}
              />
              <input
                type="text"
                value={hexDraft}
                onChange={(e) => {
                  const raw = e.target.value;
                  setHexDraft(raw);
                  if (/^#?[0-9a-fA-F]{6}$/.test(raw.trim())) {
                    const norm = normalizeHex(raw);
                    setHsv(hexToHsv(norm));
                    onChange(norm);
                  }
                }}
                onBlur={() => setHexDraft(safeHex)}
                className="dl-input font-mono text-xs !py-1.5 !px-2.5 uppercase"
                placeholder="#FFFFFF"
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
