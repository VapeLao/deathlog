import type React from "react";
import type {
  CustomCanvasAnchor,
  CustomCanvasConfig,
  CustomCanvasItem,
  ProfileConfig,
} from "@/lib/types";
import { hexToRgbTriplet } from "@/lib/container-style";
import { parseMusicEmbedUrl } from "@/lib/music-embed";
import { canvasTransformStyle } from "./canvas-transform";
import type { DockPlaylist, DockTrack } from "@/components/profile/MusicPlayerDock";

export { canvasTransformStyle };

export const CUSTOM_STAGE_W = 1920;
export const CUSTOM_STAGE_H = 1080;
export const CUSTOM_STAGE_PAD = 24;

export function buildUnifiedMusicPlaylists(config: ProfileConfig): {
  playlists: DockPlaylist[];
  activePlaylistId: string;
} {
  const music = config.music;
  const rawEmbeds =
    music.embedTracks && music.embedTracks.length > 0
      ? music.embedTracks.filter((t) => t.url.trim().length > 0)
      : music.embedUrl?.trim()
        ? [{ id: "primary", title: "", artist: "", coverUrl: "", url: music.embedUrl.trim() }]
        : [];

  if (rawEmbeds.length > 0) {
    const basePl =
      music.playlists.find((p) => p.id === music.activePlaylistId) ?? music.playlists[0];
    const embedTracks: DockTrack[] = rawEmbeds.map((et, idx) => {
      const trimmed = et.url.trim();
      const parsed = parseMusicEmbedUrl(trimmed);
      return {
        id: et.id || `embed-${idx}`,
        order: idx,
        title: et.title?.trim() || parsed?.label || `Track ${idx + 1}`,
        artist: et.artist?.trim() || parsed?.label || "",
        audioUrl: "",
        coverUrl: et.coverUrl?.trim() || "",
        spotifyUrl: parsed?.provider === "spotify" ? trimmed : undefined,
        soundcloudUrl: parsed?.provider === "soundcloud" ? trimmed : undefined,
      };
    });
    const uploadTracks: DockTrack[] = (basePl?.tracks ?? []).map((t) => ({ ...t }));
    return {
      playlists: [
        {
          id: "__unified__",
          name: basePl?.name || "Playlist",
          enabled: true,
          defaultVolume: basePl?.defaultVolume ?? 0.65,
          shuffle: basePl?.shuffle ?? false,
          repeat: basePl?.repeat ?? "all",
          tracks: [...embedTracks, ...uploadTracks],
        },
      ],
      activePlaylistId: "__unified__",
    };
  }

  return {
    playlists: music.playlists,
    activePlaylistId: music.activePlaylistId,
  };
}

export const CUSTOM_ANCHORS: { id: CustomCanvasAnchor; label: string }[] = [
  { id: "free", label: "Free" },
  { id: "center", label: "Center" },
  { id: "top-left", label: "Top left" },
  { id: "top-center", label: "Top center" },
  { id: "top-right", label: "Top right" },
  { id: "bottom-left", label: "Bottom left" },
  { id: "bottom-center", label: "Bottom center" },
  { id: "bottom-right", label: "Bottom right" },
];

export function hasConfiguredMusic(config: ProfileConfig): boolean {
  const embedCount =
    config.music.embedTracks && config.music.embedTracks.length > 0
      ? config.music.embedTracks.filter((t) => t.url.trim().length > 0).length
      : config.music.embedUrl?.trim()
        ? 1
        : 0;
  const activePl =
    config.music.playlists.find((p) => p.id === config.music.activePlaylistId) ??
    config.music.playlists[0];
  const uploadCount = activePl?.tracks?.length ?? 0;
  return config.music.showPlayer && embedCount + uploadCount > 0 && config.music.playerStyle !== "invisible";
}

export type CustomMusicAnchor = CustomCanvasConfig["musicAnchor"];

export const CUSTOM_MUSIC_ANCHORS: { id: CustomMusicAnchor; label: string }[] = [
  { id: "free", label: "Free" },
  { id: "above-container", label: "Above card" },
  { id: "below-container", label: "Below card" },
  { id: "center", label: "Center" },
  { id: "top-left", label: "Top left" },
  { id: "top-center", label: "Top center" },
  { id: "top-right", label: "Top right" },
  { id: "bottom-left", label: "Bottom left" },
  { id: "bottom-center", label: "Bottom center" },
  { id: "bottom-right", label: "Bottom right" },
];

export function resolveMusicAnchorStyle(
  anchor: CustomMusicAnchor,
  freeX: number,
  freeY: number,
  cardRect: { x: number; y: number; w: number; h: number },
  gap = 16,
  pad = CUSTOM_STAGE_PAD,
  playerStyle?: ProfileConfig["music"]["playerStyle"]
): React.CSSProperties {
  const isCompactPill = playerStyle === "volume-only" || playerStyle === "controls-only";
  const matchedWidth = isCompactPill ? undefined : Math.max(260, Math.min(cardRect.w, 460));

  switch (anchor) {
    case "above-container":
      return {
        position: "absolute",
        left: Math.round(cardRect.x + cardRect.w / 2),
        top: Math.round(cardRect.y - gap),
        width: matchedWidth,
        transform: "translate(-50%, -100%)",
      };
    case "below-container":
      return {
        position: "absolute",
        left: Math.round(cardRect.x + cardRect.w / 2),
        top: Math.round(cardRect.y + cardRect.h + gap),
        width: matchedWidth,
        transform: "translateX(-50%)",
      };
    case "center":
      return {
        position: "absolute",
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
      };
    case "top-left":
      return { position: "absolute", left: pad, top: pad };
    case "top-center":
      return {
        position: "absolute",
        left: "50%",
        top: pad,
        transform: "translateX(-50%)",
      };
    case "top-right":
      return { position: "absolute", right: pad, top: pad };
    case "bottom-left":
      return { position: "absolute", left: pad, bottom: pad };
    case "bottom-center":
      return {
        position: "absolute",
        left: "50%",
        bottom: pad,
        transform: "translateX(-50%)",
      };
    case "bottom-right":
      return { position: "absolute", right: pad, bottom: pad };
    case "free":
    default:
      return {
        position: "absolute",
        left: Math.round(freeX),
        top: Math.round(freeY),
      };
  }
}

export function resolveMusicAnchorCoords(
  anchor: CustomMusicAnchor,
  musicW: number,
  musicH: number,
  freeX: number,
  freeY: number,
  cardRect: { x: number; y: number; w: number; h: number },
  gap = 16
): { x: number; y: number } {
  if (anchor === "above-container") {
    return {
      x: Math.round(cardRect.x + (cardRect.w - musicW) / 2),
      y: Math.max(8, Math.round(cardRect.y - musicH - gap)),
    };
  }
  if (anchor === "below-container") {
    return {
      x: Math.round(cardRect.x + (cardRect.w - musicW) / 2),
      y: Math.min(CUSTOM_STAGE_H - musicH - 8, Math.round(cardRect.y + cardRect.h + gap)),
    };
  }
  return resolveAnchorCoords(anchor, musicW, musicH, freeX, freeY);
}

export function resolveAnchorCoords(
  anchor: CustomCanvasAnchor,
  boxW: number,
  boxH: number,
  freeX: number,
  freeY: number,
  stageW = CUSTOM_STAGE_W,
  stageH = CUSTOM_STAGE_H,
  pad = CUSTOM_STAGE_PAD
): { x: number; y: number } {
  switch (anchor) {
    case "center":
      return {
        x: Math.round((stageW - boxW) / 2),
        y: Math.round((stageH - boxH) / 2),
      };
    case "top-left":
      return { x: pad, y: pad };
    case "top-center":
      return { x: Math.round((stageW - boxW) / 2), y: pad };
    case "top-right":
      return { x: Math.max(pad, stageW - boxW - pad), y: pad };
    case "bottom-left":
      return { x: pad, y: Math.max(pad, stageH - boxH - pad) };
    case "bottom-center":
      return {
        x: Math.round((stageW - boxW) / 2),
        y: Math.max(pad, stageH - boxH - pad),
      };
    case "bottom-right":
      return {
        x: Math.max(pad, stageW - boxW - pad),
        y: Math.max(pad, stageH - boxH - pad),
      };
    case "free":
    default:
      return {
        x: Math.round(freeX),
        y: Math.round(freeY),
      };
  }
}

/**
 * Split visible socials into links that still sit in the flexible group and
 * links that are separated as individually positioned canvas items.
 * - `linksGrouped: false` means every link is individual (legacy full split).
 * - `linksGrouped: true` + `separatedLinkIds` allows separating only some.
 */
export function resolveCanvasLinkGroups<T extends { id: string }>(
  canvas: Pick<CustomCanvasConfig, "linksGrouped" | "separatedLinkIds">,
  socials: T[]
): { grouped: T[]; separated: T[] } {
  if (!canvas.linksGrouped) {
    return { grouped: [], separated: socials };
  }
  const separatedSet = new Set(canvas.separatedLinkIds ?? []);
  return {
    grouped: socials.filter((s) => !separatedSet.has(s.id)),
    separated: socials.filter((s) => separatedSet.has(s.id)),
  };
}

export function buildDefaultCustomCanvas(config: ProfileConfig): CustomCanvasConfig {
  const cardW = 500;
  const cardH = 340;
  const visibleSocials = config.socials.filter((s) => s.visible);
  const items: Record<string, CustomCanvasItem> = {
    avatar: { x: 206, y: 24, w: 88, h: 88, z: 4 },
    name: { x: 110, y: 122, w: 280, z: 4 },
    badges: { x: 120, y: 162, w: 260, z: 4 },
    bio: { x: 70, y: 198, w: 360, z: 4 },
    links: { x: 90, y: 246, w: 320, z: 5 },
    views: { x: 18, y: 300, w: 110, z: 3 },
  };

  const position = config.appearance.shareButtonPosition ?? "top-right";
  const inset = config.appearance.shareButtonOffset ?? 12;
  const buttonSize = (config.appearance.shareButtonIconSize ?? 12) + 12;
  items.share = {
    x: position.endsWith("left") ? inset : cardW - inset - buttonSize,
    y: position.startsWith("bottom") ? cardH - inset - buttonSize : inset,
    z: 21,
  };

  // Pre-seed individual link coordinates cleanly centered in a row for seamless ungroup
  const count = visibleSocials.length;
  const spacing = 48;
  const startX = Math.max(24, Math.round((cardW - Math.max(1, count) * spacing) / 2));
  visibleSocials.forEach((s, idx) => {
    items[`link:${s.id}`] = {
      x: Math.min(cardW - 56, startX + idx * spacing),
      y: 258,
      w: 40,
      h: 40,
      z: 5,
    };
  });

  return {
    enabled: false,
    cardAnchor: "center",
    cardX: Math.round((CUSTOM_STAGE_W - cardW) / 2),
    cardY: Math.round((CUSTOM_STAGE_H - cardH) / 2),
    cardW,
    cardH,
    linksGrouped: true,
    separatedLinkIds: [],
    musicAnchor: "bottom-left",
    musicX: CUSTOM_STAGE_PAD,
    musicY: CUSTOM_STAGE_H - 110,
    items,
  };
}

export function resolveCustomCanvas(config: ProfileConfig): CustomCanvasConfig {
  const defaults = buildDefaultCustomCanvas(config);
  const saved = config.customCanvas;
  if (!saved) return defaults;
  return {
    ...defaults,
    ...saved,
    items: {
      ...defaults.items,
      ...(saved.items ?? {}),
    },
  };
}

export type CanvasItemBase =
  | "avatar"
  | "share"
  | "name"
  | "badges"
  | "bio"
  | "meta"
  | "links"
  | "views"
  | "link"
  | "unknown";

export interface CanvasItemKeyInfo {
  /** Logical element type (variant keys resolve to their base). */
  base: CanvasItemBase;
  /** Variant id when the key was created with Ctrl+C/Ctrl+V or Duplicate. */
  variantId: string | null;
  /** Social link id for individual `link:<socialId>` items/variants. */
  socialId?: string;
}

const CANVAS_BASE_IDS = new Set(["avatar", "name", "badges", "bio", "meta", "links", "views", "share"]);

/**
 * Parse a canvas item key into its logical base element plus optional variant
 * id and social link id:
 * - `bio`, `badges`, `links`, `name`, `views` -> base element
 * - `bio:<variantId>`, `badges:<variantId>`, `links:<variantId>`, ... -> variant
 * - `link:<socialId>` -> separated single social link
 * - `link:<socialId>:<variantId>` -> variant of a separated single social link
 */
export function parseCanvasItemKey(key: string): CanvasItemKeyInfo {
  if (CANVAS_BASE_IDS.has(key)) {
    return { base: key as CanvasItemBase, variantId: null };
  }
  if (key.startsWith("link:")) {
    const rest = key.slice(5);
    const sep = rest.indexOf(":");
    if (sep === -1) {
      return { base: "link", variantId: null, socialId: rest };
    }
    return {
      base: "link",
      variantId: rest.slice(sep + 1) || null,
      socialId: rest.slice(0, sep),
    };
  }
  for (const base of ["name", "badges", "bio", "links", "views"] as const) {
    if (key.startsWith(`${base}:`)) {
      const variantId = key.slice(base.length + 1);
      return { base, variantId: variantId || null };
    }
  }
  return { base: "unknown", variantId: null };
}

export function isVariantKey(key: string): boolean {
  return parseCanvasItemKey(key).variantId !== null;
}

/** Badges actually rendered by a badge element, honoring its per-item selection. */
export function selectBadgesForItem<T extends { id: string }>(
  item: CustomCanvasItem | undefined,
  badges: T[]
): T[] {
  const ids = item?.style?.badgeIds;
  if (ids === undefined) return badges;
  const chosen = new Set(ids);
  return badges.filter((b) => chosen.has(b.id));
}

/**
 * Links rendered by a links group/variant. Without an explicit `linkIds`
 * selection it keeps the legacy grouped-link behavior.
 */
export function selectLinksForItem<T extends { id: string }>(
  item: CustomCanvasItem | undefined,
  visibleSocials: T[],
  grouped: T[]
): T[] {
  const ids = item?.style?.linkIds;
  if (ids === undefined) return grouped;
  const chosen = new Set(ids);
  return visibleSocials.filter((s) => chosen.has(s.id));
}

export function buildItemBoxStyle(item?: CustomCanvasItem): React.CSSProperties {
  const s = item?.style;
  if (!s) return {};
  const out: React.CSSProperties = {};
  if (s.textColor && s.textColor !== "original") out.color = s.textColor;
  const bgOp = s.bgOpacity ?? 0;
  if (bgOp > 0.005) {
    const rgb = hexToRgbTriplet(s.bgColor || "#0b0b0f", "11, 11, 15");
    out.backgroundColor = `rgba(${rgb}, ${bgOp})`;
  }
  const bOp = s.borderOpacity ?? 0;
  if (bOp > 0.005) {
    out.border = `1px solid rgba(255, 255, 255, ${bOp})`;
  }
  if ((s.blur ?? 0) > 0) {
    out.backdropFilter = `blur(${s.blur}px)`;
    out.WebkitBackdropFilter = `blur(${s.blur}px)`;
  }
  if (s.radius !== undefined) {
    out.borderRadius = `${s.radius}px`;
  }
  return { ...out, ...canvasTransformStyle(s) };
}
