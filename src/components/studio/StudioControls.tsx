"use client";

import React from "react";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";

export function StyleSection({
  title,
  hint,
  children,
  compact = false,
}: {
  title: string;
  hint?: string;
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <section className={compact ? "space-y-2" : "space-y-3"}>
      <div
        className={`flex items-baseline gap-2 border-b border-white/[0.06] ${
          compact ? "pb-1.5" : "pb-2"
        }`}
      >
        <h4
          className={`font-semibold text-white ${
            compact ? "text-[11px] tracking-tight" : "text-xs"
          }`}
        >
          {title}
        </h4>
        {hint ? (
          <span
            className={`text-zinc-500 truncate ${
              compact ? "text-[10px]" : "text-[11px]"
            }`}
          >
            {hint}
          </span>
        ) : null}
      </div>
      {children}
    </section>
  );
}

export function SegPick<T extends string>({
  options,
  value,
  onChange,
  cols = "grid-cols-3",
  compact = false,
}: {
  options: { id: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  cols?: string;
  compact?: boolean;
}) {
  return (
    <div className={`grid ${compact ? "gap-1" : "gap-1.5"} ${cols}`}>
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`${
            compact ? "px-2 py-1.5 rounded-lg text-[10.5px]" : "px-2.5 py-2 rounded-xl text-[11px]"
          } border font-medium transition cursor-pointer ${
            value === o.id
              ? "border-transparent bg-white text-black font-semibold shadow-sm"
              : "border-white/[0.07] bg-transparent text-zinc-300 hover:border-white/20 hover:bg-white/[0.04] hover:text-white"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function RingStyleTile({
  mode,
  colorA,
  colorB,
  shape,
  thickness,
  imageUrl,
}: {
  mode: "solid" | "pulse" | "spin-gradient" | "spin-aura" | "none";
  colorA: string;
  colorB: string;
  shape: "circle" | "rounded" | "square";
  thickness: number;
  imageUrl?: string;
}) {
  const radius = shape === "square" ? "rounded-md" : shape === "rounded" ? "rounded-xl" : "rounded-full";
  const sweep = `conic-gradient(from 0deg, ${colorA}, ${colorB}, transparent, ${colorA})`;
  const faceClass = `${radius} overflow-hidden bg-gradient-to-br from-zinc-300 to-zinc-600`;
  const faceContent = imageUrl ? (
    <img
      src={imageUrl}
      alt=""
      draggable={false}
      className="w-full h-full object-cover"
    />
  ) : null;
  const face = <div className={`w-9 h-9 ${faceClass}`}>{faceContent}</div>;
  return (
    <div className="relative w-12 h-12 flex items-center justify-center">
      {mode === "spin-gradient" ? (
        <div className={`relative ${radius} overflow-hidden`} style={{ padding: thickness }}>
          <div className="absolute -inset-[45%] animate-[spin_6s_linear_infinite]" style={{ background: sweep }} />
          <div className="relative z-10">{face}</div>
        </div>
      ) : mode === "spin-aura" ? (
        <>
          <div
            className={`absolute ${radius} animate-[spin_6s_linear_infinite] opacity-80 blur-[4px]`}
            style={{ inset: Math.max(-4, 2 - thickness), background: sweep }}
          />
          <div
            className={`absolute ${radius} animate-[spin_6s_linear_infinite]`}
            style={{ inset: 6 - thickness, background: sweep }}
          />
          <div className="relative z-10">{face}</div>
        </>
      ) : mode === "none" ? (
        face
      ) : (
        <div
          className={`w-9 h-9 ${faceClass} ${mode === "pulse" ? "animate-pulse" : ""}`}
          style={{ border: `${thickness}px solid ${colorA}` }}
        >
          {faceContent}
        </div>
      )}
    </div>
  );
}

export function BentoCardHeader({
  icon: Icon,
  title,
  subtitle,
  aside,
  compact = false,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle?: string;
  aside?: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className={`flex items-start min-w-0 ${compact ? "gap-2" : "gap-2.5"}`}>
        <Icon
          className={`text-zinc-300 shrink-0 mt-0.5 ${compact ? "w-3.5 h-3.5" : "w-4 h-4"}`}
        />
        <div className="min-w-0">
          <h3
            className={`font-semibold text-white tracking-tight leading-tight ${
              compact ? "text-[12px]" : "text-[13px]"
            }`}
          >
            {title}
          </h3>
          {subtitle ? (
            <p
              className={`text-zinc-500 leading-snug mt-0.5 ${
                compact ? "text-[10.5px]" : "text-[11px]"
              }`}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>
      {aside ? <div className="shrink-0">{aside}</div> : null}
    </div>
  );
}

export function ToggleRow({
  label,
  checked,
  onChange,
  disabled = false,
  compact = false,
  ariaLabel,
}: {
  label: string;
  checked: boolean;
  onChange: (val: boolean) => void;
  disabled?: boolean;
  compact?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => {
        if (!disabled) onChange(!checked);
      }}
      className={`inline-flex items-center select-none focus:outline-none ${
        compact ? "gap-2 text-[11.5px]" : "gap-2.5 text-[13px]"
      } text-[#EBEBF5] ${disabled ? "opacity-45 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span
        className={`inline-flex shrink-0 items-center rounded-full border transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          compact ? "h-4 w-7 p-[2px]" : "h-6 w-10 p-[2px]"
        } ${checked ? "bg-white border-white" : "bg-white/[0.08] border-white/[0.12]"}`}
      >
        <span
          className={`block rounded-full shadow-xs transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            compact ? "h-3 w-3" : "h-[18px] w-[18px]"
          } ${
            checked
              ? compact
                ? "translate-x-3 bg-black"
                : "translate-x-4 bg-black"
              : "translate-x-0 bg-zinc-200"
          }`}
        />
      </span>
      {label ? <span>{label}</span> : null}
    </button>
  );
}

export function SliderRow({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
  compact = false,
  headerAction,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display?: React.ReactNode;
  onChange: (val: number) => void;
  compact?: boolean;
  headerAction?: React.ReactNode;
}) {
  const showDisplay = display !== undefined && display !== null && display !== "";
  return (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <div
        className={`flex items-center justify-between gap-2 ${
          compact ? "text-[11px]" : "text-xs"
        }`}
      >
        <span className="text-[#AEAEB2] truncate pr-2">{label}</span>
        <span className="inline-flex shrink-0 items-center gap-1.5">
          {headerAction}
          {showDisplay && (
            <span
              className={`font-mono text-white bg-white/[0.08] rounded-full shrink-0 ${
                compact ? "text-[10px] px-1.5 py-0" : "text-[11px] px-2 py-0.5"
              }`}
            >
              {display}
            </span>
          )}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full ios-slider"
      />
    </div>
  );
}

export function ColorField({
  label,
  value,
  onChange,
  compact = false,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
  compact?: boolean;
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#FFFFFF";
  if (compact) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-xl border border-white/[0.07] bg-white/[0.02] px-3 py-2">
        <span className="block text-xs text-zinc-300 truncate">{label}</span>
        <StudioColorPicker
          value={safeHex}
          onChange={onChange}
          compact
          className="!w-6 !h-6 !rounded-md shrink-0"
          title={label}
        />
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.02] p-2.5 flex items-center gap-3 hover:border-white/20 transition">
      <StudioColorPicker value={safeHex} onChange={onChange} compact title={label} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <span className="block text-[11px] font-medium text-zinc-200 truncate">{label}</span>
        <span className="block font-mono text-[11px] text-zinc-400 uppercase tracking-wide">
          {safeHex}
        </span>
      </div>
    </div>
  );
}
