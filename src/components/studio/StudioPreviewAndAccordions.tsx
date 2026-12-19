"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Eye, GripHorizontal, Maximize2, Minimize2, Monitor, Smartphone } from "lucide-react";
import type { ProfileConfig } from "@/lib/types";
import { ProfileExperience } from "@/components/profile/ProfileExperience";
import { BackgroundCanvas } from "@/components/profile/BackgroundCanvas";
import { ProfileShaderLayer } from "@/components/profile/ProfileShaderLayer";

export function CollapsibleConfigCard({
  title,
  summary,
  badge,
  defaultOpen = false,
  children,
}: {
  title: string;
  summary?: string;
  badge?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="ios-card overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-200 truncate">
              {title}
            </h3>
          </div>
        </div>

        <span
          className={`w-7 h-7 rounded-full border border-white/[0.1] bg-white/[0.04] flex items-center justify-center text-zinc-300 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180 bg-white/[0.1] text-white" : ""
          }`}
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5 pt-1 border-t border-white/[0.06] space-y-4">
          {children}
        </div>
      )}
    </div>
  );
}

type PreviewDevice = "desktop" | "mobile";
type DockSize = { w: number; h: number };
type DockPos = { x: number; y: number };
type ResizeDir = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

const DOCK_STORAGE_KEY = "dl_studio_preview_dock_v1";
// El preview siempre compone a 900px de ancho (escritorio). Mobile solo cambia el marco.
const DOCK_RENDER_W = 900;
const DOCK_RENDER_MIN_H = 640;
const DOCK_PAD_PX = 20; // p-2.5: padding izquierdo + derecho
const DOCK_PANEL_BORDER_PX = 2; // borde izquierdo + derecho del panel
const DOCK_CHROME_H = 66; // altura aprox. de barra superior + padding + bordes
const DOCK_MARGIN_PX = 12;
const DOCK_MIN_FRAME_W = 220;
const DOCK_MIN_FRAME_H = 180;
const DOCK_DEFAULT_SIZES: Record<PreviewDevice, DockSize> = {
  desktop: { w: 420, h: 400 },
  mobile: { w: 260, h: 440 },
};

const RESIZE_CURSORS: Record<ResizeDir, string> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
};

function isPreviewDevice(value: unknown): value is PreviewDevice {
  return value === "desktop" || value === "mobile";
}

function clampDockValue(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function getDockBounds() {
  const vw = typeof window === "undefined" ? 1280 : window.innerWidth;
  const vh = typeof window === "undefined" ? 800 : window.innerHeight;
  return {
    vw,
    vh,
    // El panel mide frameW + padding + borde; el -24 mantiene margen con el viewport.
    maxFrameW: Math.max(
      DOCK_MIN_FRAME_W,
      Math.min(960, vw - DOCK_MARGIN_PX * 2 - DOCK_PAD_PX - DOCK_PANEL_BORDER_PX),
    ),
    maxFrameH: Math.max(DOCK_MIN_FRAME_H, vh - DOCK_CHROME_H - DOCK_MARGIN_PX * 2),
  };
}

function clampDockPos(pos: DockPos, panelW: number, panelH: number): DockPos {
  const { vw, vh } = getDockBounds();
  const maxX = Math.max(DOCK_MARGIN_PX, vw - panelW - DOCK_MARGIN_PX);
  const maxY = Math.max(DOCK_MARGIN_PX, vh - panelH - DOCK_MARGIN_PX);
  return {
    x: Math.round(clampDockValue(pos.x, DOCK_MARGIN_PX, maxX)),
    y: Math.round(clampDockValue(pos.y, DOCK_MARGIN_PX, maxY)),
  };
}

function getDefaultDockPos(panelW: number, panelH: number, dirty: boolean): DockPos {
  const { vw, vh } = getDockBounds();
  const bottomOffset = dirty ? 80 : 20;
  return clampDockPos(
    {
      x: vw - panelW - 20,
      y: vh - panelH - bottomOffset,
    },
    panelW,
    panelH,
  );
}

function normalizeDockSize(raw: unknown, fallback: DockSize): DockSize {
  const value =
    raw && typeof raw === "object" ? (raw as { w?: unknown; h?: unknown }) : {};
  const rawW =
    typeof value.w === "number" && Number.isFinite(value.w) ? value.w : fallback.w;
  const rawH =
    typeof value.h === "number" && Number.isFinite(value.h) ? value.h : fallback.h;
  const { maxFrameW, maxFrameH } = getDockBounds();
  return {
    w: Math.round(clampDockValue(rawW, DOCK_MIN_FRAME_W, maxFrameW)),
    h: Math.round(clampDockValue(rawH, DOCK_MIN_FRAME_H, maxFrameH)),
  };
}

function normalizeDockPos(raw: unknown): DockPos | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as { x?: unknown; y?: unknown };
  if (
    typeof value.x !== "number" ||
    !Number.isFinite(value.x) ||
    typeof value.y !== "number" ||
    !Number.isFinite(value.y)
  ) {
    return null;
  }
  return { x: Math.round(value.x), y: Math.round(value.y) };
}

type DockPositions = Record<PreviewDevice, DockPos | null>;

const DOCK_DEFAULT_POSITIONS: DockPositions = {
  desktop: null,
  mobile: null,
};

function writeStoredDockState(
  device: PreviewDevice,
  sizes: Record<PreviewDevice, DockSize>,
  positions: DockPositions,
) {
  try {
    const active = sizes[device];
    window.localStorage.setItem(
      DOCK_STORAGE_KEY,
      JSON.stringify({
        device,
        width: active.w,
        height: active.h,
        sizes,
        positions,
      }),
    );
  } catch {
    // localStorage deshabilitado: el preview sigue funcionando sin persistir.
  }
}

function readStoredDockState(): {
  device: PreviewDevice;
  sizes: Record<PreviewDevice, DockSize>;
  positions: DockPositions;
} | null {
  try {
    const raw = window.localStorage.getItem(DOCK_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const data = parsed as {
      device?: unknown;
      width?: unknown;
      height?: unknown;
      sizes?: { desktop?: unknown; mobile?: unknown };
      positions?: { desktop?: unknown; mobile?: unknown };
      pos?: unknown;
    };
    const device = isPreviewDevice(data.device) ? data.device : "desktop";
    const sizes: Record<PreviewDevice, DockSize> = {
      desktop: normalizeDockSize(data.sizes?.desktop, DOCK_DEFAULT_SIZES.desktop),
      mobile: normalizeDockSize(data.sizes?.mobile, DOCK_DEFAULT_SIZES.mobile),
    };
    // Compatibilidad con el formato plano { width, height, device }.
    if (
      !data.sizes &&
      typeof data.width === "number" &&
      typeof data.height === "number"
    ) {
      sizes[device] = normalizeDockSize(
        { w: data.width, h: data.height },
        DOCK_DEFAULT_SIZES[device],
      );
    }
    const legacyPos = normalizeDockPos(data.pos);
    const positions: DockPositions = {
      desktop: normalizeDockPos(data.positions?.desktop) ?? (device === "desktop" ? legacyPos : null),
      mobile: normalizeDockPos(data.positions?.mobile) ?? (device === "mobile" ? legacyPos : null),
    };
    return { device, sizes, positions };
  } catch {
    return null;
  }
}

export function AutoLivePreviewDock({
  config,
  editTick,
  dirty,
  totalViews,
  profileSlug,
  previewApiBase,
  onOpenFullPreview,
}: {
  config: ProfileConfig;
  editTick: number;
  dirty: boolean;
  totalViews: number;
  profileSlug?: string;
  previewApiBase?: string;
  onOpenFullPreview: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [userMinimized, setUserMinimized] = useState(false);
  const [device, setDevice] = useState<PreviewDevice>("desktop");
  const [sizes, setSizes] =
    useState<Record<PreviewDevice, DockSize>>(DOCK_DEFAULT_SIZES);
  const [positions, setPositions] =
    useState<DockPositions>(DOCK_DEFAULT_POSITIONS);
  const [contentHeight, setContentHeight] = useState(DOCK_RENDER_MIN_H);
  const [hydrated, setHydrated] = useState(false);
  const [interaction, setInteraction] = useState<"idle" | "moving" | "resizing">("idle");
  const prevTickRef = useRef(editTick);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<
    | {
        mode: "move";
        pointerId: number;
        startClientX: number;
        startClientY: number;
        startLeft: number;
        startTop: number;
        panelW: number;
        panelH: number;
      }
    | {
        mode: "resize";
        dir: ResizeDir;
        pointerId: number;
        startClientX: number;
        startClientY: number;
        startLeft: number;
        startTop: number;
        startW: number;
        startH: number;
        chromeH: number;
      }
    | null
  >(null);

  // Restaura tamaño, posición por device y device activo. Sin window en el estado inicial (SSR).
  useEffect(() => {
    const stored = readStoredDockState();
    if (stored) {
      setDevice(stored.device);
      setSizes(stored.sizes);
      const clampIfPresent = (d: PreviewDevice) => {
        const p = stored.positions[d];
        if (!p) return null;
        const s = stored.sizes[d];
        return clampDockPos(
          p,
          s.w + DOCK_PAD_PX + DOCK_PANEL_BORDER_PX,
          s.h + DOCK_CHROME_H,
        );
      };
      setPositions({
        desktop: clampIfPresent("desktop"),
        mobile: clampIfPresent("mobile"),
      });
    }
    setHydrated(true);
  }, []);

  // Persiste { width, height, device, sizes, positions } con debounce para no escribir en cada move.
  useEffect(() => {
    if (!hydrated) return;
    const timeout = window.setTimeout(() => {
      writeStoredDockState(device, sizes, positions);
    }, 200);
    return () => window.clearTimeout(timeout);
  }, [device, hydrated, positions, sizes]);

  // Mantén el marco y su posición dentro del viewport si la ventana se redimensiona o cambia device.
  const sizesRef = useRef(sizes);
  sizesRef.current = sizes;

  useEffect(() => {
    if (interaction !== "idle") return;
    const clampToViewport = () => {
      const { maxFrameW, maxFrameH } = getDockBounds();
      const current = sizesRef.current[device];
      const clampedW = Math.round(
        clampDockValue(current.w, DOCK_MIN_FRAME_W, maxFrameW),
      );
      const clampedH = Math.round(
        clampDockValue(current.h, DOCK_MIN_FRAME_H, maxFrameH),
      );
      setSizes((prev) => {
        const cur = prev[device];
        if (cur.w === clampedW && cur.h === clampedH) return prev;
        return { ...prev, [device]: { w: clampedW, h: clampedH } };
      });
      setPositions((prev) => {
        const curPos = prev[device];
        if (!curPos) return prev;
        const panelW = clampedW + DOCK_PAD_PX + DOCK_PANEL_BORDER_PX;
        const panelH = clampedH + DOCK_CHROME_H;
        const next = clampDockPos(curPos, panelW, panelH);
        if (next.x === curPos.x && next.y === curPos.y) return prev;
        return { ...prev, [device]: next };
      });
    };
    clampToViewport();
    window.addEventListener("resize", clampToViewport);
    return () => window.removeEventListener("resize", clampToViewport);
  }, [device, interaction]);

  // Global window pointer listeners while moving or resizing (native Windows feel)
  useEffect(() => {
    if (interaction === "idle") return;

    const handlePointerMove = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      event.preventDefault();

      if (drag.mode === "move") {
        const dx = event.clientX - drag.startClientX;
        const dy = event.clientY - drag.startClientY;
        const nextPos = clampDockPos(
          { x: drag.startLeft + dx, y: drag.startTop + dy },
          drag.panelW,
          drag.panelH,
        );
        setPositions((prev) => {
          const cur = prev[device];
          if (cur && cur.x === nextPos.x && cur.y === nextPos.y) return prev;
          return { ...prev, [device]: nextPos };
        });
        return;
      }

      const { vw, vh, maxFrameW, maxFrameH } = getDockBounds();
      const dx = event.clientX - drag.startClientX;
      const dy = event.clientY - drag.startClientY;
      const extraW = DOCK_PAD_PX + DOCK_PANEL_BORDER_PX;

      let nextW = drag.startW;
      let nextH = drag.startH;
      let nextLeft = drag.startLeft;
      let nextTop = drag.startTop;

      if (drag.dir.includes("e")) {
        const maxRightW = vw - DOCK_MARGIN_PX - drag.startLeft - extraW;
        nextW = Math.round(
          clampDockValue(
            drag.startW + dx,
            DOCK_MIN_FRAME_W,
            Math.max(DOCK_MIN_FRAME_W, Math.min(maxFrameW, maxRightW)),
          ),
        );
      } else if (drag.dir.includes("w")) {
        const rightEdge = drag.startLeft + drag.startW + extraW;
        const maxLeftW = rightEdge - DOCK_MARGIN_PX - extraW;
        nextW = Math.round(
          clampDockValue(
            drag.startW - dx,
            DOCK_MIN_FRAME_W,
            Math.max(DOCK_MIN_FRAME_W, Math.min(maxFrameW, maxLeftW)),
          ),
        );
        nextLeft = Math.round(drag.startLeft + (drag.startW - nextW));
      }

      if (drag.dir.includes("s")) {
        const maxBottomH = vh - DOCK_MARGIN_PX - drag.startTop - drag.chromeH;
        nextH = Math.round(
          clampDockValue(
            drag.startH + dy,
            DOCK_MIN_FRAME_H,
            Math.max(DOCK_MIN_FRAME_H, Math.min(maxFrameH, maxBottomH)),
          ),
        );
      } else if (drag.dir.includes("n")) {
        const bottomEdge = drag.startTop + drag.startH + drag.chromeH;
        const maxTopH = bottomEdge - DOCK_MARGIN_PX - drag.chromeH;
        nextH = Math.round(
          clampDockValue(
            drag.startH - dy,
            DOCK_MIN_FRAME_H,
            Math.max(DOCK_MIN_FRAME_H, Math.min(maxFrameH, maxTopH)),
          ),
        );
        nextTop = Math.round(drag.startTop + (drag.startH - nextH));
      }

      setSizes((prev) => {
        const current = prev[device];
        if (current.w === nextW && current.h === nextH) return prev;
        return { ...prev, [device]: { w: nextW, h: nextH } };
      });
      setPositions((prev) => {
        const cur = prev[device];
        if (cur && cur.x === nextLeft && cur.y === nextTop) return prev;
        return { ...prev, [device]: { x: nextLeft, y: nextTop } };
      });
    };

    const handlePointerEnd = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      dragRef.current = null;
      setInteraction("idle");
    };

    const prevUserSelect = document.body.style.userSelect;
    const prevCursor = document.body.style.cursor;
    document.body.style.userSelect = "none";
    const activeDrag = dragRef.current;
    document.body.style.cursor =
      activeDrag?.mode === "resize" ? RESIZE_CURSORS[activeDrag.dir] : "grabbing";

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", handlePointerEnd);
    window.addEventListener("pointercancel", handlePointerEnd);

    return () => {
      document.body.style.userSelect = prevUserSelect;
      document.body.style.cursor = prevCursor;
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerEnd);
      window.removeEventListener("pointercancel", handlePointerEnd);
    };
  }, [device, interaction]);

  // Measure the natural height of the profile content + widgets so the preview fits
  // everything. The scaled stage itself fills the frame, so measure the main profile
  // block instead of the stage wrapper to avoid a resize feedback loop.
  useEffect(() => {
    if (!expanded) return;
    const el = contentRef.current;
    if (!el) return;
    const mainEl = el.querySelector<HTMLElement>("[data-dl-profile-content]");
    if (!mainEl || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      // Root has p-8 (32px top + bottom); natural height also respects the preview floor.
      const h = Math.max(DOCK_RENDER_MIN_H, Math.ceil(mainEl.offsetHeight + 64));
      setContentHeight((prev) => (prev === h ? prev : h));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(mainEl);
    return () => ro.disconnect();
  }, [expanded, device, config]);

  // Auto-open live preview whenever the user actively modifies a setting
  useEffect(() => {
    if (editTick > prevTickRef.current) {
      prevTickRef.current = editTick;
      if (!userMinimized) {
        setExpanded(true);
      }
    }
  }, [editTick, userMinimized]);

  // Reset user-minimized latch when changes are saved/discarded
  useEffect(() => {
    if (!dirty) {
      setUserMinimized(false);
    }
  }, [dirty]);

  const beginMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    const rect = panelRef.current?.getBoundingClientRect();
    const active = sizes[device];
    const panelW = rect?.width ?? active.w + DOCK_PAD_PX + DOCK_PANEL_BORDER_PX;
    const panelH = rect?.height ?? active.h + DOCK_CHROME_H;
    const currentPos = positions[device];
    const startPos =
      currentPos ??
      (rect
        ? { x: Math.round(rect.left), y: Math.round(rect.top) }
        : getDefaultDockPos(panelW, panelH, dirty));
    setPositions((prev) => ({ ...prev, [device]: startPos }));
    dragRef.current = {
      mode: "move",
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startLeft: startPos.x,
      startTop: startPos.y,
      panelW,
      panelH,
    };
    setInteraction("moving");
  };

  const beginResize = (
    dir: ResizeDir,
    event: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = panelRef.current?.getBoundingClientRect();
    const current = sizes[device];
    const panelW = rect?.width ?? current.w + DOCK_PAD_PX + DOCK_PANEL_BORDER_PX;
    const panelH = rect?.height ?? current.h + DOCK_CHROME_H;
    const chromeH = Math.max(40, Math.round(panelH - current.h));
    const currentPos = positions[device];
    const startPos =
      currentPos ??
      (rect
        ? { x: Math.round(rect.left), y: Math.round(rect.top) }
        : getDefaultDockPos(panelW, panelH, dirty));
    setPositions((prev) => ({ ...prev, [device]: startPos }));
    dragRef.current = {
      mode: "resize",
      dir,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startLeft: startPos.x,
      startTop: startPos.y,
      startW: current.w,
      startH: current.h,
      chromeH,
    };
    setInteraction("resizing");
  };

  if (!expanded) {
    return (
      <button
        type="button"
        onClick={() => {
          setUserMinimized(false);
          setExpanded(true);
        }}
        style={{ position: "fixed" }}
        className={`group ${dirty ? "bottom-20 sm:bottom-5" : "bottom-5"} right-5 z-40 dl-glass-elevated rounded-2xl overflow-hidden inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:border-white/30 transition duration-300 cursor-pointer`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition" />
        <Eye className="w-3.5 h-3.5 text-zinc-300" />
        <span>Preview</span>
      </button>
    );
  }

  const activeSize = sizes[device];
  const frameW = activeSize.w;
  const frameH = activeSize.h;
  const panelW = frameW + DOCK_PAD_PX + DOCK_PANEL_BORDER_PX;
  const isInteracting = interaction !== "idle";
  // Composición de escritorio siempre; mobile solo reduce el marco y reescala.
  const innerH = Math.max(DOCK_RENDER_MIN_H, contentHeight);
  const scale = Math.min(frameW / DOCK_RENDER_W, frameH / innerH);
  // Expand the scaled stage so it covers the frame edge to edge (never letterboxed):
  // fixed/absolute preview elements (e.g. the floating music player) anchor to the
  // frame's bottom/top corners just like the real viewport, while the profile stays centered.
  const stageW = Math.max(DOCK_RENDER_W, frameW / scale);
  const stageH = Math.max(innerH, frameH / scale);

  const activePos = positions[device];
  const outerStyle: React.CSSProperties = activePos
    ? {
        position: "fixed",
        left: `${activePos.x}px`,
        top: `${activePos.y}px`,
        width: `${panelW}px`,
      }
    : {
        position: "fixed",
        right: "20px",
        bottom: dirty ? "80px" : "20px",
        width: `${panelW}px`,
      };

  const stopHeaderDrag = (event: React.PointerEvent) => {
    event.stopPropagation();
  };

  return (
    <div
      ref={panelRef}
      style={outerStyle}
      className={`group z-40 max-w-[calc(100vw-24px)] ${
        isInteracting ? "transition-none" : "transition-[border-color,box-shadow] duration-200"
      }`}
    >
      {/* 8-way Windows-style edge & corner resize handles */}
      <div
        role="separator"
        aria-label="Resize preview top edge"
        onPointerDown={(e) => beginResize("n", e)}
        className="absolute -top-1.5 left-3 right-3 h-3 z-30 cursor-ns-resize touch-none"
      />
      <div
        role="separator"
        aria-label="Resize preview bottom edge"
        onPointerDown={(e) => beginResize("s", e)}
        className="absolute -bottom-1.5 left-3 right-3 h-3 z-30 cursor-ns-resize touch-none"
      />
      <div
        role="separator"
        aria-label="Resize preview left edge"
        onPointerDown={(e) => beginResize("w", e)}
        className="absolute top-3 bottom-3 -left-1.5 w-3 z-30 cursor-ew-resize touch-none"
      />
      <div
        role="separator"
        aria-label="Resize preview right edge"
        onPointerDown={(e) => beginResize("e", e)}
        className="absolute top-3 bottom-3 -right-1.5 w-3 z-30 cursor-ew-resize touch-none"
      />
      <div
        role="separator"
        aria-label="Resize preview top-left corner"
        onPointerDown={(e) => beginResize("nw", e)}
        className="absolute -top-1.5 -left-1.5 w-4 h-4 z-40 cursor-nwse-resize touch-none"
      />
      <div
        role="separator"
        aria-label="Resize preview top-right corner"
        onPointerDown={(e) => beginResize("ne", e)}
        className="absolute -top-1.5 -right-1.5 w-4 h-4 z-40 cursor-nesw-resize touch-none"
      />
      <div
        role="separator"
        aria-label="Resize preview bottom-left corner"
        onPointerDown={(e) => beginResize("sw", e)}
        className="absolute -bottom-1.5 -left-1.5 w-4 h-4 z-40 cursor-nesw-resize touch-none"
      />
      <div
        role="separator"
        aria-label="Resize preview bottom-right corner"
        onPointerDown={(e) => beginResize("se", e)}
        className="absolute -bottom-1.5 -right-1.5 w-4 h-4 z-40 cursor-nwse-resize touch-none"
      />

      <div
        className={`relative dl-glass-elevated rounded-3xl overflow-hidden ${
          isInteracting ? "border-white/30" : "hover:border-white/30"
        }`}
      >
        <div className="pointer-events-none absolute inset-x-0 top-0 h-px dl-specular-line opacity-60 group-hover:opacity-100 transition z-20" />

        {/* Draggable Window Title Bar (double-click to snap back to bottom-right) */}
        <div
          onPointerDown={beginMove}
          onDoubleClick={() => {
            const nextPositions = { ...positions, [device]: null };
            setPositions(nextPositions);
            writeStoredDockState(device, sizes, nextPositions);
          }}
          title="Drag to move · Double-click to reset position"
          className="relative z-10 px-3.5 py-2.5 border-b border-white/[0.08] flex items-center justify-between gap-2 bg-transparent cursor-grab active:cursor-grabbing select-none touch-none"
        >
          <div className="flex items-center gap-2 min-w-0">
            <GripHorizontal className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
            <span className="text-[11px] font-medium text-zinc-200 truncate">
              {profileSlug ? `deathlog.lol/${profileSlug}` : "Live Preview"}
            </span>
          </div>

          <div
            className="flex items-center gap-1.5 shrink-0"
            onPointerDown={stopHeaderDrag}
            onDoubleClick={(e) => e.stopPropagation()}
          >
            <div className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setDevice("desktop");
                  writeStoredDockState("desktop", sizes, positions);
                }}
                title="Desktop preview"
                aria-pressed={device === "desktop"}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  device === "desktop"
                    ? "bg-white text-black shadow-sm"
                    : "dl-studio-subcard text-zinc-300 hover:border-white/25 hover:text-white"
                }`}
              >
                <Monitor className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setDevice("mobile");
                  writeStoredDockState("mobile", sizes, positions);
                }}
                title="Mobile preview"
                aria-pressed={device === "mobile"}
                className={`p-1.5 rounded-lg transition cursor-pointer ${
                  device === "mobile"
                    ? "bg-white text-black shadow-sm"
                    : "dl-studio-subcard text-zinc-300 hover:border-white/25 hover:text-white"
                }`}
              >
                <Smartphone className="w-3 h-3" />
              </button>
            </div>
            <button
              type="button"
              onClick={onOpenFullPreview}
              title="Full screen preview"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setUserMinimized(true);
                setExpanded(false);
              }}
              title="Hide preview"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            >
              <Minimize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Live Auto-Fitted Scaled Profile Viewport */}
        <div className="relative p-2.5 bg-transparent">
          <div
            style={{ width: `${frameW}px`, height: `${frameH}px` }}
            className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#050507] flex items-center justify-center ${
              isInteracting ? "transition-none" : ""
            }`}
          >
            {/* Full-frame profile background so the frame never shows unfilled borders
                around the scaled composition (desktop and mobile sizes alike). */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
            >
              <BackgroundCanvas
                background={config.background}
                accentColor={config.appearance.accentColor}
                secondaryAccent={config.appearance.secondaryAccent}
                contained
              />
              <ProfileShaderLayer
                shader={config.appearance.profileShader ?? "none"}
                accentColor={config.appearance.accentColor}
                contained
              />
            </div>

            <div
              ref={contentRef}
              className="relative z-10 origin-center pointer-events-none select-none overflow-visible rounded-lg"
              style={{
                width: `${stageW}px`,
                height: `${stageH}px`,
                transform: `scale(${scale.toFixed(4)})`,
                willChange: "transform",
                flexShrink: 0,
              }}
            >
              <ProfileExperience
                config={config}
                totalViews={totalViews}
                previewMode
                renderBackground={false}
                profileSlug={profileSlug}
                previewApiBase={previewApiBase}
              />
            </div>

            {/* Subtle visual resize grip in bottom-right corner */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-1.5 right-1.5 z-20 text-white/25 group-hover:text-white/45 transition-colors"
            >
              <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none">
                <path
                  d="M11 4 4 11M11 8l-3 3"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
