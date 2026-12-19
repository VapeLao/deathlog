"use client";

import React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Award,
  Check,
  Eye,
  HelpCircle,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Music,
  Pencil,
  User,
  Users,
} from "lucide-react";
import type { AnalyticsSummary, ProfileConfig } from "@/lib/types";
import type { MemberReferralSummary, OfficialBadgeId } from "@/lib/member-store";
import { SocialPlatformIcon } from "@/components/icons/BrandIcons";
import { DISCORD_INVITE_URL } from "@/components/help/HelpCenterView";
import { AccountIdentityCard } from "@/components/studio/AccountIdentityCard";
import { AccountInviteFriendsCard } from "@/components/studio/AccountInviteFriendsCard";

type StudioTabTarget =
  | "home"
  | "overview"
  | "interface"
  | "widgets"
  | "discord"
  | "socials"
  | "badges"
  | "music"
  | "security";

interface Props {
  username: string;
  profileSlug: string;
  uid: number;
  oauthProvider?: string;
  discordVerified: boolean;
  hasPremium?: boolean;
  discordAvatarUrl?: string;
  officialBadges: OfficialBadgeId[];
  referrals: MemberReferralSummary;
  config: ProfileConfig;
  analytics: AnalyticsSummary;
  onNavigate: (tab: StudioTabTarget) => void;
  onNotify: (msg: string, kind?: "ok" | "err") => void;
}

export function MemberOverviewPanel({
  profileSlug,
  uid,
  discordVerified,
  hasPremium = false,
  discordAvatarUrl,
  officialBadges,
  referrals,
  config,
  analytics,
  onNavigate,
  onNotify,
}: Props) {
  // Real profile completion criteria (4 items -> 0% to 100%)
  const hasAvatar = Boolean(config.profile.avatarUrl?.trim());
  const hasBackground =
    Boolean(config.background.mediaUrl?.trim()) ||
    config.background.type === "image" ||
    config.background.type === "video" ||
    config.background.color.toLowerCase() !== "#050508" ||
    config.background.gradientEnd.toLowerCase() !== "#101015";
  const hasLink = config.socials.some((s) => s.visible && Boolean(s.url?.trim()));
  const defaultBio = `welcome to @${profileSlug}`.toLowerCase();
  const hasBio =
    Boolean(config.profile.bio?.trim()) &&
    config.profile.bio.trim().toLowerCase() !== defaultBio;

  const checklist: {
    id: string;
    label: string;
    hint: string;
    done: boolean;
    target: StudioTabTarget;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    {
      id: "avatar",
      label: "Add an avatar",
      hint: hasAvatar ? "Avatar active" : "Upload an image or GIF",
      done: hasAvatar,
      target: "interface",
      icon: User,
    },
    {
      id: "background",
      label: "Style & background",
      hint: hasBackground ? "Backdrop configured" : "Add media or custom colors",
      done: hasBackground,
      target: "interface",
      icon: ImageIcon,
    },
    {
      id: "links",
      label: "Add a link",
      hint: hasLink
        ? `${config.socials.filter((s) => s.visible && s.url?.trim()).length} active`
        : "Connect your socials",
      done: hasLink,
      target: "socials",
      icon: Link2,
    },
    {
      id: "bio",
      label: "Add a short bio",
      hint: hasBio ? "Bio saved" : "Tell visitors who you are",
      done: hasBio,
      target: "interface",
      icon: Pencil,
    },
  ];

  const completedCount = checklist.filter((c) => c.done).length;
  const completionPct = Math.round((completedCount / checklist.length) * 100);
  const stepsLeft = checklist.length - completedCount;
  const stepsLeftLabel =
    stepsLeft === 0
      ? "All steps complete"
      : stepsLeft === 1
        ? "1 step left"
        : `${stepsLeft} steps left`;

  // Circular progress ring geometry
  const ringSize = 132;
  const ringStroke = 10;
  const ringRadius = (ringSize - ringStroke) / 2;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completionPct / 100);

  // Badge count
  const customVisibleBadges = config.badges.filter((b) => b.visible).length;
  const totalBadgeCount = officialBadges.length + customVisibleBadges;

  // 14-day sparkline geometry
  const daily = analytics.daily.slice(-14);
  const maxViews = Math.max(1, ...daily.map((d) => d.views));
  const chartW = 720;
  const chartH = 128;
  const padX = 12;
  const padY = 14;
  const innerW = chartW - padX * 2;
  const innerH = chartH - padY * 2;

  const points = daily.map((d, i) => {
    const x = padX + (daily.length > 1 ? (i / (daily.length - 1)) * innerW : innerW / 2);
    const y = padY + innerH - (d.views / maxViews) * innerH;
    return { x, y, label: d.label, views: d.views };
  });

  const linePath =
    points.length > 0
      ? points
          .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(" ")
      : `M ${padX} ${chartH - padY} L ${chartW - padX} ${chartH - padY}`;

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(chartH - padY).toFixed(1)} L ${points[0].x.toFixed(1)} ${(chartH - padY).toFixed(1)} Z`
      : "";

  const xLabels =
    daily.length >= 4
      ? [
          daily[0],
          daily[Math.floor(daily.length / 3)],
          daily[Math.floor((daily.length * 2) / 3)],
          daily[daily.length - 1],
        ]
      : daily;

  const quickActions: {
    label: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
    target: StudioTabTarget;
  }[] = [
    {
      label: "Customize interface",
      description: "Profile, layout, colors & FX",
      icon: Pencil,
      target: "interface",
    },
    {
      label: "Widgets",
      description: "Presence, clock & more",
      icon: LayoutGrid,
      target: "widgets",
    },
    {
      label: "Music player",
      description: "Tracks & player style",
      icon: Music,
      target: "music",
    },
    {
      label: "Links",
      description: "Socials & ordering",
      icon: Link2,
      target: "socials",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-brand text-2xl sm:text-3xl font-medium tracking-tight text-white">
            Overview
          </h1>
        </div>
        <a
          href={`/${profileSlug}`}
          target="_blank"
          rel="noreferrer"
          className="dl-studio-card !rounded-xl px-3 py-1.5 text-xs font-medium text-white inline-flex items-center gap-1.5 transition"
        >
          <span>deathlog.lol/{profileSlug}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-300" />
        </a>
      </div>

      {/* Top row: identity card + telemetry bento */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-5 min-w-0">
          <AccountIdentityCard
            profileSlug={profileSlug}
            uid={uid}
            discordVerified={discordVerified}
            hasPremium={hasPremium}
            avatarUrl={config.profile.avatarUrl}
            discordAvatarUrl={discordAvatarUrl}
            displayName={config.profile.displayName}
            onNotify={onNotify}
          />
        </div>

        <div className="xl:col-span-7 min-w-0 grid grid-cols-1 sm:grid-cols-2 auto-rows-fr gap-4">
          {/* Profile views */}
          <div className="dl-studio-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[13px] font-medium text-zinc-400">Profile views</span>
              <Eye className="w-4 h-4 text-zinc-500 shrink-0" />
            </div>
            <div>
              <div className="text-[28px] leading-none font-semibold tracking-tight text-white">
                {analytics.totalViews.toLocaleString()}
              </div>
              <div className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                +{analytics.last7DaysViews.toLocaleString()} in the last 7 days
              </div>
            </div>
          </div>

          {/* Unique visitors */}
          <div className="dl-studio-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[13px] font-medium text-zinc-400">Unique visitors</span>
              <Users className="w-4 h-4 text-zinc-500 shrink-0" />
            </div>
            <div>
              <div className="text-[28px] leading-none font-semibold tracking-tight text-white">
                {analytics.uniqueVisitors30d.toLocaleString()}
              </div>
              <div className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                {analytics.todayViews.toLocaleString()} views today · last 30 days
              </div>
            </div>
          </div>

          {/* Badges */}
          <div className="dl-studio-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <span className="text-[13px] font-medium text-zinc-400">Badges</span>
              <Award className="w-4 h-4 text-zinc-500 shrink-0" />
            </div>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[28px] leading-none font-semibold tracking-tight text-white">
                  {totalBadgeCount}
                </div>
                <div className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
                  {officialBadges.length} official · {customVisibleBadges} custom
                </div>
              </div>
              <Link
                href="/badges"
                className="dl-studio-subcard rounded-xl px-3 py-1.5 text-[11px] font-medium text-zinc-200 hover:text-white hover:border-white/25 hover:bg-white/[0.06] transition inline-flex items-center gap-1 shrink-0"
              >
                <span>Explore</span>
                <ArrowUpRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Discord community */}
          <div className="dl-studio-card p-5 flex flex-col justify-between gap-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[13px] font-medium text-zinc-400">Discord community</div>
                <p className="mt-1 text-xs text-zinc-500 leading-relaxed">
                  Live support, drops and server verification.
                </p>
              </div>
              <SocialPlatformIcon
                platform="discord"
                className="w-4 h-4 text-zinc-500 shrink-0"
              />
            </div>
            <div className="flex items-center gap-2">
              <a
                href={DISCORD_INVITE_URL}
                target="_blank"
                rel="noreferrer"
                className="flex-1 inline-flex items-center justify-center px-3 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition shadow-sm"
              >
                Join server
              </a>
              <Link
                href="/help"
                className="dl-studio-subcard rounded-xl px-3 py-2 text-xs font-medium text-zinc-200 hover:text-white hover:border-white/25 hover:bg-white/[0.06] transition inline-flex items-center justify-center gap-1.5"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Help</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Middle row: profile completion + quick actions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 dl-studio-card p-5 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-white">
              Profile completion
            </h2>
          </div>

          <div className="flex flex-1 flex-col sm:flex-row items-center gap-6 sm:gap-8">
            {/* SVG Circular Progress Ring */}
            <div
              className="relative shrink-0"
              style={{ width: ringSize, height: ringSize }}
              role="img"
              aria-label={`${completionPct}% complete`}
            >
              <svg width={ringSize} height={ringSize} className="-rotate-90">
                <circle
                  cx={ringSize / 2}
                  cy={ringSize / 2}
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.12)"
                  strokeWidth={ringStroke}
                />
                {completionPct > 0 && (
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={ringRadius}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth={ringStroke}
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[28px] leading-none font-semibold tracking-tight text-white">
                  {completionPct}%
                </span>
                <span className="mt-1 text-[11px] text-zinc-500">complete</span>
              </div>
            </div>

            {/* Step checklist */}
            <div className="flex-1 min-w-0 w-full">
              <div className="mb-2 text-sm font-semibold text-white">{stepsLeftLabel}</div>
              <div className="space-y-0.5">
                {checklist.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.hint}
                      onClick={() => onNavigate(item.target)}
                      className="group -mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg px-2 py-1.5 text-left transition-colors hover:bg-white/[0.05] cursor-pointer"
                    >
                      <Icon className="w-4 h-4 shrink-0 text-zinc-400 transition-colors group-hover:text-white" />
                      <span className="flex-1 min-w-0 truncate text-[13px] text-zinc-300 transition-colors group-hover:text-white">
                        {item.label}
                      </span>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition-colors ${
                          item.done
                            ? "border-white bg-white"
                            : "border-white/20 group-hover:border-white/40"
                        }`}
                      >
                        {item.done && <Check className="h-2.5 w-2.5 stroke-[3] text-black" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 dl-studio-card p-5 flex flex-col gap-4">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-white">Quick actions</h2>

          <div className="grid grid-cols-2 gap-2.5 flex-1 content-stretch">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => onNavigate(action.target)}
                  className="dl-studio-subcard rounded-xl p-3.5 flex flex-col justify-between gap-3 text-left hover:border-white/25 hover:bg-white/[0.06] transition cursor-pointer group"
                >
                  <div className="flex items-start justify-between gap-2">
                    <Icon className="w-4 h-4 text-zinc-400 group-hover:text-white transition" />
                    <ArrowUpRight className="w-3.5 h-3.5 text-zinc-600 group-hover:text-zinc-300 transition" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-white truncate">
                      {action.label}
                    </div>
                    <div className="text-[11px] text-zinc-500 truncate">{action.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom row: profile traffic + invite friends */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 dl-studio-card p-5 flex flex-col gap-4 h-full">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-white">
                Profile traffic
              </h2>
              <p className="mt-0.5 text-xs text-zinc-500 leading-relaxed">
                Views over the last 14 days
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("overview")}
              className="dl-studio-subcard inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-zinc-200 hover:text-white hover:border-white/25 hover:bg-white/[0.06] transition cursor-pointer"
            >
              <span>Open analytics</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 flex flex-col justify-end">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-[116px] overflow-visible"
              preserveAspectRatio="none"
            >
              <defs>
                <linearGradient id="dlOverviewTrafficArea" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((g) => {
                const y = padY + innerH * g;
                return (
                  <line
                    key={g}
                    x1={padX}
                    x2={chartW - padX}
                    y1={y}
                    y2={y}
                    stroke="rgba(255,255,255,0.05)"
                    strokeWidth="1"
                  />
                );
              })}
              {areaPath && <path d={areaPath} fill="url(#dlOverviewTrafficArea)" />}
              <path
                d={linePath}
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {points.map((p) =>
                p.views > 0 ? (
                  <circle
                    key={p.label}
                    cx={p.x}
                    cy={p.y}
                    r="2.75"
                    fill="#FFFFFF"
                    stroke="#0D0D10"
                    strokeWidth="1.5"
                  />
                ) : null
              )}
            </svg>

            <div className="flex items-center justify-between px-1 pt-1 text-[11px] text-zinc-500">
              {xLabels.map((d) => (
                <span key={d.date}>{d.label}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 min-w-0">
          <AccountInviteFriendsCard
            referrals={referrals}
            onOpenBadges={() => onNavigate("badges")}
          />
        </div>
      </div>
    </div>
  );
}
