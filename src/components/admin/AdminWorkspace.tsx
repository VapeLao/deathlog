"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Award,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Disc3,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Headphones,
  HelpCircle,
  History,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  Loader2,
  Lock,
  LogOut,
  Menu,
  Monitor,
  Music,
  Palette,
  Play,
  Plus,
  Rocket,
  RotateCcw,
  Save,
  Search,
  Share2,
  Shield,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from "lucide-react";
import { ColorField, ToggleRow } from "@/components/studio/StudioControls";
import {
  AnalyticsSummary,
  ContainerStyle,
  CustomBadge,
  DiscordPresenceData,
  MediaAsset,
  MusicPlaylist,
  MusicTrack,
  ProfileConfig,
  ProfileVersion,
  SocialLink,
} from "@/lib/types";
import {
  BADGE_ICONS,
  BadgeVectorIcon,
  SOCIAL_PLATFORMS,
  SocialPlatformIcon,
} from "@/components/icons/BrandIcons";
import { LiveActivityStrip } from "@/components/profile/LiveActivityStrip";
import { ProfileExperience } from "@/components/profile/ProfileExperience";
import { AnalyticsPanel } from "./AnalyticsPanel";
import { FileUploadSlot, uploadStudioFile } from "./FileUploadSlot";
import { FriendsManagerPanel } from "./FriendsManagerPanel";
import { TotpSecurityCard } from "./TotpSecurityCard";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";
import { MemberOverviewPanel } from "@/components/studio/MemberOverviewPanel";
import { MemberBadgesPanel } from "@/components/studio/MemberBadgesPanel";
import { MemberSettingsPanel } from "@/components/studio/MemberSettingsPanel";
import { MemberAnalyticsPanel } from "@/components/studio/MemberAnalyticsPanel";
import { MemberMetadataPanel } from "@/components/studio/MemberMetadataPanel";
import { MemberWidgetsPanel } from "@/components/studio/MemberWidgetsPanel";
import { MemberLinksPanel } from "@/components/studio/MemberLinksPanel";
import { ContainerStyleEditor } from "@/components/studio/ContainerStyleEditor";
import { MusicClipEditor } from "@/components/studio/MusicClipEditor";
import {
  MusicPlayerStyleGrid,
  MusicPositionGrid,
} from "@/components/studio/CustomizePreviews";
import { CustomCanvasStudio } from "@/components/studio/CustomCanvasStudio";
import { AutoLivePreviewDock } from "@/components/studio/StudioPreviewAndAccordions";
import { CommandPaletteModal, ProfileWidgetModal } from "@/components/studio/StudioModals";
import { parseMusicEmbedUrl } from "@/lib/music-embed";
import { translateStudioText, useStudioLang } from "@/lib/studio-i18n";
import { StudioI18nBridge } from "@/components/studio/StudioI18nBridge";
import type {
  DiscordLinkCodeInfo,
  MemberReferralSummary,
  MemberSessionSummary,
  OfficialBadgeId,
} from "@/lib/member-store";

interface BootstrapProps {
  mode?: "owner" | "member";
  apiBase?: string;
  initialTab?: TabId;
  lockedSlug?: string;
  memberPlan?: "free" | "premium";
  memberStaffRole?: "none" | "moderator" | "founder";
  maxStorageMb?: number;
  memberUid?: number;
  memberEmail?: string;
  memberOauthProvider?: string;
  memberDiscordVerified?: boolean;
  memberDiscordVerifiedId?: string;
  memberDiscordUsername?: string;
  memberDiscordAvatarUrl?: string;
  memberDiscordInGuild?: boolean;
  memberActiveLinkCode?: DiscordLinkCodeInfo | null;
  memberActiveSessions?: MemberSessionSummary[];
  memberOfficialBadges?: OfficialBadgeId[];
  memberHiddenBadges?: OfficialBadgeId[];
  memberReferrals?: MemberReferralSummary;
  owner: string;
  draft: ProfileConfig;
  publishedVersion: number;
  hasUnpublishedChanges: boolean;
  storageEngine: string;
  assets: MediaAsset[];
  versions: ProfileVersion[];
  analytics: AnalyticsSummary;
}

export type MemberSectionTabId =
  | "home"
  | "overview"
  | "badges"
  | "security"
  | "custom"
  | "music"
  | "metadata"
  | "widgets"
  | "socials";

type TabId = MemberSectionTabId | "discord" | "friends";

const MEMBER_TAB_META: Record<MemberSectionTabId, { path: string; section: string }> = {
  home: { path: "/overview", section: "overview" },
  overview: { path: "/analytics", section: "analytics" },
  badges: { path: "/badges", section: "badges" },
  security: { path: "/settings", section: "settings" },
  custom: { path: "/Custom", section: "Custom" },
  music: { path: "/music", section: "music" },
  metadata: { path: "/metadata", section: "metadata" },
  widgets: { path: "/widgets", section: "widgets" },
  socials: { path: "/links", section: "links" },
};

const PATH_TO_MEMBER_TAB: Record<string, MemberSectionTabId> = {
  "/overview": "home",
  "/account": "home",
  "/analytics": "overview",
  "/badges": "badges",
  "/settings": "security",
  "/interface": "custom",
  "/custom": "custom",
  "/Custom": "custom",
  "/profile": "custom",
  "/colors": "custom",
  "/background": "custom",
  "/music": "music",
  "/metadata": "metadata",
  "/widgets": "widgets",
  "/links": "socials",
};

const ELEVATED_CARD_TABS = new Set<TabId>([
  "home",
  "overview",
  "badges",
  "security",
  "custom",
  "music",
  "socials",
  "widgets",
  "metadata",
]);

const AUTO_SAVE_STORAGE_KEY = "dl_auto_save";
const AUTO_SAVE_DELAY_MS = 900;

function DiscordNavIcon({ className }: { className?: string }) {
  return <SocialPlatformIcon platform="discord" className={className} />;
}

const TIMEZONE_PRESETS: { value: string; label: string }[] = [
  { value: "Europe/Madrid", label: "Madrid / España (CET/CEST)" },
  { value: "Atlantic/Canary", label: "Islas Canarias (WET)" },
  { value: "America/Mexico_City", label: "Ciudad de México (CST)" },
  { value: "America/Tijuana", label: "Tijuana / Baja California (PST)" },
  { value: "America/Bogota", label: "Bogotá / Colombia (COT)" },
  { value: "America/Lima", label: "Lima / Perú (PET)" },
  { value: "America/Santiago", label: "Santiago / Chile (CLT)" },
  { value: "America/Argentina/Buenos_Aires", label: "Buenos Aires / Argentina (ART)" },
  { value: "America/Caracas", label: "Caracas / Venezuela (VET)" },
  { value: "America/Guayaquil", label: "Quito / Ecuador (ECT)" },
  { value: "America/Santo_Domingo", label: "Santo Domingo / Rep. Dominicana (AST)" },
  { value: "America/New_York", label: "New York / Miami (EST/EDT)" },
  { value: "America/Chicago", label: "Chicago / Dallas (CST/CDT)" },
  { value: "America/Los_Angeles", label: "Los Angeles / California (PST/PDT)" },
  { value: "America/Sao_Paulo", label: "São Paulo / Brasil (BRT)" },
  { value: "Europe/London", label: "London / UK (GMT/BST)" },
  { value: "Europe/Paris", label: "Paris / Berlin / Rome (CET)" },
  { value: "Asia/Tokyo", label: "Tokyo / Japan (JST)" },
  { value: "UTC", label: "UTC (Universal Time)" },
];

const TABS: {
  id: TabId;
  label: string;
  group: "Dashboard" | "Design" | "Content" | "System";
  color: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "overview", label: "Overview", group: "Dashboard", color: "#0A84FF", icon: BarChart3 },
  { id: "custom", label: "Custom", group: "Design", color: "#FF9F0A", icon: Palette },
  { id: "socials", label: "Social Links", group: "Content", color: "#64D2FF", icon: Link2 },
  { id: "badges", label: "Badges", group: "Content", color: "#FF375F", icon: Award },
  { id: "discord", label: "Discord Live", group: "Content", color: "#5865F2", icon: DiscordNavIcon },
  { id: "music", label: "Music", group: "Content", color: "#FF2D55", icon: Music },
  { id: "friends", label: "Users", group: "System", color: "#32ADE6", icon: Users },
  { id: "security", label: "Security & 2FA", group: "System", color: "#8E8E93", icon: Shield },
];

export function AdminWorkspace(initial: BootstrapProps) {
  const mode = initial.mode ?? "owner";
  const isOwner = mode === "owner";
  const ownerTrackingAccount =
    isOwner || initial.memberStaffRole === "founder" || initial.memberUid === 1;
  useEffect(() => {
    try {
      const savedHex = localStorage.getItem("dl_icon_theme_hex");
      if (savedHex && /^#[0-9A-F]{6}$/i.test(savedHex)) {
        const clean = savedHex.toUpperCase();
        document.documentElement.dataset.iconTheme = clean === "#FFFFFF" ? "default" : "custom";
        document.documentElement.style.setProperty("--studio-icon-accent", clean);
        const r = parseInt(clean.slice(1, 3), 16);
        const g = parseInt(clean.slice(3, 5), 16);
        const b = parseInt(clean.slice(5, 7), 16);
        document.documentElement.style.setProperty("--studio-icon-glow", `rgba(${r}, ${g}, ${b}, 0.55)`);
      } else {
        const saved = localStorage.getItem("dl_icon_theme");
        if (saved) document.documentElement.dataset.iconTheme = saved;
      }
    } catch {
      // ignore
    }
  }, []);

  const [playlistImportUrl, setPlaylistImportUrl] = useState("");
  const [importingPlaylist, setImportingPlaylist] = useState(false);
  const [musicAddOpen, setMusicAddOpen] = useState(false);
  const [musicUploading, setMusicUploading] = useState(false);
  const [musicUploadPct, setMusicUploadPct] = useState<number | null>(null);
  const [musicDragOver, setMusicDragOver] = useState(false);
  const [editingMusicTrackId, setEditingMusicTrackId] = useState<string | null>(null);
  const [showAllMusicTracks, setShowAllMusicTracks] = useState(false);

  const normalizeTrackUrlKey = (raw: string): string => {
    const trimmed = raw.trim();
    if (!trimmed) return "";
    try {
      const u = new URL(trimmed);
      const host = u.hostname.replace(/^www\./i, "").toLowerCase();
      if (host === "youtu.be") {
        const vid = u.pathname.replace(/^\/+/, "").split("/")[0];
        if (vid) return `yt:${vid}`;
      }
      if (host.endsWith("youtube.com") || host === "music.youtube.com") {
        const vid = u.searchParams.get("v");
        if (vid) return `yt:${vid}`;
      }
      const cleanPath = u.pathname.replace(/\/+$/, "").toLowerCase();
      return `${host}${cleanPath}`;
    } catch {
      return trimmed.toLowerCase().replace(/\/+$/, "");
    }
  };
  const musicFileInputRef = useRef<HTMLInputElement | null>(null);

  const handleImportPlaylist = async () => {
    const targetUrl = playlistImportUrl.trim();
    if (!targetUrl) return;

    const isCollectionUrl =
      /open\.spotify\.com\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:playlist|album)\//i.test(targetUrl) ||
      /(?:youtube\.com|youtu\.be)\/.*(?:[?&]list=|\/playlist)/i.test(targetUrl) ||
      /soundcloud\.com\/[^/]+\/sets\//i.test(targetUrl);

    if (!isCollectionUrl) {
      const parsed = parseMusicEmbedUrl(targetUrl);
      if (!parsed) {
        notify("Paste a valid Spotify, SoundCloud, or YouTube link.", "err");
        return;
      }
      const targetKey = normalizeTrackUrlKey(targetUrl);
      const alreadyByUrl = (config.music.embedTracks ?? []).some(
        (t) => t.url.trim() && normalizeTrackUrlKey(t.url) === targetKey
      );
      if (alreadyByUrl) {
        notify("This song is already in your tracks.", "err");
        return;
      }
      setImportingPlaylist(true);
      try {
        const metaRes = await fetch(`/api/public/music-meta?url=${encodeURIComponent(targetUrl)}`);
        const meta = (metaRes.ok ? await metaRes.json().catch(() => null) : null) as {
          ok?: boolean;
          title?: string;
          artist?: string;
          coverUrl?: string;
        } | null;
        const resolvedTitle = meta?.title?.trim() || parsed.label;
        const resolvedArtist = meta?.artist?.trim() || "";
        const normTitle = resolvedTitle.toLowerCase();
        const normArtist = resolvedArtist.toLowerCase();
        const alreadyByMeta =
          normTitle.length > 0 &&
          normArtist.length > 0 &&
          ((config.music.embedTracks ?? []).some(
            (t) =>
              t.title.trim().toLowerCase() === normTitle &&
              (t.artist ?? "").trim().toLowerCase() === normArtist
          ) ||
            activePlaylist.tracks.some(
              (t) =>
                t.title.trim().toLowerCase() === normTitle &&
                t.artist.trim().toLowerCase() === normArtist
            ));
        if (alreadyByMeta) {
          notify("This song is already in your tracks.", "err");
          return;
        }
        const newEntry = {
          id: `et-${Math.random().toString(36).slice(2, 8)}`,
          title: resolvedTitle,
          artist: resolvedArtist,
          coverUrl: meta?.coverUrl?.trim() || "",
          url: targetUrl,
        };
        patch((p) => {
          const existing = (p.music.embedTracks ?? []).filter((t) => t.url.trim().length > 0);
          if (existing.some((t) => normalizeTrackUrlKey(t.url) === targetKey)) return p;
          const existingUploads = p.music.playlists.reduce((n, pl) => n + pl.tracks.length, 0);
          const hadNoTracks =
            existing.length + existingUploads + (p.music.embedUrl?.trim() && existing.length === 0 ? 1 : 0) === 0;
          const merged = [...existing, newEntry].slice(0, 50);
          return {
            ...p,
            music: {
              ...p.music,
              showPlayer: true,
              playerStyle: hadNoTracks ? "invisible" : (p.music.playerStyle ?? "invisible"),
              sourceMode: "embed",
              embedTracks: merged,
              embedUrl: merged[0]?.url ?? "",
            },
          };
        });
        setPlaylistImportUrl("");
        setMusicAddOpen(false);
      } catch {
        notify("Could not add that link.", "err");
      } finally {
        setImportingPlaylist(false);
      }
      return;
    }

    setImportingPlaylist(true);
    try {
      const res = await fetch("/studio/api/music/import-playlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: targetUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !Array.isArray(data.tracks) || data.tracks.length === 0) {
        notify(data.error || "Could not import playlist.", "err");
        return;
      }
      const imported = data.tracks as Array<{
        id: string;
        title: string;
        artist?: string;
        coverUrl?: string;
        url: string;
      }>;
      const existingKeys = new Set(
        (config.music.embedTracks ?? [])
          .filter((t) => t.url.trim().length > 0)
          .map((t) => normalizeTrackUrlKey(t.url))
      );
      const uniqueImported = imported.filter((t) => {
        const key = normalizeTrackUrlKey(t.url);
        if (!key || existingKeys.has(key)) return false;
        existingKeys.add(key);
        return true;
      });
      if (uniqueImported.length === 0) {
        notify("These songs are already in your tracks.", "err");
        return;
      }
      patch((p) => {
        const existing = (p.music.embedTracks ?? []).filter((t) => t.url.trim().length > 0);
        const existingUploads = p.music.playlists.reduce((n, pl) => n + pl.tracks.length, 0);
        const hadNoTracks =
          existing.length + existingUploads + (p.music.embedUrl?.trim() && existing.length === 0 ? 1 : 0) === 0;
        const merged = [...existing, ...uniqueImported].slice(0, 50);
        return {
          ...p,
          music: {
            ...p.music,
            showPlayer: true,
            playerStyle: hadNoTracks ? "invisible" : (p.music.playerStyle ?? "invisible"),
            sourceMode: "embed",
            embedTracks: merged,
            embedUrl: merged[0]?.url ?? "",
          },
        };
      });
      setPlaylistImportUrl("");
      setMusicAddOpen(false);
    } catch {
      notify("Failed to reach playlist importer.", "err");
    } finally {
      setImportingPlaylist(false);
    }
  };

  const handleDirectAudioUpload = async (file: File) => {
    const cleanTitle = file.name.replace(/\.[^.]+$/, "").trim().slice(0, 200) || "Untitled Track";
    const normTitle = cleanTitle.toLowerCase();
    const duplicateUpload = activePlaylist.tracks.some(
      (t) => t.title.trim().toLowerCase() === normTitle
    );
    if (duplicateUpload) {
      notify("This song is already in your tracks.", "err");
      return;
    }
    setMusicUploading(true);
    setMusicUploadPct(null);
    try {
      const result = await uploadStudioFile({
        file,
        category: "audio",
        apiBase,
        onProgress: setMusicUploadPct,
      });
      if (result.error || !result.asset) {
        notify(result.error || "Upload failed.", "err");
        return;
      }
      const uploadedAsset = result.asset;
      setAssets((prev) => [uploadedAsset, ...prev]);
      const newTrack: MusicTrack = {
        id: "trk-" + Math.random().toString(36).slice(2, 9),
        title: cleanTitle,
        artist: "",
        audioUrl: uploadedAsset.url,
        coverUrl: "",
        order: activePlaylist.tracks.length,
      };
      patch((p) => {
        const existingEmbeds = (p.music.embedTracks ?? []).filter((t) => t.url.trim().length > 0).length;
        const existingUploads = p.music.playlists.reduce((n, pl) => n + pl.tracks.length, 0);
        const hadNoTracks =
          existingEmbeds + existingUploads + (p.music.embedUrl?.trim() && existingEmbeds === 0 ? 1 : 0) === 0;
        const playlists =
          p.music.playlists.length > 0
            ? p.music.playlists.map((pl) =>
                pl.id === p.music.activePlaylistId
                  ? { ...pl, tracks: [...pl.tracks, newTrack] }
                  : pl
              )
            : [
                {
                  id: p.music.activePlaylistId || "pl-main",
                  name: "Main Playlist",
                  enabled: true,
                  defaultVolume: 0.65,
                  shuffle: false,
                  repeat: "all" as const,
                  tracks: [newTrack],
                },
              ];
        return {
          ...p,
          music: {
            ...p.music,
            showPlayer: true,
            playerStyle: hadNoTracks ? "invisible" : (p.music.playerStyle ?? "invisible"),
            sourceMode: "upload",
            playlists,
          },
        };
      });
      setMusicAddOpen(false);
    } finally {
      setMusicUploading(false);
      setMusicUploadPct(null);
    }
  };

  const hasPremium = isOwner || initial.memberPlan === "premium";
  const apiBase = initial.apiBase ?? "/studio/api";
  const visibleTabs = isOwner ? TABS : TABS.filter((t) => t.id !== "friends");

  const { lang, t } = useStudioLang();
  const langRef = useRef(lang);
  langRef.current = lang;
  const [config, setConfig] = useState<ProfileConfig>(initial.draft);
  const [savedSnapshot, setSavedSnapshot] = useState<ProfileConfig>(initial.draft);
  const configRef = useRef(config);
  configRef.current = config;
  const editVersionRef = useRef(0);
  const autoSaveEpochRef = useRef(0);
  const autoSaveInFlightRef = useRef(false);
  const autoSaveQueuedRef = useRef(false);
  const autoSaveAbortRef = useRef<AbortController | null>(null);
  const [tab, setTab] = useState<TabId>(initial.initialTab ?? (isOwner ? "custom" : "home"));
  const [publishedVersion, setPublishedVersion] = useState(initial.publishedVersion);
  const hydratedEmbedUrlsRef = useRef<Set<string>>(new Set());

  // Auto-hydrate missing cover art / artist on embed tracks (e.g. imported playlists)
  // so PLAYER STYLE previews and track rows always show real cover images.
  useEffect(() => {
    if (tab !== "music") return;
    const tracks = config.music.embedTracks ?? [];
    if (tracks.length === 0) return;
    let cancelled = false;
    const toFetch = tracks.filter((tr) => {
      const u = tr.url.trim();
      if (!u || !parseMusicEmbedUrl(u)) return false;
      if (hydratedEmbedUrlsRef.current.has(u)) return false;
      return !tr.coverUrl?.trim() || !tr.artist?.trim();
    });

    toFetch.forEach((tr) => {
      const u = tr.url.trim();
      hydratedEmbedUrlsRef.current.add(u);
      fetch(`/api/public/music-meta?url=${encodeURIComponent(u)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((meta: { ok?: boolean; title?: string; artist?: string; coverUrl?: string } | null) => {
          if (cancelled || !meta?.ok) return;
          setConfig((prev) => {
            const list = prev.music.embedTracks ?? [];
            let changed = false;
            const nextList = list.map((item) => {
              if (item.url.trim() !== u) return item;
              const nextCover = item.coverUrl?.trim() || meta.coverUrl || "";
              const nextArtist = item.artist?.trim() || meta.artist || "";
              const nextTitle = item.title?.trim() || meta.title || "";
              if (
                nextCover === (item.coverUrl ?? "") &&
                nextArtist === (item.artist ?? "") &&
                nextTitle === (item.title ?? "")
              ) {
                return item;
              }
              changed = true;
              editVersionRef.current += 1;
              return { ...item, title: nextTitle, artist: nextArtist, coverUrl: nextCover };
            });
            if (!changed) return prev;
            return { ...prev, music: { ...prev.music, embedTracks: nextList } };
          });
        })
        .catch(() => {});
    });

    return () => {
      cancelled = true;
    };
  }, [tab, config.music.embedTracks]);

  const [pendingLeaveTab, setPendingLeaveTab] = useState<TabId | null>(null);
  const [leavePromptOpen, setLeavePromptOpen] = useState(false);
  const [saveBarShake, setSaveBarShake] = useState(0);

  const commitTabSwitch = (nextTab: TabId) => {
    setPendingLeaveTab(null);
    setLeavePromptOpen(false);
    setTab(nextTab);
    if (!isOwner && typeof window !== "undefined") {
      const meta = MEMBER_TAB_META[nextTab as MemberSectionTabId];
      if (meta) {
        if (window.location.pathname !== meta.path) {
          window.history.pushState({ tab: nextTab }, "", meta.path);
        }
        document.title = `deathlog ┃ ${meta.section}`;
      }
    }
  };

  const selectTab = (nextTab: TabId) => {
    if (!isOwner && dirty && !autoSave && nextTab !== tab) {
      setPendingLeaveTab(nextTab);
      setLeavePromptOpen(true);
      setSaveBarShake((n) => n + 1);
      return;
    }
    commitTabSwitch(nextTab);
  };

  useEffect(() => {
    if (isOwner) return;
    const activeMeta = MEMBER_TAB_META[tab as MemberSectionTabId];
    if (activeMeta) {
      document.title = `deathlog ┃ ${activeMeta.section}`;
    }
    const onPopState = () => {
      const mapped = PATH_TO_MEMBER_TAB[window.location.pathname];
      if (mapped) {
        setTab(mapped);
        document.title = `deathlog ┃ ${MEMBER_TAB_META[mapped].section}`;
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [isOwner, tab]);

  const activeMemberSection =
    MEMBER_TAB_META[tab as MemberSectionTabId]?.section ?? "account";
  // `dirty` tracks local edits made in this session; a draft that was already saved
  // (but not published yet) is not an unsaved change.
  const [dirty, setDirty] = useState(false);
  const [autoSave, setAutoSaveState] = useState(true);
  const autoSaveRef = useRef(true);
  autoSaveRef.current = autoSave;
  const [autoSaveTick, setAutoSaveTick] = useState(0);
  const [versions, setVersions] = useState<ProfileVersion[]>(initial.versions);
  const [assets, setAssets] = useState<MediaAsset[]>(initial.assets);
  const [discordVerified, setDiscordVerified] = useState(Boolean(initial.memberDiscordVerified));
  const [discordVerifiedId, setDiscordVerifiedId] = useState(initial.memberDiscordVerifiedId ?? "");
  const [discordUsername, setDiscordUsername] = useState(initial.memberDiscordUsername ?? "");
  const [discordAvatarUrl, setDiscordAvatarUrl] = useState(initial.memberDiscordAvatarUrl ?? "");
  const [discordInGuild, setDiscordInGuild] = useState(Boolean(initial.memberDiscordInGuild));

  const [showPreview, setShowPreview] = useState(true);
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [previewMobile, setPreviewMobile] = useState(false);
  const [previewIntro, setPreviewIntro] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [widgetModalOpen, setWidgetModalOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(true);
  const [customizeMenuOpen, setCustomizeMenuOpen] = useState(true);

  useEffect(() => {
    if (isOwner) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOwner]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(AUTO_SAVE_STORAGE_KEY);
      // Auto save is on by default; only an explicit "0"/"false" disables it.
      const enabled = saved !== "0" && saved !== "false";
      setAutoSaveState(enabled);
      autoSaveRef.current = enabled;
    } catch {
      // ignore storage access errors
    }
  }, []);

  const handleShareProfile = async () => {
    const slug = initial.lockedSlug || config.profile.username;
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/${slug}`
        : `https://deathlog.lol/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      notify(`Copied ${publicProfileLabel}`);
    } catch {
      notify(url);
    }
  };

  const publicProfileHref = `/${isOwner ? config.profile.username : initial.lockedSlug || config.profile.username}`;
  const publicProfileLabel = `deathlog.lol/${
    isOwner ? config.profile.username : initial.lockedSlug || config.profile.username
  }`;

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [editTick, setEditTick] = useState(0);
  const [toast, setToast] = useState<{ msg: string; kind: "ok" | "err" } | null>(null);

  // Tags input helper
  const [tagDraft, setTagDraft] = useState("");
  // Discord live test state
  const [discordTest, setDiscordTest] = useState<DiscordPresenceData | null>(null);
  const [testingDiscord, setTestingDiscord] = useState(false);
  // Password rotation state
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");

  const handleTestDiscord = async () => {
    const id = config.discord?.userId?.trim();
    if (!id || !/^\d{17,20}$/.test(id)) {
      notify("Enter a valid 17–20 digit Discord User ID first", "err");
      return;
    }
    setTestingDiscord(true);
    try {
      const res = await fetch(
        `${apiBase}/discord?userId=${encodeURIComponent(id)}&fresh=1`,
        { cache: "no-store" }
      );
      const data: DiscordPresenceData = await res.json();
      setDiscordTest(data);
      if (data.ok) {
        notify(`Connected to Discord: @${data.username} (${data.status})`);
      } else {
        notify(data.error || "Could not fetch Discord presence", "err");
      }
    } catch {
      notify("Network error checking Discord", "err");
    } finally {
      setTestingDiscord(false);
    }
  };

  const notify = (msg: string, kind: "ok" | "err" = "ok") => {
    const localized = translateStudioText(langRef.current, msg);
    setToast({ msg: localized, kind });
    setTimeout(() => setToast((cur) => (cur?.msg === localized ? null : cur)), 3200);
  };

  const handleAutoSaveChange = (next: boolean) => {
    autoSaveRef.current = next;
    setAutoSaveState(next);
    try {
      window.localStorage.setItem(AUTO_SAVE_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore storage access errors
    }
    if (next) {
      setLeavePromptOpen(false);
      setPendingLeaveTab(null);
    }
  };

  const patch = (updater: (prev: ProfileConfig) => ProfileConfig) => {
    editVersionRef.current += 1;
    setConfig((prev) => updater(prev));
    setDirty(true);
    setEditTick((n) => n + 1);
  };

  const invalidateAutoSave = () => {
    autoSaveEpochRef.current += 1;
    autoSaveAbortRef.current?.abort();
    autoSaveAbortRef.current = null;
    autoSaveQueuedRef.current = false;
  };

  const handleSaveDraft = async () => {
    if (saving) return;
    invalidateAutoSave();
    setSaving(true);
    const snapshot = configRef.current;
    const versionAtStart = editVersionRef.current;
    try {
      const res = await fetch(`${apiBase}/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: snapshot }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Save failed");
      const savedConfig = (data.config as ProfileConfig | undefined) ?? snapshot;
      setSavedSnapshot(savedConfig);
      if (editVersionRef.current === versionAtStart) {
        if (data.config) {
          configRef.current = data.config;
          setConfig(data.config);
        }
        setDirty(false);
        setLeavePromptOpen(false);
        setPendingLeaveTab(null);
      }
      notify("Draft saved to database");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to save draft", "err");
    } finally {
      setSaving(false);
    }
  };

  const handlePublishNow = async () => {
    // Invalidate any pending/in-flight auto-save so it cannot overwrite the published draft.
    invalidateAutoSave();
    setPublishing(true);
    try {
      const res = await fetch(`${apiBase}/profile`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "publish", config }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Publish failed");
      setPublishedVersion(data.publishedVersion);
      if (data.config) {
        setConfig(data.config);
        setSavedSnapshot(data.config);
      }
      if (data.versions) setVersions(data.versions);
      setDirty(false);
      setLeavePromptOpen(false);
      if (pendingLeaveTab) {
        const next = pendingLeaveTab;
        setPendingLeaveTab(null);
        commitTabSwitch(next);
      }
      notify(`Published live (v${data.publishedVersion})`);
    } catch (err) {
      notify(err instanceof Error ? err.message : "Publish failed", "err");
    } finally {
      setPublishing(false);
    }
  };

  const handleRestoreVersion = async (versionId: string) => {
    invalidateAutoSave();
    const res = await fetch(`${apiBase}/profile`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore", versionId }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Could not restore version", "err");
      return;
    }
    editVersionRef.current += 1;
    setConfig(data.config);
    setDirty(true);
    notify("Version loaded into draft — click Publish to make it live");
  };

  // Auto save: debounce local edits and publish them silently while enabled in Settings.
  useEffect(() => {
    if (isOwner || !autoSave || !dirty || publishing) return;
    const timer = window.setTimeout(async () => {
      if (autoSaveInFlightRef.current) {
        autoSaveQueuedRef.current = true;
        return;
      }
      autoSaveInFlightRef.current = true;
      const controller = new AbortController();
      autoSaveAbortRef.current = controller;
      const epoch = autoSaveEpochRef.current;
      const snapshot = configRef.current;
      const versionAtStart = editVersionRef.current;
      try {
        const res = await fetch(`${apiBase}/profile`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "autosave", config: snapshot }),
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Auto save failed");
        if (autoSaveEpochRef.current !== epoch) {
          autoSaveQueuedRef.current = false;
          return;
        }
        const savedConfig = (data.config as ProfileConfig | undefined) ?? snapshot;
        setSavedSnapshot(savedConfig);
        if (typeof data.publishedVersion === "number") {
          setPublishedVersion(data.publishedVersion);
        }
        if (Array.isArray(data.versions)) {
          setVersions(data.versions as ProfileVersion[]);
        }
        if (editVersionRef.current === versionAtStart) {
          if (data.config) {
            configRef.current = data.config;
            setConfig(data.config);
          }
          setDirty(false);
          setLeavePromptOpen(false);
          setPendingLeaveTab(null);
        } else {
          autoSaveQueuedRef.current = true;
        }
      } catch (err) {
        if (
          autoSaveEpochRef.current === epoch &&
          autoSaveRef.current &&
          !(err instanceof DOMException && err.name === "AbortError")
        ) {
          notify(err instanceof Error ? err.message : "Auto save failed", "err");
        }
      } finally {
        if (autoSaveAbortRef.current === controller) autoSaveAbortRef.current = null;
        autoSaveInFlightRef.current = false;
        if (autoSaveQueuedRef.current && autoSaveEpochRef.current === epoch) {
          autoSaveQueuedRef.current = false;
          setAutoSaveTick((n) => n + 1);
        }
      }
    }, AUTO_SAVE_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [autoSave, dirty, config, publishing, isOwner, apiBase, autoSaveTick]);

  const handleDeleteAsset = async (id: string) => {
    const res = await fetch(`${apiBase}/upload?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) {
      const json = (await res.json().catch(() => null)) as { deletedUrl?: string } | null;
      const targetUrl = json?.deletedUrl || assets.find((a) => a.id === id)?.url || "";
      setAssets((prev) => prev.filter((a) => a.id !== id));
      if (targetUrl) {
        setConfig((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            avatarUrl: prev.profile.avatarUrl === targetUrl ? "" : prev.profile.avatarUrl,
            bannerUrl: prev.profile.bannerUrl === targetUrl ? "" : prev.profile.bannerUrl,
          },
          background: {
            ...prev.background,
            mediaUrl: prev.background.mediaUrl === targetUrl ? "" : prev.background.mediaUrl,
            type:
              prev.background.mediaUrl === targetUrl &&
              (prev.background.type === "image" || prev.background.type === "video")
                ? "gradient"
                : prev.background.type,
          },
          seo: {
            ...prev.seo,
            faviconUrl: prev.seo.faviconUrl === targetUrl ? "" : prev.seo.faviconUrl,
            ogImageUrl: prev.seo.ogImageUrl === targetUrl ? "" : prev.seo.ogImageUrl,
          },
          appearance: {
            ...prev.appearance,
            customCursorUrl:
              prev.appearance.customCursorUrl === targetUrl ? "" : prev.appearance.customCursorUrl,
            customCursorEnabled:
              prev.appearance.customCursorUrl === targetUrl
                ? false
                : prev.appearance.customCursorEnabled,
          },
        }));
      }
      notify("Media file deleted");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${apiBase}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "change-password", currentPassword: curPw, newPassword: newPw }),
    });
    const data = await res.json();
    if (!res.ok) {
      notify(data.error || "Password update failed", "err");
      return;
    }
    setCurPw("");
    setNewPw("");
    notify("Password updated");
  };

  const handleLogout = async () => {
    await fetch(`${apiBase}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "logout" }),
    });
    window.location.reload();
  };

  const handleLogoutAll = async (alsoLockGate = false) => {
    const res = await fetch(`${apiBase}/auth`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: alsoLockGate && isOwner ? "lock-gate" : "logout-all" }),
    });
    if (res.ok) {
      window.location.reload();
    } else {
      notify("Could not revoke sessions", "err");
    }
  };

  const handleExportBackup = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `deathlog-backup-${config.profile.username || "profile"}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Backup JSON downloaded");
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch(`${apiBase}/profile`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config: parsed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid backup JSON");
      editVersionRef.current += 1;
      setConfig(data.config);
      setDirty(true);
      notify("Backup imported into draft — click Publish to make it live");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Failed to import backup JSON", "err");
    }
  };

  const activePlaylist: MusicPlaylist =
    config.music.playlists.find((p) => p.id === config.music.activePlaylistId) ??
    config.music.playlists[0] ?? {
      id: "pl-main",
      name: "Primary Playlist",
      enabled: true,
      defaultVolume: 0.65,
      shuffle: false,
      repeat: "all",
      tracks: [],
    };

  const updateActivePlaylist = (fn: (pl: MusicPlaylist) => MusicPlaylist) => {
    patch((prev) => {
      const exists = prev.music.playlists.some((p) => p.id === activePlaylist.id);
      const list = exists
        ? prev.music.playlists.map((p) => (p.id === activePlaylist.id ? fn(p) : p))
        : [...prev.music.playlists, fn(activePlaylist)];
      return {
        ...prev,
        music: { ...prev.music, activePlaylistId: activePlaylist.id, playlists: list },
      };
    });
  };

  // Total tracks across both Links and Uploads (unified playlist).
  const musicPlaylistTrackCount = (() => {
    const validEmbed = (config.music.embedTracks ?? []).filter(
      (t) => t.url.trim() && parseMusicEmbedUrl(t.url.trim())
    );
    const legacyUrl = config.music.embedUrl?.trim() ?? "";
    const embedCount =
      validEmbed.length > 0
        ? validEmbed.length
        : legacyUrl && parseMusicEmbedUrl(legacyUrl)
          ? 1
          : 0;
    return embedCount + activePlaylist.tracks.length;
  })();

  const musicPositionValue = config.music.playerPosition ?? "bottom-left";
  const musicTiltActive = Boolean(
    (config.music.style?.tilt ??
      (config.music.style?.matchMain ? Boolean(config.appearance.hoverTilt) : false)) &&
      musicPositionValue !== "inline"
  );

  const moveItem = <T extends { order: number }>(arr: T[], idx: number, dir: -1 | 1): T[] => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= arr.length) return arr;
    const copy = [...arr];
    [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
    return copy.map((item, i) => ({ ...item, order: i }));
  };

  const fullWidthStudioTab = !isOwner;
  const usedStorageBytes = assets.reduce((sum, a) => sum + (a.sizeBytes || 0), 0);
  const usedStorageMb = usedStorageBytes / (1024 * 1024);
  const maxStorageMb = initial.maxStorageMb ?? 50;
  const storagePct = Math.min(100, Math.round((usedStorageMb / Math.max(1, maxStorageMb)) * 100));
  const [memberOfficialBadges, setMemberOfficialBadges] = useState<OfficialBadgeId[]>(
    initial.memberOfficialBadges ?? []
  );
  const [memberHiddenBadges, setMemberHiddenBadges] = useState<OfficialBadgeId[]>(
    initial.memberHiddenBadges ?? []
  );
  const memberReferrals: MemberReferralSummary = initial.memberReferrals ?? {
    invitedCount: 0,
    goal: 10,
    unlocked: false,
    recentInvites: [],
  };

  return (
    <div
      data-studio-theme={isOwner ? "mono" : "crimson"}
      className={`min-h-screen ${isOwner ? "bg-black" : "bg-[#09090B] lg:h-screen lg:overflow-hidden"} text-[#f5f5f7] flex flex-col`}
    >
      <StudioI18nBridge lang={lang} />
      {/* Subtle Ambient Sheen (Owner only; Member dashboard stays clean matte obsidian) */}
      {isOwner && (
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{
            background: "radial-gradient(ellipse at 50% -10%, rgba(255,255,255,0.045), transparent 52%)",
          }}
        />
      )}

      {/* Top Navigation Bar (Owner desktop+mobile; Member compact mobile-only bar — desktop brand sits inside sidebar) */}
      {isOwner ? (
      <header
        className="sticky top-0 z-30 border-b border-white/[0.07] bg-[#0B0B0D]/90 backdrop-blur-xl px-3 sm:px-4 lg:px-6 h-14 flex items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/logo.png?v=6"
            alt="DEATHLOG"
            className="w-7 h-7 object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-semibold tracking-tight text-[14px] text-white truncate">
                DEATHLOG
              </span>
              <span
                className={`sm:hidden w-2 h-2 rounded-full shrink-0 ${
                  dirty ? "bg-white" : "bg-zinc-400"
                }`}
                title={dirty ? "Unsaved changes" : `v${publishedVersion}`}
              />
              <span
                className={`hidden sm:inline-flex items-center gap-1.5 text-[11px] tabular-nums px-2 py-0.5 rounded-md border whitespace-nowrap ${
                  dirty
                    ? "text-white border-white/25 bg-white/[0.1]"
                    : "text-zinc-400 border-white/[0.08] bg-white/[0.03]"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${dirty ? "bg-white" : "bg-zinc-400"}`}
                />
                {dirty ? "Unsaved Draft" : `v${publishedVersion}`}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPreview((v) => !v)}
            className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition cursor-pointer ${
              showPreview
                ? "bg-white/10 border-white/15 text-white"
                : "bg-transparent border-white/[0.08] text-zinc-400 hover:text-white"
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={() => setMobilePreviewOpen(true)}
            className="xl:hidden inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.09] text-zinc-200 transition cursor-pointer"
            title="Preview"
          >
            <Eye className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Preview</span>
          </button>

          <a
            href={publicProfileHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border border-white/[0.08] bg-white/[0.04] hover:bg-white/[0.09] text-zinc-200 transition"
            title="Open Profile"
          >
            <span className="hidden sm:inline">Open</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border border-white/[0.08] bg-white/[0.05] hover:bg-white/[0.1] text-white disabled:opacity-50 transition cursor-pointer"
            title="Save Draft"
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{saving ? "Saving..." : "Save"}</span>
          </button>

          <button
            type="button"
            disabled={publishing}
            onClick={handlePublishNow}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold active:scale-95 disabled:opacity-50 transition cursor-pointer bg-white hover:bg-zinc-200 text-black"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{publishing ? "..." : "Publish"}</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="lg:hidden inline-flex items-center justify-center p-1.5 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-white hover:bg-white/[0.08] transition cursor-pointer"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>
      ) : (
      <>
      <header className="lg:hidden sticky top-0 z-30 border-b border-white/[0.08] bg-black/90 backdrop-blur-xl px-4 h-14 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            selectTab("home");
            setMobileDrawerOpen(false);
          }}
          className="inline-flex items-center gap-2.5 cursor-pointer"
        >
          <img
            src="/logo.png?v=6"
            alt="deathlog.lol"
            className="w-7 h-7 object-contain shrink-0"
          />
          <span className="font-brand text-[16px] font-semibold tracking-tight text-white">
            deathlog<span className="text-zinc-500">.</span>lol
          </span>
        </button>

        <div className="flex items-center gap-2">
          {discordVerified && discordInGuild ? (
            <a
              href={publicProfileHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white hover:bg-zinc-200 text-black transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>{t.myPage}</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => {
                selectTab("security");
                notify("Connect Discord & join the official server to activate your page", "err");
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-zinc-200 transition cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Verify</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileDrawerOpen((o) => !o)}
            aria-label={mobileDrawerOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileDrawerOpen}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] text-white transition cursor-pointer"
          >
            {mobileDrawerOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Mobile & Tablet Slide-Over Navigation Drawer */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileDrawerOpen(false)}
            className="absolute inset-0 bg-black/75 backdrop-blur-sm"
          />
          <aside className="relative z-10 w-[290px] max-w-[85vw] h-full bg-[#09090C] border-l border-white/[0.1] flex flex-col overflow-y-auto p-4 gap-5 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.07]">
              <div className="flex items-center gap-2">
                <img src="/logo.png?v=6" alt="" className="w-6 h-6 object-contain" />
                <span className="font-brand text-sm font-semibold text-white">Menu</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="w-8 h-8 rounded-lg border border-white/[0.08] bg-white/[0.04] flex items-center justify-center text-zinc-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 flex-1">
              <div className="space-y-1">
                <div className="px-2.5 text-[12px] font-medium text-zinc-500">
                  {t.account}
                </div>
                {(
                  [
                    { id: "home", label: t.overview, icon: LayoutDashboard },
                    { id: "overview", label: t.analytics, icon: BarChart3 },
                    { id: "badges", label: t.badges, icon: Award },
                    { id: "security", label: t.settings, icon: SlidersHorizontal },
                  ] as { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[]
                ).map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        selectTab(item.id);
                        setMobileDrawerOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition cursor-pointer ${
                        active ? "bg-white text-black font-semibold" : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1">
                <div className="px-2.5 text-[12px] font-medium text-zinc-500">
                  {t.customize}
                </div>
                {(
                  [
                    { id: "custom", label: "Custom", icon: Palette },
                    { id: "music", label: t.musicPlayer, icon: Headphones },
                    { id: "widgets", label: "Widgets", icon: LayoutGrid },
                    { id: "metadata", label: "Metadata", icon: Globe },
                    { id: "socials", label: t.links, icon: Link2 },
                  ] as { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[]
                ).map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        selectTab(item.id);
                        setMobileDrawerOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition cursor-pointer ${
                        active ? "bg-white text-black font-semibold" : "text-zinc-300 hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-white/[0.07] space-y-2">
              {initial.memberStaffRole === "founder" && (
                <Link
                  href="/control"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition"
                >
                  <Shield className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Founder control</span>
                </Link>
              )}
              {!hasPremium && (
                <Link
                  href="/upgrades"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition"
                >
                  <img src="/icons/upgrade-arrow.png" alt="" className="w-4 h-4 object-contain" />
                  <span>Upgrade</span>
                </Link>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/help"
                  onClick={() => setMobileDrawerOpen(false)}
                  className="dl-studio-subcard inline-flex items-center justify-center gap-1.5 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Help</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="dl-studio-subcard inline-flex items-center justify-center gap-1.5 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Sign out</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
      </>
      )}

      {/* Main Split Layout — Full-bleed edge-to-edge in /account so sidebar stays pinned flush left */}
      <div
        className={`relative z-10 flex-1 flex flex-col lg:flex-row w-full ${
          isOwner ? "max-w-[1680px] mx-auto" : "lg:min-h-0 lg:overflow-hidden"
        }`}
      >
        {isOwner ? (
          /* Owner Monochrome Sidebar (Untouched) */
          <aside className="sticky top-14 z-20 lg:static lg:w-60 shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.07] px-3 py-2 lg:p-3 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible no-scrollbar snap-x bg-black/95 backdrop-blur-xl lg:bg-black">
            <div className="hidden lg:flex items-center gap-2.5 px-2.5 py-2.5 mb-2 rounded-xl border border-white/[0.07] bg-[#111114]">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-white/[0.07] flex items-center justify-center text-xs font-semibold text-white shrink-0">
                {config.profile.avatarUrl ? (
                  <img src={config.profile.avatarUrl} alt="" className="w-full h-full object-cover" />
                ) : (
                  config.profile.displayName.slice(0, 1).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-white truncate">
                  {config.profile.displayName}
                </div>
                <div className="text-[11px] text-zinc-500 truncate">
                  {publicProfileLabel}
                </div>
              </div>
            </div>

            <div className="flex lg:flex-col gap-1">
              {visibleTabs.map((t, idx) => {
                const Icon = t.icon;
                const active = tab === t.id;
                const prevGroup = idx > 0 ? visibleTabs[idx - 1].group : null;
                const showGroupHeader = t.group !== prevGroup;
                return (
                  <React.Fragment key={t.id}>
                    {showGroupHeader && (
                      <div className="hidden lg:block px-2.5 pt-3 pb-1 first:pt-1 text-[12px] font-medium text-zinc-500">
                        {t.group}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setTab(t.id)}
                      className={`snap-start flex items-center gap-2.5 px-2.5 py-1.5 lg:py-2 rounded-lg text-[13px] font-medium whitespace-nowrap transition cursor-pointer shrink-0 ${
                        active
                          ? "bg-white/[0.1] text-white"
                          : "text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.04]"
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? "text-white" : "text-zinc-500"}`} />
                      <span>{t.label}</span>
                    </button>
                  </React.Fragment>
                );
              })}
            </div>

            <div className="hidden lg:block mt-auto pt-4 space-y-2">
              <div className="px-3 text-[11px] text-zinc-500">
                {`${initial.storageEngine} · @${initial.owner}`}
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-[14px] text-xs font-semibold text-[#FF453A] bg-[#1C1C1E]/85 hover:bg-[#FF453A]/15 border border-white/[0.07] transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign out</span>
              </button>
            </div>
          </aside>
        ) : (
          /* DEATHLOG Desktop Monochrome Sidebar (Mobile/Tablet uses top-right 3-line drawer) */
          <aside className="hidden lg:flex lg:h-full z-20 lg:w-[252px] shrink-0 lg:border-r border-white/[0.08] lg:px-4 lg:py-5 lg:flex-col gap-2 lg:overflow-y-auto no-scrollbar bg-black/80 backdrop-blur-2xl">
            {/* Desktop Brand Header */}
            <div className="hidden lg:flex items-center gap-2.5 px-1.5 pb-3 select-none">
              <img
                src="/logo.png?v=6"
                alt="deathlog.lol"
                draggable={false}
                className="w-8 h-8 object-contain shrink-0 pointer-events-none"
              />
              <span className="font-brand text-[18px] font-semibold tracking-tight text-white leading-none">
                deathlog<span className="text-zinc-500">.</span>lol
              </span>
            </div>

            {/* Desktop Search Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="hidden lg:flex items-center gap-2.5 px-3.5 py-2.5 mb-2 rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/[0.16] text-left transition cursor-pointer focus:outline-none"
            >
              <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="text-[12.5px] text-zinc-500 truncate">{t.searchPlaceholder}</span>
            </button>

            {/* Mobile Horizontal Nav Strip with Icons */}
            <div className="flex lg:hidden items-center gap-1.5">
              {(
                [
                  { id: "home", label: "Overview", icon: LayoutDashboard },
                  { id: "custom", label: "Custom", icon: Palette },
                  { id: "music", label: "Music", icon: Disc3 },
                  { id: "widgets", label: "Widgets", icon: LayoutGrid },
                  { id: "metadata", label: "Metadata", icon: Globe },
                  { id: "socials", label: "Links", icon: Link2 },
                  { id: "badges", label: "Badges", icon: Award },
                  { id: "overview", label: "Analytics", icon: BarChart3 },
                  { id: "security", label: "Settings", icon: SlidersHorizontal },
                ] as { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[]
              ).map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectTab(m.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition cursor-pointer shrink-0 focus:outline-none ${
                      tab === m.id
                        ? "bg-white text-black font-semibold"
                        : "text-zinc-400 hover:text-white bg-white/[0.04] border border-white/[0.06]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Desktop Structured Collapsible Navigation — Icons on EVERY Item + Luminous Active Bar */}
            <nav className="hidden lg:flex flex-col gap-1.5">
              {/* Account Group */}
              <div>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((o) => !o)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12px] font-medium transition-colors cursor-pointer focus:outline-none ${
                    tab === "home" || tab === "overview" || tab === "badges" || tab === "security"
                      ? "text-white"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <span>{t.account}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-zinc-500 transition-transform duration-200 ${
                      accountMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {accountMenuOpen && (
                  <div className="mt-1 space-y-0.5">
                    {(
                      [
                        { id: "home", label: t.overview, icon: LayoutDashboard },
                        { id: "overview", label: t.analytics, icon: BarChart3 },
                        { id: "badges", label: t.badges, icon: Award },
                        { id: "security", label: t.settings, icon: SlidersHorizontal },
                      ] as { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[]
                    ).map((sub) => {
                      const Icon = sub.icon;
                      const active = tab === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => selectTab(sub.id)}
                          className={`group relative w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors duration-200 cursor-pointer focus:outline-none ${
                            active
                              ? "bg-white/[0.09] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                              : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-white"
                            />
                          )}
                          <Icon
                            className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                              active ? "text-white" : "text-zinc-500 group-hover:text-zinc-200"
                            }`}
                          />
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Customize Group */}
              <div className="mt-2">
                <button
                  type="button"
                  onClick={() => setCustomizeMenuOpen((o) => !o)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-[12px] font-medium transition-colors cursor-pointer focus:outline-none ${
                    tab === "custom" ||
                    tab === "music" ||
                    tab === "widgets" ||
                    tab === "metadata" ||
                    tab === "socials"
                      ? "text-white"
                      : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  <span>{t.customize}</span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-zinc-500 transition-transform duration-200 ${
                      customizeMenuOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {customizeMenuOpen && (
                  <div className="mt-1 space-y-0.5">
                    {(
                      [
                        { id: "custom", label: "Custom", icon: Palette },
                        { id: "music", label: t.musicPlayer, icon: Headphones },
                        { id: "widgets", label: "Widgets", icon: LayoutGrid },
                        { id: "metadata", label: "Metadata", icon: Globe },
                        { id: "socials", label: t.links, icon: Link2 },
                      ] as { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[]
                    ).map((sub) => {
                      const Icon = sub.icon;
                      const active = tab === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => selectTab(sub.id)}
                          className={`group relative w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-colors duration-200 cursor-pointer focus:outline-none ${
                            active
                              ? "bg-white/[0.09] text-white font-medium shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
                              : "text-zinc-400 hover:text-white hover:bg-white/[0.04]"
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 rounded-r-full bg-white"
                            />
                          )}
                          <Icon
                            className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                              active ? "text-white" : "text-zinc-500 group-hover:text-zinc-200"
                            }`}
                          />
                          <span className="truncate">{sub.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* Bottom Utility Stack — Unified Monochrome Obsidian */}
            <div className="hidden lg:flex flex-col gap-2 mt-auto pt-6">
              {discordVerified && discordInGuild ? (
                <a
                  href={publicProfileHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{t.myPage}</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    selectTab("security");
                    notify("Connect Discord & join the official server to activate your page", "err");
                  }}
                  className="dl-studio-subcard w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Verify Discord</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleShareProfile}
                className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer focus:outline-none"
              >
                <Share2 className="w-3.5 h-3.5 text-zinc-300" />
                <span>Share your profile</span>
              </button>

              {initial.memberStaffRole === "founder" && (
                <Link
                  href="/control"
                  className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition"
                >
                  <Shield className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Founder control</span>
                </Link>
              )}

              <div className="grid grid-cols-2 gap-2">
                <Link
                  href="/help"
                  className="dl-studio-subcard inline-flex items-center justify-center gap-1.5 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition"
                >
                  <HelpCircle className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Help</span>
                </Link>
                <a
                  href={DISCORD_INVITE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="dl-studio-subcard inline-flex items-center justify-center gap-1.5 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition"
                >
                  <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Discord</span>
                </a>
              </div>

              {/* Bottom User Chip + Sign Out */}
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-white/[0.07]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-white/[0.14] bg-white/[0.06] flex items-center justify-center text-xs font-semibold text-white shrink-0">
                    {config.profile.avatarUrl ? (
                      <img src={config.profile.avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      config.profile.displayName.slice(0, 1).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {initial.lockedSlug || initial.owner}
                    </div>
                    <div className="text-[11px] text-zinc-500 tabular-nums truncate">
                      UID {initial.memberUid ?? 2}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="p-2 rounded-xl text-zinc-500 hover:text-white hover:bg-white/[0.08] transition cursor-pointer shrink-0 focus:outline-none"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </aside>
        )}

        {/* Center Editor Area */}
        <section
          key={tab}
          data-elevated-cards={!isOwner && ELEVATED_CARD_TABS.has(tab) ? "true" : undefined}
          className={`flex-1 min-w-0 overflow-y-auto dl-panel-enter ${
            isOwner
              ? "p-4 sm:p-6"
              : tab === "custom"
                ? "p-3 sm:p-4 lg:px-4 lg:py-3 xl:h-full xl:overflow-hidden"
                : "p-5 sm:p-8 lg:px-10 lg:py-8 lg:h-full"
          } ${!isOwner && tab === "overview" ? "no-scrollbar" : ""} ${
            !isOwner && dirty && !autoSave
              ? tab === "custom"
                ? "pb-20 xl:pb-3"
                : "pb-24"
              : ""
          }`}
        >
          {!isOwner && tab === "home" && (
            <MemberOverviewPanel
              username={initial.owner}
              profileSlug={initial.lockedSlug || config.profile.username}
              uid={initial.memberUid ?? 2}
              oauthProvider={initial.memberOauthProvider}
              discordVerified={discordVerified}
              hasPremium={hasPremium}
              discordAvatarUrl={discordAvatarUrl}
              officialBadges={memberOfficialBadges}
              referrals={memberReferrals}
              config={config}
              analytics={initial.analytics}
              onNavigate={(nextTab) => selectTab(nextTab)}
              onNotify={notify}
            />
          )}

          {!isOwner && tab === "badges" && (
            <MemberBadgesPanel
              profileSlug={initial.lockedSlug || config.profile.username}
              uid={initial.memberUid ?? 2}
              officialBadges={memberOfficialBadges}
              hiddenBadges={memberHiddenBadges}
              badgeOrder={config.appearance.badgeOrder ?? []}
              hasPremium={hasPremium}
              badgeOverflow={config.appearance.badgeOverflow ?? "wrap"}
              badgeVisibleCount={config.appearance.badgeVisibleCount ?? 6}
              badgeShowDescriptions={config.appearance.badgeShowDescriptions ?? true}
              badgeShimmer={Boolean(config.appearance.badgeShimmer)}
              verifiedPosition={config.appearance.verifiedPosition ?? "badges"}
              verifiedColor={config.appearance.verifiedColor ?? "#FFFFFF"}
              verifiedGlow={config.appearance.verifiedGlow ?? true}
              donatorAnimated={config.appearance.donatorAnimated ?? true}
              customBadges={config.badges.filter((b) => !b.id.startsWith("official-"))}
              onCustomBadgesChange={(nextCustom) =>
                patch((p) => ({
                  ...p,
                  badges: [
                    ...p.badges.filter((b) => b.id.startsWith("official-")),
                    ...nextCustom,
                  ],
                }))
              }
              apiBase={apiBase}
              referrals={memberReferrals}
              onOfficialBadgesChange={setMemberOfficialBadges}
              onHiddenBadgesChange={setMemberHiddenBadges}
              onBadgeOrderChange={(nextOrder) =>
                patch((p) => ({
                  ...p,
                  appearance: { ...p.appearance, badgeOrder: nextOrder },
                }))
              }
              onBadgeStyleChange={(stylePatch) =>
                patch((p) => ({
                  ...p,
                  appearance: { ...p.appearance, ...stylePatch },
                }))
              }
              onNotify={notify}
            />
          )}

          {tab === "overview" && !isOwner && (
            <MemberAnalyticsPanel
              initial={initial.analytics}
              profileLabel={publicProfileLabel}
              apiBase={apiBase}
            />
          )}

          {tab === "metadata" && !isOwner && (
            <MemberMetadataPanel
              config={config}
              profileSlug={initial.lockedSlug || config.profile.username}
              hasPremium={hasPremium}
              apiBase={apiBase}
              onPatch={patch}
              onUploaded={(asset) => setAssets((prev) => [asset, ...prev])}
            />
          )}

          {tab === "widgets" && !isOwner && (
            <MemberWidgetsPanel
              config={config}
              profileSlug={config.profile.username || "you"}
              hasPremium={hasPremium}
              discordVerified={discordVerified}
              apiBase={apiBase}
              onPatch={patch}
              onUploaded={(asset) => setAssets((prev) => [asset, ...prev])}
              onConnectDiscord={() => selectTab("security")}
            />
          )}

          {tab === "overview" && isOwner && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-bold text-white">Overview &amp; Analytics</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Real visitor metrics for {publicProfileLabel}
                </p>
              </div>
              <AnalyticsPanel
                initial={initial.analytics}
                apiBase={apiBase}
                showVisitorLog
                accent="mono"
              />
            </div>
          )}

          {tab === "discord" && isOwner && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-white">Discord Live Integration</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Sync your real Discord avatar, decoration, online status, Spotify & live game activity
                  </p>
                </div>
                <ToggleRow
                  label="Enable Discord"
                  checked={config.discord.enabled}
                  onChange={(v) =>
                    patch((p) => ({ ...p, discord: { ...p.discord, enabled: v } }))
                  }
                />
              </div>

              {/* Mandatory Official Discord Server Join Card */}
              <div className="ios-card p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
                  <div className="flex items-start gap-3">
                    <SocialPlatformIcon platform="discord" className="w-4 h-4 text-white shrink-0 mt-0.5" />
                    <div>
                      <div className="text-xs font-semibold text-white">
                        Step 1 (Required) — Join the official DEATHLOG Discord Server
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5 leading-relaxed">
                        You must be inside our official Discord server so DEATHLOG can detect and
                        sync your live online status, avatar decoration, Spotify track &amp; game
                        activity.
                      </p>
                    </div>
                  </div>
                  <a
                    href={DISCORD_INVITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-white text-black hover:bg-zinc-200 text-xs font-semibold transition shrink-0"
                  >
                    <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5" />
                    <span>Join DEATHLOG Discord</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Step 2 — Your Discord User ID (17–20 digits)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      className="dl-input font-mono flex-1 min-w-[200px]"
                      value={config.discord.userId}
                      placeholder="e.g. 1333116759305093250"
                      onChange={(e) =>
                        patch((p) => ({
                          ...p,
                          discord: {
                            ...p.discord,
                            userId: e.target.value.replace(/\D/g, "").slice(0, 20),
                            enabled: e.target.value.trim().length >= 17 ? true : p.discord.enabled,
                          },
                        }))
                      }
                    />
                    <button
                      type="button"
                      disabled={testingDiscord}
                      onClick={handleTestDiscord}
                      className={`px-4 py-2 rounded-lg text-xs font-semibold disabled:opacity-50 transition cursor-pointer ${
                        isOwner
                          ? "bg-white hover:bg-zinc-200 text-black"
                          : "bg-white hover:bg-zinc-200 text-black"
                      }`}
                    >
                      {testingDiscord ? "Checking..." : "Sync & Verify Presence"}
                    </button>
                  </div>
                  <p className="text-[11px] text-zinc-500 mt-2 leading-relaxed">
                    In Discord: <em>Settings → Advanced → Developer Mode</em> → right-click your
                    profile → <em>Copy User ID</em> and paste it above.
                  </p>
                </div>

                {/* Live Verification Result */}
                {discordTest && (
                  <div className="pt-2">
                    {discordTest.ok ? (
                      <div className="space-y-2.5">
                        <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] border border-white/[0.08] p-3">
                          <img
                            src={discordTest.avatarUrl}
                            alt={discordTest.username}
                            className="w-10 h-10 rounded-full object-cover border border-white/15"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-semibold text-white">
                              {discordTest.displayName}{" "}
                              <span className="font-mono text-zinc-400">@{discordTest.username}</span>
                            </div>
                            <div className="font-mono text-[11px] text-emerald-400">
                              ✓ Connected · Status: {discordTest.status.toUpperCase()}
                            </div>
                          </div>
                        </div>

                        <LiveActivityStrip
                          presence={discordTest}
                          discordConfig={config.discord}
                          accentColor={config.appearance.accentColor}
                          previewMode
                        />

                        {!discordTest.spotify && !discordTest.activity && (
                          <p className="text-[11px] text-zinc-400">
                            No music or game active on Discord right now. As soon as you play Spotify or a game (with Discord Activity Privacy enabled), it will appear automatically inside your main profile card.
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl bg-white/[0.05] border border-white/15 p-3.5 text-xs text-red-200 space-y-2.5">
                        <div>{discordTest.error}</div>
                        {discordTest.needsLanyardJoin && (
                          <a
                            href={DISCORD_INVITE_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-black font-semibold text-xs hover:bg-zinc-200 transition"
                          >
                            <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5" />
                            <span>Join Official DEATHLOG Discord</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Display & Sync Toggles */}
              <div className="ios-card p-5 space-y-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Integrated Inside Your Main Profile Card
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <ToggleRow
                    label="Use Discord Avatar as Profile Picture"
                    checked={config.discord.useDiscordAvatar}
                    onChange={(v) =>
                      patch((p) => ({ ...p, discord: { ...p.discord, useDiscordAvatar: v } }))
                    }
                  />
                  <ToggleRow
                    label="Show Discord Avatar Decoration"
                    checked={config.discord.showAvatarDecoration}
                    onChange={(v) =>
                      patch((p) => ({
                        ...p,
                        discord: { ...p.discord, showAvatarDecoration: v },
                      }))
                    }
                  />
                  <ToggleRow
                    label="Sync Live Status Dot (Online/Idle/DND)"
                    checked={config.discord.syncStatusDot}
                    onChange={(v) =>
                      patch((p) => ({ ...p, discord: { ...p.discord, syncStatusDot: v } }))
                    }
                  />
                  <ToggleRow
                    label="Auto-Show Live Music (Spotify / Listening)"
                    checked={config.discord.showSpotify}
                    onChange={(v) =>
                      patch((p) => ({ ...p, discord: { ...p.discord, showSpotify: v } }))
                    }
                  />
                  <ToggleRow
                    label="Auto-Show Live Activity (Games / Apps)"
                    checked={config.discord.showActivities}
                    onChange={(v) =>
                      patch((p) => ({ ...p, discord: { ...p.discord, showActivities: v } }))
                    }
                  />
                </div>
              </div>

              {/* Spotify / Live Music Appearance Customization */}
              {config.discord.showSpotify && (
                <div className="ios-card p-5 space-y-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Spotify & Live Music Appearance
                  </h3>

                  <div>
                    <label className="block text-[11px] text-zinc-400 mb-1.5">Widget Style</label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(
                        [
                          { id: "glass", name: "Glass Card", desc: "Clean frosted strip" },
                          { id: "banner", name: "Album Glow", desc: "Blurred cover backdrop" },
                          { id: "vinyl", name: "Vinyl Spin", desc: "Rotating disc cover" },
                          { id: "minimal", name: "Minimal Row", desc: "Ultra-compact bar" },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            patch((p) => ({
                              ...p,
                              discord: { ...p.discord, spotifyStyle: st.id },
                            }))
                          }
                          className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                            config.discord.spotifyStyle === st.id
                              ? "bg-white/[0.12] border-white/30 text-white"
                              : "bg-white/[0.02] border-white/[0.08] text-zinc-400 hover:text-white"
                          }`}
                        >
                          <div className="text-xs font-semibold">{st.name}</div>
                          <div className="text-[10px] text-zinc-400 mt-0.5">{st.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Custom Header Text</label>
                      <input
                        className="dl-input"
                        value={config.discord.spotifyLabel}
                        placeholder="Listening to Spotify"
                        onChange={(e) =>
                          patch((p) => ({
                            ...p,
                            discord: { ...p.discord, spotifyLabel: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <ColorField
                      label="Accent & Progress Bar Color"
                      value={config.discord.spotifyColor}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          discord: { ...p.discord, spotifyColor: v },
                        }))
                      }
                    />
                  </div>

                  {/* Quick color chips */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-zinc-400">Quick colors:</span>
                    {[
                      { name: "Spotify Green", hex: "#1DB954" },
                      { name: "Pure White", hex: "#F4F4F8" },
                      { name: "Profile Accent", hex: config.appearance.accentColor },
                      { name: "Crimson", hex: "#EF4444" },
                      { name: "Ice Cyan", hex: "#22D3EE" },
                    ].map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() =>
                          patch((p) => ({
                            ...p,
                            discord: { ...p.discord, spotifyColor: c.hex },
                          }))
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-[11px] text-zinc-200 transition cursor-pointer"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <ToggleRow
                      label="Show album cover art"
                      checked={config.discord.spotifyShowCover}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          discord: { ...p.discord, spotifyShowCover: v },
                        }))
                      }
                    />
                    <ToggleRow
                      label="Show live progress bar & time"
                      checked={config.discord.spotifyShowProgress}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          discord: { ...p.discord, spotifyShowProgress: v },
                        }))
                      }
                    />
                    <ToggleRow
                      label="Show animated equalizer bars"
                      checked={config.discord.spotifyShowEqualizer}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          discord: { ...p.discord, spotifyShowEqualizer: v },
                        }))
                      }
                    />
                    <ToggleRow
                      label="Click to open song in Spotify"
                      checked={config.discord.spotifyClickable}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          discord: { ...p.discord, spotifyClickable: v },
                        }))
                      }
                    />
                    <ToggleRow
                      label="Spotify Color-Sync (tint profile to live album cover)"
                      checked={Boolean(config.discord.spotifyColorSync)}
                      onChange={(v) =>
                        patch((p) => ({
                          ...p,
                          discord: { ...p.discord, spotifyColorSync: v },
                        }))
                      }
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "custom" && (
            <CustomCanvasStudio
              apiBase={apiBase}
              onUploaded={(asset) => setAssets((prev) => [asset, ...prev])}
              config={config}
              patch={patch}
              totalViews={initial.analytics.totalViews}
              discordVerified={discordVerified}
              discordAvatarUrl={discordAvatarUrl}
              discordUsername={discordUsername}
              discordInGuild={discordInGuild}
              onConnectDiscord={() => selectTab("security")}
              notify={notify}
              hasPremium={hasPremium}
              isOwner={ownerTrackingAccount}
              canEditOwnerExtras={isOwner}
              memberOfficialBadges={memberOfficialBadges}
              memberHiddenBadges={memberHiddenBadges}
              dirty={dirty}
              saving={saving}
              autoSave={autoSave}
              onSave={handleSaveDraft}
            />
          )}

          {tab === "socials" && (
            <MemberLinksPanel
              config={config}
              apiBase={apiBase}
              onPatch={patch}
              onUploaded={(a) => setAssets((prev) => [a, ...prev])}
              onNotify={notify}
            />
          )}

          {tab === "badges" && isOwner && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-white">Custom Badges</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Create identity badges with vector or uploaded icons, custom colors & hover tooltips
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const b: CustomBadge = {
                      id: "bdg-" + Math.random().toString(36).slice(2, 9),
                      name: "New Badge",
                      description: "Custom badge",
                      iconUrl: "",
                      iconName: "sparkles",
                      color: "#A78BFA",
                      glow: true,
                      visible: true,
                      order: config.badges.length,
                    };
                    patch((p) => ({ ...p, badges: [...p.badges, b] }));
                  }}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isOwner
                      ? "bg-white hover:bg-zinc-200 text-black"
                      : "bg-white hover:bg-zinc-200 text-black"
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Badge</span>
                </button>
              </div>

              <div className="space-y-3">
                {config.badges.map((b, idx) => (
                  <div key={b.id} className="dl-glass-subtle rounded-xl p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
                        style={{
                          background: `${b.color}20`,
                          border: `1px solid ${b.color}55`,
                          color: "#fff",
                        }}
                      >
                        {b.iconUrl ? (
                          <img src={b.iconUrl} alt="" className="w-3.5 h-3.5 object-contain" />
                        ) : (
                          <span style={{ color: b.color }}>
                            <BadgeVectorIcon name={b.iconName} className="w-3.5 h-3.5" />
                          </span>
                        )}
                        <span>{b.name}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            patch((p) => ({ ...p, badges: moveItem(p.badges, idx, -1) }))
                          }
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                        >
                          <ChevronUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patch((p) => ({ ...p, badges: moveItem(p.badges, idx, 1) }))
                          }
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/5 cursor-pointer"
                        >
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            patch((p) => ({
                              ...p,
                              badges: p.badges.filter((x) => x.id !== b.id),
                            }))
                          }
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] transition cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        className="dl-input"
                        value={b.name}
                        placeholder="Badge name"
                        onChange={(e) =>
                          patch((p) => ({
                            ...p,
                            badges: p.badges.map((x) =>
                              x.id === b.id ? { ...x, name: e.target.value } : x
                            ),
                          }))
                        }
                      />
                      <input
                        className="dl-input"
                        value={b.description}
                        placeholder="Hover tooltip description"
                        onChange={(e) =>
                          patch((p) => ({
                            ...p,
                            badges: p.badges.map((x) =>
                              x.id === b.id ? { ...x, description: e.target.value } : x
                            ),
                          }))
                        }
                      />
                    </div>

                    {/* Built-in vector icon selector */}
                    <div className="flex flex-wrap gap-1.5">
                      {BADGE_ICONS.map((iconName) => (
                        <button
                          key={iconName}
                          type="button"
                          onClick={() =>
                            patch((p) => ({
                              ...p,
                              badges: p.badges.map((x) =>
                                x.id === b.id ? { ...x, iconName, iconUrl: "" } : x
                              ),
                            }))
                          }
                          className={`p-2 rounded-xl transition cursor-pointer ${
                            !b.iconUrl && b.iconName === iconName
                              ? "bg-white text-black shadow-sm"
                              : "dl-studio-subcard text-zinc-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                          }`}
                          title={iconName}
                        >
                          <BadgeVectorIcon name={iconName} className="w-3.5 h-3.5" />
                        </button>
                      ))}
                    </div>

                    <FileUploadSlot apiBase={apiBase}
                      compact
                      label="Or Upload Custom Badge Icon (PNG / SVG / WebP)"
                      category="badge"
                      accept="image/*"
                      value={b.iconUrl}
                      onChange={(url) =>
                        patch((p) => ({
                          ...p,
                          badges: p.badges.map((x) =>
                            x.id === b.id ? { ...x, iconUrl: url } : x
                          ),
                        }))
                      }
                      onUploaded={(a) => setAssets((prev) => [a, ...prev])}
                    />

                    <div className="flex flex-wrap items-center gap-4">
                      <ColorField
                        compact
                        label="Color"
                        value={b.color}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            badges: p.badges.map((x) =>
                              x.id === b.id ? { ...x, color: v } : x
                            ),
                          }))
                        }
                      />
                      <ToggleRow
                        label="Glow"
                        checked={b.glow}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            badges: p.badges.map((x) =>
                              x.id === b.id ? { ...x, glow: v } : x
                            ),
                          }))
                        }
                      />
                      <ToggleRow
                        label="Visible"
                        checked={b.visible}
                        onChange={(v) =>
                          patch((p) => ({
                            ...p,
                            badges: p.badges.map((x) =>
                              x.id === b.id ? { ...x, visible: v } : x
                            ),
                          }))
                        }
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === "music" && (() => {
            const validEmbedTracks =
              config.music.embedTracks && config.music.embedTracks.length > 0
                ? config.music.embedTracks.filter((t) => t.url.trim().length > 0)
                : config.music.embedUrl?.trim()
                  ? [{ id: "primary", title: "", artist: "", coverUrl: "", url: config.music.embedUrl.trim() }]
                  : [];
            const uploadTracks = activePlaylist.tracks;
            const activeTrackCount = validEmbedTracks.length + uploadTracks.length;
            const combinedPreviewList = [
              ...validEmbedTracks.map((tr) => ({
                title: tr.title,
                artist: tr.artist,
                coverUrl: tr.coverUrl,
                isSpotify: parseMusicEmbedUrl(tr.url.trim())?.provider === "spotify",
              })),
              ...uploadTracks.map((tr) => ({
                title: tr.title,
                artist: tr.artist,
                coverUrl: tr.coverUrl,
                isSpotify: false,
              })),
            ];
            const hasAnySpotify = combinedPreviewList.some((tr) => tr.isSpotify);
            const spotifyBlocksLyrics = hasAnySpotify;

            const musicCoverArtActive =
              Boolean(config.music.coverArtBg) ||
              (config.music.accentSource ?? "theme") === "cover";
            const setMusicCoverArt = (on: boolean) =>
              patch((p) => {
                const keptRadius = p.music.style?.radius;
                return {
                  ...p,
                  music: {
                    ...p.music,
                    coverArtBg: on,
                    accentSource: on ? "cover" : "theme",
                    style: on
                      ? keptRadius !== undefined
                        ? { radius: keptRadius }
                        : undefined
                      : { matchMain: true, ...(keptRadius !== undefined ? { radius: keptRadius } : {}) },
                    embedBgColor: undefined,
                    embedAccentColor: undefined,
                    embedOpacity: undefined,
                  },
                };
              });
            const ps = config.music.playerStyle ?? "invisible";
            const styleLabels: Record<string, string> = {
              invisible: "Background Audio",
              "volume-only": "Volume Only",
              "controls-only": "Controls Only",
              mini: "Compact Player",
              vinyl: "Vinyl Player",
              lyrics: "Lyrics Player",
              dock: "Playlist Player",
              waveform: "Waveform Player",
              marquee: "Marquee Player",
            };

            const fetchEmbedMetaForTrack = (rawUrl: string, targetId: string) => {
              const trimmed = rawUrl.trim();
              if (!parseMusicEmbedUrl(trimmed)) return;
              fetch(`/api/public/music-meta?url=${encodeURIComponent(trimmed)}`)
                .then((r) => (r.ok ? r.json() : null))
                .then((meta: { ok?: boolean; title?: string; artist?: string; coverUrl?: string } | null) => {
                  if (!meta?.ok) return;
                  patch((p) => {
                    const list = (p.music.embedTracks ?? []).map((item) =>
                      item.id === targetId && item.url.trim() === trimmed
                        ? {
                            ...item,
                            title: meta.title || item.title,
                            artist: meta.artist || item.artist || "",
                            coverUrl: meta.coverUrl || item.coverUrl || "",
                          }
                        : item
                    );
                    return {
                      ...p,
                      music: { ...p.music, embedTracks: list, embedUrl: list[0]?.url ?? "" },
                    };
                  });
                })
                .catch(() => {});
            };

            const styleCfg = config.music.styleSettings?.[ps] ?? {};
            const updateStyleSetting = (next: {
              radius?: number;
              playerGap?: number;
              showScrubber?: boolean;
              showVisualizer?: boolean;
              showPlaylistHeader?: boolean;
              startCollapsed?: boolean;
            }) =>
              patch((p) => ({
                ...p,
                music: {
                  ...p.music,
                  ...(next.playerGap !== undefined ? { playerGap: next.playerGap } : {}),
                  ...(next.showScrubber !== undefined ? { showScrubber: next.showScrubber } : {}),
                  ...(next.showVisualizer !== undefined ? { showVisualizer: next.showVisualizer } : {}),
                  ...(next.showPlaylistHeader !== undefined
                    ? { showPlaylistHeader: next.showPlaylistHeader }
                    : {}),
                  ...(next.startCollapsed !== undefined ? { startCollapsed: next.startCollapsed } : {}),
                  ...(next.radius !== undefined
                    ? {
                        style: {
                          ...(p.music.style ?? {}),
                          ...(!musicCoverArtActive ? { matchMain: true } : {}),
                          radius: next.radius,
                        },
                      }
                    : {}),
                  styleSettings: {
                    ...(p.music.styleSettings ?? {}),
                    [ps]: {
                      ...(p.music.styleSettings?.[ps] ?? {}),
                      ...next,
                    },
                  },
                },
              }));

            const showRadius = ps !== "volume-only";
            const radiusVal =
              styleCfg.radius ?? config.music.style?.radius ?? config.appearance.borderRadius;
            const radiusPct = Math.round((Math.max(0, Math.min(40, radiusVal)) / 40) * 100);
            const gapVal = Math.max(
              0,
              Math.min(120, Math.round(styleCfg.playerGap ?? config.music.playerGap ?? 16))
            );
            const gapPct = Math.round((gapVal / 120) * 100);
            const scrubberOn = styleCfg.showScrubber ?? config.music.showScrubber ?? true;
            const visualizerOn = styleCfg.showVisualizer ?? config.music.showVisualizer ?? true;
            const headerOn = styleCfg.showPlaylistHeader ?? config.music.showPlaylistHeader ?? true;
            const collapsedOn = styleCfg.startCollapsed ?? config.music.startCollapsed ?? false;
            const hasScrubberOpt = ps === "mini" || ps === "vinyl" || ps === "lyrics" || ps === "dock";
            const hasVisualizerOpt = ps === "mini" || ps === "waveform";
            const hasPlaylistOpts = ps === "dock";
            const hasToggleRow = hasScrubberOpt || hasVisualizerOpt || hasPlaylistOpts;
            const compactLayout = config.appearance.layout === "compact";
            const isLyricsCardLayout =
              !config.customCanvas?.enabled && config.appearance.layout === "lyrics-card";
            const currentPos = config.music.playerPosition ?? "bottom-left";
            const effectivePos = compactLayout && currentPos === "inline" ? "bottom-left" : currentPos;
            const volPct = Math.round(activePlaylist.defaultVolume * 100);

            return (
              <div className="max-w-6xl mx-auto space-y-4">
                {/* Top Header — matches /overview rhythm */}
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
                      Music
                    </h2>
                    {activeTrackCount > 0 && (
                      <div className="mt-1 flex items-center gap-2 text-xs text-zinc-500">
                        <span>{isLyricsCardLayout ? "Lyrics Card" : (styleLabels[ps] ?? ps)}</span>
                      </div>
                    )}
                  </div>
                  {(activeTrackCount > 0 || musicAddOpen) && (
                    <button
                      type="button"
                      onClick={() => setMusicAddOpen((v) => !v)}
                      className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      {musicAddOpen ? (
                        <>
                          <X className="w-3.5 h-3.5" />
                          <span>Close</span>
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add track</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Empty State */}
                {activeTrackCount === 0 && !musicAddOpen ? (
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
                          <h3 className="text-lg font-medium text-white">
                            No tracks in your library
                          </h3>
                          <p className="text-sm text-zinc-400 leading-relaxed">
                            Paste a Spotify, SoundCloud, or YouTube link, or upload an MP3, WAV, or OGG file. Tracks play as Background Audio by default until you pick a player style.
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setMusicAddOpen(true)}
                            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-colors cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add your first track</span>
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
                              "--dl-float-delay": "-1.2s",
                            } as React.CSSProperties
                          }
                        >
                          <SocialPlatformIcon
                            platform="soundcloud"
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
                            platform="spotify"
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
                              "--dl-float-delay": "-3s",
                            } as React.CSSProperties
                          }
                        >
                          <SocialPlatformIcon
                            platform="youtube"
                            colored={false}
                            className="w-18 h-18 text-white/[0.13]"
                          />
                        </span>
                      </div>
                    </section>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Inline Add Track Drawer */}
                    {musicAddOpen && (
                      <section className="dl-studio-card grid grid-cols-1 lg:grid-cols-[1.35fr_1fr] divide-y lg:divide-y-0 lg:divide-x divide-white/[0.07] overflow-hidden">
                        {/* Left: Link */}
                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[13px] font-medium text-white">Add from link</label>
                            <div className="flex items-center gap-2">
                              {!hasPremium && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400 mr-1">
                                  <Lock className="w-3 h-3" />
                                  Premium
                                </span>
                              )}
                              <SocialPlatformIcon platform="spotify" colored className="w-3.5 h-3.5 opacity-90" />
                              <SocialPlatformIcon platform="soundcloud" colored className="w-3.5 h-3.5 opacity-90" />
                              <SocialPlatformIcon platform="youtube" colored className="w-3.5 h-3.5 opacity-90" />
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1 min-w-0">
                              <Link2 className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
                              <input
                                className="dl-input h-9 text-xs !pl-8 w-full"
                                disabled={!hasPremium || importingPlaylist}
                                placeholder="Paste a Spotify, SoundCloud, or YouTube link"
                                value={playlistImportUrl}
                                onChange={(e) => setPlaylistImportUrl(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    void handleImportPlaylist();
                                  }
                                }}
                              />
                            </div>
                            <button
                              type="button"
                              disabled={!hasPremium || importingPlaylist || !playlistImportUrl.trim()}
                              onClick={() => void handleImportPlaylist()}
                              className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition disabled:opacity-40 cursor-pointer shrink-0"
                            >
                              {importingPlaylist ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Plus className="w-3.5 h-3.5" />
                              )}
                              <span>{importingPlaylist ? "Adding..." : "Add"}</span>
                            </button>
                          </div>
                          <p className="text-[11px] text-zinc-500">
                            Tracks or playlists from Spotify, SoundCloud, and YouTube
                          </p>
                        </div>

                        {/* Right: Upload */}
                        <div className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[13px] font-medium text-white">Upload audio</label>
                          </div>
                          <input
                            ref={musicFileInputRef}
                            type="file"
                            accept="audio/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) void handleDirectAudioUpload(f);
                              e.target.value = "";
                            }}
                          />
                          <div
                            role="button"
                            tabIndex={0}
                            onClick={() => !musicUploading && musicFileInputRef.current?.click()}
                            onKeyDown={(e) => {
                              if ((e.key === "Enter" || e.key === " ") && !musicUploading) {
                                e.preventDefault();
                                musicFileInputRef.current?.click();
                              }
                            }}
                            onDragOver={(e) => {
                              e.preventDefault();
                              if (!musicDragOver) setMusicDragOver(true);
                            }}
                            onDragLeave={() => setMusicDragOver(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setMusicDragOver(false);
                              const f = e.dataTransfer.files?.[0];
                              if (f && !musicUploading) void handleDirectAudioUpload(f);
                            }}
                            className={`h-9 rounded-xl border border-dashed px-3 flex items-center justify-center gap-2 transition cursor-pointer ${
                              musicDragOver
                                ? "border-white/40 bg-white/[0.06]"
                                : "border-white/[0.14] bg-white/[0.02] hover:border-white/25 hover:bg-white/[0.04]"
                            }`}
                          >
                            {musicUploading ? (
                              <Loader2 className="w-3.5 h-3.5 text-zinc-300 animate-spin shrink-0" />
                            ) : (
                              <Upload className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                            )}
                            <span className="text-xs font-medium text-zinc-200 truncate">
                              {musicUploading
                                ? musicUploadPct !== null
                                  ? `Uploading ${musicUploadPct}%...`
                                  : "Uploading audio..."
                                : "Click to upload or drag and drop"}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500">
                            Drop a local audio file here to add it directly
                          </p>
                        </div>
                      </section>
                    )}

                    {/* Active Music Bento Grid */}
                    {activeTrackCount > 0 && (
                      <>
                        {/* BENTO ROW 1: Tracks (7) + Playback Controls (5) */}
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
                          {/* Tracks Card */}
                          <section className="dl-studio-card xl:col-span-7 min-w-0 p-5 flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-semibold text-white">Tracks</span>
                            </div>

                            {(() => {
                              const totalTracks = validEmbedTracks.length + uploadTracks.length;
                              const maxVisible = 3;
                              const visibleEmbedTracks = showAllMusicTracks
                                ? validEmbedTracks
                                : validEmbedTracks.slice(0, maxVisible);
                              const remainingUploadSlots = showAllMusicTracks
                                ? uploadTracks.length
                                : Math.max(0, maxVisible - visibleEmbedTracks.length);
                              const visibleUploadTracks = uploadTracks.slice(0, remainingUploadSlots);
                              const hiddenTrackCount = Math.max(0, totalTracks - maxVisible);
                              return (
                                <>
                                  <div className="divide-y divide-white/[0.06] -mx-2">
                                    {visibleEmbedTracks.map((et, idx) => {
                                const parsed = parseMusicEmbedUrl(et.url.trim());
                                const isEditing = editingMusicTrackId === et.id;
                                return (
                                  <div key={et.id}>
                                    <div className="px-2 py-2.5 flex items-center justify-between gap-3 rounded-xl hover:bg-white/[0.025] transition">
                                      <div className="flex items-center gap-3 min-w-0 flex-1">
                                        {et.coverUrl ? (
                                          <img
                                            src={et.coverUrl}
                                            alt={et.title || "Track cover"}
                                            referrerPolicy="no-referrer"
                                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                                          />
                                        ) : parsed ? (
                                          <SocialPlatformIcon
                                            platform={parsed.provider}
                                            colored
                                            className="w-5 h-5 shrink-0"
                                          />
                                        ) : (
                                          <Music className="w-4 h-4 text-zinc-400 shrink-0" />
                                        )}
                                        <div className="min-w-0 flex-1">
                                          <div className="text-[13px] font-medium text-white truncate">
                                            {et.title?.trim() || parsed?.label || `Track ${idx + 1}`}
                                          </div>
                                          <div className="flex items-center gap-1.5 text-[11px] text-zinc-500 truncate mt-0.5">
                                            {et.coverUrl && parsed && (
                                              <SocialPlatformIcon
                                                platform={parsed.provider}
                                                colored
                                                className="w-3 h-3 shrink-0"
                                              />
                                            )}
                                            <span className="truncate">
                                              {et.artist?.trim() || parsed?.label || et.url}
                                            </span>
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-0.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setEditingMusicTrackId((cur) => (cur === et.id ? null : et.id))
                                          }
                                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
                                            isEditing
                                              ? "bg-white/10 text-white"
                                              : "text-zinc-500 hover:text-white hover:bg-white/[0.06]"
                                          }`}
                                          title="Edit track"
                                        >
                                          <SlidersHorizontal className="w-3.5 h-3.5" />
                                        </button>
                                        {validEmbedTracks.length > 1 && (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (idx <= 0) return;
                                                patch((p) => {
                                                  const list = [...validEmbedTracks];
                                                  [list[idx - 1], list[idx]] = [list[idx], list[idx - 1]];
                                                  return {
                                                    ...p,
                                                    music: { ...p.music, embedTracks: list, embedUrl: list[0]?.url ?? "" },
                                                  };
                                                });
                                              }}
                                              className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                                              title="Move up"
                                            >
                                              <ChevronUp className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => {
                                                if (idx >= validEmbedTracks.length - 1) return;
                                                patch((p) => {
                                                  const list = [...validEmbedTracks];
                                                  [list[idx], list[idx + 1]] = [list[idx + 1], list[idx]];
                                                  return {
                                                    ...p,
                                                    music: { ...p.music, embedTracks: list, embedUrl: list[0]?.url ?? "" },
                                                  };
                                                });
                                              }}
                                              className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                                              title="Move down"
                                            >
                                              <ChevronDown className="w-3.5 h-3.5" />
                                            </button>
                                          </>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (editingMusicTrackId === et.id) setEditingMusicTrackId(null);
                                            patch((p) => {
                                              const list = validEmbedTracks.filter((item) => item.id !== et.id);
                                              const remainingUploads = p.music.playlists.reduce(
                                                (n, pl) => n + pl.tracks.length,
                                                0
                                              );
                                              return {
                                                ...p,
                                                music: {
                                                  ...p.music,
                                                  showPlayer:
                                                    list.length + remainingUploads === 0
                                                      ? false
                                                      : p.music.showPlayer,
                                                  embedTracks: list,
                                                  embedUrl: list[0]?.url ?? "",
                                                },
                                              };
                                            });
                                          }}
                                          className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-white/[0.08] transition cursor-pointer"
                                          title="Remove track"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>

                                    {isEditing && (
                                      <div className="px-2 pb-3 pt-2.5 space-y-2.5 border-t border-white/[0.05]">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                          <input
                                            className="dl-input text-xs !py-1.5"
                                            placeholder="Track title"
                                            value={et.title}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              patch((p) => {
                                                const list = validEmbedTracks.map((item) =>
                                                  item.id === et.id ? { ...item, title: val } : item
                                                );
                                                return {
                                                  ...p,
                                                  music: { ...p.music, embedTracks: list, embedUrl: list[0]?.url ?? "" },
                                                };
                                              });
                                            }}
                                          />
                                          <input
                                            className="dl-input text-xs !py-1.5"
                                            placeholder="Artist name"
                                            value={et.artist ?? ""}
                                            onChange={(e) => {
                                              const val = e.target.value;
                                              patch((p) => {
                                                const list = validEmbedTracks.map((item) =>
                                                  item.id === et.id ? { ...item, artist: val } : item
                                                );
                                                return {
                                                  ...p,
                                                  music: { ...p.music, embedTracks: list, embedUrl: list[0]?.url ?? "" },
                                                };
                                              });
                                            }}
                                          />
                                        </div>
                                        <input
                                          className="dl-input font-mono text-xs !py-2 w-full"
                                          placeholder="https://open.spotify.com/track/... or soundcloud.com/..."
                                          value={et.url}
                                          onChange={(e) => {
                                            const val = e.target.value;
                                            patch((p) => {
                                              const list = validEmbedTracks.map((item) =>
                                                item.id === et.id ? { ...item, url: val } : item
                                              );
                                              return {
                                                ...p,
                                                music: { ...p.music, embedTracks: list, embedUrl: list[0]?.url ?? "" },
                                              };
                                            });
                                            fetchEmbedMetaForTrack(val, et.id);
                                          }}
                                        />
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                                    {visibleUploadTracks.map((t, idx) => {
                                const isEditing = editingMusicTrackId === t.id;
                                return (
                                  <div key={t.id}>
                                    <div className="px-2 py-2.5 flex items-center justify-between gap-3 rounded-xl hover:bg-white/[0.025] transition">
                                      <div className="flex items-center gap-3 min-w-0 flex-1">
                                        {t.coverUrl ? (
                                          <img
                                            src={t.coverUrl}
                                            alt={t.title || "Track cover"}
                                            referrerPolicy="no-referrer"
                                            className="w-9 h-9 rounded-lg object-cover shrink-0"
                                          />
                                        ) : (
                                          <Music className="w-4 h-4 text-zinc-400 shrink-0" />
                                        )}
                                        <div className="min-w-0 flex-1">
                                          <div className="text-[13px] font-medium text-white truncate">
                                            {t.title || "Untitled track"}
                                          </div>
                                          <div className="text-[11px] text-zinc-500 truncate mt-0.5">
                                            {t.artist?.trim() || (t.audioUrl ? "Uploaded audio" : "No audio file")}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-0.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setEditingMusicTrackId((cur) => (cur === t.id ? null : t.id))
                                          }
                                          className={`w-7 h-7 rounded-lg flex items-center justify-center transition cursor-pointer ${
                                            isEditing
                                              ? "bg-white/10 text-white"
                                              : "text-zinc-500 hover:text-white hover:bg-white/[0.06]"
                                          }`}
                                          title="Edit track"
                                        >
                                          <SlidersHorizontal className="w-3.5 h-3.5" />
                                        </button>
                                        {uploadTracks.length > 1 && (
                                          <>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                updateActivePlaylist((pl) => ({
                                                  ...pl,
                                                  tracks: moveItem(pl.tracks, idx, -1),
                                                }))
                                              }
                                              className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                                              title="Move up"
                                            >
                                              <ChevronUp className="w-3.5 h-3.5" />
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() =>
                                                updateActivePlaylist((pl) => ({
                                                  ...pl,
                                                  tracks: moveItem(pl.tracks, idx, 1),
                                                }))
                                              }
                                              className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-white/[0.06] cursor-pointer"
                                              title="Move down"
                                            >
                                              <ChevronDown className="w-3.5 h-3.5" />
                                            </button>
                                          </>
                                        )}
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (editingMusicTrackId === t.id) setEditingMusicTrackId(null);
                                            patch((p) => {
                                              const nextPlaylists = p.music.playlists.map((pl) =>
                                                pl.id === p.music.activePlaylistId
                                                  ? { ...pl, tracks: pl.tracks.filter((x) => x.id !== t.id) }
                                                  : pl
                                              );
                                              const remainingUploads = nextPlaylists.reduce(
                                                (n, pl) => n + pl.tracks.length,
                                                0
                                              );
                                              const remainingEmbeds = (p.music.embedTracks ?? []).filter(
                                                (item) => item.url.trim().length > 0
                                              ).length;
                                              return {
                                                ...p,
                                                music: {
                                                  ...p.music,
                                                  showPlayer:
                                                    remainingUploads + remainingEmbeds === 0
                                                      ? false
                                                      : p.music.showPlayer,
                                                  playlists: nextPlaylists,
                                                },
                                              };
                                            });
                                          }}
                                          className="w-7 h-7 rounded-lg flex items-center justify-center text-zinc-500 hover:text-white hover:bg-white/[0.08] transition cursor-pointer"
                                          title="Remove track"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>

                                    {isEditing && (
                                      <div className="px-2 pb-3 pt-2.5 space-y-2.5 border-t border-white/[0.05]">
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                          <input
                                            className="dl-input text-xs !py-1.5"
                                            value={t.title}
                                            placeholder="Track title"
                                            onChange={(e) =>
                                              updateActivePlaylist((pl) => ({
                                                ...pl,
                                                tracks: pl.tracks.map((x) =>
                                                  x.id === t.id ? { ...x, title: e.target.value } : x
                                                ),
                                              }))
                                            }
                                          />
                                          <input
                                            className="dl-input text-xs !py-1.5"
                                            value={t.artist}
                                            placeholder="Artist name"
                                            onChange={(e) =>
                                              updateActivePlaylist((pl) => ({
                                                ...pl,
                                                tracks: pl.tracks.map((x) =>
                                                  x.id === t.id ? { ...x, artist: e.target.value } : x
                                                ),
                                              }))
                                            }
                                          />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                          <FileUploadSlot
                                            apiBase={apiBase}
                                            compact
                                            hideUrlInput
                                            label="Audio File"
                                            category="audio"
                                            accept="audio/*"
                                            value={t.audioUrl}
                                            onChange={(url, asset) =>
                                              updateActivePlaylist((pl) => ({
                                                ...pl,
                                                tracks: pl.tracks.map((x) =>
                                                  x.id === t.id
                                                    ? {
                                                        ...x,
                                                        audioUrl: url,
                                                        title:
                                                          asset && (x.title === "New Track" || !x.title)
                                                            ? asset.filename.replace(/\.[^.]+$/, "")
                                                            : x.title,
                                                      }
                                                    : x
                                                ),
                                              }))
                                            }
                                            onUploaded={(a) => setAssets((prev) => [a, ...prev])}
                                          />
                                          <FileUploadSlot
                                            apiBase={apiBase}
                                            compact
                                            label="Cover Art"
                                            category="cover"
                                            accept="image/*"
                                            value={t.coverUrl}
                                            onChange={(url) =>
                                              updateActivePlaylist((pl) => ({
                                                ...pl,
                                                tracks: pl.tracks.map((x) =>
                                                  x.id === t.id ? { ...x, coverUrl: url } : x
                                                ),
                                              }))
                                            }
                                            onUploaded={(a) => setAssets((prev) => [a, ...prev])}
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                                  </div>
                                  {hiddenTrackCount > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => setShowAllMusicTracks((prev) => !prev)}
                                      className="mt-1 w-full rounded-xl border border-white/[0.08] bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20 px-3 py-2 text-[11.5px] font-medium text-zinc-300 hover:text-white transition inline-flex items-center justify-center gap-1.5 cursor-pointer"
                                    >
                                      {showAllMusicTracks ? (
                                        <>
                                          <ChevronUp className="w-3.5 h-3.5" />
                                          <span>Show less</span>
                                        </>
                                      ) : (
                                        <>
                                          <ChevronDown className="w-3.5 h-3.5" />
                                          <span>Show {hiddenTrackCount} more</span>
                                        </>
                                      )}
                                    </button>
                                  )}
                                </>
                              );
                            })()}

                            {/* Compact Song Clip Trimmer nested inside Tracks below the song */}
                            {musicPlaylistTrackCount <= 1 && !hasAnySpotify && (
                              <div className="border-t border-white/[0.06] pt-3.5 mt-0.5">
                                <MusicClipEditor
                                  compact
                                  sourceMode={validEmbedTracks.length > 0 ? "embed" : "upload"}
                                  tracks={uploadTracks.map((t) => ({
                                    id: t.id,
                                    title: t.title,
                                    audioUrl: t.audioUrl,
                                  }))}
                                  embedTracks={validEmbedTracks.map((t) => ({ id: t.id, url: t.url }))}
                                  clipStartSec={config.music.clipStartSec ?? 0}
                                  clipLengthSec={config.music.clipLengthSec}
                                  previewVolume={
                                    (config.music.startingVolumeMode ?? "auto") === "custom"
                                      ? activePlaylist.defaultVolume
                                      : (() => {
                                          try {
                                            const saved =
                                              typeof window !== "undefined"
                                                ? localStorage.getItem("dl_vol")
                                                : null;
                                            const n = saved !== null ? Number(saved) : NaN;
                                            return Number.isFinite(n) && n >= 0 && n <= 1 ? n : 0.8;
                                          } catch {
                                            return 0.8;
                                          }
                                        })()
                                  }
                                  onChange={(next) =>
                                    patch((p) => ({
                                      ...p,
                                      music: { ...p.music, ...next },
                                    }))
                                  }
                                />
                              </div>
                            )}
                          </section>

                          {/* Playback Quick Settings Bento Card */}
                          <section className="dl-studio-card xl:col-span-5 min-w-0 p-5 flex flex-col justify-between gap-3">
                            <span className="text-[13px] font-semibold text-white">Playback</span>

                            <div className="divide-y divide-white/[0.06] flex-1 flex flex-col justify-center">
                              {/* Starting Volume */}
                              <div className="py-3 first:pt-0 space-y-2.5">
                                <div className="flex items-center justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-xs font-medium text-white">Starting volume</div>
                                    <div className="text-[11px] text-zinc-500 truncate">
                                      Visitor default or fixed level
                                    </div>
                                  </div>
                                  <div className="dl-studio-subcard inline-flex items-center rounded-lg p-0.5 shrink-0">
                                    {(["auto", "custom"] as const).map((mode) => {
                                      const active = (config.music.startingVolumeMode ?? "auto") === mode;
                                      return (
                                        <button
                                          key={mode}
                                          type="button"
                                          onClick={() =>
                                            patch((p) => ({
                                              ...p,
                                              music: { ...p.music, startingVolumeMode: mode },
                                            }))
                                          }
                                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                                            active
                                              ? "bg-white text-black"
                                              : "text-zinc-400 hover:text-white"
                                          }`}
                                        >
                                          {mode === "auto" ? "Auto" : "Custom"}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                                {(config.music.startingVolumeMode ?? "auto") === "custom" && (
                                  <div className="flex items-center gap-3">
                                    <div className="relative flex-1 h-5 flex items-center">
                                      <div className="pointer-events-none absolute inset-x-0 h-[4px] rounded-full bg-white/[0.1] overflow-hidden">
                                        <div
                                          className="h-full rounded-full bg-white transition-[width] duration-75"
                                          style={{ width: `${volPct}%` }}
                                        />
                                      </div>
                                      <input
                                        type="range"
                                        min={0}
                                        max={100}
                                        step={1}
                                        value={volPct}
                                        onChange={(e) =>
                                          updateActivePlaylist((pl) => ({
                                            ...pl,
                                            defaultVolume: Number(e.target.value) / 100,
                                          }))
                                        }
                                        aria-label="Override Volume"
                                        className="relative z-10 w-full h-5 appearance-none bg-transparent cursor-pointer dl-scrubber"
                                        style={{ "--dl-scrubber-color": "#ffffff" } as React.CSSProperties}
                                      />
                                    </div>
                                    <span className="font-mono text-[11px] text-zinc-300 tabular-nums w-9 text-right shrink-0">
                                      {volPct}%
                                    </span>
                                  </div>
                                )}
                              </div>

                              {/* Accent Color */}
                              <div className="py-3 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-white">Accent color</div>
                                  <div className="text-[11px] text-zinc-500 truncate">
                                    Profile theme or track cover
                                  </div>
                                </div>
                                <div className="dl-studio-subcard inline-flex items-center rounded-lg p-0.5 shrink-0">
                                  {(["theme", "cover"] as const).map((mode) => {
                                    const active = (musicCoverArtActive ? "cover" : "theme") === mode;
                                    return (
                                      <button
                                        key={mode}
                                        type="button"
                                        onClick={() => setMusicCoverArt(mode === "cover")}
                                        className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition cursor-pointer ${
                                          active
                                            ? "bg-white text-black"
                                            : "text-zinc-400 hover:text-white"
                                        }`}
                                      >
                                        {mode === "theme" ? "Theme" : "Cover art"}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              {/* Hide Volume Button */}
                              <div className="py-3 last:pb-0 flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-medium text-white">Hide volume button</span>
                                    {!hasPremium && <Lock className="w-3 h-3 text-zinc-500" />}
                                  </div>
                                  <div className="text-[11px] text-zinc-500 truncate">
                                    Keep audio playing without the volume pill
                                  </div>
                                </div>
                                <ToggleRow
                                  label=""
                                  disabled={!hasPremium}
                                  checked={Boolean(config.music.hideVolumeButton)}
                                  onChange={(v) =>
                                    patch((p) => ({
                                      ...p,
                                      music: { ...p.music, hideVolumeButton: v },
                                    }))
                                  }
                                />
                              </div>
                            </div>
                          </section>
                        </div>

                        {/* BENTO ROW 2: Player Style + Placement & Style Controls */}
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
                          <section
                            className={`dl-studio-card min-w-0 p-5 flex flex-col gap-3.5 ${
                              ps === "invisible" || isLyricsCardLayout ? "xl:col-span-12" : "xl:col-span-7"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[13px] font-semibold text-white">Player style</span>
                              {isLyricsCardLayout ? (
                                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                                  <Lock className="w-3 h-3 text-zinc-500" />
                                  <span>Locked by Lyrics Card</span>
                                </span>
                              ) : (
                                <span className="text-[11px] text-zinc-500">
                                  {styleLabels[ps] ?? ps}
                                </span>
                              )}
                            </div>
                            {isLyricsCardLayout && (
                              <div className="dl-studio-subcard rounded-xl px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2 text-xs text-zinc-400 min-w-0">
                                  <Lock className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                  <span>
                                    Lyrics Card is active — all Player styles are locked. Change your card design in Custom to unlock.
                                  </span>
                                </div>
                                <Link
                                  href="/custom"
                                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-white/[0.12] bg-white/[0.04] hover:bg-white/[0.09] text-[11px] font-medium text-white transition shrink-0"
                                >
                                  <span>Open Custom</span>
                                </Link>
                              </div>
                            )}
                            <MusicPlayerStyleGrid
                              compact
                              value={ps}
                              hasPremium={hasPremium}
                              lockedByLyricsCard={isLyricsCardLayout}
                              previewTrack={combinedPreviewList[0]}
                              previewCovers={combinedPreviewList.slice(0, 3).map((tr) => tr.coverUrl?.trim() || "")}
                              previewTracks={combinedPreviewList.slice(0, 5).map((tr) => ({
                                title: tr.title,
                                artist: tr.artist,
                                isSpotify: tr.isSpotify,
                              }))}
                              spotifyBlocksLyrics={spotifyBlocksLyrics}
                              accentColor={config.appearance.accentColor}
                              hasPlaylist={musicPlaylistTrackCount > 1}
                              showTrackNav={musicPlaylistTrackCount > 1}
                              onChange={(nextStyle) => {
                                if (isLyricsCardLayout) return;
                                patch((p) => {
                                  const saved = p.music.styleSettings?.[nextStyle];
                                  return {
                                    ...p,
                                    music: {
                                      ...p.music,
                                      showPlayer: true,
                                      playerStyle: nextStyle,
                                      ...(saved?.playerGap !== undefined ? { playerGap: saved.playerGap } : {}),
                                      ...(saved?.showScrubber !== undefined ? { showScrubber: saved.showScrubber } : {}),
                                      ...(saved?.showVisualizer !== undefined ? { showVisualizer: saved.showVisualizer } : {}),
                                      ...(saved?.showPlaylistHeader !== undefined
                                        ? { showPlaylistHeader: saved.showPlaylistHeader }
                                        : {}),
                                      ...(saved?.startCollapsed !== undefined ? { startCollapsed: saved.startCollapsed } : {}),
                                      ...(saved?.radius !== undefined
                                        ? {
                                            style: {
                                              ...(p.music.style ?? {}),
                                              radius: saved.radius,
                                            },
                                          }
                                        : {}),
                                    },
                                  };
                                });
                              }}
                            />
                          </section>

                          {ps !== "invisible" && !isLyricsCardLayout && (
                            <section className="dl-studio-card xl:col-span-5 min-w-0 p-5 flex flex-col justify-between gap-4">
                              <div className="space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[13px] font-semibold text-white">Position</span>
                                  <span className="text-[11px] text-zinc-500">{styleLabels[ps] ?? ps}</span>
                                </div>
                                <MusicPositionGrid
                                  compact
                                  value={effectivePos}
                                  playerStyle={ps}
                                  accentColor={config.appearance.accentColor}
                                  inlineDisabled={compactLayout}
                                  inlineDisabledReason="Inline position is not available with Compact layout"
                                  playerGap={gapVal}
                                  onChange={(val) =>
                                    patch((p) => ({
                                      ...p,
                                      music: {
                                        ...p.music,
                                        playerPosition: val,
                                      },
                                    }))
                                  }
                                />
                              </div>

                              <div className="pt-4 border-t border-white/[0.07] space-y-3.5">
                                <div className={`grid grid-cols-1 ${showRadius ? "sm:grid-cols-2" : ""} gap-3`}>
                                  {showRadius && (
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11.5px] font-medium text-zinc-300">Border radius</span>
                                        <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                          {radiusVal}px
                                        </span>
                                      </div>
                                      <div className="relative h-5 flex items-center">
                                        <div className="pointer-events-none absolute inset-x-0 h-[4px] rounded-full bg-white/[0.1] overflow-hidden">
                                          <div
                                            className="h-full rounded-full bg-white transition-[width] duration-75"
                                            style={{ width: `${radiusPct}%` }}
                                          />
                                        </div>
                                        <input
                                          type="range"
                                          min={0}
                                          max={40}
                                          step={1}
                                          value={radiusVal}
                                          onChange={(e) => updateStyleSetting({ radius: Number(e.target.value) })}
                                          aria-label="Border Radius"
                                          className="relative z-10 w-full h-5 appearance-none bg-transparent cursor-pointer dl-scrubber"
                                          style={{ "--dl-scrubber-color": "#ffffff" } as React.CSSProperties}
                                        />
                                      </div>
                                    </div>
                                  )}

                                  <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-[11.5px] font-medium text-zinc-300">Player spacing</span>
                                      <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                                        {gapVal}px
                                      </span>
                                    </div>
                                    <div className="relative h-5 flex items-center">
                                      <div className="pointer-events-none absolute inset-x-0 h-[4px] rounded-full bg-white/[0.1] overflow-hidden">
                                        <div
                                          className="h-full rounded-full bg-white transition-[width] duration-75"
                                          style={{ width: `${gapPct}%` }}
                                        />
                                      </div>
                                      <input
                                        type="range"
                                        min={0}
                                        max={120}
                                        step={2}
                                        value={gapVal}
                                        onChange={(e) => updateStyleSetting({ playerGap: Number(e.target.value) })}
                                        aria-label="Player spacing"
                                        className="relative z-10 w-full h-5 appearance-none bg-transparent cursor-pointer dl-scrubber"
                                        style={{ "--dl-scrubber-color": "#ffffff" } as React.CSSProperties}
                                      />
                                    </div>
                                  </div>
                                </div>

                                {hasToggleRow && (
                                  <div className="divide-y divide-white/[0.06] pt-1">
                                    {hasScrubberOpt && (
                                      <div className="py-2 flex items-center justify-between gap-3">
                                        <span className="text-xs text-zinc-300">Progress bar</span>
                                        <ToggleRow
                                          label=""
                                          checked={scrubberOn}
                                          onChange={(v) => updateStyleSetting({ showScrubber: v })}
                                        />
                                      </div>
                                    )}
                                    {hasVisualizerOpt && (
                                      <div className="py-2 flex items-center justify-between gap-3">
                                        <span className="text-xs text-zinc-300">
                                          {ps === "waveform" ? "Animated waveform" : "Equalizer bars"}
                                        </span>
                                        <ToggleRow
                                          label=""
                                          checked={visualizerOn}
                                          onChange={(v) => updateStyleSetting({ showVisualizer: v })}
                                        />
                                      </div>
                                    )}
                                    {hasPlaylistOpts && (
                                      <>
                                        <div className="py-2 flex items-center justify-between gap-3">
                                          <span className="text-xs text-zinc-300">Playlist header</span>
                                          <ToggleRow
                                            label=""
                                            checked={headerOn}
                                            onChange={(v) => updateStyleSetting({ showPlaylistHeader: v })}
                                          />
                                        </div>
                                        <div className="py-2 flex items-center justify-between gap-3">
                                          <span className="text-xs text-zinc-300">Start collapsed</span>
                                          <ToggleRow
                                            label=""
                                            checked={collapsedOn}
                                            onChange={(v) => updateStyleSetting({ startCollapsed: v })}
                                          />
                                        </div>
                                      </>
                                    )}
                                  </div>
                                )}
                              </div>
                            </section>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            );
          })()}

          {tab === "friends" && isOwner && (
            <FriendsManagerPanel onNotify={notify} />
          )}

          {tab === "security" && !isOwner && (
            <MemberSettingsPanel
              profileSlug={initial.lockedSlug || config.profile.username}
              displayName={config.profile.displayName}
              onDisplayNameChange={(displayName) => patch((p) => ({ ...p, profile: { ...p.profile, displayName } }))}
              avatarUrl={config.profile.avatarUrl}
              onAvatarChange={(avatarUrl) => patch((p) => ({ ...p, profile: { ...p.profile, avatarUrl } }))}
              apiBase={apiBase}
              onUploaded={(asset) => setAssets((prev) => [asset, ...prev])}
              uid={initial.memberUid ?? 2}
              initialEmail={initial.memberEmail ?? ""}
              oauthProvider={initial.memberOauthProvider ?? ""}
              discordVerified={discordVerified}
              discordVerifiedId={discordVerifiedId}
              discordUsername={discordUsername}
              discordAvatarUrl={discordAvatarUrl}
              discordInGuild={discordInGuild}
              activeSessions={initial.memberActiveSessions ?? []}
              assets={assets}
              maxStorageMb={maxStorageMb}
              autoSave={autoSave}
              onAutoSaveChange={handleAutoSaveChange}
              onDiscordStatusChange={(next) => {
                setDiscordVerified(next.connected);
                setDiscordVerifiedId(next.discordUserId);
                setDiscordUsername(next.discordUsername);
                setDiscordAvatarUrl(next.discordAvatarUrl);
                setDiscordInGuild(next.inGuild);
                patch((p) => ({
                  ...p,
                  discord: {
                    ...p.discord,
                    enabled: next.connected,
                    userId: next.connected ? next.discordUserId : "",
                  },
                }));
              }}
              onDeleteAsset={handleDeleteAsset}
              onLogout={handleLogout}
              onLogoutAll={() => handleLogoutAll(false)}
              onNotify={notify}
            />
          )}

          {tab === "security" && isOwner && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-semibold text-white">Security &amp; Backup</h2>
                <p className="text-xs text-zinc-500 mt-0.5">{publicProfileLabel}</p>
              </div>

              {isOwner && <TotpSecurityCard onNotify={notify} />}

              {/* Active Sessions */}
              <div className="ios-card p-5 space-y-3">
                <h3 className="text-[13px] font-semibold text-white">Sessions</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleLogoutAll(false)}
                    className="px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-zinc-200 hover:text-white text-xs font-medium transition cursor-pointer"
                  >
                    Sign Out All Devices
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => handleLogoutAll(true)}
                      className="px-3.5 py-2 rounded-lg bg-white/[0.07] hover:bg-white/[0.12] text-zinc-200 text-xs font-medium transition cursor-pointer"
                    >
                      Sign Out &amp; Lock Gate
                    </button>
                  )}
                </div>
              </div>

              {/* JSON Backup */}
              <div className="ios-card p-5 space-y-3">
                <h3 className="text-[13px] font-semibold text-white">Backup (JSON)</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportBackup}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      isOwner
                        ? "bg-white hover:bg-zinc-200 text-black"
                        : "bg-white hover:bg-zinc-200 text-black"
                    }`}
                  >
                    Export JSON
                  </button>
                  <label className="px-3.5 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-medium transition cursor-pointer">
                    <span>Import JSON</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleImportBackup(f);
                        e.target.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Version History */}
              <div className="ios-card p-5 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  <History className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Published Version History</span>
                </div>
                <div className="space-y-2">
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-white/[0.03] border border-white/[0.07]"
                    >
                      <div>
                        <span className="font-mono text-xs text-zinc-200 mr-2">
                          v{v.versionNumber}
                        </span>
                        <span className="text-xs text-zinc-200">{v.note}</span>
                        <div className="font-mono text-[10px] text-zinc-500 mt-0.5">
                          {new Date(v.createdAt).toLocaleString()}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRestoreVersion(v.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-xs text-zinc-200 transition cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Uploaded Media Library & Storage Quota */}
              <div className="ios-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Uploaded Files ({assets.length})
                  </h3>
                  {!isOwner && (
                    <span className="font-mono text-[11px] text-zinc-400">
                      {usedStorageMb.toFixed(2)} MB / {maxStorageMb} MB ({storagePct}%)
                    </span>
                  )}
                </div>
                {!isOwner && (
                  <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-zinc-400 via-zinc-200 to-white transition-all duration-300"
                      style={{ width: `${Math.max(storagePct, usedStorageBytes > 0 ? 3 : 0)}%` }}
                    />
                  </div>
                )}
                {assets.length === 0 ? (
                  <p className="text-xs text-zinc-500">No files uploaded yet.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {assets.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs"
                      >
                        <div className="min-w-0">
                          <div className="text-zinc-200 truncate">{a.filename}</div>
                          <div className="font-mono text-[10px] text-zinc-500">
                            {a.category} · {(a.sizeBytes / 1024).toFixed(1)} KB · {a.storageProvider}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteAsset(a.id)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] transition cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Password Change */}
              <form
                onSubmit={handleChangePassword}
                className="ios-card p-5 space-y-3"
              >
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  {isOwner ? "Change Owner Password" : "Change Account Password"}
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="password"
                    required
                    className="dl-input"
                    value={curPw}
                    onChange={(e) => setCurPw(e.target.value)}
                    placeholder="Current password"
                  />
                  <input
                    type="password"
                    required
                    minLength={10}
                    className="dl-input"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    placeholder="New password (min 10 chars)"
                  />
                </div>
                <button
                  type="submit"
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    isOwner
                      ? "bg-white hover:bg-zinc-200 text-black"
                      : "bg-white hover:bg-zinc-200 text-black"
                  }`}
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </section>

        {/* Live Real-Time Profile Preview Pane (Desktop xl+ split view) */}
        {showPreview && !fullWidthStudioTab && (
          <aside
            className={`hidden xl:flex xl:w-[500px] 2xl:w-[560px] shrink-0 border-l border-white/[0.07] p-4 flex-col gap-3 ${
              isOwner ? "bg-[#06060B]/70" : "bg-[#08070B]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                {isOwner ? (
                  <Sparkles className="w-3.5 h-3.5 text-zinc-300" />
                ) : (
                  <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]" />
                )}
                <span>Live Preview</span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewIntro((v) => !v)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] border transition cursor-pointer ${
                    previewIntro
                      ? isOwner
                        ? "bg-white/[0.12] border-white/30 text-white"
                        : "bg-white/[0.12] border-white/25 text-white"
                      : "border-white/10 text-zinc-400 hover:text-white"
                  }`}
                >
                  Intro
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMobile(false)}
                  className={`p-1.5 rounded-lg border transition cursor-pointer ${
                    !previewMobile
                      ? isOwner
                        ? "bg-white/10 border-white/25 text-white"
                        : "bg-white/[0.12] border-white/25 text-white"
                      : "border-white/10 text-zinc-400 hover:text-white"
                  }`}
                  title="Desktop preview"
                >
                  <Monitor className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMobile(true)}
                  className={`p-1.5 rounded-lg border transition cursor-pointer ${
                    previewMobile
                      ? isOwner
                        ? "bg-white/10 border-white/25 text-white"
                        : "bg-white/[0.12] border-white/25 text-white"
                      : "border-white/10 text-zinc-400 hover:text-white"
                  }`}
                  title="Mobile preview"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 flex items-start justify-center sticky top-20">
              <div
                className={`w-full transition-all duration-300 rounded-2xl border overflow-hidden shadow-2xl ${
                  isOwner ? "border-white/10" : "border-white/[0.09] bg-[#0B0A0F]"
                } ${previewMobile ? "max-w-[360px]" : "w-full"}`}
              >
                {!isOwner && (
                  <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/[0.07] bg-[#100E15]">
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="w-2 h-2 rounded-full bg-white/15" />
                      <span className="w-2 h-2 rounded-full bg-white/15" />
                      <span className="w-2 h-2 rounded-full bg-white text-black" />
                    </div>
                    <button
                      type="button"
                      onClick={handleShareProfile}
                      className="flex-1 max-w-[240px] truncate text-center font-mono text-[10.5px] text-zinc-400 hover:text-white px-2.5 py-0.5 rounded-md bg-black/50 border border-white/[0.06] transition cursor-pointer"
                      title="Copy your profile link"
                    >
                      {publicProfileLabel}
                    </button>
                    <a
                      href={publicProfileHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1 rounded-md text-zinc-500 hover:text-white transition"
                      title="Open live page"
                    >
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
                <ProfileExperience
                  config={config}
                  totalViews={initial.analytics.totalViews}
                  previewMode
                  forceShowIntro={previewIntro}
                  profileSlug={initial.lockedSlug}
                  uid={isOwner ? 1 : (initial.memberUid ?? 2)}
                  previewApiBase={apiBase}
                />
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Full-Screen Live Preview Sheet (Mobile/Tablet OR Desktop on full-width Studio tabs) */}
      {mobilePreviewOpen && (
        <div
          className={`${
            fullWidthStudioTab ? "" : "xl:hidden"
          } fixed inset-0 z-50 bg-black/92 backdrop-blur-2xl flex flex-col`}
        >
          <div className="flex items-center justify-between gap-2 px-4 h-14 border-b border-white/[0.08] bg-[#0E0D12]/95 shrink-0">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-300">
              {isOwner ? (
                <Sparkles className="w-3.5 h-3.5 text-white" />
              ) : (
                <span className="w-2 h-2 rounded-full bg-white shadow-[0_0_10px_rgba(255,255,255,0.85)]" />
              )}
              <span>Live Preview</span>
              <span className="hidden sm:inline font-mono text-[11px] normal-case text-zinc-500 ml-1">
                {publicProfileLabel}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewIntro((v) => !v)}
                className={`px-2.5 py-1 rounded-xl text-[11px] transition cursor-pointer ${
                  previewIntro
                    ? "bg-white text-black font-semibold shadow-sm"
                    : "dl-studio-subcard text-zinc-200 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                }`}
              >
                Intro
              </button>
              <button
                type="button"
                onClick={() => setPreviewMobile(false)}
                className={`hidden sm:inline-flex p-1.5 rounded-xl transition cursor-pointer ${
                  !previewMobile
                    ? "bg-white text-black shadow-sm"
                    : "dl-studio-subcard text-zinc-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                }`}
                title="Desktop preview"
              >
                <Monitor className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewMobile(true)}
                className={`hidden sm:inline-flex p-1.5 rounded-xl transition cursor-pointer ${
                  previewMobile
                    ? "bg-white text-black shadow-sm"
                    : "dl-studio-subcard text-zinc-300 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                }`}
                title="Mobile preview"
              >
                <Smartphone className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition bg-white text-black hover:bg-zinc-200 shadow-sm"
              >
                <X className="w-3.5 h-3.5" />
                <span>Done</span>
              </button>
            </div>
          </div>
          <div
            className={`flex-1 min-h-0 overflow-y-auto ${
              previewMobile ? "p-4 sm:p-6 flex items-start justify-center" : "flex flex-col"
            }`}
          >
            <div
              className={
                previewMobile
                  ? "w-full max-w-[400px] transition-all duration-300 rounded-2xl border border-white/10 overflow-hidden shadow-2xl"
                  : "w-full flex-1 min-h-full flex"
              }
            >
              <ProfileExperience
                config={config}
                totalViews={initial.analytics.totalViews}
                previewMode
                fullScreenPreview={!previewMobile}
                forceShowIntro={previewIntro}
                profileSlug={initial.lockedSlug}
                previewApiBase={apiBase}
              />
            </div>
          </div>
        </div>
      )}

      {/* Command Palette & Profile Widget Modals (Member mode) */}
      {!isOwner && (
        <>
          <CommandPaletteModal
            open={paletteOpen}
            profileSlug={initial.lockedSlug || config.profile.username}
            publicProfileHref={publicProfileHref}
            onClose={() => setPaletteOpen(false)}
            onSelectTab={(nextTab) => selectTab(nextTab)}
            onShareProfile={handleShareProfile}
          />
          <ProfileWidgetModal
            open={widgetModalOpen}
            config={config}
            hasPremium={hasPremium}
            discordVerified={discordVerified}
            onClose={() => setWidgetModalOpen(false)}
            onConnectDiscord={() => selectTab("security")}
            onApply={({ profile, discord, widgets }) => {
              patch((p) => ({
                ...p,
                profile: {
                  ...p.profile,
                  ...profile,
                },
                discord,
                widgets: { ...(p.widgets ?? {}), ...widgets },
              }));
              notify("Widgets updated");
            }}
          />
        </>
      )}

      {/* Auto-Activating Live Profile Preview Dock (opens automatically when modifying settings) */}
      {!isOwner &&
      ["music", "widgets", "socials", "badges", "metadata"].includes(tab) ? (
        <AutoLivePreviewDock
          config={config}
          editTick={editTick}
          dirty={dirty && !autoSave}
          totalViews={initial.analytics.totalViews}
          profileSlug={initial.lockedSlug}
          previewApiBase={apiBase}
          onOpenFullPreview={() => setMobilePreviewOpen(true)}
        />
      ) : null}

      {/* Floating Unsaved Changes Action Bar — centered in workspace with subtle shake when leaving a dirty tab */}
      {!isOwner && dirty && leavePromptOpen && !autoSave && (
        <div className="fixed bottom-5 inset-x-0 lg:left-[252px] z-40 flex justify-center px-3 pointer-events-none">
          <div
            key={saveBarShake}
            className="dl-unsaved-shake pointer-events-auto relative w-full max-w-[540px] dl-glass-elevated rounded-full overflow-hidden pl-5 pr-2 py-2 flex items-center justify-between gap-3"
          >
            <div className="pointer-events-none absolute inset-x-4 top-0 h-px dl-specular-line opacity-75" />
            <span className="text-xs font-medium text-white truncate">
              {t.unsavedChanges}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setConfig(savedSnapshot);
                  setDirty(false);
                  setLeavePromptOpen(false);
                  notify("Changes discarded");
                  if (pendingLeaveTab) {
                    const next = pendingLeaveTab;
                    setPendingLeaveTab(null);
                    commitTabSwitch(next);
                  }
                }}
                className="px-3.5 py-1.5 rounded-full text-xs font-medium text-zinc-400 hover:text-white transition cursor-pointer"
              >
                {t.reset}
              </button>
              <button
                type="button"
                disabled={publishing}
                onClick={handlePublishNow}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full border border-white/20 bg-white/[0.1] hover:bg-white/[0.16] text-xs font-semibold text-white disabled:opacity-50 transition cursor-pointer"
              >
                <span>{publishing ? t.saving : t.saveChanges}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimal Error-Only Alert (No noisy green toast pills on routine edits) */}
      {toast && toast.kind === "err" && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 px-3.5 py-2 rounded-xl border border-white/15 bg-[#111115]/95 text-xs font-medium text-zinc-100 shadow-xl backdrop-blur-xl">
          <span>{toast.msg}</span>
        </div>
      )}
    </div>
  );
}
