"use client";

import { ArrowUpRight, Users } from "lucide-react";
import type { MemberReferralSummary } from "@/lib/member-store";

interface AccountInviteFriendsCardProps {
  referrals: MemberReferralSummary;
  onOpenBadges: () => void;
}

export function AccountInviteFriendsCard({
  referrals,
  onOpenBadges,
}: AccountInviteFriendsCardProps) {
  const remaining = Math.max(0, referrals.goal - referrals.invitedCount);
  const pct = Math.min(
    100,
    Math.round((referrals.invitedCount / Math.max(1, referrals.goal)) * 100)
  );

  const description = referrals.unlocked
    ? "Recruiter badge unlocked."
    : `Invite ${remaining} more friend${remaining === 1 ? "" : "s"} to unlock the Recruiter badge.`;

  const actionLabel = referrals.unlocked
    ? "View recruiter badge"
    : "Share invite link";

  return (
    <div className="dl-studio-card p-5 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-white">
          Invite friends
        </h3>
        <Users aria-hidden="true" className="w-4 h-4 text-zinc-500 shrink-0" />
      </div>

      <div className="flex flex-1 flex-col justify-between gap-4">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-[28px] leading-none font-semibold tracking-tight text-white">
              {referrals.invitedCount}
            </span>
            <span className="text-sm text-zinc-500">
              / {referrals.goal} friends
            </span>
          </div>
          <p className="mt-1.5 text-xs text-zinc-500 leading-relaxed">
            {description}
          </p>
          <div
            role="progressbar"
            aria-label="Invite progress"
            aria-valuemin={0}
            aria-valuemax={referrals.goal}
            aria-valuenow={referrals.invitedCount}
            className="mt-3 h-1.5 w-full rounded-full bg-white/[0.07] overflow-hidden"
          >
            <div
              className="h-full rounded-full bg-white transition-all duration-500 ease-out"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenBadges}
          className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition cursor-pointer"
        >
          <span>{actionLabel}</span>
          <ArrowUpRight className="w-3.5 h-3.5 text-black shrink-0" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
