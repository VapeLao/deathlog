"use client";

import type { CSSProperties, ReactNode } from "react";
import { Lock, X } from "lucide-react";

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
    "0 0 0 1px rgba(255, 255, 255, 0.18), 0 0 14px -4px rgba(255, 255, 255, 0.5)",
};

const TILE_BASE =
  "relative flex h-10 w-full items-center justify-center rounded-xl border transition-colors duration-150 focus-visible:outline-none focus-visible:border-white/60";

const ROW_BASE =
  "flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:border-white/60";

const UNSELECTED =
  "cursor-pointer border-white/[0.08] bg-white/[0.02] text-zinc-300 hover:border-white/[0.16] hover:bg-white/[0.06] hover:text-white";

const SELECTED = "cursor-pointer border-white/50 bg-white/[0.07] text-white";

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
      className="absolute -right-1 -top-1 z-10 flex h-4 w-4 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-[#1a1a1c] text-zinc-300 opacity-0 transition-opacity duration-150 hover:text-white focus-visible:opacity-100 group-hover:opacity-100"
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
  const selectedSet = new Set(selectedIds);
  const selectableCount = items.filter((item) => !item.locked).length;
  const selectedCount = items.filter(
    (item) => !item.locked && selectedSet.has(item.id)
  ).length;

  return (
    <div
      role="group"
      aria-label={title}
      className="dl-glass-elevated dl-custom-inspector relative overflow-hidden rounded-2xl p-2.5 text-left"
    >
      <div className="mb-2 flex items-center gap-2">
        <span className="truncate text-[11px] font-medium text-zinc-300">
          {title}
        </span>
        <span className="shrink-0 text-[10px] tabular-nums text-zinc-500">
          {selectedCount} / {selectableCount}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="dl-glass-btn ml-auto shrink-0 cursor-pointer rounded-lg p-1 text-zinc-400 hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      <div className="dl-thin-scroll -mr-2.5 max-h-[240px] overflow-y-auto py-1 pr-2.5">
        {items.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-zinc-500">
            Nothing to choose here
          </p>
        ) : layout === "grid" ? (
          <div className="grid grid-cols-4 gap-1.5">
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
          <div className="flex flex-col gap-1">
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
                    <span className="min-w-0 flex-1 truncate">
                      {item.label}
                    </span>
                    {item.locked ? (
                      <Lock
                        className="h-3 w-3 shrink-0 text-zinc-500"
                        aria-hidden="true"
                      />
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
    </div>
  );
}
