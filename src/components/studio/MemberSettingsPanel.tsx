"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  Languages,
  Link2,
  Loader2,
  LogOut,
  Mail,
  MessagesSquare,
  Monitor,
  Palette,
  Pencil,
  RefreshCw,
  Save,
  Settings2,
  Shield,
  ShieldCheck,
  Trash2,
  Unlink,
  Upload,
  UserRound,
} from "lucide-react";
import type { MediaAsset } from "@/lib/types";
import type { MemberSessionSummary } from "@/lib/member-store";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { uploadStudioFile } from "@/components/admin/FileUploadSlot";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";
import { ToggleRow } from "@/components/studio/StudioControls";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";
import { STUDIO_LANGUAGES, useStudioLang } from "@/lib/studio-i18n";

export interface DiscordConnectionSnapshot {
  connected: boolean;
  discordUserId: string;
  discordUsername: string;
  discordAvatarUrl: string;
  inGuild: boolean;
}

type ConnectionUiState =
  | "not_connected"
  | "connecting"
  | "authorizing"
  | "joining"
  | "connected"
  | "failed";

interface Props {
  profileSlug: string;
  onUsernameChange?: (value: string) => void;
  displayName?: string;
  onDisplayNameChange: (value: string) => void;
  avatarUrl?: string;
  onAvatarChange?: (url: string) => void;
  apiBase?: string;
  onUploaded?: (asset: MediaAsset) => void;
  uid: number;
  initialEmail: string;
  oauthProvider: string;
  discordVerified: boolean;
  discordVerifiedId: string;
  discordUsername: string;
  discordAvatarUrl: string;
  discordInGuild: boolean;
  activeSessions: MemberSessionSummary[];
  assets: MediaAsset[];
  maxStorageMb: number;
  autoSave: boolean;
  onAutoSaveChange: (next: boolean) => void;
  onDiscordStatusChange: (next: DiscordConnectionSnapshot) => void;
  onDeleteAsset: (id: string) => void;
  onLogout: () => void;
  onLogoutAll: () => void;
  onNotify: (msg: string, kind?: "ok" | "err") => void;
}

function GoogleMark({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.3v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3A7.2 7.2 0 0 1 4.9 12c0-.8.14-1.57.39-2.3V6.6H1.3A12 12 0 0 0 0 12c0 1.94.46 3.77 1.3 5.4l3.99-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.3 6.6l3.99 3.1C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

const STATE_LABEL: Record<ConnectionUiState, string> = {
  not_connected: "Not connected",
  connecting: "Connecting...",
  authorizing: "Authorizing Discord...",
  joining: "Joining official server...",
  connected: "Successfully connected",
  failed: "Connection failed",
};

const ICON_ACCENT_THEMES = [
  { id: "default", label: "Pure White", hex: "#FFFFFF" },
  { id: "ice", label: "Ice Blue", hex: "#60A5FA" },
  { id: "violet", label: "Violet", hex: "#A78BFA" },
  { id: "emerald", label: "Emerald", hex: "#34D399" },
  { id: "amber", label: "Amber", hex: "#FBBF24" },
  { id: "rose", label: "Rose", hex: "#FB7185" },
] as const;

export function MemberSettingsPanel({
  profileSlug,
  onUsernameChange,
  displayName,
  onDisplayNameChange,
  avatarUrl,
  onAvatarChange,
  apiBase = "/studio/api",
  onUploaded,
  uid,
  initialEmail,
  oauthProvider,
  discordVerified,
  discordUsername,
  discordAvatarUrl,
  discordInGuild,
  activeSessions,
  assets,
  maxStorageMb,
  autoSave,
  onAutoSaveChange,
  onDiscordStatusChange,
  onDeleteAsset,
  onLogout,
  onLogoutAll,
  onNotify,
}: Props) {
  const { lang, setLang, t } = useStudioLang();

  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarUploadPct, setAvatarUploadPct] = useState<number | null>(null);
  const [avatarDragOver, setAvatarDragOver] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  useEffect(() => {
    setAvatarBroken(false);
  }, [avatarUrl]);

  const handleAvatarFile = async (file: File) => {
    if (!onAvatarChange) return;
    if (!file.type.startsWith("image/")) {
      onNotify("Please choose an image file (PNG, JPG, WEBP, GIF)", "err");
      return;
    }
    setUploadingAvatar(true);
    setAvatarUploadPct(null);
    try {
      const result = await uploadStudioFile({
        file,
        category: "avatar",
        apiBase,
        onProgress: setAvatarUploadPct,
      });
      if (result.error || !result.asset) {
        onNotify(result.error || "Could not upload profile picture", "err");
        return;
      }
      onAvatarChange(result.asset.url);
      onUploaded?.(result.asset);
      onNotify("Profile photo updated");
    } finally {
      setUploadingAvatar(false);
      setAvatarUploadPct(null);
    }
  };

  const [connState, setConnState] = useState<ConnectionUiState>(
    discordVerified ? "connected" : "not_connected"
  );
  const [connError, setConnError] = useState("");
  const [refreshingDiscord, setRefreshingDiscord] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const [showEmail, setShowEmail] = useState(false);
  const [email, setEmail] = useState(initialEmail);
  const [emailDraft, setEmailDraft] = useState(initialEmail);
  const [emailOpen, setEmailOpen] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);

  const [pwOpen, setPwOpen] = useState(false);
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const [sessionsOpen, setSessionsOpen] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [iconHex, setIconHex] = useState("#FFFFFF");

  const [connAction, setConnAction] = useState<
    "disconnect-google" | "change-google" | "disconnect-discord" | "change-discord" | null
  >(null);
  const [connCode, setConnCode] = useState("");
  const [connPassword, setConnPassword] = useState("");
  const [connSending, setConnSending] = useState(false);
  const [connSubmitting, setConnSubmitting] = useState(false);
  const [connMsg, setConnMsg] = useState("");
  const [connErr, setConnErr] = useState("");

  const openConnVerify = (
    act: "disconnect-google" | "change-google" | "disconnect-discord" | "change-discord"
  ) => {
    setConnAction(act);
    setConnCode("");
    setConnPassword("");
    setConnMsg("");
    setConnErr("");
  };

  const handleSendConnCode = async () => {
    setConnSending(true);
    setConnErr("");
    setConnMsg("");
    try {
      const res = await fetch("/api/auth/connection-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ action: "send-code" }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setConnErr(data.error || "Could not send code.");
      } else {
        setConnMsg(data.message || "6-digit code sent to your email.");
      }
    } catch {
      setConnErr("Network error.");
    } finally {
      setConnSending(false);
    }
  };

  const handleConfirmConnAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!connAction || connSubmitting) return;
    setConnSubmitting(true);
    setConnErr("");
    try {
      const res = await fetch("/api/auth/connection-verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          action: connAction,
          code: connCode.trim() || undefined,
          password: connPassword || undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setConnErr(data.error || "Verification failed.");
        return;
      }
      if (data.redirectTo) {
        window.location.href = data.redirectTo;
        return;
      }
      if (connAction === "disconnect-google") {
        setEmail("");
        setEmailDraft("");
      }
      setConnAction(null);
      window.location.reload();
    } catch {
      setConnErr("Network error.");
    } finally {
      setConnSubmitting(false);
    }
  };

  const applyCustomIconHex = (rawHex: string, silent = false) => {
    const clean = rawHex.trim().toUpperCase();
    if (!/^#[0-9A-F]{6}$/.test(clean)) return;
    setIconHex(clean);
    if (typeof window !== "undefined") {
      try {
        window.localStorage.setItem("dl_icon_theme_hex", clean);
        window.localStorage.setItem("dl_icon_theme", clean === "#FFFFFF" ? "default" : "custom");
      } catch {
        // Ignore storage access errors
      }
      document.documentElement.dataset.iconTheme = clean === "#FFFFFF" ? "default" : "custom";
      document.documentElement.style.setProperty("--studio-icon-accent", clean);
      const r = parseInt(clean.slice(1, 3), 16);
      const g = parseInt(clean.slice(3, 5), 16);
      const b = parseInt(clean.slice(5, 7), 16);
      document.documentElement.style.setProperty(
        "--studio-icon-glow",
        `rgba(${r}, ${g}, ${b}, 0.55)`
      );
    }
    if (!silent) onNotify(`Icon accent set to ${clean}`);
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const savedHex = window.localStorage.getItem("dl_icon_theme_hex");
      if (savedHex && /^#[0-9A-F]{6}$/i.test(savedHex)) {
        applyCustomIconHex(savedHex, true);
      }
    } catch {
      // Ignore storage access errors
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync OAuth callback query parameter (?discord=...) cleanly on return from Discord
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const status = params.get("discord");
    if (!status) return;

    const reason = params.get("reason") || "";
    const cleanUrl = window.location.pathname;
    window.history.replaceState(null, "", cleanUrl);

    if (status === "connected" || status === "pending_join" || status === "not_in_guild") {
      setConnState("joining");
      fetch("/api/discord/status", { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d?.connected) {
            const inGuildNow = Boolean(d.inGuild);
            onDiscordStatusChange({
              connected: true,
              discordUserId: d.discordUserId || "",
              discordUsername: d.discordUsername || "",
              discordAvatarUrl: d.discordAvatarUrl || "",
              inGuild: inGuildNow,
            });
            setConnState("connected");
            if (status === "pending_join" && !inGuildNow) {
              setConnError(
                "Discord linked and server join requested. Waiting for membership confirmation — click Refresh in a few seconds."
              );
              onNotify("Discord linked — confirming server membership...");
            } else if (status === "not_in_guild" && !inGuildNow) {
              setConnError(
                "Discord connected, but you are not in the official DEATHLOG server yet. Join the server to activate your profile."
              );
              onNotify("Discord connected — join the official server to activate your profile", "err");
            } else {
              setConnError("");
              onNotify("Discord connected and server membership verified");
            }
          } else {
            setConnState("failed");
            setConnError("Could not confirm Discord connection.");
          }
        })
        .catch(() => {
          setConnState(discordVerified ? "connected" : "failed");
        });
      return;
    }

    setConnState("failed");
    if (status === "already_linked") {
      setConnError("This Discord account is already connected to another deathlog.lol account.");
    } else if (status === "not_configured") {
      setConnError("Discord OAuth credentials are not configured on the server yet.");
    } else if (status === "join_failed") {
      setConnError(
        reason === "permission_denied"
          ? "Account linked, but the bot lacks server join permissions."
          : "Account linked, but automatic server join failed. Click Reconnect to retry."
      );
    } else if (status === "cancelled") {
      setConnState(discordVerified ? "connected" : "not_connected");
      setConnError("");
    } else if (status === "invalid_state") {
      setConnError("OAuth session expired. Please click Connect Discord again.");
    } else {
      setConnError("Discord authorization failed. Please try again.");
    }
  }, [discordVerified, onDiscordStatusChange, onNotify]);

  const usedStorageBytes = assets.reduce((sum, a) => sum + (a.sizeBytes || 0), 0);
  const usedStorageMb = usedStorageBytes / (1024 * 1024);
  const storagePct = Math.min(100, Math.round((usedStorageMb / Math.max(1, maxStorageMb)) * 100));

  const handleConnectDiscord = () => {
    setConnError("");
    setConnState("connecting");
    setTimeout(() => setConnState("authorizing"), 180);
    window.location.href = "/api/discord/authorize";
  };

  const handleRefreshDiscordStatus = async () => {
    setRefreshingDiscord(true);
    try {
      const res = await fetch("/api/discord/status", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Could not refresh Discord status", "err");
        return;
      }
      onDiscordStatusChange({
        connected: Boolean(data.connected),
        discordUserId: data.discordUserId || "",
        discordUsername: data.discordUsername || "",
        discordAvatarUrl: data.discordAvatarUrl || "",
        inGuild: Boolean(data.inGuild),
      });
      setConnState(data.connected ? "connected" : "not_connected");
      onNotify("Discord status synced");
    } catch {
      onNotify("Network error refreshing Discord status", "err");
    } finally {
      setRefreshingDiscord(false);
    }
  };

  const handleDisconnectDiscord = async () => {
    setDisconnecting(true);
    try {
      const res = await fetch("/api/discord/disconnect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        onNotify("Could not disconnect Discord", "err");
        return;
      }
      onDiscordStatusChange({
        connected: false,
        discordUserId: "",
        discordUsername: "",
        discordAvatarUrl: "",
        inGuild: false,
      });
      setConnState("not_connected");
      setConnError("");
      onNotify("Discord disconnected");
    } finally {
      setDisconnecting(false);
    }
  };

  const handleUpdateEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingEmail(true);
    try {
      const res = await fetch("/studio/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "update-email", email: emailDraft }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Could not update email", "err");
        return;
      }
      setEmail(data.email);
      setEmailDraft(data.email);
      setEmailOpen(false);
      onNotify("Email updated");
    } finally {
      setSavingEmail(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      const res = await fetch("/studio/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "change-password",
          currentPassword: curPw,
          newPassword: newPw,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Could not update password", "err");
        return;
      }
      setCurPw("");
      setNewPw("");
      setPwOpen(false);
      onNotify("Password updated");
    } finally {
      setSavingPw(false);
    }
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeletingAccount(true);
    try {
      const res = await fetch("/studio/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete-account", confirmSlug: deleteConfirm }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || "Could not delete account", "err");
        return;
      }
      window.location.replace("/");
    } finally {
      setDeletingAccount(false);
    }
  };

  const isBusy =
    connState === "connecting" || connState === "authorizing" || connState === "joining";

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
          {t.accountSettings}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
        {/* ROW 1 · BENTO HERO: Profile Photo (4) + General Information (8) */}
        <section
          className={`dl-studio-card md:col-span-5 lg:col-span-4 min-w-0 h-full p-5 flex flex-col justify-between gap-4 overflow-hidden transition-colors ${
            avatarDragOver ? "!border-white/40 bg-white/[0.04]" : ""
          }`}
          onDragOver={(e) => {
            if (!onAvatarChange) return;
            e.preventDefault();
            setAvatarDragOver(true);
          }}
          onDragLeave={() => setAvatarDragOver(false)}
          onDrop={(e) => {
            if (!onAvatarChange) return;
            e.preventDefault();
            setAvatarDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) void handleAvatarFile(f);
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Camera className="w-4 h-4 text-zinc-500 shrink-0" strokeWidth={1.6} />
            <h2 className="text-[13px] font-semibold text-white truncate">Profile Photo</h2>
          </div>

          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleAvatarFile(f);
              e.target.value = "";
            }}
          />

          <div className="flex flex-1 flex-col items-center justify-center gap-3.5 py-2">
            <button
              type="button"
              disabled={!onAvatarChange || uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              className="group relative h-28 w-28 rounded-full overflow-hidden border border-white/15 bg-white/[0.03] flex items-center justify-center transition hover:border-white/35 focus-visible:outline-2 focus-visible:outline-white/60 cursor-pointer disabled:cursor-default"
              aria-label="Upload profile photo"
            >
              {avatarUrl && !avatarBroken ? (
                <img
                  src={avatarUrl}
                  alt={displayName || profileSlug || "Profile avatar"}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarBroken(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1 text-zinc-400">
                  <UserRound className="w-8 h-8 text-zinc-500" strokeWidth={1.5} />
                  <span className="text-[10.5px] font-medium text-zinc-400">Add photo</span>
                </div>
              )}

              <span
                className={`absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/65 text-white transition-opacity ${
                  uploadingAvatar ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                }`}
              >
                {uploadingAvatar ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="font-mono tabular-nums text-[10px]">
                      {avatarUploadPct != null ? `${avatarUploadPct}%` : "Uploading"}
                    </span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span className="text-[10.5px] font-medium">
                      {avatarUrl && !avatarBroken ? "Change" : "Upload"}
                    </span>
                  </>
                )}
              </span>
            </button>

            <div className="text-center min-w-0 max-w-full" data-no-i18n="true">
              <div className="text-xs font-medium text-white truncate">
                {displayName?.trim() || profileSlug}
              </div>
              <div className="font-mono text-[11px] text-zinc-500 truncate mt-0.5">
                @{profileSlug}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!onAvatarChange || uploadingAvatar}
              onClick={() => avatarInputRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {uploadingAvatar ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Upload className="w-3.5 h-3.5" />
              )}
              <span>{uploadingAvatar ? "Uploading..." : avatarUrl ? "Change Photo" : "Upload Photo"}</span>
            </button>
            {avatarUrl && onAvatarChange && (
              <button
                type="button"
                disabled={uploadingAvatar}
                onClick={() => {
                  onAvatarChange("");
                  onNotify("Profile photo removed");
                }}
                className="dl-studio-subcard p-2 rounded-xl text-zinc-400 hover:text-white hover:border-white/25 hover:bg-white/[0.08] transition cursor-pointer shrink-0"
                title="Remove profile photo"
                aria-label="Remove profile photo"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* General Information */}
        <section className="dl-studio-card md:col-span-7 lg:col-span-8 min-w-0 h-full p-5 flex flex-col gap-4 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <UserRound className="w-4 h-4 text-zinc-500 shrink-0" />
            <h2 className="text-[13px] font-semibold text-white truncate">{t.generalInfo}</h2>
          </div>
          <div className="space-y-3.5 flex-1 flex flex-col justify-center min-w-0">
            <div>
              <label htmlFor="settings-username-input" className="block text-[11.5px] text-zinc-400 mb-1.5">
                Username
              </label>
              <div className="dl-studio-subcard dl-input-shell flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200">
                <Pencil className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                {onUsernameChange ? (
                  <input
                    id="settings-username-input"
                    aria-label="Username"
                    value={profileSlug}
                    maxLength={32}
                    onChange={(event) => onUsernameChange(event.target.value)}
                    className="dl-bare-input font-mono min-w-0 flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-500"
                    placeholder="username"
                  />
                ) : (
                  <span className="font-mono flex-1 min-w-0 truncate text-zinc-200">@{profileSlug}</span>
                )}
                <span className="font-mono text-[10.5px] text-zinc-500 shrink-0 hidden sm:inline">
                  deathlog.lol/{profileSlug}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="settings-displayname-input" className="block text-[11.5px] text-zinc-400 mb-1.5">
                Display Name
              </label>
              <div className="dl-studio-subcard dl-input-shell flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200">
                <Monitor className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                <input
                  id="settings-displayname-input"
                  aria-label="Display Name"
                  value={displayName ?? ""}
                  maxLength={60}
                  onChange={(event) => onDisplayNameChange(event.target.value)}
                  className="dl-bare-input min-w-0 flex-1 bg-transparent text-zinc-100 placeholder:text-zinc-500"
                  placeholder={profileSlug}
                />
              </div>
            </div>

            <div>
              <label className="block text-[11.5px] text-zinc-400 mb-1.5">Email</label>
              <div className="dl-studio-subcard flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs text-zinc-200">
                <Mail className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                <span className="flex-1 min-w-0 truncate font-mono text-[11.5px]">
                  {email
                    ? showEmail
                      ? email
                      : "•".repeat(Math.min(20, Math.max(12, email.length)))
                    : "No email linked"}
                </span>
                {email && (
                  <button
                    type="button"
                    onClick={() => setShowEmail((v) => !v)}
                    className="text-zinc-500 hover:text-zinc-200 transition cursor-pointer shrink-0"
                    title={showEmail ? "Hide email" : "Show email"}
                  >
                    {showEmail ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ROW 2 · PREFERENCES BENTO TRIO: Auto Save (4) + Icon Accent (4) + Language (4) */}
        <section className="dl-studio-card md:col-span-6 lg:col-span-4 min-w-0 h-full p-5 flex flex-col justify-between gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <Save className="w-4 h-4 text-zinc-500 shrink-0" strokeWidth={1.5} />
              <h2 className="text-[13px] font-semibold text-white truncate">Auto save</h2>
            </div>
            <ToggleRow
              label=""
              ariaLabel="Auto save"
              checked={autoSave}
              onChange={onAutoSaveChange}
            />
          </div>
          <div className="space-y-1.5 flex-1 flex flex-col justify-center">
            <div className="text-xs font-medium text-zinc-100">
              {autoSave ? "Publishing edits automatically" : "Manual draft mode active"}
            </div>
            <p className="text-[11.5px] text-zinc-400 leading-relaxed">
              Saves every edit and publishes it live after a short pause. Turn off to keep edits in
              draft until you click Save &amp; Publish.
            </p>
          </div>
        </section>

        {/* Icon Accent Color */}
        <section className="dl-studio-card md:col-span-6 lg:col-span-4 min-w-0 h-full p-5 flex flex-col justify-between gap-3 overflow-hidden">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <Palette className="w-4 h-4 text-zinc-500 shrink-0" />
              <h2 className="text-[13px] font-semibold text-white truncate">Icon Accent Color</h2>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-zinc-400 shrink-0">
              {iconHex}
            </span>
          </div>

          <div className="flex flex-1 flex-col justify-center gap-3 min-w-0">
            <div className="flex items-center justify-between gap-3 min-w-0">
              <div className="inline-flex items-center gap-3 min-w-0">
                <StudioColorPicker
                  value={iconHex}
                  onChange={(hex) => applyCustomIconHex(hex, true)}
                  compact
                  title="Custom icon accent color"
                />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-white">Studio Icons</div>
                  <div className="text-[11px] text-zinc-500 truncate">Pick any custom hex</div>
                </div>
              </div>
              {iconHex !== "#FFFFFF" && (
                <button
                  type="button"
                  onClick={() => applyCustomIconHex("#FFFFFF")}
                  className="dl-studio-subcard px-2.5 py-1 rounded-lg hover:border-white/25 hover:bg-white/[0.08] text-[11px] text-zinc-200 hover:text-white transition cursor-pointer shrink-0"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {ICON_ACCENT_THEMES.map((theme) => {
                const active = iconHex.toUpperCase() === theme.hex.toUpperCase();
                return (
                  <button
                    key={theme.id}
                    type="button"
                    title={theme.label}
                    aria-label={theme.label}
                    onClick={() => applyCustomIconHex(theme.hex)}
                    className={`w-6 h-6 rounded-full border transition cursor-pointer ${
                      active ? "scale-110 border-white ring-2 ring-white/35" : "border-white/20 hover:scale-105"
                    }`}
                    style={{ backgroundColor: theme.hex }}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* Language Settings */}
        <section className="dl-studio-card md:col-span-12 lg:col-span-4 min-w-0 h-full p-5 flex flex-col gap-3 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Languages className="w-4 h-4 text-zinc-500 shrink-0" />
            <h2 className="text-[13px] font-semibold text-white truncate">{t.languageSettings}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-2 flex-1">
            {STUDIO_LANGUAGES.map((l) => {
              const active = lang === l.id;
              return (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => {
                    setLang(l.id);
                    onNotify(
                      l.id === "es"
                        ? `Idioma cambiado a ${l.label}`
                        : l.id === "pt"
                          ? `Idioma definido para ${l.label}`
                          : `Language set to ${l.label}`
                    );
                  }}
                  className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                    active
                      ? "bg-white text-black font-semibold shadow-sm"
                      : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-3.5 rounded-[3px] overflow-hidden border border-white/15 shrink-0 inline-flex">
                      {l.id === "en" && (
                        <svg viewBox="0 0 20 14" className="w-full h-full">
                          <rect width="20" height="14" fill="#B22234" />
                          <path d="M0 2h20M0 5h20M0 8h20M0 11h20" stroke="#FFF" strokeWidth="1.2" />
                          <rect width="9" height="7.5" fill="#3C3B6E" />
                        </svg>
                      )}
                      {l.id === "es" && (
                        <svg viewBox="0 0 20 14" className="w-full h-full">
                          <rect width="20" height="14" fill="#AA151B" />
                          <rect y="3.5" width="20" height="7" fill="#F1BF00" />
                        </svg>
                      )}
                      {l.id === "pt" && (
                        <svg viewBox="0 0 20 14" className="w-full h-full">
                          <rect width="20" height="14" fill="#009C3B" />
                          <polygon points="10,2 18,7 10,12 2,7" fill="#FFDF00" />
                          <circle cx="10" cy="7" r="2.6" fill="#002776" />
                        </svg>
                      )}
                    </span>
                    <span className="truncate">{l.label}</span>
                  </span>
                  {active && <Check className="w-3.5 h-3.5 text-black shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* ROW 3 · INTEGRATIONS BENTO PAIR: Discord (6) + Connections (6) */}
        <section className="dl-studio-card md:col-span-6 min-w-0 h-full p-5 flex flex-col justify-between gap-3.5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <MessagesSquare className="w-4 h-4 text-zinc-500 shrink-0" />
              <h2 className="text-[13px] font-semibold text-white truncate">{t.discordSettings}</h2>
            </div>
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 text-[11px] font-medium ${
                connState === "connected"
                  ? "text-emerald-400"
                  : connState === "failed"
                    ? "text-zinc-200"
                    : isBusy
                      ? "text-zinc-300"
                      : "text-zinc-500"
              }`}
            >
              {isBusy && <Loader2 className="w-3 h-3 animate-spin" />}
              {connState === "connected" && <CheckCircle2 className="w-3 h-3" />}
              {connState === "failed" && <AlertTriangle className="w-3 h-3" />}
              <span>{STATE_LABEL[connState]}</span>
            </span>
          </div>

          {discordVerified ? (
            <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full overflow-hidden border border-white/[0.1] bg-[#17171C] flex items-center justify-center shrink-0">
                  {discordAvatarUrl ? (
                    <img
                      src={discordAvatarUrl}
                      alt={discordUsername || "Discord"}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <SocialPlatformIcon platform="discord" colored className="w-4 h-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-white truncate">
                    {discordUsername ? `@${discordUsername}` : "Discord Connected"}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {discordInGuild ? "Connected · In Server" : "Connected · Not in Server"}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!discordInGuild && (
                  <a
                    href={DISCORD_INVITE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition whitespace-nowrap"
                  >
                    <span>Join Server</span>
                  </a>
                )}
                <button
                  type="button"
                  disabled={refreshingDiscord}
                  onClick={handleRefreshDiscordStatus}
                  className="dl-studio-subcard p-2 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-zinc-300 hover:text-white disabled:opacity-50 transition cursor-pointer"
                  title="Refresh"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${refreshingDiscord ? "animate-spin" : ""}`} />
                </button>
                <button
                  type="button"
                  disabled={disconnecting}
                  onClick={handleDisconnectDiscord}
                  className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs text-zinc-200 hover:text-white disabled:opacity-50 transition cursor-pointer whitespace-nowrap"
                >
                  <Unlink className="w-3.5 h-3.5" />
                  <span>{disconnecting ? "..." : "Disconnect"}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-1 flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full border border-white/[0.08] bg-black/60 flex items-center justify-center shrink-0">
                  <SocialPlatformIcon platform="discord" className="w-4 h-4 text-zinc-400" />
                </div>
                <div>
                  <div className="text-xs font-medium text-white">Discord</div>
                  <div className="text-[11px] text-zinc-500">Sync live status &amp; avatar</div>
                </div>
              </div>

              <button
                type="button"
                disabled={isBusy}
                onClick={handleConnectDiscord}
                className="inline-flex items-center gap-2 py-2 px-4 rounded-xl bg-white hover:bg-zinc-200 text-xs font-semibold text-black disabled:opacity-60 transition cursor-pointer whitespace-nowrap"
              >
                {isBusy ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <SocialPlatformIcon platform="discord" className="w-3.5 h-3.5" />
                )}
                <span>{isBusy ? STATE_LABEL[connState] : "Connect Discord"}</span>
              </button>
            </div>
          )}
          {connError && (
            <div className="rounded-lg border border-white/15 bg-white/[0.04] px-3 py-2 text-xs text-zinc-200">
              {connError}
            </div>
          )}
        </section>

        {/* Connections */}
        <section className="dl-studio-card md:col-span-6 min-w-0 h-full p-5 flex flex-col gap-3.5 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="w-4 h-4 text-zinc-500 shrink-0" />
            <h2 className="text-[13px] font-semibold text-white truncate">{t.connections}</h2>
          </div>
          <div className="space-y-2.5 flex-1 min-w-0">
            <div className="dl-studio-subcard flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <GoogleMark className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs font-medium text-white block">Google</span>
                  {(oauthProvider === "google" || (email && /@(gmail|googlemail)\.com$/i.test(email.trim()))) && email && (
                    <span className="text-[10.5px] font-mono text-zinc-500 truncate block">{email}</span>
                  )}
                </div>
              </div>
              {oauthProvider === "google" || Boolean(email && /@(gmail|googlemail)\.com$/i.test(email.trim())) ? (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-medium text-emerald-400">Connected</span>
                  <button
                    type="button"
                    onClick={() => openConnVerify("change-google")}
                    className="dl-studio-subcard px-2.5 py-1 rounded-lg hover:border-white/25 hover:bg-white/[0.08] text-[10.5px] text-zinc-200 hover:text-white transition cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => openConnVerify("disconnect-google")}
                    className="dl-studio-subcard px-2.5 py-1 rounded-lg hover:border-white/25 hover:bg-white/[0.08] text-[10.5px] text-zinc-300 hover:text-white transition cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <a
                  href="/api/auth/oauth/google?next=/settings"
                  className="dl-studio-subcard px-3 py-1.5 rounded-lg hover:border-white/25 hover:bg-white/[0.07] text-[11px] font-medium text-zinc-200 hover:text-white transition shrink-0 whitespace-nowrap"
                >
                  Connect Google
                </a>
              )}
            </div>

            <div className="dl-studio-subcard flex flex-wrap items-center justify-between gap-3 rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <SocialPlatformIcon platform="discord" colored className="w-4 h-4 shrink-0" />
                <div className="min-w-0">
                  <span className="text-xs font-medium text-white block">Discord</span>
                  {discordVerified && discordUsername && (
                    <span className="text-[10.5px] font-mono text-zinc-500 truncate block">@{discordUsername}</span>
                  )}
                </div>
              </div>
              {discordVerified ? (
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] font-medium text-emerald-400">Connected</span>
                  <button
                    type="button"
                    onClick={() => openConnVerify("change-discord")}
                    className="dl-studio-subcard px-2.5 py-1 rounded-lg hover:border-white/25 hover:bg-white/[0.08] text-[10.5px] text-zinc-200 hover:text-white transition cursor-pointer"
                  >
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => openConnVerify("disconnect-discord")}
                    className="dl-studio-subcard px-2.5 py-1 rounded-lg hover:border-white/25 hover:bg-white/[0.08] text-[10.5px] text-zinc-300 hover:text-white transition cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleConnectDiscord}
                  className="dl-studio-subcard px-3 py-1.5 rounded-lg hover:border-white/25 hover:bg-white/[0.07] text-[11px] font-medium text-zinc-200 hover:text-white transition cursor-pointer whitespace-nowrap"
                >
                  Connect Discord
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ROW 4 · STORAGE & ACCOUNT BENTO: Media Storage (5) + Security (3) + Account Actions (4) */}
        <section className="dl-studio-card md:col-span-12 lg:col-span-5 min-w-0 h-full p-5 flex flex-col gap-3.5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <HardDrive className="w-4 h-4 text-zinc-500 shrink-0" />
              <h2 className="text-[13px] font-semibold text-white truncate">{t.mediaStorage}</h2>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-zinc-400 shrink-0">
              {usedStorageMb.toFixed(1)} / {maxStorageMb} MB ({storagePct}%)
            </span>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-[11.5px] text-zinc-400">
              <span>{assets.length} uploaded files</span>
              <span className="font-mono tabular-nums">
                {Math.max(0, maxStorageMb - usedStorageMb).toFixed(1)} MB free
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-white/[0.06] overflow-hidden">
              <div
                className="h-full rounded-full bg-white transition-all duration-300"
                style={{ width: `${Math.max(storagePct, usedStorageBytes > 0 ? 3 : 0)}%` }}
              />
            </div>
          </div>

          {assets.length > 0 ? (
            <div className="space-y-1.5 max-h-48 overflow-y-auto pt-0.5">
              {assets.map((a) => (
                <div
                  key={a.id}
                  className="dl-studio-subcard flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-zinc-200 truncate">{a.filename}</div>
                    <div className="font-mono tabular-nums text-[10px] text-zinc-500">
                      {a.category} · {(a.sizeBytes / 1024).toFixed(1)} KB
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteAsset(a.id)}
                    className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-white/10 cursor-pointer shrink-0"
                    title="Delete file"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-1 items-center justify-center py-6 text-xs text-zinc-500">
              No files uploaded yet
            </div>
          )}
        </section>

        {/* Security Settings */}
        <section className="dl-studio-card md:col-span-6 lg:col-span-3 min-w-0 h-full p-5 flex flex-col gap-3.5 overflow-hidden">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <ShieldCheck className="w-4 h-4 text-zinc-500 shrink-0" />
              <h2 className="text-[13px] font-semibold text-white truncate">{t.securitySettings}</h2>
            </div>
            <span className="font-mono tabular-nums text-[11px] text-zinc-500 shrink-0">
              {activeSessions.length} active
            </span>
          </div>

          <p className="text-[11.5px] text-zinc-400 leading-relaxed">
            Review devices signed in to your account or sign out everywhere at once.
          </p>

          <button
            type="button"
            onClick={() => setSessionsOpen((v) => !v)}
            className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer whitespace-nowrap"
          >
            <Shield className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
            <span>{sessionsOpen ? "Hide Sessions" : "Session Management"}</span>
          </button>

          {sessionsOpen && (
            <div className="space-y-2 pt-1">
              {activeSessions.map((s) => (
                <div
                  key={s.id}
                  className="dl-studio-subcard rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="text-zinc-200 truncate text-[11px]">{s.userAgent}</div>
                    <div className="font-mono tabular-nums text-[10px] text-zinc-500 mt-0.5">
                      {new Date(s.createdAt).toLocaleString()}
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-emerald-400 shrink-0">
                    Active
                  </span>
                </div>
              ))}
              <button
                type="button"
                onClick={onLogoutAll}
                className="dl-studio-subcard w-full py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
              >
                Sign Out All Devices
              </button>
            </div>
          )}
        </section>

        {/* Account Actions */}
        <section className="dl-studio-card md:col-span-6 lg:col-span-4 min-w-0 h-full p-5 flex flex-col gap-3.5 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <Settings2 className="w-4 h-4 text-zinc-500 shrink-0" />
            <h2 className="text-[13px] font-semibold text-white truncate">{t.accountActions}</h2>
          </div>
          <div className="space-y-2.5 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setEmailOpen((v) => !v)}
              className="dl-studio-subcard w-full py-2.5 px-3 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
            >
              Change Email
            </button>

            {emailOpen && (
              <form
                onSubmit={handleUpdateEmail}
                className="dl-studio-subcard p-3 rounded-xl flex gap-2"
              >
                <input
                  type="email"
                  required
                  value={emailDraft}
                  onChange={(e) => setEmailDraft(e.target.value)}
                  placeholder="you@example.com"
                  className="dl-input flex-1 min-w-0 text-xs"
                />
                <button
                  type="submit"
                  disabled={savingEmail}
                  className="px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-black disabled:opacity-50 transition cursor-pointer shrink-0"
                >
                  {savingEmail ? "..." : "Save"}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={() => setPwOpen((v) => !v)}
              className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl hover:border-white/25 hover:bg-white/[0.07] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-zinc-300" />
              <span>Change Password</span>
            </button>

            {pwOpen && (
              <form
                onSubmit={handleUpdatePassword}
                className="dl-studio-subcard p-3 rounded-xl space-y-2"
              >
                <input
                  type="password"
                  required
                  value={curPw}
                  onChange={(e) => setCurPw(e.target.value)}
                  placeholder="Current password"
                  className="dl-input text-xs"
                />
                <input
                  type="password"
                  required
                  minLength={10}
                  value={newPw}
                  onChange={(e) => setNewPw(e.target.value)}
                  placeholder="New password (min 10 chars)"
                  className="dl-input text-xs"
                />
                <button
                  type="submit"
                  disabled={savingPw}
                  className="w-full py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-black disabled:opacity-50 transition cursor-pointer"
                >
                  {savingPw ? "Updating..." : "Update Password"}
                </button>
              </form>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5 text-zinc-300" />
              <span>Logout</span>
            </button>

            <button
              type="button"
              onClick={() => setDeleteOpen((v) => !v)}
              className="dl-studio-subcard w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 text-zinc-300" />
              <span>Delete Account</span>
            </button>

            {deleteOpen && (
              <form
                onSubmit={handleDeleteAccount}
                className="p-3 rounded-lg border border-white/20 bg-white/[0.05] space-y-2.5"
              >
                <p className="text-[11.5px] text-zinc-200 leading-relaxed">
                  Deletes your profile, analytics &amp; uploaded media permanently. Type{" "}
                  <span className="font-mono font-semibold text-white">{profileSlug}</span> to confirm:
                </p>
                <div className="flex gap-2">
                  <input
                    type="text"
                    required
                    value={deleteConfirm}
                    onChange={(e) => setDeleteConfirm(e.target.value)}
                    placeholder={profileSlug}
                    className="dl-input font-mono text-xs flex-1 min-w-0"
                  />
                  <button
                    type="submit"
                    disabled={
                      deletingAccount ||
                      deleteConfirm.trim().toLowerCase() !== profileSlug.toLowerCase()
                    }
                    className="px-3.5 py-2 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-black disabled:opacity-40 transition cursor-pointer shrink-0"
                  >
                    {deletingAccount ? "..." : "Delete"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </section>
      </div>

      {connAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-2xl border border-white/[0.12] bg-[#0B0B0F] p-5 space-y-4 shadow-2xl">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-white">
                {connAction === "disconnect-google"
                  ? "Remove Google Account"
                  : connAction === "change-google"
                    ? "Change Google Account"
                    : connAction === "disconnect-discord"
                      ? "Remove Discord Account"
                      : "Change Discord Account"}
              </h3>
              <p className="text-[11.5px] text-zinc-400 leading-relaxed">
                {connAction.includes("discord")
                  ? "Verification required. Removing Discord pauses your public profile until a verified Discord in our server is linked."
                  : "Verification required before modifying your linked Google account."}
              </p>
            </div>

            <form onSubmit={handleConfirmConnAction} className="space-y-3">
              {email && email.includes("@") ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    disabled={connSending}
                    onClick={() => void handleSendConnCode()}
                    className="dl-studio-subcard w-full py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-white transition cursor-pointer disabled:opacity-45"
                  >
                    {connSending ? "Sending code..." : "Send 6-Digit Verification Code"}
                  </button>
                  {connMsg && (
                    <p className="text-[11px] font-mono text-emerald-400">{connMsg}</p>
                  )}
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit code"
                    value={connCode}
                    onChange={(e) => setConnCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="dl-input font-mono text-xs tracking-[0.22em]"
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Confirm with your account password
                  </label>
                  <input
                    type="password"
                    placeholder="Current password"
                    value={connPassword}
                    onChange={(e) => setConnPassword(e.target.value)}
                    className="dl-input text-xs"
                  />
                </div>
              )}

              {connErr && (
                <p className="text-[11px] text-zinc-200 bg-white/[0.06] border border-white/15 rounded-lg px-2.5 py-2">
                  {connErr}
                </p>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConnAction(null)}
                  className="px-3.5 py-2 rounded-xl border border-white/10 text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={connSubmitting || (connCode.length !== 6 && !connPassword)}
                  className="flex-1 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition disabled:opacity-40 cursor-pointer"
                >
                  {connSubmitting ? "Verifying..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
