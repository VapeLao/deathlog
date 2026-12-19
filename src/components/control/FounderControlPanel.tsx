"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Crown,
  Database,
  Download,
  Eraser,
  Eye,
  FileImage,
  Gift,
  HardDrive,
  Hash,
  KeyRound,
  LogOut,
  Mail,
  Megaphone,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import type { ControlSnapshot, ControlUserRow, StaffRole } from "@/lib/control-store";
import type { OfficialBadgeId } from "@/lib/member-store";
import { StudioSelect } from "@/components/studio/StudioSelect";

const ALL_BADGES: { id: OfficialBadgeId; label: string }[] = [
  { id: "founder", label: "Founder" },
  { id: "early", label: "Early" },
  { id: "verified", label: "Verified" },
  { id: "donor", label: "Donator" },
  { id: "booster", label: "Booster" },
  { id: "developer", label: "Developer" },
  { id: "recruiter", label: "10 Friends" },
  { id: "staff", label: "Staff" },
  { id: "christmas", label: "Christmas" },
  { id: "iphone", label: "iPhone" },
  { id: "android", label: "Android" },
];

export function FounderControlPanel({ initial }: { initial: ControlSnapshot }) {
  const [data, setData] = useState<ControlSnapshot>(initial);
  const [tab, setTab] = useState<"users" | "platform" | "promos" | "orders" | "media">("users");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "premium" | "banned" | "staff" | "discord">("all");
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create user form
  const [showCreateUser, setShowCreateUser] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPlan, setNewPlan] = useState<"free" | "premium">("free");
  const [newRole, setNewRole] = useState<StaffRole>("none");

  // Promo generator form
  const [promoReward, setPromoReward] = useState<"premium" | "verified" | "donor">("premium");
  const [promoUses, setPromoUses] = useState(1);
  const [promoCustomCode, setPromoCustomCode] = useState("");

  // Platform announcement draft
  const [announcementDraft, setAnnouncementDraft] = useState(initial.platform.announcementText);

  const isFounder = data.viewerRole === "founder";

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3400);
  };

  const runAction = async (payload: Record<string, unknown>, fallbackMsg: string) => {
    const key = String(payload.memberId || payload.orderId || payload.code || payload.assetId || payload.action);
    setBusyId(key);
    try {
      const res = await fetch("/api/control", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json().catch(() => null)) as (ControlSnapshot & {
        ok?: boolean;
        message?: string;
        error?: string;
      }) | null;
      if (!res.ok || !json?.ok) {
        notify(json?.error || "Action failed");
        return false;
      }
      setData({
        viewerRole: json.viewerRole,
        viewerName: json.viewerName,
        stats: json.stats,
        envHealth: json.envHealth,
        platform: json.platform,
        users: json.users,
        orders: json.orders,
        media: json.media,
        promos: json.promos,
        auditLogs: json.auditLogs,
      });
      notify(json.message && json.message !== "Done" ? json.message : fallbackMsg);
      return true;
    } catch {
      notify("Network error");
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const refreshAll = async () => {
    setBusyId("refresh");
    try {
      const res = await fetch("/api/control", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as ControlSnapshot;
        setData(json);
        notify("Refreshed live telemetry");
      }
    } finally {
      setBusyId(null);
    }
  };

  const exportBackupJson = () => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `deathlog-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported JSON snapshot");
  };

  const filteredUsers = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.users.filter((u) => {
      if (filter === "premium" && u.plan !== "premium") return false;
      if (filter === "banned" && !u.isBanned) return false;
      if (filter === "staff" && u.staffRole === "none") return false;
      if (filter === "discord" && !u.discordVerified) return false;
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.profileSlug.toLowerCase().includes(q) ||
        String(u.uid).includes(q) ||
        u.discordUsername.toLowerCase().includes(q)
      );
    });
  }, [data.users, filter, query]);

  const toggleBadge = (u: ControlUserRow, badgeId: OfficialBadgeId) => {
    const has = u.officialBadges.includes(badgeId);
    const next = has
      ? u.officialBadges.filter((b) => b !== badgeId)
      : [...u.officialBadges, badgeId];
    runAction(
      { action: "set-badges", memberId: u.id, targetLabel: `@${u.username}`, badges: next },
      `Updated badges for @${u.username}`
    );
  };

  return (
    <div
      data-studio-theme="crimson"
      className="min-h-screen bg-black text-white relative"
      style={{
        backgroundImage: "radial-gradient(rgba(255, 255, 255, 0.055) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-black/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/overview"
              className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Studio</span>
            </Link>
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-brand text-base font-bold tracking-tight text-white dl-glow-text truncate">
                {isFounder ? "Founder Control" : "Moderator Control"}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isFounder && (
              <button
                type="button"
                onClick={exportBackupJson}
                className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Backup JSON</span>
              </button>
            )}
            <button
              type="button"
              onClick={refreshAll}
              disabled={busyId === "refresh"}
              className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-zinc-200 hover:text-white transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${busyId === "refresh" ? "animate-spin" : ""}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>
      </header>

      <main data-elevated-cards="true" className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 6-Card Telemetry Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { label: "Total Users", value: data.stats.totalUsers, icon: Users },
            { label: "Active", value: data.stats.activeUsers, icon: CheckCircle2 },
            { label: "Premium", value: data.stats.premiumUsers, icon: Crown },
            { label: "Banned", value: data.stats.bannedUsers, icon: Ban },
            { label: "Total Views", value: data.stats.totalViews.toLocaleString(), icon: Eye },
            {
              label: isFounder ? "Revenue" : "In Discord",
              value: isFounder
                ? `$${(data.stats.paidRevenueCents / 100).toFixed(2)}`
                : data.stats.inGuildUsers,
              icon: isFounder ? Sparkles : Database,
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="dl-studio-card overflow-hidden p-4 space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>{stat.label}</span>
                  <Icon className="w-3.5 h-3.5 text-zinc-400" />
                </div>
                <div className="font-mono text-xl font-semibold text-white">{stat.value}</div>
              </div>
            );
          })}
        </div>

        {/* 5-Tab Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "users", label: `Users (${data.users.length})`, show: true },
                { id: "platform", label: "Platform & Bulk", show: isFounder },
                { id: "promos", label: `Promo Codes (${data.stats.activePromoCodes})`, show: isFounder },
                { id: "orders", label: `Orders (${data.stats.totalOrders})`, show: isFounder },
                { id: "media", label: `Media & Audit`, show: true },
              ] as const
            )
              .filter((t) => t.show)
              .map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs transition cursor-pointer ${
                    tab === t.id
                      ? "bg-white text-black font-semibold shadow-sm"
                      : "dl-studio-subcard text-zinc-200 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {t.label}
                </button>
              ))}
          </div>

          {tab === "users" && (
            <div className="flex flex-wrap items-center gap-2">
              {isFounder && (
                <button
                  type="button"
                  onClick={() => setShowCreateUser((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold shadow-sm transition cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Create User</span>
                </button>
              )}
              <div className="relative w-52">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search @user, UID..."
                  className="dl-input !pl-8 !pr-3 !py-1.5 text-xs"
                />
              </div>
              <div className="inline-flex items-center gap-1">
                {(["all", "premium", "staff", "discord", "banned"] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFilter(f)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] capitalize transition cursor-pointer ${
                      filter === f
                        ? "bg-white text-black font-semibold shadow-sm"
                        : "dl-studio-subcard text-zinc-200 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* TAB 1: USERS & POWER INSPECTOR */}
        {tab === "users" && (
          <div className="space-y-3">
            {isFounder && showCreateUser && (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const ok = await runAction(
                    {
                      action: "create-user",
                      username: newUsername,
                      password: newPassword,
                      plan: newPlan,
                      staffRole: newRole,
                    },
                    `Created @${newUsername}`
                  );
                  if (ok) {
                    setNewUsername("");
                    setNewPassword("");
                    setShowCreateUser(false);
                  }
                }}
                className="rounded-2xl border border-white/15 bg-[#0C0C10] p-4 grid grid-cols-1 sm:grid-cols-5 gap-2.5 items-end"
              >
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">Username</label>
                  <input
                    required
                    value={newUsername}
                    onChange={(e) => setNewUsername(e.target.value)}
                    placeholder="username"
                    className="dl-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">Password</label>
                  <input
                    required
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="min 6 chars"
                    className="dl-input text-xs"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">Plan</label>
                  <StudioSelect
                    value={newPlan}
                    onChange={(val) => setNewPlan(val as "free" | "premium")}
                    options={[
                      { value: "free", label: "Free" },
                      { value: "premium", label: "Premium" },
                    ]}
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] text-zinc-400 mb-1">Role</label>
                  <StudioSelect
                    value={newRole}
                    onChange={(val) => setNewRole(val as StaffRole)}
                    options={[
                      { value: "none", label: "User" },
                      { value: "moderator", label: "Moderator" },
                      { value: "founder", label: "Founder" },
                    ]}
                  />
                </div>
                <button
                  type="submit"
                  className="h-[38px] rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold cursor-pointer"
                >
                  Create Account
                </button>
              </form>
            )}

            {filteredUsers.map((u) => {
              const expanded = expandedUserId === u.id;
              return (
                <div
                  key={u.id}
                  className={`rounded-2xl border p-4 space-y-3 transition ${
                    u.isBanned
                      ? "border-red-500/25 bg-red-950/10"
                      : "dl-studio-card"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs px-2 py-1 rounded-lg border border-white/[0.09] bg-black text-zinc-300 shrink-0">
                        #{u.uid}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={`/${u.profileSlug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sm font-semibold text-white hover:underline truncate"
                          >
                            @{u.username}
                          </a>
                          {u.plan === "premium" && (
                            <span className="font-mono text-[9.5px] px-1.5 py-0.5 rounded bg-white text-black font-semibold">
                              PREMIUM
                            </span>
                          )}
                          {u.staffRole !== "none" && (
                            <span className="font-mono text-[9.5px] uppercase px-1.5 py-0.5 rounded border border-white/25 bg-white/10 text-white">
                              {u.staffRole}
                            </span>
                          )}
                          {u.isBanned && (
                            <span className="font-mono text-[9.5px] uppercase px-1.5 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/30">
                              BANNED
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-zinc-500 font-mono mt-0.5 flex flex-wrap items-center gap-2">
                          <span>{u.totalViews} views</span>
                          <span>·</span>
                          <span>
                            {u.usedStorageMb}/{u.maxStorageMb} MB
                          </span>
                          <span>·</span>
                          <span>{u.activeSessions} sessions</span>
                          <span>·</span>
                          <span>
                            Discord: {u.discordVerified ? `@${u.discordUsername || "verified"}` : "None"}{" "}
                            {u.discordInGuild ? "(In Server)" : ""}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isFounder && (
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() =>
                            runAction(
                              {
                                action: "set-plan",
                                memberId: u.id,
                                targetLabel: `@${u.username}`,
                                plan: u.plan === "premium" ? "free" : "premium",
                              },
                              u.plan === "premium"
                                ? `Revoked Premium from @${u.username}`
                                : `Granted Premium to @${u.username}`
                            )
                          }
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer ${
                            u.plan === "premium"
                              ? "border border-white/15 bg-white/[0.06] text-zinc-200 hover:bg-white/[0.12]"
                              : "bg-white text-black hover:bg-zinc-200"
                          }`}
                        >
                          <Crown className="w-3 h-3" />
                          <span>{u.plan === "premium" ? "Revoke" : "Give Premium"}</span>
                        </button>
                      )}

                      {isFounder && (
                        <div className="w-[120px]">
                          <StudioSelect
                            value={u.staffRole}
                            onChange={(val) =>
                              runAction(
                                {
                                  action: "set-role",
                                  memberId: u.id,
                                  targetLabel: `@${u.username}`,
                                  role: val as StaffRole,
                                },
                                `Set @${u.username} role to ${val}`
                              )
                            }
                            options={[
                              { value: "none", label: "User" },
                              { value: "moderator", label: "Moderator" },
                              { value: "founder", label: "Founder" },
                            ]}
                            className="!py-1.5 !px-2.5 !text-[11px]"
                          />
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            {
                              action: "set-active",
                              memberId: u.id,
                              targetLabel: `@${u.username}`,
                              active: !u.isActive,
                            },
                            u.isActive ? `Disabled @${u.username}` : `Enabled @${u.username}`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-white/[0.03] hover:bg-white/[0.09] text-[11px] text-zinc-300 transition cursor-pointer"
                      >
                        <Power className="w-3 h-3" />
                        <span>{u.isActive ? "Disable" : "Enable"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (u.isBanned) {
                            runAction(
                              { action: "set-ban", memberId: u.id, targetLabel: `@${u.username}`, banned: false },
                              `Unbanned @${u.username}`
                            );
                          } else {
                            const reason = window.prompt(`Ban reason for @${u.username}:`, "TOS Violation") ?? "";
                            runAction(
                              { action: "set-ban", memberId: u.id, targetLabel: `@${u.username}`, banned: true, reason },
                              `Banned @${u.username}`
                            );
                          }
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] transition cursor-pointer ${
                          u.isBanned
                            ? "border-white/20 bg-white/10 text-white"
                            : "border-red-500/25 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                        }`}
                      >
                        <Ban className="w-3 h-3" />
                        <span>{u.isBanned ? "Unban" : "Ban"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandedUserId(expanded ? null : u.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/[0.1] bg-white/[0.04] hover:bg-white/[0.1] text-[11px] text-zinc-200 transition cursor-pointer"
                      >
                        <span>Tools</span>
                        <ChevronDown className={`w-3 h-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
                      </button>
                    </div>
                  </div>

                  {/* Badges Strip */}
                  <div className="pt-2.5 border-t border-white/[0.05] flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 mr-1">
                      Badges:
                    </span>
                    {ALL_BADGES.filter(
                      (b) => isFounder || b.id === "verified" || b.id === "early" || b.id === "donor"
                    ).map((b) => {
                      const active = u.officialBadges.includes(b.id);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => toggleBadge(u, b.id)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10.5px] border transition cursor-pointer ${
                            active
                              ? "border-white/30 bg-white text-black font-semibold"
                              : "border-white/[0.07] bg-black/50 text-zinc-500 hover:text-zinc-200"
                          }`}
                        >
                          {active && <Check className="w-2.5 h-2.5" />}
                          <span>{b.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Expanded Advanced Power Tools */}
                  {expanded && (
                    <div className="pt-3 border-t border-white/[0.07] flex flex-wrap gap-2">
                      {isFounder && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              const v = window.prompt(`New username/slug for @${u.username}:`, u.username);
                              if (v && v.trim()) {
                                runAction(
                                  { action: "set-username", memberId: u.id, targetLabel: `@${u.username}`, username: v },
                                  `Renamed @${u.username} to @${v}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Rename @handle</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const v = window.prompt(`Custom UID for @${u.username}:`, String(u.uid));
                              if (v && Number(v) >= 1) {
                                runAction(
                                  { action: "set-uid", memberId: u.id, targetLabel: `@${u.username}`, uid: Number(v) },
                                  `Set @${u.username} to UID #${v}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <Hash className="w-3 h-3" />
                            <span>Edit UID</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const v = window.prompt(`New temporary password for @${u.username} (min 6 chars):`);
                              if (v && v.length >= 6) {
                                runAction(
                                  { action: "reset-password", memberId: u.id, targetLabel: `@${u.username}`, password: v },
                                  `Password reset for @${u.username}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <KeyRound className="w-3 h-3" />
                            <span>Reset Password</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const v = window.prompt(`Email for @${u.username}:`, u.email);
                              if (v !== null) {
                                runAction(
                                  { action: "set-email", memberId: u.id, targetLabel: `@${u.username}`, email: v },
                                  `Updated email for @${u.username}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <Mail className="w-3 h-3" />
                            <span>Set Email</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              runAction(
                                {
                                  action: "override-discord",
                                  memberId: u.id,
                                  targetLabel: `@${u.username}`,
                                  verified: !(u.discordVerified && u.discordInGuild),
                                  inGuild: !(u.discordVerified && u.discordInGuild),
                                },
                                `Toggled Discord override for @${u.username}`
                              )
                            }
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <UserCheck className="w-3 h-3" />
                            <span>
                              {u.discordVerified && u.discordInGuild ? "Revoke Discord Override" : "Force-Verify Discord"}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const v = window.prompt(`Storage quota in MB for @${u.username} (Free: 10, Premium: 25):`, String(u.maxStorageMb));
                              if (v && Number(v) >= 5) {
                                runAction(
                                  { action: "set-storage", memberId: u.id, targetLabel: `@${u.username}`, maxStorageMb: Number(v) },
                                  `Storage set to ${v} MB for @${u.username}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <HardDrive className="w-3 h-3" />
                            <span>Quota ({u.maxStorageMb} MB)</span>
                          </button>

                          {u.discordVerifiedId && (
                            <button
                              type="button"
                              onClick={() =>
                                runAction(
                                  { action: "push-discord-role", memberId: u.id, targetLabel: `@${u.username}`, productId: "premium" },
                                  `Pushed Premium role in Discord`
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                            >
                              <Send className="w-3 h-3" />
                              <span>Push Discord Role</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Reset @${u.username}'s profile design back to blank?`)) {
                                runAction(
                                  { action: "reset-profile", memberId: u.id, targetLabel: `@${u.username}` },
                                  `Reset profile config for @${u.username}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <Eraser className="w-3 h-3" />
                            <span>Reset Profile</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              const input = window.prompt(
                                `Set exact total views for @${u.username} (0 - 10,000,000):`,
                                String(u.totalViews)
                              );
                              if (input === null) return;
                              const n = Number(input.replace(/[,\s]/g, ""));
                              if (!Number.isFinite(n) || n < 0) {
                                setToast("Enter a valid number (0 or higher).");
                                return;
                              }
                              runAction(
                                {
                                  action: "set-views",
                                  memberId: u.id,
                                  targetLabel: `@${u.username}`,
                                  views: Math.floor(n),
                                },
                                `Set views to ${Math.floor(n).toLocaleString()} for @${u.username}`
                              );
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Set Views ({u.totalViews.toLocaleString()})</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Wipe all recorded views & clicks for @${u.username}?`)) {
                                runAction(
                                  { action: "wipe-views", memberId: u.id, targetLabel: `@${u.username}` },
                                  `Wiped views for @${u.username}`
                                );
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Wipe Views</span>
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          runAction(
                            { action: "kick-sessions", memberId: u.id, targetLabel: `@${u.username}` },
                            `Signed out all sessions for @${u.username}`
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-white/[0.09] bg-black hover:bg-white/[0.06] text-[11px] text-zinc-200 cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>Kick Sessions</span>
                      </button>

                      {isFounder && (
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Permanently delete @${u.username} and all their files?`)) {
                              runAction(
                                { action: "delete-user", memberId: u.id, targetLabel: `@${u.username}` },
                                `Deleted @${u.username}`
                              );
                            }
                          }}
                          className="ml-auto inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-[11px] text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Delete Account</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: PLATFORM CONTROLS, BULK TOOLS & ENV HEALTH */}
        {tab === "platform" && isFounder && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="dl-studio-card overflow-hidden p-5 space-y-4">
              <h2 className="text-sm font-semibold text-white">Global Switches</h2>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/50 p-3.5">
                  <div>
                    <div className="text-xs font-medium text-white">Maintenance Mode</div>
                    <div className="text-[11px] text-zinc-500">Temporarily pause public traffic</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        { action: "update-platform", maintenanceMode: !data.platform.maintenanceMode },
                        `Maintenance ${!data.platform.maintenanceMode ? "ON" : "OFF"}`
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      data.platform.maintenanceMode ? "bg-white text-black" : "border border-white/15 text-zinc-300"
                    }`}
                  >
                    {data.platform.maintenanceMode ? "ON" : "OFF"}
                  </button>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/50 p-3.5">
                  <div>
                    <div className="text-xs font-medium text-white">Lock New Registrations</div>
                    <div className="text-[11px] text-zinc-500">Stop new public signups</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        { action: "update-platform", registrationsLocked: !data.platform.registrationsLocked },
                        `Registrations ${!data.platform.registrationsLocked ? "LOCKED" : "OPEN"}`
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      data.platform.registrationsLocked ? "bg-white text-black" : "border border-white/15 text-zinc-300"
                    }`}
                  >
                    {data.platform.registrationsLocked ? "LOCKED" : "OPEN"}
                  </button>
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.06] space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-white inline-flex items-center gap-1.5">
                    <Megaphone className="w-3.5 h-3.5" />
                    Global Announcement Banner
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        {
                          action: "update-platform",
                          announcementEnabled: !data.platform.announcementEnabled,
                          announcementText: announcementDraft,
                        },
                        `Announcement ${!data.platform.announcementEnabled ? "enabled" : "hidden"}`
                      )
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      data.platform.announcementEnabled ? "bg-white text-black" : "border border-white/15 text-zinc-400"
                    }`}
                  >
                    {data.platform.announcementEnabled ? "LIVE" : "OFF"}
                  </button>
                </div>
                <div className="flex gap-2">
                  <input
                    value={announcementDraft}
                    onChange={(e) => setAnnouncementDraft(e.target.value)}
                    placeholder="e.g. Welcome to deathlog.lol BETA — Premium is $3.99!"
                    className="dl-input text-xs flex-1"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      runAction(
                        { action: "update-platform", announcementText: announcementDraft },
                        "Saved announcement text"
                      )
                    }
                    className="px-3.5 rounded-xl bg-white text-black text-xs font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              {/* Bulk Operations */}
              <div className="dl-studio-card overflow-hidden p-5 space-y-3">
                <h2 className="text-sm font-semibold text-white">Bulk Operations</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Re-number all accounts cleanly from UID #1?")) {
                        runAction({ action: "reset-uids" }, "All UIDs reset cleanly from #1");
                      }
                    }}
                    className="flex items-center gap-2 p-3 rounded-xl border border-white/[0.09] bg-black/50 hover:bg-white/[0.06] text-xs text-zinc-200 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 shrink-0" />
                    <span>Reset All UIDs (#1)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Grant Early (OG) badge to all current users?")) {
                        runAction({ action: "grant-early-all" }, "Granted Early badge to all users");
                      }
                    }}
                    className="flex items-center gap-2 p-3 rounded-xl border border-white/[0.09] bg-black/50 hover:bg-white/[0.06] text-xs text-zinc-200 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Give Early to All Users</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm("Force sign-out all non-staff users?")) {
                        runAction({ action: "kick-all-sessions" }, "Kicked all non-staff sessions");
                      }
                    }}
                    className="flex items-center gap-2 p-3 rounded-xl border border-white/[0.09] bg-black/50 hover:bg-white/[0.06] text-xs text-zinc-200 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 shrink-0" />
                    <span>Kick All Non-Staff</span>
                  </button>

                  <button
                    type="button"
                    onClick={exportBackupJson}
                    className="flex items-center gap-2 p-3 rounded-xl border border-white/[0.09] bg-black/50 hover:bg-white/[0.06] text-xs text-zinc-200 cursor-pointer"
                  >
                    <Download className="w-4 h-4 shrink-0" />
                    <span>Download Backup JSON</span>
                  </button>
                </div>
              </div>

              {/* Environment Health Check */}
              <div className="dl-studio-card overflow-hidden p-5 space-y-3">
                <h2 className="text-sm font-semibold text-white">Integrations Health</h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {(
                    [
                      { k: "discordOAuth", label: "Discord OAuth" },
                      { k: "discordBot", label: "Discord Bot" },
                      { k: "googleOAuth", label: "Google / Gmail" },
                      { k: "stripe", label: "Stripe" },
                      { k: "paypal", label: "PayPal" },
                      { k: "btc", label: "Bitcoin" },
                      { k: "ltc", label: "Litecoin" },
                      { k: "r2Storage", label: "R2 Storage" },
                    ] as const
                  ).map((item) => {
                    const ok = data.envHealth[item.k];
                    return (
                      <div
                        key={item.k}
                        className="rounded-xl border border-white/[0.07] bg-black/50 px-3 py-2 flex items-center justify-between gap-2"
                      >
                        <span className="text-[11px] text-zinc-300 truncate">{item.label}</span>
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            ok ? "bg-white" : "bg-zinc-700"
                          }`}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: PROMO / GIFT CODES */}
        {tab === "promos" && isFounder && (
          <div className="space-y-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runAction(
                  {
                    action: "create-promo",
                    reward: promoReward,
                    maxUses: promoUses,
                    code: promoCustomCode,
                  },
                  "Created promo code"
                );
                setPromoCustomCode("");
              }}
              className="dl-studio-card overflow-hidden p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
            >
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Reward</label>
                <StudioSelect
                  value={promoReward}
                  onChange={(val) => setPromoReward(val as "premium" | "verified" | "donor")}
                  options={[
                    { value: "premium", label: "Lifetime Premium" },
                    { value: "verified", label: "Verified Badge" },
                    { value: "donor", label: "Donator Badge" },
                  ]}
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Max Uses</label>
                <input
                  type="number"
                  min={1}
                  max={1000}
                  value={promoUses}
                  onChange={(e) => setPromoUses(Number(e.target.value))}
                  className="dl-input text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">Custom Code (optional)</label>
                <input
                  value={promoCustomCode}
                  onChange={(e) => setPromoCustomCode(e.target.value)}
                  placeholder="Auto-generate DL-XXXX"
                  className="dl-input text-xs font-mono uppercase"
                />
              </div>
              <button
                type="submit"
                className="h-[38px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Generate Code</span>
              </button>
            </form>

            <div className="space-y-2">
              {data.promos.length === 0 ? (
                <div className="dl-studio-card overflow-hidden py-10 text-center text-xs text-zinc-500">
                  No promo codes generated yet.
                </div>
              ) : (
                data.promos.map((p) => (
                  <div
                    key={p.code}
                    className="dl-studio-card overflow-hidden px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <Gift className="w-4 h-4 text-zinc-400" />
                      <span className="font-mono text-sm font-semibold text-white">{p.code}</span>
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                        {p.reward}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {p.usedCount}/{p.maxUses} used
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(p.code);
                          notify(`Copied ${p.code}`);
                        }}
                        className="p-1.5 rounded-lg border border-white/[0.08] text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => runAction({ action: "delete-promo", code: p.code }, `Deleted ${p.code}`)}
                        className="p-1.5 rounded-lg border border-white/[0.08] text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ORDERS & PAYMENTS */}
        {tab === "orders" && isFounder && (
          <div className="space-y-2.5">
            {data.orders.length === 0 ? (
              <div className="dl-studio-card overflow-hidden py-12 text-center text-xs text-zinc-500">
                No payment orders yet.
              </div>
            ) : (
              data.orders.map((o) => (
                <div
                  key={o.id}
                  className="dl-studio-card overflow-hidden p-4 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-semibold text-white">@{o.handle}</span>
                      <span className="font-mono text-zinc-400">{o.productId}</span>
                      <span className="font-mono uppercase text-[10px] px-1.5 py-0.5 rounded border border-white/10 bg-white/[0.04] text-zinc-300">
                        {o.method}
                      </span>
                      <span
                        className={`font-mono uppercase text-[10px] px-1.5 py-0.5 rounded ${
                          o.status === "paid"
                            ? "bg-white text-black font-semibold"
                            : "bg-white/[0.06] text-zinc-400"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                    <div className="font-mono text-[10.5px] text-zinc-500">
                      ${(o.amountCents / 100).toFixed(2)} · {o.id} · Discord Role:{" "}
                      {o.discordRoleAssigned ? "Assigned" : "Pending"}
                    </div>
                  </div>
                  {o.status !== "paid" && (
                    <button
                      type="button"
                      disabled={busyId === o.id}
                      onClick={() =>
                        runAction(
                          { action: "mark-order-paid", orderId: o.id },
                          `Approved ${o.id} & assigned Discord role`
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Approve &amp; Grant Role</span>
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 5: MEDIA INSPECTOR & AUDIT LOG */}
        {tab === "media" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {isFounder && (
              <div className="dl-studio-card overflow-hidden p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-white inline-flex items-center gap-2">
                    <FileImage className="w-4 h-4 text-zinc-400" />
                    <span>Uploaded Media ({data.media.length})</span>
                  </h2>
                  <span className="font-mono text-[11px] text-zinc-500">
                    {data.stats.totalStorageMb} MB total
                  </span>
                </div>
                {data.media.length === 0 ? (
                  <p className="text-xs text-zinc-500 py-6 text-center">No uploaded files yet.</p>
                ) : (
                  <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                    {data.media.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-xl border border-white/[0.07] bg-black/50 px-3 py-2.5 flex items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <a
                            href={m.publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-zinc-200 hover:text-white truncate block font-medium"
                          >
                            {m.filename}
                          </a>
                          <div className="font-mono text-[10px] text-zinc-500">
                            @{m.username} · {m.category} · {m.sizeMb} MB
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            runAction({ action: "delete-media", assetId: m.id }, `Removed ${m.filename}`)
                          }
                          className="p-1.5 rounded-lg border border-white/[0.08] text-zinc-500 hover:text-red-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="dl-studio-card overflow-hidden p-5 space-y-3">
              <h2 className="text-sm font-semibold text-white inline-flex items-center gap-2">
                <Activity className="w-4 h-4 text-zinc-400" />
                <span>Staff Audit Log</span>
              </h2>
              {data.auditLogs.length === 0 ? (
                <p className="text-xs text-zinc-500 py-6 text-center">No actions recorded yet.</p>
              ) : (
                <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                  {data.auditLogs.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-xl border border-white/[0.06] bg-black/50 px-3 py-2 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-white">
                          @{a.actor}{" "}
                          <span className="font-mono text-[10px] text-zinc-400">({a.action})</span>
                        </span>
                        <span className="font-mono text-[10px] text-zinc-500">{a.target}</span>
                      </div>
                      {a.details && <div className="text-[11px] text-zinc-500">{a.details}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl border border-white/15 bg-[#121216] text-xs font-medium text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
