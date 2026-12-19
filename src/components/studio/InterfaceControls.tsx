"use client";

import React from "react";

/** Quiet card group used across the /interface studio panels. */
export function InterfaceSection({
  title,
  hint,
  aside,
  children,
  className = "",
}: {
  title: string;
  hint?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`space-y-3.5 rounded-2xl border border-white/[0.07] bg-white/[0.015] p-4 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h4 className="text-[13px] font-medium leading-tight text-white">{title}</h4>
          {hint ? <p className="mt-1 text-xs leading-snug text-zinc-500">{hint}</p> : null}
        </div>
        {aside ? <div className="shrink-0 text-xs text-zinc-400 tabular-nums">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Label + control wrapper with a consistent 12px label rhythm. */
export function InterfaceField({
  label,
  hint,
  children,
  className = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`min-w-0 ${className}`}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <span className="block text-xs font-medium text-zinc-300">{label}</span>
        {hint ? <span className="shrink-0 text-[11px] text-zinc-500">{hint}</span> : null}
      </div>
      {children}
    </div>
  );
}

/** Nested surface inside a section for dependent options. */
export function InterfaceSubCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`space-y-3 rounded-xl border border-white/[0.06] bg-white/[0.025] p-3.5 ${className}`}>
      {children}
    </div>
  );
}

export const SEGMENT_TABS =
  "flex flex-wrap gap-1 rounded-xl border border-white/[0.07] bg-white/[0.03] p-1";
export const SEGMENT_TAB_BASE =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition cursor-pointer";
export const SEGMENT_TAB_ACTIVE = "border border-transparent bg-white text-black shadow-sm";
export const SEGMENT_TAB_IDLE =
  "border border-transparent text-zinc-400 hover:bg-white/[0.06] hover:text-white";

/** Compact 3D Card switch reused across every Interface tab. */
export function Card3DToggle({
  checked,
  onChange,
  className = "",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label="3D Card"
      title="3D Card (tilt on mouse move)"
      onClick={() => onChange(!checked)}
      className={`inline-flex h-[42px] shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-medium transition cursor-pointer ${
        checked
          ? "border-white/25 bg-white/10 text-white"
          : "border-white/[0.07] bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:text-white"
      } ${className}`}
    >
      <span
        aria-hidden="true"
        className={`relative h-4 w-7 rounded-full transition ${
          checked ? "bg-white" : "bg-white/15"
        }`}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full transition-all ${
            checked ? "left-3.5 bg-black" : "left-0.5 bg-zinc-300"
          }`}
        />
      </span>
      <span>3D Card</span>
    </button>
  );
}
