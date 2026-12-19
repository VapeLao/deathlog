"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  Eye,
  EyeOff,
  Globe,
  GripVertical,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type { MediaAsset, ProfileConfig, SocialLink } from "@/lib/types";
import { SOCIAL_PLATFORMS, SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { FileUploadSlot } from "@/components/admin/FileUploadSlot";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";
import { normalizeGlowColor } from "@/lib/glow-color";
import {
  buildSocialGlass,
  resolveSocialTextColor,
  type SocialButtonFinish,
} from "@/lib/social-glass";

type Appearance = ProfileConfig["appearance"];
type IconTheme = "theme" | "platform" | "custom";
type CustomizeTab = "appearance" | "icon-theme";

const CUSTOM_ICON_FALLBACK = "#E4E4F0";
const THEME_ICON_FALLBACK = "#8B5CF6";

const PREVIEW_PLATFORMS = ["tiktok", "spotify", "discord"].map((id) => {
  const platform = SOCIAL_PLATFORMS.find((p) => p.id === id);
  return {
    id,
    name: platform?.name ?? id,
    color: platform?.color ?? CUSTOM_ICON_FALLBACK,
  };
});

const ICON_THEME_OPTIONS: { id: IconTheme; title: string; description: string }[] = [
  { id: "theme", title: "Theme", description: "Use your profile theme color." },
  { id: "platform", title: "Platform", description: "Use platform-specific colors where available." },
  { id: "custom", title: "Custom", description: "Pick one color to use everywhere." },
];
const PLATFORM_SWATCH_COLORS = ["#5865F2", "#1DB954", "#FF0033"];

const SOCIAL_STYLE_OPTIONS = [
  { id: "glass-icon", label: "Glass Icons" },
  { id: "glass-pill", label: "Glass Pills" },
  { id: "minimal", label: "Minimal" },
] as const;

const ALIGN_OPTIONS = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
] as const;

const SOCIAL_FINISH_OPTIONS: { id: SocialButtonFinish; label: string; description: string }[] = [
  { id: "glass", label: "Glass", description: "Raised glass derived from your card." },
  { id: "shimmer", label: "Shimmer", description: "Animated highlight sweep with an icon shimmer pulse." },
  { id: "themed", label: "Themed", description: "Transparent interior with your card's border." },
];

const HOVER_OPTIONS = [
  { id: "lift", label: "Lift" },
  { id: "scale", label: "Pop" },
  { id: "glow", label: "Glow" },
  { id: "magnetic", label: "Magnet" },
] as const;

type CustomizeDraft = {
  socialStyle: Appearance["socialStyle"];
  socialButtonFinish: SocialButtonFinish;
  socialGap: number;
  socialSize: number;
  socialRadius: number;
  socialAlign: Appearance["socialAlign"];
  buttonHoverEffect: Appearance["buttonHoverEffect"];
  socialIconTheme: IconTheme;
  socialIconColor: string;
  socialTextColor: string;
  monochromeSocials: boolean;
  iconColor: string;
  textColor: string;
  accentColor: string;
};

type DragState = {
  id: string;
  pointerId: number;
  fromIndex: number;
  targetIndex: number;
  deltaY: number;
  step: number;
};

type DragSnapshot = {
  items: { id: string; top: number; height: number; center: number }[];
  fromIndex: number;
  startY: number;
  center: number;
  step: number;
};

function resolveEffectiveIconTheme(
  appearance: Pick<Appearance, "socialIconTheme" | "monochromeSocials">
): IconTheme {
  return appearance.socialIconTheme ?? (appearance.monochromeSocials ? "custom" : "platform");
}

function makeCustomizeDraft(appearance: Appearance): CustomizeDraft {
  return {
    socialStyle: appearance.socialStyle,
    socialButtonFinish: appearance.socialButtonFinish ?? "glass",
    socialGap: appearance.socialGap ?? 6,
    socialSize: appearance.socialSize ?? 38,
    socialRadius: appearance.socialRadius ?? 12,
    socialAlign: appearance.socialAlign ?? "left",
    buttonHoverEffect: appearance.buttonHoverEffect ?? "lift",
    socialIconTheme: resolveEffectiveIconTheme(appearance),
    socialIconColor: appearance.socialIconColor ?? "",
    socialTextColor: appearance.socialTextColor ?? "",
    monochromeSocials: appearance.monochromeSocials ?? false,
    iconColor: appearance.iconColor || CUSTOM_ICON_FALLBACK,
    textColor: appearance.textColor || "#F4F4F8",
    accentColor: appearance.accentColor || THEME_ICON_FALLBACK,
  };
}

/**
 * Mirrors the card border/glow math in ProfileExperience and CustomCanvasStudio
 * so the Customize modal preview can hand buildSocialGlass the same themed
 * surface the live profile card uses.
 */
function buildThemedPreviewSurface(appearance: Appearance): React.CSSProperties {
  const borderStyleMode = appearance.borderStyle ?? "subtle";
  const cardSurface = appearance.cardSurface;
  const cardBorder =
    borderStyleMode === "none" ||
    borderStyleMode === "beam" ||
    (borderStyleMode === "subtle" && appearance.borderOpacity <= 0.005)
      ? "none"
      : borderStyleMode === "glow"
        ? `1px solid ${appearance.accentColor}77`
        : borderStyleMode === "gradient"
          ? `1px solid ${appearance.accentColor}55`
          : `1px solid rgba(255, 255, 255, ${appearance.borderOpacity})`;
  const resolvedCardBorder = (() => {
    if (!cardSurface) return cardBorder;
    const borderWidth = cardSurface.borderWidth ?? 1;
    if (cardBorder === "none" || borderWidth <= 0) return "none";
    return cardBorder.replace(/^1px/, `${Math.min(6, Math.max(0, borderWidth))}px`);
  })();
  const cardGlowHex = normalizeGlowColor(appearance.cardGlowColor || appearance.accentColor);
  const cardHasGlow =
    appearance.cardGlow || borderStyleMode === "glow" || borderStyleMode === "beam";
  return {
    border: resolvedCardBorder,
    ...(cardHasGlow
      ? { "--dl-glow-only": `0 0 20px 2px ${cardGlowHex}88, 0 0 55px 6px ${cardGlowHex}55` }
      : {}),
  };
}

function resolveIconRender(
  theme: IconTheme,
  linkColor: string,
  appearance: Pick<Appearance, "accentColor" | "socialIconColor" | "iconColor">
): { colored: boolean; color: string } {
  if (theme === "theme") {
    return { colored: false, color: appearance.accentColor || THEME_ICON_FALLBACK };
  }
  if (theme === "custom") {
    return {
      colored: false,
      color: appearance.socialIconColor || appearance.iconColor || CUSTOM_ICON_FALLBACK,
    };
  }
  return { colored: true, color: linkColor || CUSTOM_ICON_FALLBACK };
}

function glowShadow(color: string): string | undefined {
  const trimmed = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return `0 0 20px -6px ${trimmed}99`;
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const full =
      "#" +
      trimmed
        .slice(1)
        .split("")
        .map((c) => c + c)
        .join("");
    return `0 0 20px -6px ${full}99`;
  }
  return undefined;
}

function detectPlatformFromUrl(rawUrl: string): { id: string; name: string; color: string } {
  const lower = rawUrl.trim().toLowerCase();
  const matchers: [RegExp, string][] = [
    [/discord\.(gg|com)/, "discord"],
    [/youtube\.com|youtu\.be/, "youtube"],
    [/instagram\.com/, "instagram"],
    [/spotify\.com/, "spotify"],
    [/tiktok\.com/, "tiktok"],
    [/(x|twitter)\.com/, "x"],
    [/t\.me|telegram\.me/, "telegram"],
    [/soundcloud\.com/, "soundcloud"],
    [/paypal\.(me|com)/, "paypal"],
    [/github\.com/, "github"],
    [/roblox\.com/, "roblox"],
    [/cash\.app/, "cashapp"],
    [/venmo\.com/, "venmo"],
    [/playstation\.com|psnprofiles\.com/, "playstation"],
    [/xbox\.com|xboxgamertag\.com/, "xbox"],
    [/music\.apple\.com/, "applemusic"],
    [/gitlab\.com/, "gitlab"],
    [/twitch\.tv/, "twitch"],
    [/reddit\.com/, "reddit"],
    [/bsky\.app/, "bluesky"],
    [/namemc\.com/, "namemc"],
    [/onlyfans\.com/, "onlyfans"],
    [/linkedin\.com/, "linkedin"],
    [/steamcommunity\.com|steampowered\.com/, "steam"],
    [/kick\.com/, "kick"],
    [/pinterest\.com/, "pinterest"],
    [/last\.fm/, "lastfm"],
    [/stats\.fm/, "statsfm"],
    [/buymeacoffee\.com/, "buymeacoffee"],
    [/ko-fi\.com/, "kofi"],
    [/facebook\.com|fb\.com/, "facebook"],
    [/threads\.net/, "threads"],
    [/patreon\.com/, "patreon"],
    [/snapchat\.com/, "snapchat"],
    [/^mailto:/, "email"],
  ];

  for (const [regex, id] of matchers) {
    if (regex.test(lower)) {
      const found = SOCIAL_PLATFORMS.find((p) => p.id === id);
      if (found) return { id: found.id, name: found.name, color: found.color };
    }
  }
  return { id: "custom", name: "Custom URL", color: "#E4E4E7" };
}

function SegmentedOption({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`py-2 px-2 rounded-xl text-xs transition cursor-pointer ${
        active
          ? "bg-white text-black font-semibold shadow-sm"
          : "dl-studio-subcard text-zinc-200 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
      }`}
    >
      {children}
    </button>
  );
}

function AppearanceSlider({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  display: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 shrink-0 text-xs text-zinc-300">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="flex-1 min-w-0 accent-white cursor-pointer"
      />
      <span className="w-14 shrink-0 text-right text-xs text-zinc-200 tabular-nums">{display}</span>
    </div>
  );
}

export function MemberLinksPanel({
  config,
  apiBase,
  onPatch,
  onUploaded,
  onNotify,
}: {
  config: ProfileConfig;
  apiBase: string;
  onPatch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  onUploaded?: (asset: MediaAsset) => void;
  onNotify: (msg: string, kind?: "ok" | "err") => void;
}) {
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [customizeTab, setCustomizeTab] = useState<CustomizeTab>("appearance");
  const [draft, setDraft] = useState<CustomizeDraft | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalStep, setModalStep] = useState<"method" | "paste" | "platform" | "platform-input">("method");
  const [methodChoice, setMethodChoice] = useState<"paste" | "platform">("paste");
  const [pasteUrl, setPasteUrl] = useState("");
  const [pasteLabel, setPasteLabel] = useState("");
  const [pasteIconUrl, setPasteIconUrl] = useState("");
  const [showCustomIconPicker, setShowCustomIconPicker] = useState(false);
  const [platformQuery, setPlatformQuery] = useState("");
  const [pickedPlatformId, setPickedPlatformId] = useState<string>("discord");
  const [expandedEditId, setExpandedEditId] = useState<string | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  // Drag & drop state (Pointer Events, no external library)
  const [drag, setDrag] = useState<DragState | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const dragSnapshotRef = useRef<DragSnapshot | null>(null);
  const dragHandleRef = useRef<HTMLButtonElement | null>(null);
  const rowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const menuRef = useRef<HTMLDivElement | null>(null);

  const detected = useMemo(() => detectPlatformFromUrl(pasteUrl), [pasteUrl]);
  const pickedPlatform = useMemo(
    () => SOCIAL_PLATFORMS.find((p) => p.id === pickedPlatformId) ?? SOCIAL_PLATFORMS[0],
    [pickedPlatformId]
  );

  const filteredPlatforms = useMemo(() => {
    const q = platformQuery.trim().toLowerCase();
    if (!q) return SOCIAL_PLATFORMS;
    return SOCIAL_PLATFORMS.filter(
      (p) => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q)
    );
  }, [platformQuery]);

  const customizeThemedSurface = useMemo(
    () => buildThemedPreviewSurface(config.appearance),
    [config.appearance]
  );

  // ---- Row action menu: close on outside click + Escape ----
  useEffect(() => {
    if (!menuOpenId) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpenId(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpenId(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpenId]);

  // ---- Escape closes modals (unless the color picker popover is open) ----
  useEffect(() => {
    if (!customizeOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".dl-tooltip-obsidian")) return;
      setCustomizeOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [customizeOpen]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (document.querySelector(".dl-tooltip-obsidian")) return;
      setModalOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  // ---- Draft helpers for the Customize Links modal ----
  const openCustomizeModal = () => {
    setMenuOpenId(null);
    setDraft(makeCustomizeDraft(config.appearance));
    setCustomizeTab("appearance");
    setCustomizeOpen(true);
  };

  const updateDraft = (patch: Partial<CustomizeDraft>) => {
    setDraft((d) => (d ? { ...d, ...patch } : d));
  };

  const saveCustomize = () => {
    if (!draft) return;
    const resolvedIconColor =
      draft.socialIconColor || draft.iconColor || CUSTOM_ICON_FALLBACK;
    const theme = draft.socialIconTheme;
    const style = draft.socialStyle;
    const finish = draft.socialButtonFinish;
    const gap = draft.socialGap;
    const size = draft.socialSize;
    const radius = draft.socialRadius;
    const align = draft.socialAlign;
    const hover = draft.buttonHoverEffect;
    onPatch((p) => ({
      ...p,
      appearance: {
        ...p.appearance,
        socialStyle: style,
        socialButtonFinish: finish,
        socialGap: gap,
        socialSize: size,
        socialRadius: radius,
        socialAlign: align,
        buttonHoverEffect: hover,
        socialIconTheme: theme,
        socialIconColor: resolvedIconColor,
        socialTextColor: draft.socialTextColor.trim() || undefined,
        monochromeSocials: theme === "custom",
      },
    }));
    setCustomizeOpen(false);
  };

  // ---- Add Link modal handlers (flow preserved) ----
  const openAddModal = () => {
    setMenuOpenId(null);
    setModalStep("method");
    setMethodChoice("paste");
    setPasteUrl("");
    setPasteLabel("");
    setPasteIconUrl("");
    setShowCustomIconPicker(false);
    setPlatformQuery("");
    setModalOpen(true);
  };

  const commitNewLink = (platformId: string, label: string, url: string, color: string, iconUrl = "") => {
    const cleanUrl = url.trim();
    if (!cleanUrl) return;
    const finalUrl =
      /^(https?:\/\/|mailto:|bitcoin:|ethereum:|solana:)/i.test(cleanUrl)
        ? cleanUrl
        : `https://${cleanUrl}`;
    const newLink: SocialLink = {
      id: "soc-" + Math.random().toString(36).slice(2, 9),
      platform: platformId,
      label: label.trim() || "Link",
      url: finalUrl,
      iconUrl: platformId === "custom" ? iconUrl.trim() : "",
      color,
      subtitle: "",
      visible: true,
      order: config.socials.length,
    };
    onPatch((p) => ({ ...p, socials: [...p.socials, newLink] }));
    onNotify(`Added ${newLink.label}`);
    setModalOpen(false);
  };

  // ---- Link list mutations ----
  const updateSocial = (id: string, patch: Partial<SocialLink>) => {
    onPatch((p) => ({
      ...p,
      socials: p.socials.map((x) => (x.id === id ? { ...x, ...patch } : x)),
    }));
  };

  const toggleSocialVisibility = (id: string) => {
    setMenuOpenId(null);
    onPatch((p) => ({
      ...p,
      socials: p.socials.map((x) => (x.id === id ? { ...x, visible: !x.visible } : x)),
    }));
  };

  const deleteSocial = (link: SocialLink) => {
    setMenuOpenId(null);
    onPatch((p) => ({ ...p, socials: p.socials.filter((x) => x.id !== link.id) }));
    if (expandedEditId === link.id) setExpandedEditId(null);
    onNotify(`Removed ${link.label || "link"}`);
  };

  const commitReorder = useCallback(
    (id: string, toIndex: number) => {
      onPatch((p) => {
        const from = p.socials.findIndex((x) => x.id === id);
        if (from < 0) return p;
        const to = Math.max(0, Math.min(p.socials.length - 1, toIndex));
        if (from === to) return p;
        const next = [...p.socials];
        const [moved] = next.splice(from, 1);
        next.splice(to, 0, moved);
        return { ...p, socials: next.map((x, i) => ({ ...x, order: i })) };
      });
    },
    [onPatch]
  );

  const finishDrag = useCallback(
    (commit: boolean) => {
      const cur = dragRef.current;
      dragRef.current = null;
      dragSnapshotRef.current = null;
      const handle = dragHandleRef.current;
      dragHandleRef.current = null;
      if (handle && cur && !commit) {
        try {
          if (handle.hasPointerCapture(cur.pointerId)) {
            handle.releasePointerCapture(cur.pointerId);
          }
        } catch {
          /* pointer capture already released */
        }
      }
      setDrag(null);
      if (commit && cur && cur.targetIndex !== cur.fromIndex) {
        commitReorder(cur.id, cur.targetIndex);
      }
    },
    [commitReorder]
  );

  // ---- Escape cancels an in-flight drag without saving ----
  const dragActive = drag !== null;
  useEffect(() => {
    if (!dragActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      finishDrag(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [dragActive, finishDrag]);

  const applyDragClientY = (clientY: number) => {
    const cur = dragRef.current;
    const snap = dragSnapshotRef.current;
    if (!cur || !snap) return;
    const deltaY = clientY - snap.startY;
    const draggedCenter = snap.center + deltaY;
    let targetIndex = cur.fromIndex;
    let bestDist = Infinity;
    for (let i = 0; i < snap.items.length; i++) {
      const dist = Math.abs(draggedCenter - snap.items[i].center);
      if (dist < bestDist) {
        bestDist = dist;
        targetIndex = i;
      }
    }
    if (deltaY !== cur.deltaY || targetIndex !== cur.targetIndex) {
      const next: DragState = { ...cur, deltaY, targetIndex };
      dragRef.current = next;
      setDrag(next);
    }
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    link: SocialLink,
    idx: number
  ) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (config.socials.length < 2) return;
    e.preventDefault();
    setMenuOpenId(null);

    // Close any open inline editor so every row has the same collapsed height
    if (expandedEditId !== null) {
      flushSync(() => setExpandedEditId(null));
    }

    const items = config.socials.map((item) => {
      const rect = rowRefs.current.get(item.id)?.getBoundingClientRect();
      return {
        id: item.id,
        top: rect?.top ?? 0,
        height: rect?.height ?? 0,
        center: rect ? rect.top + rect.height / 2 : 0,
      };
    });
    const fromItem = items[idx];
    if (!fromItem || fromItem.height <= 0) return;

    const gap =
      items.length > 1 ? Math.max(0, items[1].top - items[0].top - items[0].height) : 0;
    const step = fromItem.height + gap;

    dragSnapshotRef.current = {
      items,
      fromIndex: idx,
      startY: e.clientY,
      center: fromItem.center,
      step,
    };
    const next: DragState = {
      id: link.id,
      pointerId: e.pointerId,
      fromIndex: idx,
      targetIndex: idx,
      deltaY: 0,
      step,
    };
    dragRef.current = next;
    dragHandleRef.current = e.currentTarget;
    try {
      e.currentTarget.focus({ preventScroll: true });
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore unsupported capture */
    }
    setDrag(next);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const cur = dragRef.current;
    if (!cur || e.pointerId !== cur.pointerId) return;
    applyDragClientY(e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const cur = dragRef.current;
    if (!cur || e.pointerId !== cur.pointerId) return;
    applyDragClientY(e.clientY);
    finishDrag(true);
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLButtonElement>) => {
    const cur = dragRef.current;
    if (!cur || e.pointerId !== cur.pointerId) return;
    finishDrag(false);
  };

  const handleLostPointerCapture = (e: React.PointerEvent<HTMLButtonElement>) => {
    const cur = dragRef.current;
    if (cur && e.pointerId === cur.pointerId) finishDrag(false);
  };

  const handleDragKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    link: SocialLink,
    idx: number
  ) => {
    if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
    e.preventDefault();
    const target = idx + (e.key === "ArrowUp" ? -1 : 1);
    if (target < 0 || target >= config.socials.length) return;
    commitReorder(link.id, target);
    window.requestAnimationFrame(() => {
      const handle = rowRefs.current
        .get(link.id)
        ?.querySelector<HTMLButtonElement>("[data-drag-handle]");
      handle?.focus();
    });
  };

  // ---- Effective icon rendering for the list rows ----
  const appearance = config.appearance;
  const activeIconTheme = resolveEffectiveIconTheme(appearance);
  const draftIconTheme = draft?.socialIconTheme ?? "platform";
  const draftCustomColor = draft
    ? draft.socialIconColor || draft.iconColor || CUSTOM_ICON_FALLBACK
    : CUSTOM_ICON_FALLBACK;
  const draftTextColor = draft
    ? resolveSocialTextColor(
        draftIconTheme,
        draft.socialTextColor.trim() || undefined,
        draft.textColor || "#F4F4F8"
      )
    : "#000000";

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Page header */}
      <div>
        <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
          Links
        </h1>
      </div>

      {/* Section bar: only when links exist (avoids duplicate CTAs in empty state) */}
      {config.socials.length > 0 && (
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="text-xs font-medium text-zinc-500 whitespace-nowrap tabular-nums">
            Links ({config.socials.length})
          </span>
          <div className="h-px flex-1 bg-white/[0.08]" />
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openCustomizeModal}
              className="dl-studio-subcard inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Customize</span>
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-black" />
              <span>Add Link</span>
            </button>
          </div>
        </div>
      )}

      {/* Empty state or sortable links list */}
      {config.socials.length === 0 ? (
        <div className="min-h-[calc(100vh-240px)] flex items-center justify-center">
          <section className="ios-card dl-music-card relative overflow-hidden w-full max-w-4xl p-8 sm:p-10 flex items-center justify-between gap-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 86% 50%, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 34%, transparent 68%)",
              }}
            />
            <div className="relative z-10 space-y-4 max-w-md">
              <div className="space-y-1.5">
                <h2 className="text-lg font-medium text-white">No links yet</h2>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Connect your socials, music profiles, or custom URLs. Drag to reorder and style icons, pills, or minimal tiles anytime.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={openAddModal}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-black" />
                  <span>Add your first link</span>
                </button>
                <button
                  type="button"
                  onClick={openCustomizeModal}
                  className="dl-studio-subcard inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs font-medium text-zinc-300 hover:text-white transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Customize style</span>
                </button>
              </div>
            </div>

            <div
              aria-hidden="true"
              className="relative z-10 hidden sm:flex items-center justify-center w-72 h-44 select-none pointer-events-none shrink-0"
              style={{
                maskImage:
                  "linear-gradient(125deg, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0.18) 100%)",
                WebkitMaskImage:
                  "linear-gradient(125deg, rgba(0,0,0,0.95) 20%, rgba(0,0,0,0.18) 100%)",
              }}
            >
              <span
                className="dl-empty-float absolute left-4 top-4"
                style={
                  {
                    "--dl-rot": "-12deg",
                    "--dl-float-dur": "7.5s",
                    "--dl-float-delay": "-1.5s",
                  } as React.CSSProperties
                }
              >
                <SocialPlatformIcon
                  platform="tiktok"
                  colored={false}
                  className="w-18 h-18 text-white/[0.11]"
                />
              </span>
              <span
                className="dl-empty-float relative z-10"
                style={
                  {
                    "--dl-rot": "6deg",
                    "--dl-float-dur": "6.5s",
                    "--dl-float-delay": "0s",
                  } as React.CSSProperties
                }
              >
                <SocialPlatformIcon
                  platform="instagram"
                  colored={false}
                  className="w-26 h-26 text-white/[0.2]"
                />
              </span>
              <span
                className="dl-empty-float absolute right-4 bottom-3"
                style={
                  {
                    "--dl-rot": "12deg",
                    "--dl-float-dur": "8.2s",
                    "--dl-float-delay": "-3.2s",
                  } as React.CSSProperties
                }
              >
                <SocialPlatformIcon
                  platform="x"
                  colored={false}
                  className="w-18 h-18 text-white/[0.13]"
                />
              </span>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-2.5">
          {config.socials.map((s, idx) => {
            const isEditing = expandedEditId === s.id;
            const isCustom = s.platform === "custom";
            const isHidden = s.visible === false;
            const isDraggingRow = drag?.id === s.id;
            const iconRender = resolveIconRender(activeIconTheme, s.color, appearance);

            let shift = 0;
            if (drag && !isDraggingRow) {
              if (drag.fromIndex < drag.targetIndex && idx > drag.fromIndex && idx <= drag.targetIndex) {
                shift = -drag.step;
              } else if (
                drag.targetIndex < drag.fromIndex &&
                idx >= drag.targetIndex &&
                idx < drag.fromIndex
              ) {
                shift = drag.step;
              }
            }

            const rowStyle: React.CSSProperties | undefined = isDraggingRow
              ? { transform: `translate3d(0, ${drag?.deltaY ?? 0}px, 0) scale(1.01)` }
              : drag
                ? {
                    transform: `translate3d(0, ${shift}px, 0)`,
                    transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }
                : undefined;

            const rowDragClass = isDraggingRow
              ? "z-50 ring-1 ring-white/25 shadow-[0_18px_42px_-14px_rgba(0,0,0,0.85)]"
              : menuOpenId === s.id
                ? "z-40"
                : drag
                  ? "z-0 transition-transform duration-180 ease-out"
                  : "z-0";

            return (
              <div
                key={s.id}
                ref={(el) => {
                  if (el) rowRefs.current.set(s.id, el);
                  else rowRefs.current.delete(s.id);
                }}
                style={rowStyle}
                className={`dl-studio-card relative rounded-2xl ${rowDragClass} ${
                  isHidden ? "opacity-60" : ""
                }`}
              >
                <div className="p-3.5 sm:px-4 flex items-center gap-3">
                  {/* Drag handle */}
                  <button
                    type="button"
                    data-drag-handle
                    aria-label={`Reorder ${s.label || s.platform}`}
                    title="Drag to reorder · Arrow keys to move"
                    onPointerDown={(e) => handlePointerDown(e, s, idx)}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerCancel}
                    onLostPointerCapture={handleLostPointerCapture}
                    onKeyDown={(e) => handleDragKeyDown(e, s, idx)}
                    className="touch-none select-none cursor-grab active:cursor-grabbing text-zinc-500 hover:text-white transition-colors p-1 -m-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40 shrink-0"
                  >
                    <GripVertical className="w-4 h-4" />
                  </button>

                  {/* Platform icon */}
                  <div className="w-10 h-10 rounded-full border border-white/[0.08] bg-white/[0.04] flex items-center justify-center shrink-0 overflow-hidden">
                    {s.iconUrl ? (
                      <img src={s.iconUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <span
                        className="flex items-center justify-center"
                        style={iconRender.colored ? undefined : { color: iconRender.color }}
                      >
                        <SocialPlatformIcon
                          platform={s.platform}
                          colored={iconRender.colored}
                          className="w-[18px] h-[18px]"
                        />
                      </span>
                    )}
                  </div>

                  {/* Label + URL */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm font-semibold text-white truncate">
                        {s.label || s.platform}
                      </span>
                      {isHidden && (
                        <span className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.03] px-1.5 py-0.5 text-[10px] font-medium leading-none text-zinc-400">
                          Hidden
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-zinc-500 truncate mt-0.5">{s.url}</div>
                  </div>

                  {/* Row actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpenId(null);
                        setExpandedEditId(isEditing ? null : s.id);
                      }}
                      aria-label={
                        isEditing
                          ? `Finish editing ${s.label || s.platform}`
                          : `Edit ${s.label || s.platform}`
                      }
                      aria-expanded={isEditing}
                      className={`dl-studio-subcard p-2 rounded-xl transition cursor-pointer ${
                        isEditing
                          ? "!border-white/40 bg-white/[0.09] text-white"
                          : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>

                    <div
                      className="relative"
                      ref={menuOpenId === s.id ? menuRef : undefined}
                    >
                      <button
                        type="button"
                        onClick={() => setMenuOpenId(menuOpenId === s.id ? null : s.id)}
                        aria-label={`More actions for ${s.label || s.platform}`}
                        aria-haspopup="menu"
                        aria-expanded={menuOpenId === s.id}
                        className={`dl-studio-subcard p-2 rounded-xl transition cursor-pointer ${
                          menuOpenId === s.id
                            ? "!border-white/40 bg-white/[0.09] text-white"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        <MoreHorizontal className="w-3.5 h-3.5" />
                      </button>

                      {menuOpenId === s.id && (
                        <div
                          role="menu"
                          aria-label={`Actions for ${s.label || s.platform}`}
                          className="absolute right-0 top-full mt-2 z-50 w-44 rounded-xl border border-white/[0.1] bg-[#0e0e13]/95 backdrop-blur-xl p-1 shadow-[0_16px_40px_-10px_rgba(0,0,0,0.85)]"
                        >
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => toggleSocialVisibility(s.id)}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-200 hover:bg-white/[0.07] hover:text-white transition-colors cursor-pointer text-left"
                          >
                            {isHidden ? (
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span>{isHidden ? "Show on profile" : "Hide from profile"}</span>
                          </button>
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => deleteSocial(s)}
                            className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-medium text-zinc-300 hover:bg-red-500/12 hover:text-red-300 transition-colors cursor-pointer text-left"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span>Delete link</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Inline editor */}
                {isEditing && (
                  <div className="mx-3.5 sm:mx-4 mb-3.5 sm:mb-4 pt-3 border-t border-white/[0.06] space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">Label</label>
                        <input
                          className="dl-input text-xs"
                          value={s.label}
                          onChange={(e) => updateSocial(s.id, { label: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">URL</label>
                        <input
                          className="dl-input text-xs"
                          value={s.url}
                          onChange={(e) => updateSocial(s.id, { url: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* Custom icon upload — only for Custom URL */}
                    {isCustom && (
                      <div className="pt-1">
                        <FileUploadSlot
                          apiBase={apiBase}
                          label="Custom Icon (PNG / JPG / GIF / WebP or URL)"
                          category="badge"
                          accept="image/*,.gif"
                          value={s.iconUrl || ""}
                          onChange={(url) => updateSocial(s.id, { iconUrl: url })}
                          onUploaded={onUploaded}
                        />
                      </div>
                    )}

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setExpandedEditId(null)}
                        className="px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-sm transition cursor-pointer"
                      >
                        Done
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Customize Links Modal */}
      {customizeOpen && draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setCustomizeOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customize-links-title"
            onClick={(e) => e.stopPropagation()}
            className="ios-card w-full max-w-lg rounded-3xl overflow-hidden flex flex-col max-h-[88vh] shadow-2xl"
          >
            {/* Header */}
            <div className="p-5 pb-4 border-b border-white/[0.08] flex items-start justify-between gap-3 shrink-0">
              <div>
                <h2
                  id="customize-links-title"
                  className="font-brand text-lg font-semibold text-white"
                >
                  Customize Links
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Apply style and color changes across links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCustomizeOpen(false)}
                aria-label="Close customize links"
                className="dl-studio-subcard p-1.5 rounded-xl text-zinc-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-5 space-y-5 overflow-y-auto no-scrollbar flex-1 min-h-0">
              {/* Tabs */}
              <div
                className="flex items-center gap-2"
                role="tablist"
                aria-label="Customize links sections"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={customizeTab === "appearance"}
                  onClick={() => setCustomizeTab("appearance")}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs transition cursor-pointer ${
                    customizeTab === "appearance"
                      ? "bg-white text-black font-semibold shadow-sm"
                      : "dl-studio-subcard text-zinc-200 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  Appearance
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={customizeTab === "icon-theme"}
                  onClick={() => setCustomizeTab("icon-theme")}
                  className={`flex-1 py-2 px-3 rounded-xl text-xs transition cursor-pointer ${
                    customizeTab === "icon-theme"
                      ? "bg-white text-black font-semibold shadow-sm"
                      : "dl-studio-subcard text-zinc-200 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  Icon Theme
                </button>
              </div>

              {customizeTab === "appearance" ? (
                <div className="space-y-5">
                  {/* Preview */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-medium text-zinc-400">
                      Preview
                    </div>
                    <div
                      className={`dl-studio-subcard rounded-2xl p-5 ${
                        draft.socialStyle === "glass-pill"
                          ? "grid grid-cols-2 sm:grid-cols-3 items-center"
                          : `flex flex-wrap items-center ${
                              draft.socialAlign === "center"
                                ? "justify-center"
                                : draft.socialAlign === "right"
                                  ? "justify-end"
                                  : "justify-start"
                            }`
                      }`}
                      style={{ gap: `${Math.min(24, Math.max(2, draft.socialGap))}px` }}
                    >
                      {PREVIEW_PLATFORMS.map((sample) => {
                        const previewSize = Math.min(54, Math.max(30, draft.socialSize));
                        const previewRadius = Math.min(Math.max(draft.socialRadius, 6), 24);
                        const colored = draftIconTheme === "platform";
                        const iconColor =
                          draftIconTheme === "theme"
                            ? draft.accentColor || THEME_ICON_FALLBACK
                            : draftIconTheme === "custom"
                              ? draft.socialIconColor ||
                                draft.iconColor ||
                                CUSTOM_ICON_FALLBACK
                              : sample.color;
                        const iconPx = Math.max(14, Math.round(previewSize * 0.46));
                        const isPill = draft.socialStyle === "glass-pill";
                        const isMinimal = draft.socialStyle === "minimal";
                        const pillContentAlign =
                          draft.socialAlign === "center"
                            ? "justify-center"
                            : draft.socialAlign === "right"
                              ? "justify-end"
                              : "justify-start";
                        const glass = isMinimal
                          ? null
                          : buildSocialGlass(config.appearance, {
                              themedSurface: customizeThemedSurface,
                              variant: isPill ? "pill" : "icon",
                              finish: draft.socialButtonFinish,
                              glow: draft.buttonHoverEffect === "glow",
                              glowColor: iconColor,
                            });
                        const isShimmer = Boolean(glass?.shimmer);
                        return (
                          <span
                            key={sample.id}
                            className={`relative flex items-center overflow-hidden min-w-0 ${
                              isMinimal ? "" : "border"
                            } ${
                              isPill
                                ? `${pillContentAlign} gap-2 px-3`
                                : "justify-center"
                            } ${isShimmer ? "dl-social-shimmer" : ""}`}
                            style={{
                              width: isPill ? undefined : previewSize,
                              height: previewSize,
                              borderRadius: previewRadius,
                              ...(glass ? glass.style : {}),
                              ...(isMinimal && draft.buttonHoverEffect === "glow"
                                ? { boxShadow: glowShadow(iconColor) }
                                : {}),
                            }}
                          >
                            {glass && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0"
                                style={{ borderRadius: "inherit", ...glass.sheenStyle }}
                              />
                            )}
                            <span
                              className={`relative flex items-center justify-center shrink-0 ${
                                isShimmer ? "dl-badge-shimmer" : ""
                              }`}
                              style={{
                                width: iconPx,
                                height: iconPx,
                                color: colored ? undefined : iconColor,
                              }}
                            >
                              <SocialPlatformIcon
                                platform={sample.id}
                                colored={colored}
                                className="w-full h-full"
                              />
                            </span>
                            {isPill && (
                              <span
                                className="relative text-[12px] font-semibold truncate"
                                style={{ color: draftTextColor }}
                              >
                                {sample.name}
                              </span>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  {/* Settings sliders */}
                  <div className="space-y-3">
                    <div className="text-[11px] font-medium text-zinc-400">
                      Settings
                    </div>
                    <div className="space-y-3.5">
                      <AppearanceSlider
                        label="Size"
                        min={30}
                        max={54}
                        step={2}
                        value={Math.min(54, Math.max(30, draft.socialSize))}
                        display={`${draft.socialSize}px`}
                        onChange={(v) => updateDraft({ socialSize: v })}
                      />
                      <AppearanceSlider
                        label="Spacing"
                        min={2}
                        max={24}
                        step={1}
                        value={Math.min(24, Math.max(2, draft.socialGap))}
                        display={`${draft.socialGap}px`}
                        onChange={(v) => updateDraft({ socialGap: v })}
                      />
                      {draft.socialStyle !== "minimal" && (
                        <AppearanceSlider
                          label="Roundness"
                          min={6}
                          max={28}
                          step={2}
                          value={Math.min(28, Math.max(6, draft.socialRadius))}
                          display={draft.socialRadius >= 28 ? "Circle" : `${draft.socialRadius}px`}
                          onChange={(v) => updateDraft({ socialRadius: v >= 28 ? 999 : v })}
                        />
                      )}
                    </div>
                  </div>

                  {/* Style / alignment / hover */}
                  <div className="space-y-4 pt-4 border-t border-white/[0.06]">
                    <div>
                      <span className="block text-xs text-zinc-300 mb-1.5">Icon Style</span>
                      <div className="grid grid-cols-3 gap-1.5">
                        {SOCIAL_STYLE_OPTIONS.map((opt) => (
                          <SegmentedOption
                            key={opt.id}
                            active={draft.socialStyle === opt.id}
                            onClick={() => updateDraft({ socialStyle: opt.id })}
                          >
                            {opt.label}
                          </SegmentedOption>
                        ))}
                      </div>
                    </div>

                    {draft.socialStyle !== "minimal" && (
                      <div>
                        <span className="block text-xs text-zinc-300 mb-1.5">Button Color</span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {SOCIAL_FINISH_OPTIONS.map((opt) => (
                            <SegmentedOption
                              key={opt.id}
                              active={draft.socialButtonFinish === opt.id}
                              onClick={() => updateDraft({ socialButtonFinish: opt.id })}
                            >
                              {opt.label}
                            </SegmentedOption>
                          ))}
                        </div>
                        <p className="text-[11px] text-zinc-500 mt-1.5">
                          {SOCIAL_FINISH_OPTIONS.find((o) => o.id === draft.socialButtonFinish)?.description}
                        </p>
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <span className="block text-xs text-zinc-300 mb-1.5">Alignment</span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {ALIGN_OPTIONS.map((opt) => (
                            <SegmentedOption
                              key={opt.id}
                              active={draft.socialAlign === opt.id}
                              onClick={() => updateDraft({ socialAlign: opt.id })}
                            >
                              {opt.label}
                            </SegmentedOption>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="block text-xs text-zinc-300 mb-1.5">Hover Physics</span>
                        <div className="grid grid-cols-4 gap-1.5">
                          {HOVER_OPTIONS.map((opt) => (
                            <SegmentedOption
                              key={opt.id}
                              active={draft.buttonHoverEffect === opt.id}
                              onClick={() => updateDraft({ buttonHoverEffect: opt.id })}
                            >
                              {opt.label}
                            </SegmentedOption>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      How would you like to apply color to icons?
                    </h3>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Choose the icon color behavior for every link.
                    </p>
                  </div>

                  <div className="space-y-2.5" role="radiogroup" aria-label="Icon theme">
                    {ICON_THEME_OPTIONS.map((opt) => {
                      const selected = draft.socialIconTheme === opt.id;
                      return (
                        <div
                          key={opt.id}
                          className={`dl-studio-subcard rounded-2xl p-3.5 flex items-start gap-3 text-left transition ${
                            selected
                              ? "!border-white/40 bg-white/[0.07]"
                              : "hover:border-white/25 hover:bg-white/[0.06]"
                          }`}
                        >
                          <div
                            role="radio"
                            aria-checked={selected}
                            tabIndex={0}
                            onClick={() => updateDraft({ socialIconTheme: opt.id })}
                            onKeyDown={(e) => {
                              if (e.key === " " || e.key === "Enter") {
                                e.preventDefault();
                                updateDraft({ socialIconTheme: opt.id });
                              }
                            }}
                            className="flex flex-1 items-start gap-3 text-left cursor-pointer min-w-0 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                          >
                            <span
                              className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                selected
                                  ? "border-white bg-white"
                                  : "border-white/25 bg-transparent"
                              }`}
                            >
                              {selected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-black" />
                              )}
                            </span>
                            <span className="min-w-0">
                              <span className="block text-sm font-semibold text-white">
                                {opt.title}
                              </span>
                              <span className="block text-xs text-zinc-400 mt-0.5">
                                {opt.description}
                              </span>
                            </span>
                          </div>

                          <div className="shrink-0 flex items-center">
                            {opt.id === "theme" && (
                              <span
                                className="block w-8 h-8 rounded-xl border border-white/15 shadow-sm"
                                style={{ backgroundColor: draft.accentColor || THEME_ICON_FALLBACK }}
                                title={draft.accentColor || THEME_ICON_FALLBACK}
                              />
                            )}
                            {opt.id === "platform" && (
                              <span className="flex items-center gap-1">
                                {PLATFORM_SWATCH_COLORS.map((c) => (
                                  <span
                                    key={c}
                                    className="block w-3.5 h-3.5 rounded-full border border-white/20"
                                    style={{ backgroundColor: c }}
                                  />
                                ))}
                              </span>
                            )}
                            {opt.id === "custom" && (
                              <span className="flex items-center gap-2">
                                <span className="text-[11px] text-zinc-400 whitespace-nowrap">
                                  Icon color
                                </span>
                                <StudioColorPicker
                                  compact
                                  value={draftCustomColor}
                                  onChange={(hex) =>
                                    updateDraft({ socialIconColor: hex, socialIconTheme: "custom" })
                                  }
                                  title="Pick custom icon color"
                                />
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="dl-studio-subcard rounded-2xl p-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-white">
                        Link text color
                      </span>
                      <span className="block text-xs text-zinc-400 mt-0.5">
                        {draftIconTheme === "custom"
                          ? "Separate from the custom icon color."
                          : "Black by default for Theme and Platform icons."}
                      </span>
                    </div>
                    <StudioColorPicker
                      compact
                      value={draftTextColor}
                      onChange={(hex) => updateDraft({ socialTextColor: hex })}
                      title="Pick link text color"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-4 pt-3 border-t border-white/[0.08] flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setCustomizeOpen(false)}
                className="dl-studio-subcard py-2.5 px-5 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveCustomize}
                className="flex-1 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-sm transition cursor-pointer"
              >
                {customizeTab === "appearance" ? "Save Appearance" : "Save Theme"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add a Link Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="ios-card w-full max-w-md rounded-3xl overflow-hidden flex flex-col max-h-[85vh] shadow-2xl"
          >
            {/* STEP 1: Method Choice */}
            {modalStep === "method" && (
              <>
                <div className="p-5 pb-4 border-b border-white/[0.08] flex items-center justify-between">
                  <h2 className="font-brand text-lg font-semibold text-white">Add a Link</h2>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close add link"
                    className="dl-studio-subcard p-1.5 rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => setMethodChoice("paste")}
                    className={`w-full text-left p-4 rounded-2xl transition cursor-pointer flex items-start gap-3 ${
                      methodChoice === "paste"
                        ? "dl-studio-subcard !border-white/40 bg-white/[0.08]"
                        : "dl-studio-subcard hover:border-white/25 hover:bg-white/[0.06]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        methodChoice === "paste"
                          ? "border-white bg-white"
                          : "border-white/25 bg-transparent"
                      }`}
                    >
                      {methodChoice === "paste" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-black" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">Paste a Link</span>
                        <span className="px-2 py-0.5 rounded-full bg-white text-black text-[10px] font-semibold">
                          Fastest
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Paste your full link and we will set it up for you.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMethodChoice("platform")}
                    className={`w-full text-left p-4 rounded-2xl transition cursor-pointer flex items-start gap-3 ${
                      methodChoice === "platform"
                        ? "dl-studio-subcard !border-white/40 bg-white/[0.08]"
                        : "dl-studio-subcard hover:border-white/25 hover:bg-white/[0.06]"
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                        methodChoice === "platform"
                          ? "border-white bg-white"
                          : "border-white/25 bg-transparent"
                      }`}
                    >
                      {methodChoice === "platform" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-black" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white">Choose a Platform</div>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Pick where the link is from, then enter your username.
                      </p>
                    </div>
                  </button>
                </div>

                <div className="p-5 pt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="dl-studio-subcard py-2.5 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => setModalStep(methodChoice)}
                    className="py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-sm transition cursor-pointer"
                  >
                    Continue
                  </button>
                </div>
              </>
            )}

            {/* STEP 2A: Paste Link URL */}
            {modalStep === "paste" && (
              <>
                <div className="p-5 pb-4 border-b border-white/[0.08] flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-brand text-lg font-semibold text-white">Paste Link URL</h2>
                    <p className="text-xs text-zinc-400 mt-0.5">
                      Paste any URL, email, or custom link to add it to your profile.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close add link"
                    className="dl-studio-subcard p-1.5 rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-4 overflow-y-auto no-scrollbar">
                  <div>
                    <label className="block text-xs font-semibold text-white mb-1.5">
                      Enter your link
                    </label>
                    <input
                      value={pasteUrl}
                      onChange={(e) => setPasteUrl(e.target.value)}
                      placeholder="https://..."
                      className="dl-input text-xs"
                      autoFocus
                    />
                  </div>

                  {/* Live preview row */}
                  <div className="dl-studio-subcard rounded-2xl p-3.5 flex items-center gap-3">
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-full bg-white/[0.06] border border-white/[0.1] flex items-center justify-center overflow-hidden">
                        {detected.id === "custom" && pasteIconUrl ? (
                          <img src={pasteIconUrl} alt="" className="w-full h-full object-cover" />
                        ) : detected.id === "custom" ? (
                          <Globe className="w-5 h-5 text-zinc-200" />
                        ) : (
                          <SocialPlatformIcon
                            platform={detected.id}
                            colored
                            className="w-5 h-5"
                          />
                        )}
                      </div>
                      {detected.id === "custom" && (
                        <button
                          type="button"
                          onClick={() => setShowCustomIconPicker((v) => !v)}
                          title="Upload custom icon (PNG/GIF/URL)"
                          aria-label="Toggle custom icon options"
                          className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-white hover:bg-zinc-200 text-black flex items-center justify-center shadow-md cursor-pointer"
                        >
                          <Pencil className="w-2.5 h-2.5 text-black" />
                        </button>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white truncate">
                        {pasteLabel.trim() || (pasteUrl.trim() ? detected.name : "Preview")}
                      </div>
                      <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {pasteUrl.trim() || "Waiting for link input..."}
                      </div>
                    </div>
                  </div>

                  {detected.id === "custom" && showCustomIconPicker && (
                    <div className="space-y-3 pt-1">
                      <div>
                        <label className="block text-[11px] text-zinc-400 mb-1">
                          Custom Label
                        </label>
                        <input
                          value={pasteLabel}
                          onChange={(e) => setPasteLabel(e.target.value)}
                          placeholder="My Website"
                          className="dl-input text-xs"
                        />
                      </div>
                      <FileUploadSlot
                        apiBase={apiBase}
                        label="Custom Icon (PNG / JPG / GIF / WebP or URL)"
                        category="badge"
                        accept="image/*,.gif"
                        value={pasteIconUrl}
                        onChange={(url) => setPasteIconUrl(url)}
                        onUploaded={onUploaded}
                      />
                    </div>
                  )}
                </div>

                <div className="p-5 pt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalStep("method")}
                    className="dl-studio-subcard py-2.5 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white transition cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!pasteUrl.trim()}
                    onClick={() =>
                      commitNewLink(
                        detected.id,
                        pasteLabel.trim() || detected.name,
                        pasteUrl,
                        detected.color,
                        pasteIconUrl
                      )
                    }
                    className="py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Create Link
                  </button>
                </div>
              </>
            )}

            {/* STEP 2B: Pick a Platform Grid */}
            {modalStep === "platform" && (
              <>
                <div className="p-5 pb-4 border-b border-white/[0.08] space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-brand text-lg font-semibold text-white">
                        Pick a Platform to Add
                      </h2>
                      <p className="text-xs text-zinc-400 mt-0.5">
                        Select a platform to add a link by handle or URL.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalOpen(false)}
                      aria-label="Close add link"
                      className="dl-studio-subcard p-1.5 rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      value={platformQuery}
                      onChange={(e) => setPlatformQuery(e.target.value)}
                      placeholder="Search platform..."
                      className="dl-input !pl-9 text-xs"
                      autoFocus
                    />
                  </div>
                </div>

                <div className="p-4 overflow-y-auto no-scrollbar">
                  <div className="grid grid-cols-5 sm:grid-cols-6 gap-2">
                    {filteredPlatforms.map((pl) => (
                      <button
                        key={pl.id}
                        type="button"
                        title={pl.name}
                        aria-label={pl.name}
                        onClick={() => {
                          setPickedPlatformId(pl.id);
                          setPasteUrl(pl.placeholder.replace("...", ""));
                          setPasteLabel(pl.name);
                          setPasteIconUrl("");
                          setModalStep("platform-input");
                        }}
                        className="dl-studio-subcard aspect-square rounded-xl flex items-center justify-center transition cursor-pointer"
                      >
                        <SocialPlatformIcon platform={pl.id} colored className="w-5 h-5" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4 pt-2 border-t border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => setModalStep("method")}
                    className="dl-studio-subcard w-full py-2.5 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white transition cursor-pointer"
                  >
                    Back
                  </button>
                </div>
              </>
            )}

            {/* STEP 3: Platform Handle / Custom URL Input */}
            {modalStep === "platform-input" && (
              <>
                <div className="p-5 pb-4 border-b border-white/[0.08] flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <SocialPlatformIcon
                      platform={pickedPlatform.id}
                      colored
                      className="w-5 h-5"
                    />
                    <h2 className="font-brand text-lg font-semibold text-white">
                      {pickedPlatform.name}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    aria-label="Close add link"
                    className="dl-studio-subcard p-1.5 rounded-xl text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-5 space-y-3.5 overflow-y-auto no-scrollbar">
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Label</label>
                    <input
                      value={pasteLabel}
                      onChange={(e) => setPasteLabel(e.target.value)}
                      className="dl-input text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1">Profile URL</label>
                    <input
                      value={pasteUrl}
                      onChange={(e) => setPasteUrl(e.target.value)}
                      placeholder={pickedPlatform.placeholder}
                      className="dl-input text-xs"
                      autoFocus
                    />
                  </div>
                  {pickedPlatform.id === "custom" && (
                    <FileUploadSlot
                      apiBase={apiBase}
                      label="Custom Icon (PNG / JPG / GIF / WebP or URL)"
                      category="badge"
                      accept="image/*,.gif"
                      value={pasteIconUrl}
                      onChange={(url) => setPasteIconUrl(url)}
                      onUploaded={onUploaded}
                    />
                  )}
                </div>

                <div className="p-5 pt-2 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalStep("platform")}
                    className="dl-studio-subcard py-2.5 rounded-xl text-xs font-semibold text-zinc-200 hover:text-white transition cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={!pasteUrl.trim()}
                    onClick={() =>
                      commitNewLink(
                        pickedPlatform.id,
                        pasteLabel.trim() || pickedPlatform.name,
                        pasteUrl,
                        pickedPlatform.color,
                        pasteIconUrl
                      )
                    }
                    className="py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-sm transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Create Link
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
