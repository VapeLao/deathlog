"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  Copy,
  Image as ImageIcon,
  ExternalLink,
  GripVertical,
  Lock,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import {
  EARLY_OG_MAX_UID,
  OFFICIAL_BADGE_CATALOG,
  OFFICIAL_BADGE_IDS,
  OfficialBadgeId,
  REFERRAL_TARGET_COUNT,
} from "@/lib/badges";
import type { MemberReferralSummary } from "@/lib/member-store";
import type { CustomBadge } from "@/lib/types";
import { BadgeVectorIcon, SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { FileUploadSlot } from "@/components/admin/FileUploadSlot";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";
import { PremiumLockOverlay } from "@/components/studio/PremiumLockOverlay";
import { StudioColorPicker } from "@/components/studio/StudioColorPicker";

interface Props {
  profileSlug: string;
  uid: number;
  officialBadges: OfficialBadgeId[];
  hiddenBadges?: OfficialBadgeId[];
  badgeOrder?: string[];
  hasPremium?: boolean;
  badgeOverflow?: "wrap" | "marquee";
  badgeVisibleCount?: number;
  badgeShowDescriptions?: boolean;
  badgeShimmer?: boolean;
  verifiedPosition?: "badges" | "left" | "right";
  verifiedColor?: string;
  verifiedGlow?: boolean;
  donatorAnimated?: boolean;
  customBadges?: CustomBadge[];
  onCustomBadgesChange?: (next: CustomBadge[]) => void;
  apiBase?: string;
  referrals: MemberReferralSummary;
  onOfficialBadgesChange?: (next: OfficialBadgeId[]) => void;
  onHiddenBadgesChange?: (next: OfficialBadgeId[]) => void;
  onBadgeOrderChange?: (next: string[]) => void;
  onBadgeStyleChange?: (patch: {
    badgeOverflow?: "wrap" | "marquee";
    badgeVisibleCount?: number;
    badgeShowDescriptions?: boolean;
    badgeShimmer?: boolean;
    verifiedPosition?: "badges" | "left" | "right";
    verifiedColor?: string;
    verifiedGlow?: boolean;
    donatorAnimated?: boolean;
  }) => void;
  onNotify: (msg: string, kind?: "ok" | "err") => void;
}

export function MemberBadgesPanel({
  profileSlug,
  uid,
  officialBadges,
  hiddenBadges = [],
  badgeOrder = [],
  hasPremium = false,
  badgeOverflow = "wrap",
  badgeVisibleCount = 6,
  badgeShowDescriptions = true,
  badgeShimmer = false,
  verifiedPosition = "badges",
  verifiedColor = "#FFFFFF",
  verifiedGlow = true,
  donatorAnimated = true,
  customBadges = [],
  onCustomBadgesChange,
  apiBase = "/studio/api",
  referrals,
  onOfficialBadgesChange,
  onHiddenBadgesChange,
  onBadgeOrderChange,
  onBadgeStyleChange,
  onNotify,
}: Props) {
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [togglingId, setTogglingId] = useState<OfficialBadgeId | null>(null);
  const [savingDevice, setSavingDevice] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const activeDevice: "iphone" | "android" | "none" = officialBadges.includes("iphone")
    ? "iphone"
    : officialBadges.includes("android")
      ? "android"
      : "none";

  const handleSelectDevice = async (device: "iphone" | "android" | "none") => {
    if (savingDevice || device === activeDevice) return;
    setSavingDevice(true);

    const prevOfficial = officialBadges;
    const prevHidden = hiddenBadges;
    const nextOfficial: OfficialBadgeId[] = officialBadges.filter(
      (id) => id !== "iphone" && id !== "android"
    );
    if (device !== "none") nextOfficial.push(device);
    const nextHidden: OfficialBadgeId[] = hiddenBadges.filter(
      (id) => id !== "iphone" && id !== "android"
    );

    onOfficialBadgesChange?.(nextOfficial);
    onHiddenBadgesChange?.(nextHidden);

    try {
      const res = await fetch(`${apiBase}/badges/device`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ device }),
      });
      const data = await res.json();
      if (!res.ok) {
        onOfficialBadgesChange?.(prevOfficial);
        onHiddenBadgesChange?.(prevHidden);
        onNotify(data.error || "Could not update device badge", "err");
        return;
      }
      if (Array.isArray(data.officialBadges)) {
        onOfficialBadgesChange?.(data.officialBadges);
      }
      if (Array.isArray(data.hiddenBadges)) {
        onHiddenBadgesChange?.(data.hiddenBadges);
      }
      onNotify(
        device === "none"
          ? "Device badge removed"
          : `${device === "iphone" ? "iPhone" : "Android"} badge equipped`
      );
    } catch {
      onOfficialBadgesChange?.(prevOfficial);
      onHiddenBadgesChange?.(prevHidden);
      onNotify("Network error while updating device badge", "err");
    } finally {
      setSavingDevice(false);
    }
  };

  const visibleUnlocked = officialBadges.filter((id) => !hiddenBadges.includes(id));
  const orderedActiveBadges = [
    ...badgeOrder.filter((id): id is OfficialBadgeId => visibleUnlocked.includes(id as OfficialBadgeId)),
    ...visibleUnlocked.filter((id) => !badgeOrder.includes(id)),
  ];

  const moveBadgeOrder = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= orderedActiveBadges.length || fromIdx === toIdx) return;
    const next = [...orderedActiveBadges];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onBadgeOrderChange?.(next);
  };

  const handleToggleBadge = async (badgeId: OfficialBadgeId, currentlyVisible: boolean) => {
    const nextVisible = !currentlyVisible;
    setTogglingId(badgeId);
    const optimistic = nextVisible
      ? hiddenBadges.filter((id) => id !== badgeId)
      : Array.from(new Set([...hiddenBadges, badgeId]));
    onHiddenBadgesChange?.(optimistic);

    try {
      const res = await fetch(`${apiBase}/badges/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ badgeId, visible: nextVisible }),
      });
      const data = await res.json();
      if (!res.ok) {
        onHiddenBadgesChange?.(hiddenBadges);
        onNotify(data.error || "Could not update badge", "err");
        return;
      }
      if (Array.isArray(data.hiddenBadges)) {
        onHiddenBadgesChange?.(data.hiddenBadges);
      }
      const label = OFFICIAL_BADGE_CATALOG[badgeId].label;
      onNotify(
        nextVisible ? `${label} badge enabled on your profile` : `${label} badge hidden from your profile`
      );
    } catch {
      onHiddenBadgesChange?.(hiddenBadges);
      onNotify("Network error while updating badge", "err");
    } finally {
      setTogglingId(null);
    }
  };

  const inviteUrlDisplay = `https://deathlog.lol/register?ref=${profileSlug}`;
  const referralPct = Math.min(
    100,
    Math.round((referrals.invitedCount / Math.max(1, referrals.goal)) * 100)
  );
  const remainingInvites = Math.max(0, referrals.goal - referrals.invitedCount);

  const handleCopyInvite = async () => {
    const liveUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/register?ref=${profileSlug}`
        : inviteUrlDisplay;
    try {
      await navigator.clipboard.writeText(liveUrl);
      setCopiedInvite(true);
      onNotify("Invite link copied");
      setTimeout(() => setCopiedInvite(false), 1800);
    } catch {
      onNotify(liveUrl);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
          Badges &amp; Invites
        </h1>
      </div>

      {/* Customize Badges Card (Overflow, Visible Count, Descriptions, Icon Shimmer) */}
      <div className="dl-studio-card overflow-hidden p-5 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.06]">
          <div>
            <h2 className="text-sm font-semibold text-white">Customize Badges</h2>
          </div>
        </div>

        {/* Live Badge Row Preview */}
        <div className="dl-studio-subcard rounded-2xl py-4 px-4 flex flex-col items-center justify-center gap-2">
          <div
            className={`overflow-hidden flex items-center justify-center py-2 px-2 ${
              badgeOverflow === "marquee" ? "dl-badge-marquee-mask" : ""
            }`}
            style={{
              width: badgeOverflow === "marquee" && badgeVisibleCount === 0 ? "100%" : undefined,
              maxWidth:
                badgeOverflow === "marquee" && badgeVisibleCount !== 0
                  ? `${Math.max(2, badgeVisibleCount) * 32}px`
                  : "100%",
            }}
          >
            {(() => {
              const previewList =
                orderedActiveBadges.length > 0
                  ? orderedActiveBadges
                  : (["early", "developer", "verified", "donor"] as OfficialBadgeId[]);
              const renderIcon = (id: OfficialBadgeId, k: string) => {
                const meta = OFFICIAL_BADGE_CATALOG[id];
                return (
                  <span
                    key={k}
                    title={badgeShowDescriptions ? `${meta.label} — ${meta.description}` : meta.label}
                    className={`inline-flex items-center justify-center w-6 h-6 shrink-0 ${
                      badgeShimmer ? "dl-badge-shimmer" : ""
                    }`}
                  >
                    {meta.iconUrl ? (
                      <img
                        src={meta.iconUrl}
                        alt={meta.label}
                        className="w-5 h-5 object-contain grayscale brightness-125 contrast-125"
                      />
                    ) : (
                      <BadgeVectorIcon name={meta.iconName} className="w-4 h-4 text-white" />
                    )}
                  </span>
                );
              };
              if (badgeOverflow === "marquee" && previewList.length > 1) {
                const slots = badgeVisibleCount === 0 ? 16 : Math.max(2, badgeVisibleCount) + 2;
                const reps = Math.max(1, Math.ceil(slots / previewList.length));
                const half = Array.from({ length: reps }, () => previewList).flat();
                return (
                  <div
                    className="dl-badge-marquee-track"
                    style={{ animationDuration: `${Math.max(8, half.length * 1.5)}s` }}
                  >
                    {half.map((id, i) => renderIcon(id, `a-${id}-${i}`))}
                    {half.map((id, i) => renderIcon(id, `b-${id}-${i}`))}
                  </div>
                );
              }
              return (
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {previewList.map((id, i) => renderIcon(id, `w-${id}-${i}`))}
                </div>
              );
            })()}
          </div>
        </div>

        {/* Controls Grid */}
        <div className="space-y-4">
          {/* Badge Overflow */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Badge overflow</div>
              <div className="text-[11px] text-zinc-500">
                Choose whether longer badge lists wrap or move in a single scrolling row.
              </div>
            </div>
            <div className="inline-flex items-center gap-2">
              {(["wrap", "marquee"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onBadgeStyleChange?.({ badgeOverflow: mode })}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium capitalize transition cursor-pointer ${
                    badgeOverflow === mode
                      ? "bg-white text-black font-semibold shadow-sm"
                      : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {/* Badges visible at once */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-xs font-semibold text-white">Badges visible at once</div>
              <div className="text-[11px] text-zinc-500">
                How many badges appear before the row scrolls in Marquee mode.
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5">
              {[2, 4, 6, 8, 0].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => onBadgeStyleChange?.({ badgeVisibleCount: n })}
                  className={`min-w-9 px-2.5 py-1.5 rounded-xl font-mono text-xs transition cursor-pointer ${
                    badgeVisibleCount === n
                      ? "bg-white text-black font-semibold shadow-sm"
                      : "dl-studio-subcard text-zinc-200 hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                  }`}
                >
                  {n === 0 ? "All" : n}
                </button>
              ))}
            </div>
          </div>

          {/* Badge descriptions */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <div>
              <div className="text-xs font-semibold text-white">Badge descriptions</div>
              <div className="text-[11px] text-zinc-500">
                Show an explanation in each badge tooltip on hover.
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onBadgeStyleChange?.({ badgeShowDescriptions: !badgeShowDescriptions })
              }
              className={`w-10 h-5 rounded-full transition relative cursor-pointer ${
                badgeShowDescriptions ? "bg-white" : "bg-white/[0.12]"
              }`}
            >
              <span
                className={`block w-3.5 h-3.5 rounded-full transition-transform ${
                  badgeShowDescriptions ? "translate-x-5 bg-black" : "translate-x-1 bg-zinc-300"
                }`}
              />
            </button>
          </div>

          {/* Icon Shimmer (Premium) */}
          <PremiumLockOverlay locked={!hasPremium} className="rounded-xl p-2 -mx-2">
            <div className="flex items-center justify-between gap-3 pt-1">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <span>Icon Shimmer</span>
                </div>
                <div className="text-[11px] text-zinc-500">
                  Add a moving monochrome highlight pulse to your badge icons.
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (!hasPremium) {
                    onNotify("Icon Shimmer requires Premium", "err");
                    return;
                  }
                  onBadgeStyleChange?.({ badgeShimmer: !badgeShimmer });
                }}
                className={`w-10 h-5 rounded-full transition relative cursor-pointer ${
                  !hasPremium
                    ? "bg-white/[0.06] border border-white/[0.1]"
                    : badgeShimmer
                      ? "bg-white"
                      : "bg-white/[0.12]"
                }`}
              >
                <span
                  className={`block w-3.5 h-3.5 rounded-full transition-transform ${
                    badgeShimmer && hasPremium ? "translate-x-5 bg-black" : "translate-x-1 bg-zinc-300"
                  }`}
                />
              </button>
            </div>
          </PremiumLockOverlay>
        </div>

        {/* Verified Checkmark Placement & Color */}
        {officialBadges.includes("verified") && (
          <div className="pt-3 border-t border-white/[0.06]">
            <div className="dl-studio-subcard rounded-2xl p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-white">Verified Checkmark</span>
                <StudioColorPicker
                  value={verifiedColor}
                  onChange={(hex) => onBadgeStyleChange?.({ verifiedColor: hex })}
                  compact
                  title="Verified checkmark color"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "badges", label: "Badge Row" },
                    { id: "left", label: "Left of Name" },
                    { id: "right", label: "Right of Name" },
                  ] as const
                ).map((pos) => {
                  const active = verifiedPosition === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => onBadgeStyleChange?.({ verifiedPosition: pos.id })}
                      className={`py-1.5 px-2 rounded-xl text-[11px] transition cursor-pointer ${
                        active
                          ? "bg-white text-black font-semibold shadow-sm"
                          : "dl-studio-subcard text-zinc-200 font-medium hover:border-white/25 hover:bg-white/[0.08] hover:text-white"
                      }`}
                    >
                      {pos.label}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-zinc-400">Checkmark Glow</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={verifiedGlow}
                  onClick={() => onBadgeStyleChange?.({ verifiedGlow: !verifiedGlow })}
                  className={`w-9 h-5 rounded-full transition relative cursor-pointer ${
                    verifiedGlow ? "bg-white" : "bg-white/[0.12]"
                  }`}
                >
                  <span
                    className={`block w-3.5 h-3.5 rounded-full transition-transform ${
                      verifiedGlow ? "translate-x-4 bg-black" : "translate-x-1 bg-zinc-300"
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Draggable / Movable Badge Order Bar */}
      {orderedActiveBadges.length > 1 && (
        <div className="dl-studio-card overflow-hidden p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-xs font-semibold text-white">Badge Order</h2>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {orderedActiveBadges.map((id, idx) => {
              const meta = OFFICIAL_BADGE_CATALOG[id];
              return (
                <div
                  key={id}
                  draggable
                  onDragStart={() => setDraggedId(id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (!draggedId || draggedId === id) return;
                    const fromIdx = orderedActiveBadges.indexOf(draggedId as OfficialBadgeId);
                    if (fromIdx !== -1) moveBadgeOrder(fromIdx, idx);
                    setDraggedId(null);
                  }}
                  onDragEnd={() => setDraggedId(null)}
                  className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-xl border bg-black/70 text-xs transition cursor-grab active:cursor-grabbing ${
                    draggedId === id
                      ? "border-white/40 opacity-60"
                      : "border-white/[0.1] hover:border-white/25"
                  }`}
                >
                  <GripVertical className="w-3 h-3 text-zinc-500 shrink-0" />
                  {meta.iconUrl ? (
                    <img
                      src={meta.iconUrl}
                      alt={meta.label}
                      className="w-4 h-4 object-contain grayscale brightness-125 contrast-125"
                    />
                  ) : (
                    <BadgeVectorIcon name={meta.iconName} className="w-3.5 h-3.5 text-white" />
                  )}
                  <span className="text-zinc-200 font-medium">{meta.label}</span>
                  <div className="flex items-center gap-0.5 ml-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveBadgeOrder(idx, idx - 1)}
                      className="p-0.5 text-zinc-500 hover:text-white disabled:opacity-25 cursor-pointer"
                      aria-label={`Move ${meta.label} left`}
                    >
                      <ArrowLeft className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === orderedActiveBadges.length - 1}
                      onClick={() => moveBadgeOrder(idx, idx + 1)}
                      className="p-0.5 text-zinc-500 hover:text-white disabled:opacity-25 cursor-pointer"
                      aria-label={`Move ${meta.label} right`}
                    >
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Special 10-Friends Invite Challenge (hidden once unlocked) */}
      {!(referrals.unlocked || officialBadges.includes("recruiter")) && (
      <div className="dl-studio-card overflow-hidden p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <img
              src={OFFICIAL_BADGE_CATALOG.recruiter.iconUrl}
              alt="10 Friends"
              className="w-6 h-6 object-contain grayscale brightness-125 contrast-125 shrink-0 mt-0.5"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Invite {REFERRAL_TARGET_COUNT} Friends — Special Badge
                </h2>
                {referrals.unlocked ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.12] border border-white/25 text-[10px] font-semibold text-zinc-200">
                    <Check className="w-3 h-3" /> Unlocked
                  </span>
                ) : (
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/[0.05] text-zinc-400">
                    {referrals.invitedCount} / {referrals.goal}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Real Referral Progress Bar */}
        <div className="space-y-1.5">
          <div className="h-2 w-full rounded-full bg-white/[0.06] overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-300"
              style={{ width: `${referralPct}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-zinc-500">
            <span>{referrals.invitedCount} registered via your link</span>
            <span className="font-mono">{referralPct}%</span>
          </div>
        </div>

        {/* Personal Invite Link */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 px-3 py-2 rounded-lg border border-white/[0.08] bg-[#0A0A0D] font-mono text-xs text-zinc-300 truncate select-all">
            {inviteUrlDisplay}
          </div>
          <button
            type="button"
            onClick={handleCopyInvite}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-white/20 bg-white/[0.08] hover:bg-white/[0.15] text-xs font-medium text-white transition cursor-pointer shrink-0"
          >
            {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedInvite ? "Copied" : "Copy Invite Link"}</span>
          </button>
        </div>

        {/* Real Invited Friends List */}
        {referrals.recentInvites.length > 0 && (
          <div className="pt-3 border-t border-white/[0.06] space-y-2">
            <div className="text-[11px] font-medium text-zinc-400">Friends who joined</div>
            <div className="flex flex-wrap gap-1.5">
              {referrals.recentInvites.map((inv) => (
                <a
                  key={inv.slug}
                  href={`/${inv.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-white/[0.08] bg-[#0A0A0D] hover:border-white/20 text-[11px] text-zinc-200 transition"
                >
                  <span className="font-mono">@{inv.slug}</span>
                  <span className="text-[10px] text-zinc-500">
                    {new Date(inv.createdAt).toLocaleDateString()}
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Badges Directory */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white">Badges</h2>
          <span className="font-mono text-[11px] text-zinc-500">
            {officialBadges.length} / {OFFICIAL_BADGE_IDS.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
          {OFFICIAL_BADGE_IDS.map((badgeId) => {
            const meta = OFFICIAL_BADGE_CATALOG[badgeId];
            const isDeviceBadge = badgeId === "iphone" || badgeId === "android";
            const owned = officialBadges.includes(badgeId);
            const isHidden = hiddenBadges.includes(badgeId);
            const isVisible = owned && !isHidden;
            const iphoneVisible = officialBadges.includes("iphone") && !hiddenBadges.includes("iphone");
            const androidVisible = officialBadges.includes("android") && !hiddenBadges.includes("android");
            const blockedByOtherDevice =
              (badgeId === "android" && iphoneVisible) ||
              (badgeId === "iphone" && androidVisible);
            const blockedLabel =
              badgeId === "android" ? "Disable iPhone first" : "Disable Android first";
            const canToggle = owned || isDeviceBadge;
            const isBusy = togglingId === badgeId || (isDeviceBadge && savingDevice);

            const handleSwitchClick = () => {
              if (blockedByOtherDevice || isBusy) return;
              if (isDeviceBadge) {
                if (isVisible) {
                  void handleSelectDevice("none");
                } else {
                  void handleSelectDevice(badgeId);
                }
                return;
              }
              void handleToggleBadge(badgeId, isVisible);
            };

            return (
              <div
                key={badgeId}
                className="relative dl-studio-card overflow-hidden px-4 py-3.5 transition"
              >
                <div
                  className={`flex items-center justify-between gap-3 ${
                    blockedByOtherDevice ? "opacity-30 pointer-events-none select-none" : ""
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex items-center justify-center shrink-0">
                      {meta.iconUrl ? (
                        <img
                          src={meta.iconUrl}
                          alt={meta.label}
                          className={`w-6 h-6 object-contain grayscale brightness-125 contrast-125 transition ${
                            isVisible ? "opacity-100" : owned ? "opacity-45" : "opacity-35"
                          }`}
                        />
                      ) : (
                        <BadgeVectorIcon name={meta.iconName} className="w-5 h-5 text-white" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">{meta.label}</div>
                      <div className="text-[11.5px] text-zinc-500 truncate mt-0.5">
                        {meta.description}
                      </div>
                    </div>
                  </div>

                  {canToggle ? (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isVisible}
                      disabled={isBusy || blockedByOtherDevice}
                      onClick={handleSwitchClick}
                      title={isVisible ? "Click to hide from profile" : "Click to show on profile"}
                      className={`inline-flex items-center gap-2 shrink-0 cursor-pointer disabled:opacity-50 ${
                        isVisible ? "text-white" : "text-zinc-500"
                      }`}
                    >
                      <span className="text-[10px] font-medium">
                        {isVisible ? "Visible" : "Hidden"}
                      </span>
                      <span
                        className={`inline-flex h-6 w-10 shrink-0 items-center rounded-full border p-[2px] transition-colors duration-200 ${
                          isVisible
                            ? "bg-white border-white"
                            : "bg-white/[0.08] border-white/[0.12]"
                        }`}
                      >
                        <span
                          className={`block h-[18px] w-[18px] rounded-full shadow-xs transition-transform duration-200 ${
                            isVisible
                              ? "translate-x-4 bg-black"
                              : "translate-x-0 bg-zinc-200"
                          }`}
                        />
                      </span>
                    </button>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/[0.04] text-[10px] font-medium text-zinc-500 shrink-0">
                      <Lock className="w-2.5 h-2.5" /> Locked
                    </span>
                  )}
                </div>

                {blockedByOtherDevice && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center gap-1.5 bg-black/35 backdrop-blur-[1.5px] px-3 text-center cursor-not-allowed select-none">
                    <Lock className="w-3.5 h-3.5 text-white/85 shrink-0" />
                    <span className="text-[11px] font-semibold text-white/90">{blockedLabel}</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Custom Badge Studio (Product #1 from /upgrades) */}
      {onCustomBadgesChange && (
        <div className="dl-studio-card overflow-hidden p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-white">Custom Badges</h2>
            <button
              type="button"
              onClick={() => {
                const next: CustomBadge = {
                  id: `custom-${Date.now().toString(36)}`,
                  name: "Custom Badge",
                  description: "Custom emblem",
                  iconName: "sparkles",
                  iconUrl: "",
                  color: "#FFFFFF",
                  glow: true,
                  visible: true,
                  order: customBadges.length,
                };
                onCustomBadgesChange([...customBadges, next]);
              }}
              className="dl-studio-subcard inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-xs font-medium text-white transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Custom Badge</span>
            </button>
          </div>

          {customBadges.length > 0 && (
            <div className="space-y-3">
              {customBadges.map((b) => (
                <div key={b.id} className="dl-studio-subcard rounded-2xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="shrink-0 w-6 h-6 inline-flex items-center justify-center">
                        {b.iconUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={b.iconUrl} alt={b.name} className="w-5 h-5 object-contain" />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-zinc-500" />
                        )}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">{b.name || "Untitled"}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <StudioColorPicker
                        value={b.color || "#FFFFFF"}
                        onChange={(hex) =>
                          onCustomBadgesChange(
                            customBadges.map((x) => (x.id === b.id ? { ...x, color: hex } : x))
                          )
                        }
                        compact
                        title="Custom badge color"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onCustomBadgesChange(
                            customBadges.map((x) =>
                              x.id === b.id ? { ...x, visible: !x.visible } : x
                            )
                          )
                        }
                        className={`px-2.5 py-1 rounded-xl text-[11px] transition cursor-pointer ${
                          b.visible
                            ? "bg-white text-black font-semibold shadow-sm"
                            : "dl-studio-subcard text-zinc-400 hover:text-white"
                        }`}
                      >
                        {b.visible ? "Visible" : "Hidden"}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onCustomBadgesChange(customBadges.filter((x) => x.id !== b.id))
                        }
                        className="dl-studio-subcard p-1.5 rounded-xl text-zinc-400 hover:text-white hover:border-white/25 transition cursor-pointer"
                        title="Delete custom badge"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      className="dl-input text-xs"
                      value={b.name}
                      placeholder="Badge name"
                      onChange={(e) =>
                        onCustomBadgesChange(
                          customBadges.map((x) =>
                            x.id === b.id ? { ...x, name: e.target.value } : x
                          )
                        )
                      }
                    />
                    <input
                      className="dl-input text-xs"
                      value={b.description}
                      placeholder="Tooltip description"
                      onChange={(e) =>
                        onCustomBadgesChange(
                          customBadges.map((x) =>
                            x.id === b.id ? { ...x, description: e.target.value } : x
                          )
                        )
                      }
                    />
                  </div>

                  <FileUploadSlot
                    apiBase={apiBase}
                    compact
                    hideUrlInput
                    label="Badge Icon (PNG / ICO / GIF / WebP / SVG)"
                    category="badge"
                    accept="image/png,image/gif,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon,.ico,.png,.gif,.webp,.svg"
                    value={b.iconUrl}
                    onChange={(url) =>
                      onCustomBadgesChange(
                        customBadges.map((x) => (x.id === b.id ? { ...x, iconUrl: url } : x))
                      )
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Claim Verified (10K+ Followers), Donador & Server Booster via Discord Ticket */}
      <div className="dl-studio-card overflow-hidden p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="flex items-start gap-3 min-w-0">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold text-white">Claim Badges</h2>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed max-w-2xl">
              To claim <strong className="text-zinc-200">Verified</strong> (10,000+ followers on
              TikTok, Instagram, YouTube, X, or Twitch),{" "}
              <strong className="text-zinc-200">Donador</strong>, or{" "}
              <strong className="text-zinc-200">Server Booster</strong>, join our official Discord
              server and open a support ticket with your handle{" "}
              <span className="font-mono text-zinc-200">@{profileSlug}</span> (UID #{uid}) and
              proof of ownership.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] text-zinc-500">
              <span className="inline-flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5 text-zinc-400" />
                Put <span className="font-mono text-zinc-300">deathlog.lol/{profileSlug}</span> in
                your social bio for fast verification
              </span>
            </div>
          </div>
        </div>

        <a
          href={DISCORD_INVITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-zinc-200 text-xs font-semibold text-black transition shrink-0"
        >
          <SocialPlatformIcon platform="discord" className="w-4 h-4" />
          <span>Open Ticket on Discord</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}
