"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Copy, Share2 } from "lucide-react";

interface AccountIdentityCardProps {
  profileSlug: string;
  uid: number;
  discordVerified: boolean;
  hasPremium: boolean;
  avatarUrl?: string;
  discordAvatarUrl?: string;
  displayName?: string;
  onNotify: (msg: string, kind?: "ok" | "err") => void;
}

export function AccountIdentityCard({
  profileSlug,
  uid,
  discordVerified,
  hasPremium,
  avatarUrl,
  discordAvatarUrl,
  displayName,
  onNotify,
}: AccountIdentityCardProps) {
  const [copied, setCopied] = useState(false);
  const [avatarAttempt, setAvatarAttempt] = useState(0);
  const copyTimerRef = useRef<number | null>(null);

  const publicUrl = `https://deathlog.lol/${profileSlug}`;
  const trimmedDisplayName = displayName?.trim() ?? "";
  const showDisplayName =
    trimmedDisplayName.length > 0 &&
    trimmedDisplayName.replace(/^@/, "").toLowerCase() !== profileSlug.toLowerCase();

  // Avatar priority: player profile image -> Discord avatar -> username initial.
  const avatarCandidates = [
    avatarUrl?.trim() ?? "",
    discordAvatarUrl?.trim() ?? "",
  ].filter(Boolean);
  const avatarKey = avatarCandidates.join("|");
  const avatarSrc = avatarCandidates[avatarAttempt] ?? "";
  const fallbackLetter = (
    profileSlug.trim().replace(/^@+/, "").slice(0, 1) || "?"
  ).toUpperCase();

  useEffect(() => {
    setAvatarAttempt(0);
  }, [avatarKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      onNotify("Profile link copied");
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 1800);
    } catch {
      onNotify(publicUrl);
    }
  }, [onNotify, publicUrl]);

  const handleShare = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: trimmedDisplayName || `@${profileSlug}`,
          text: `Check out @${profileSlug} on DEATHLOG`,
          url: publicUrl,
        });
        return;
      } catch {
        // User cancelled the native share sheet or sharing failed — fall back to copy.
      }
    }
    await handleCopy();
  };

  return (
    <div className="relative overflow-hidden dl-studio-card flex flex-col gap-4 p-5 h-full">
      {/* Brand */}
      <div className="flex items-center gap-2 min-w-0">
        <img
          src="/logo.png?v=6"
          alt="deathlog.lol"
          className="w-5 h-5 object-contain shrink-0"
        />
        <span className="text-sm font-semibold tracking-tight text-white truncate">
          deathlog.lol
        </span>
      </div>

      {/* Identity + profile photo */}
      <div className="flex flex-1 items-center justify-between gap-4">
        <div className="min-w-0 flex-1 overflow-hidden">
          <div className="text-xs font-medium text-zinc-500">Username</div>
          <div className="mt-1.5 flex min-w-0 items-center gap-2">
            <span
              className="min-w-0 truncate text-[26px] leading-tight font-semibold tracking-tight text-white"
              title={`@${profileSlug}`}
            >
              @{profileSlug}
            </span>
            {discordVerified && (
              <img
                src="/badges/verified.svg"
                alt="Verified"
                title="Verified via Discord"
                className="w-5 h-5 object-contain shrink-0"
              />
            )}
          </div>
          <div className="mt-2 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-500">
            {showDisplayName && (
              <span className="min-w-0 max-w-full truncate">{trimmedDisplayName}</span>
            )}
            <a
              href={`/${profileSlug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-w-0 items-center gap-1 font-medium text-zinc-400 hover:text-white transition"
            >
              <span className="truncate">deathlog.lol/{profileSlug}</span>
              <ArrowUpRight className="w-3 h-3 shrink-0" />
            </a>
          </div>

          <div className="mt-5">
            <div className="text-xs font-medium text-zinc-500">User ID</div>
            <div className="mt-1 text-[24px] leading-tight font-semibold tracking-tight text-white">
              #{uid}
            </div>
          </div>
        </div>

        <div className="mr-4 flex shrink-0 flex-col items-center">
          {/* Avatar: profile image -> Discord avatar -> username initial */}
          <div className="flex h-[112px] w-[112px] items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.06]">
            {avatarSrc ? (
              <img
                src={avatarSrc}
                alt={`@${profileSlug}`}
                className="h-full w-full object-cover"
                onError={() =>
                  setAvatarAttempt((n) => Math.min(n + 1, avatarCandidates.length))
                }
              />
            ) : (
              <span
                role="img"
                aria-label={`@${profileSlug}`}
                className="font-brand text-[52px] font-bold leading-none text-white select-none"
              >
                {fallbackLetter}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="border-t border-white/[0.06] pt-4 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition cursor-pointer"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5 text-black" />
          ) : (
            <Copy className="w-3.5 h-3.5 text-black" />
          )}
          <span>{copied ? "Copied" : "Copy link"}</span>
        </button>
        <button
          type="button"
          onClick={handleShare}
          className="dl-studio-subcard inline-flex items-center gap-1.5 px-3 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-zinc-200 hover:text-white text-xs font-medium transition cursor-pointer"
        >
          <Share2 className="w-3.5 h-3.5" />
          <span>Share options</span>
        </button>
        {!hasPremium && (
          <Link
            href="/upgrades"
            className="dl-studio-subcard ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl hover:border-white/25 hover:bg-white/[0.08] text-zinc-200 hover:text-white text-xs font-medium transition"
          >
            <img
              src="/icons/upgrade-arrow.png"
              alt=""
              className="w-4 h-4 object-contain"
            />
            <span>Upgrade</span>
          </Link>
        )}
      </div>
    </div>
  );
}
