"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  HardDrive,
  KeyRound,
  LogOut,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import type {
  AdminVerificationRequestItem,
  MemberAccountSummary,
  OfficialBadgeId,
} from "@/lib/member-store";
import { OFFICIAL_BADGE_CATALOG, OFFICIAL_BADGE_IDS } from "@/lib/badges";

interface Props {
  onNotify: (msg: string, kind?: "ok" | "err") => void;
}

export function FriendsManagerPanel({ onNotify }: Props) {
  const [members, setMembers] = useState<MemberAccountSummary[]>([]);
  const [verificationRequests, setVerificationRequests] = useState<AdminVerificationRequestItem[]>(
    []
  );
  const [loading, setLoading] = useState(true);
  const [registrationOpen, setRegistrationOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  const [username, setUsername] = useState("");
  const [profileSlug, setProfileSlug] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [password, setPassword] = useState("");
  const [maxStorageMb, setMaxStorageMb] = useState(60);
  const [creating, setCreating] = useState(false);

  const [resetId, setResetId] = useState<string | null>(null);
  const [resetPw, setResetPw] = useState("");
  const [showResetPw, setShowResetPw] = useState(false);
  const [editSlugId, setEditSlugId] = useState<string | null>(null);
  const [editSlugVal, setEditSlugVal] = useState("");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadMembers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/admin/api/members", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && Array.isArray(data.members)) {
        setMembers(data.members);
      }
      if (res.ok && typeof data.platform?.registrationOpen === "boolean") {
        setRegistrationOpen(data.platform.registrationOpen);
      }
      if (res.ok && Array.isArray(data.verificationRequests)) {
        setVerificationRequests(data.verificationRequests);
      }
    } finally {
      setLoading(false);
    }
  };

  const reviewVerification = async (
    requestId: string,
    decision: "approved" | "rejected",
    memberSlug: string
  ) => {
    const reviewerNote =
      decision === "rejected"
        ? window.prompt(`Optional reason for rejecting @${memberSlug}:`, "") ?? ""
        : "";
    const res = await fetch("/admin/api/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "review-verification",
        requestId,
        decision,
        reviewerNote,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || "Could not review verification request", "err");
      return;
    }
    if (Array.isArray(data.members)) setMembers(data.members);
    if (Array.isArray(data.verificationRequests)) {
      setVerificationRequests(data.verificationRequests);
    }
    onNotify(
      decision === "approved"
        ? `Approved & granted Verified badge to @${memberSlug}`
        : `Rejected verification request from @${memberSlug}`
    );
  };

  const toggleRegistration = async () => {
    const next = !registrationOpen;
    const res = await fetch("/admin/api/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "set-platform-settings", registrationOpen: next }),
    });
    const data = await res.json();
    if (res.ok && data.platform) {
      setRegistrationOpen(Boolean(data.platform.registrationOpen));
      onNotify(next ? "Public registration opened" : "Public registration paused");
    } else {
      onNotify(data.error || "Failed to update setting", "err");
    }
  };

  useEffect(() => {
    loadMembers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/admin/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          profileSlug: (profileSlug || username).trim().toLowerCase(),
          displayName: displayName.trim() || undefined,
          password,
          maxStorageMb,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create friend account");
      setMembers((prev) => [data.member, ...prev]);
      setUsername("");
      setProfileSlug("");
      setDisplayName("");
      setPassword("");
      onNotify(`Friend profile created: /${data.member.profileSlug}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : "Creation failed", "err");
    } finally {
      setCreating(false);
    }
  };

  const patchMember = async (payload: Record<string, unknown>, okMsg: string) => {
    const res = await fetch("/admin/api/members", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || "Update failed", "err");
      return false;
    }
    setMembers(data.members);
    onNotify(okMsg);
    return true;
  };

  const handleDelete = async (m: MemberAccountSummary) => {
    if (!window.confirm(`Delete @${m.profileSlug} and all their uploaded files permanently?`)) {
      return;
    }
    const res = await fetch(`/admin/api/members?id=${encodeURIComponent(m.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || "Delete failed", "err");
      return;
    }
    setMembers(data.members);
    onNotify(`Deleted @${m.profileSlug}`);
  };

  const copyText = (key: string, text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((c) => (c === key ? null : c)), 1600);
    onNotify(label);
  };

  const activeCount = members.filter((m) => m.isActive).length;
  const totalFriendViews = members.reduce((sum, m) => sum + m.totalViews, 0);
  const totalUsedMb = (
    members.reduce((sum, m) => sum + m.usedStorageBytes, 0) /
    (1024 * 1024)
  ).toFixed(1);

  const filteredMembers = members.filter((m) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      m.username.toLowerCase().includes(q) ||
      m.profileSlug.toLowerCase().includes(q) ||
      m.displayName.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      `#${m.uid}`.includes(q)
    );
  });

  const toggleBadge = (m: MemberAccountSummary, badge: OfficialBadgeId) => {
    const has = m.officialBadges.includes(badge);
    const next = has
      ? m.officialBadges.filter((b) => b !== badge)
      : [...m.officialBadges, badge];
    patchMember(
      { memberId: m.id, officialBadges: next },
      has ? `Removed ${badge} badge from @${m.profileSlug}` : `Granted ${badge} badge to @${m.profileSlug}`
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Users &amp; Platform</h2>
          <p className="text-xs text-zinc-500 mt-0.5">
            Manage registered profiles, UIDs, official badges, and public signups.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleRegistration}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-medium transition cursor-pointer ${
              registrationOpen
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/15"
                : "border-amber-500/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/15"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                registrationOpen ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
            <span>{registrationOpen ? "Signups: Open" : "Signups: Paused"}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              copyText("register", `${window.location.origin}/register`, "Copied /register link")
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.08] bg-white/[0.05] hover:bg-white/[0.1] text-xs font-medium text-white transition cursor-pointer"
          >
            {copiedKey === "register" ? (
              <Check className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5 text-zinc-400" />
            )}
            <span>Copy /register</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Friends", val: String(members.length) },
          { label: "Active", val: String(activeCount) },
          { label: "Views", val: totalFriendViews.toLocaleString() },
          { label: "Storage", val: `${totalUsedMb} MB` },
        ].map((k) => (
          <div key={k.label} className="ios-card p-3.5">
            <div className="text-[11px] text-zinc-500">{k.label}</div>
            <div className="mt-1 font-mono text-xl font-semibold text-white">{k.val}</div>
          </div>
        ))}
      </div>

      {/* Pending Creator Verification Requests (10K+ Followers) */}
      {verificationRequests.length > 0 && (
        <div className="ios-card p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-[13px] font-semibold text-white">
                Creator Verification Requests (10K+ Followers)
              </h3>
              <p className="text-[11px] text-zinc-500">
                {verificationRequests.filter((r) => r.status === "pending").length} pending ·
                Approving automatically grants the Verified badge.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {verificationRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-white/[0.08] bg-white/[0.025] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white/[0.08] text-zinc-200">
                      #{req.memberUid}
                    </span>
                    <span className="font-semibold text-white">@{req.memberSlug}</span>
                    <span className="text-zinc-400">· {req.platform}</span>
                    <span className="font-mono text-zinc-200">
                      {req.followersCount.toLocaleString()} followers
                    </span>
                    <span
                      className={`text-[10px] font-mono uppercase px-1.5 py-0.5 rounded ${
                        req.status === "pending"
                          ? "bg-amber-500/15 text-amber-300"
                          : req.status === "approved"
                            ? "bg-emerald-500/15 text-emerald-300"
                            : "bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {req.status}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                    <a
                      href={req.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-zinc-300 hover:text-white underline underline-offset-2 truncate max-w-[320px]"
                    >
                      <span className="truncate">{req.profileUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                    {req.note && <span className="text-zinc-500">· &ldquo;{req.note}&rdquo;</span>}
                  </div>
                </div>

                {req.status === "pending" && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => reviewVerification(req.id, "approved", req.memberSlug)}
                      className="px-3 py-1.5 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition cursor-pointer"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => reviewVerification(req.id, "rejected", req.memberSlug)}
                      className="px-3 py-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 text-xs font-medium transition cursor-pointer"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Create Friend Form */}
      <form onSubmit={handleCreate} className="ios-card p-5 space-y-4">
        <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
          <Plus className="w-3.5 h-3.5 text-zinc-400" />
          <span>New Friend Account</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#8E8E93] mb-1">
              Login Username (for /overview)
            </label>
            <input
              required
              className="dl-input font-mono"
              value={username}
              onChange={(e) => {
                const v = e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, "");
                setUsername(v);
                if (!profileSlug || profileSlug === username) setProfileSlug(v);
              }}
              placeholder="e.g. amigo"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#8E8E93] mb-1">
              Public Profile URL (deathlog.lol/...)
            </label>
            <input
              required
              className="dl-input font-mono"
              value={profileSlug}
              onChange={(e) =>
                setProfileSlug(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))
              }
              placeholder="e.g. amigo"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#8E8E93] mb-1">
              Initial Display Name (Optional)
            </label>
            <input
              className="dl-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="e.g. Alex"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#8E8E93] mb-1">
              Temporary Password (min 10 chars)
            </label>
            <input
              type="password"
              required
              minLength={10}
              className="dl-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 10 characters"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2.5 text-xs text-zinc-300">
            <span className="text-[#8E8E93]">Storage Quota:</span>
            <select
              className="dl-input w-28 py-1.5"
              value={maxStorageMb}
              onChange={(e) => setMaxStorageMb(Number(e.target.value))}
            >
              <option value={25}>25 MB</option>
              <option value={60}>60 MB</option>
              <option value={100}>100 MB</option>
              <option value={150}>150 MB</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={creating}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white hover:bg-zinc-200 text-black text-xs font-semibold disabled:opacity-50 transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{creating ? "Creating..." : "Create Account"}</span>
          </button>
        </div>
      </form>

      {/* Registered Users List */}
      <div className="ios-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
            <Users className="w-3.5 h-3.5" />
            <span>Users ({filteredMembers.length})</span>
          </div>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search user, slug, #UID..."
              className="dl-input pl-8 py-1.5 text-xs"
            />
          </div>
        </div>

        {loading ? (
          <p className="text-xs text-zinc-500">Loading...</p>
        ) : filteredMembers.length === 0 ? (
          <p className="text-xs text-zinc-500">
            {searchQuery ? "No matching users." : "No user accounts yet."}
          </p>
        ) : (
          <div className="space-y-3">
            {filteredMembers.map((m) => {
              const usedMbNum = m.usedStorageBytes / (1024 * 1024);
              const pct = Math.min(100, Math.round((usedMbNum / Math.max(1, m.maxStorageMb)) * 100));
              return (
                <div
                  key={m.id}
                  className="rounded-[16px] bg-white/[0.03] border border-white/[0.08] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10.5px] px-1.5 py-0.5 rounded bg-white/[0.07] text-zinc-300">
                          UID #{m.uid}
                        </span>
                        <span className="text-sm font-semibold text-white">{m.displayName}</span>
                        <span className="font-mono text-xs text-zinc-400">/{m.profileSlug}</span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                            m.isActive
                              ? "bg-[#30D158]/15 text-[#30D158]"
                              : "bg-[#FF9F0A]/15 text-[#FF9F0A]"
                          }`}
                        >
                          {m.isActive ? "Active" : "Paused"}
                        </span>
                        {m.plan === "premium" && (
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-red-500/15 text-red-300 border border-red-500/30">
                            Premium
                          </span>
                        )}
                      </div>
                      <div className="font-mono text-[11px] text-[#8E8E93] mt-0.5">
                        Login: {m.username}
                        {m.email ? ` · ${m.email}` : ""} · {m.totalViews} views · {m.referralCount}/10 invites · v{m.publishedVersion}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {OFFICIAL_BADGE_IDS.map((b) => {
                          const active = m.officialBadges.includes(b);
                          const label = OFFICIAL_BADGE_CATALOG[b].label;
                          return (
                            <button
                              key={b}
                              type="button"
                              onClick={() => toggleBadge(m, b)}
                              className={`px-2 py-0.5 rounded-md text-[10px] font-mono border transition cursor-pointer ${
                                active
                                  ? "bg-white text-black border-white font-semibold"
                                  : "bg-transparent border-white/[0.08] text-zinc-500 hover:text-zinc-200"
                              }`}
                            >
                              {active ? `✓ ${label}` : `+ ${label}`}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            `url-${m.id}`,
                            `${window.location.origin}/${m.profileSlug}`,
                            `Copied /${m.profileSlug} link`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] text-white transition cursor-pointer"
                      >
                        {copiedKey === `url-${m.id}` ? (
                          <Check className="w-3 h-3 text-[#30D158]" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>Copy URL</span>
                      </button>
                      <a
                        href={`/${m.profileSlug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] text-white transition"
                      >
                        <span>Open</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          setEditSlugId(editSlugId === m.id ? null : m.id);
                          setEditSlugVal(m.profileSlug);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] text-zinc-200 transition cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>URL</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patchMember(
                            { memberId: m.id, isActive: !m.isActive },
                            m.isActive
                              ? `Paused @${m.profileSlug} & revoked sessions`
                              : `Reactivated @${m.profileSlug}`
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] text-zinc-200 transition cursor-pointer"
                      >
                        {m.isActive ? (
                          <>
                            <PauseCircle className="w-3 h-3 text-[#FF9F0A]" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <PlayCircle className="w-3 h-3 text-[#30D158]" />
                            <span>Activate</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetId(resetId === m.id ? null : m.id);
                          setResetPw("");
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] text-zinc-200 transition cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>Reset PW</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          patchMember(
                            { memberId: m.id, revokeSessions: true },
                            `Signed out all sessions for @${m.profileSlug}`
                          )
                        }
                        className="p-1.5 rounded-full text-zinc-300 hover:bg-white/[0.12] transition cursor-pointer"
                        title="Force sign out all friend sessions"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(m)}
                        className="p-1.5 rounded-full text-[#FF453A] hover:bg-[#FF453A]/15 transition cursor-pointer"
                        title="Delete account"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Storage Quota Bar + Live Quota Selector */}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <div className="flex-1 min-w-[160px] space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="inline-flex items-center gap-1 text-[#8E8E93]">
                          <HardDrive className="w-3 h-3" />
                          Storage
                        </span>
                        <span className="font-mono text-zinc-300">
                          {usedMbNum.toFixed(1)} / {m.maxStorageMb} MB ({pct}%)
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${Math.max(3, pct)}%`,
                            backgroundColor: pct > 85 ? "#FF453A" : "#0A84FF",
                          }}
                        />
                      </div>
                    </div>
                    <select
                      className="dl-input w-24 py-1 text-xs"
                      value={m.maxStorageMb}
                      onChange={(e) =>
                        patchMember(
                          { memberId: m.id, maxStorageMb: Number(e.target.value) },
                          `Storage quota updated to ${e.target.value} MB`
                        )
                      }
                    >
                      <option value={25}>25 MB</option>
                      <option value={60}>60 MB</option>
                      <option value={100}>100 MB</option>
                      <option value={150}>150 MB</option>
                      <option value={250}>250 MB</option>
                    </select>
                  </div>

                  {/* Inline Edit URL Slug */}
                  {editSlugId === m.id && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.07]">
                      <input
                        className="dl-input font-mono flex-1 min-w-[180px]"
                        value={editSlugVal}
                        onChange={(e) =>
                          setEditSlugVal(e.target.value.toLowerCase().replace(/[^a-z0-9._-]/g, ""))
                        }
                        placeholder="new-url-slug"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await patchMember(
                            { memberId: m.id, newProfileSlug: editSlugVal },
                            `Profile URL updated to /${editSlugVal}`
                          );
                          if (ok) setEditSlugId(null);
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-[#0A84FF] text-white text-xs font-semibold hover:bg-[#2994FF] transition cursor-pointer"
                      >
                        Save URL
                      </button>
                    </div>
                  )}

                  {/* Inline Reset Password */}
                  {resetId === m.id && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-white/[0.07]">
                      <div className="relative flex-1 min-w-[180px]">
                        <input
                          type={showResetPw ? "text" : "password"}
                          minLength={10}
                          autoCapitalize="none"
                          autoCorrect="off"
                          spellCheck={false}
                          className="dl-input pr-10"
                          value={resetPw}
                          onChange={(e) => setResetPw(e.target.value)}
                          placeholder="New password (min 10 chars)"
                        />
                        <button
                          type="button"
                          onClick={() => setShowResetPw((s) => !s)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white cursor-pointer"
                          title={showResetPw ? "Hide" : "Show"}
                        >
                          {showResetPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          if (resetPw.length < 10) {
                            onNotify("Password must be at least 10 characters", "err");
                            return;
                          }
                          const ok = await patchMember(
                            { memberId: m.id, newPassword: resetPw },
                            "Password updated & login lockouts cleared"
                          );
                          if (ok) {
                            setResetId(null);
                            setResetPw("");
                          }
                        }}
                        className="px-3.5 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-zinc-200 transition cursor-pointer"
                      >
                        Save New Password
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
