"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Check, Lock, X } from "lucide-react";

export interface PickerItem {
  id: string;
  label: string;
  /** Small icon node (already sized ~16-20px) */
  icon?: ReactNode;
  /** True for unavailable/locked entries (dimmed, not selectable) */
  locked?: boolean;
  /** Optional short secondary text, e.g. "Locked" */
  hint?: string;
}

export interface CanvasItemPickerProps {
  title: string;
  items: PickerItem[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onClose: () => void;
  /** "grid" (icon tiles, badges) or "list" (icon + label rows, links). Default "grid". */
  layout?: "grid" | "list";
}

const SELECTED_GLOW: CSSProperties = {
  boxShadow:
    "0 0 0 1px rgba(255, 255, 255, 0.22), 0 0 16px -4px rgba(255, 255, 255, 0.45)",
};

const TILE_BASE =
  "relative flex h-11 w-full items-center justify-center rounded-xl border transition-colors duration-150 focus-visible:outline-none focus-visible:border-white/60";

const ROW_BASE =
  "flex w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:border-white/60";

const UNSELECTED =
  "cursor-pointer border-white/[0.08] bg-white/[0.025] text-zinc-300 hover:border-white/[0.18] hover:bg-white/[0.06] hover:text-white";

const SELECTED = "cursor-pointer border-white/50 bg-white/[0.09] text-white";

const LOCKED =
  "cursor-not-allowed border-white/[0.06] bg-transparent text-zinc-500 opacity-45";

function RemoveButton({
  label,
  onRemove,
}: {
  label: string;
  onRemove: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`Remove ${label}`}
      title="Remove"
      onClick={(event) => {
        event.stopPropagation();
        onRemove();
      }}
      className="absolute -right-1 -top-1 z-10 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-[#18181b] text-zinc-300 opacity-0 transition-opacity duration-150 hover:text-white focus-visible:opacity-100 group-hover:opacity-100"
    >
      <X className="h-2.5 w-2.5" aria-hidden="true" />
    </button>
  );
}

export function CanvasItemPicker({
  title,
  items,
  selectedIds,
  onToggle,
  onClose,
  layout = "grid",
}: CanvasItemPickerProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const selectedSet = new Set(selectedIds);
  const selectableCount = items.filter((item) => !item.locked).length;
  const selectedCount = items.filter(
    (item) => !item.locked && selectedSet.has(item.id)
  ).length;

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      role="presentation"
      onPointerDown={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
      onClick={(event) => {
        event.stopPropagation();
      }}
      className="fixed inset-0 z-[140] flex items-center justify-center bg-black/55 p-4 backdrop-blur-[3px]"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onPointerDown={(event) => event.stopPropagation()}
        onClick={(event) => event.stopPropagation()}
        className="dl-glass-elevated relative w-full max-w-[360px] overflow-hidden rounded-2xl border border-white/[0.14] bg-[#0b0b0e]/95 p-4 text-left shadow-[0_28px_80px_-20px_rgba(0,0,0,0.92),0_0_0_1px_rgba(255,255,255,0.06)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-80"
        />

        <div className="mb-3 flex items-center gap-2 border-b border-white/[0.08] pb-2.5">
          <span className="truncate text-[13px] font-semibold tracking-[-0.01em] text-white">
            {title}
          </span>
          <span className="shrink-0 font-mono text-[11px] tabular-nums text-zinc-400">
            {selectedCount} / {selectableCount}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="ml-auto flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-zinc-400 transition-colors hover:border-white/[0.18] hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="dl-thin-scroll -mr-2 max-h-[340px] overflow-y-auto py-1 pr-2">
          {items.length === 0 ? (
            <p className="py-6 text-center text-xs text-zinc-500">
              Nothing to choose here yet
            </p>
          ) : layout === "grid" ? (
            <div className="grid grid-cols-4 gap-2">
              {items.map((item) => {
                const selected = !item.locked && selectedSet.has(item.id);
                return (
                  <div key={item.id} className="group relative">
                    <button
                      type="button"
                      aria-pressed={selected}
                      aria-label={
                        item.locked
                          ? `${item.label} (locked)`
                          : item.label
                      }
                      title={item.locked ? `${item.label} · Locked` : item.label}
                      disabled={item.locked}
                      onClick={() => {
                        if (item.locked) return;
                        onToggle(item.id);
                      }}
                      style={selected ? SELECTED_GLOW : undefined}
                      className={`${TILE_BASE} ${
                        item.locked ? LOCKED : selected ? SELECTED : UNSELECTED
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`inline-flex items-center justify-center ${
                          item.locked ? "grayscale" : ""
                        }`}
                      >
                        {item.icon ?? (
                          <span className="text-[11px] font-medium">
                            {item.label.slice(0, 1)}
                          </span>
                        )}
                      </span>
                      {item.locked ? (
                        <Lock
                          className="absolute bottom-1 right-1 h-2.5 w-2.5 text-zinc-500"
                          aria-hidden="true"
                        />
                      ) : selected ? (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1 right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-white text-black"
                        >
                          <Check className="h-2 w-2 stroke-[3]" />
                        </span>
                      ) : null}
                    </button>
                    {selected ? (
                      <RemoveButton
                        label={item.label}
                        onRemove={() => onToggle(item.id)}
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {items.map((item) => {
                const selected = !item.locked && selectedSet.has(item.id);
                return (
                  <div key={item.id} className="group relative">
                    <button
                      type="button"
                      aria-pressed={selected}
                      disabled={item.locked}
                      onClick={() => {
                        if (item.locked) return;
                        onToggle(item.id);
                      }}
                      title={item.locked ? `${item.label} · Locked` : item.label}
                      style={selected ? SELECTED_GLOW : undefined}
                      className={`${ROW_BASE} ${
                        item.locked ? LOCKED : selected ? SELECTED : UNSELECTED
                      }`}
                    >
                      {item.icon ? (
                        <span
                          aria-hidden="true"
                          className={`inline-flex h-5 w-5 shrink-0 items-center justify-center ${
                            item.locked ? "grayscale" : ""
                          }`}
                        >
                          {item.icon}
                        </span>
                      ) : null}
                      <span className="min-w-0 flex-1 truncate font-medium">
                        {item.label}
                      </span>
                      {item.locked ? (
                        <Lock
                          className="h-3 w-3 shrink-0 text-zinc-500"
                          aria-hidden="true"
                        />
                      ) : selected ? (
                        <span
                          aria-hidden="true"
                          className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-white text-black"
                        >
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      ) : null}
                      {item.hint ? (
                        <span className="shrink-0 text-[10px] text-zinc-500">
                          {item.hint}
                        </span>
                      ) : null}
                    </button>
                    {selected ? (
                      <RemoveButton
                        label={item.label}
                        onRemove={() => onToggle(item.id)}
                      />
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-2.5">
          <span className="text-[11px] text-zinc-500">
            Click to toggle visibility
          </span>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-white px-3 py-1 text-[11.5px] font-semibold text-black transition hover:bg-zinc-200"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
