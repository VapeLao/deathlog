"use client";

import React from "react";
import { Layers } from "lucide-react";
import type { MediaAsset, ProfileConfig } from "@/lib/types";
import { InterfaceVisualPanel } from "@/components/studio/InterfaceVisualPanel";
import { InterfaceProfilePanel } from "@/components/studio/InterfaceProfilePanel";

export interface InterfaceStudioProps {
  config: ProfileConfig;
  patch: (updater: (prev: ProfileConfig) => ProfileConfig) => void;
  isOwner: boolean;
  canEditOwnerTracking?: boolean;
  hasPremium: boolean;
  apiBase: string;
  totalViews: number;
  profileSlug: string;
  lockedSlug?: string;
  onUploaded: (asset: MediaAsset) => void;
  notify: (msg: string, kind?: "ok" | "err") => void;
  tagDraft: string;
  setTagDraft: (v: string) => void;
  discordVerified: boolean;
  discordAvatarUrl: string;
  discordUsername?: string;
  discordInGuild?: boolean;
  onConnectDiscord: () => void;
}

export function InterfaceStudio({
  config,
  patch,
  isOwner,
  canEditOwnerTracking,
  hasPremium,
  apiBase,
  totalViews,
  profileSlug,
  lockedSlug,
  onUploaded,
  notify,
  tagDraft,
  setTagDraft,
  discordVerified,
  discordAvatarUrl,
  discordUsername,
  discordInGuild,
  onConnectDiscord,
}: InterfaceStudioProps) {
  const publicUsername = lockedSlug || config.profile.username;

  return (
    <div className="dl-iface w-full max-w-[1800px] mx-auto space-y-3 xl:flex xl:h-full xl:flex-col xl:gap-3 xl:space-y-0 xl:overflow-hidden">
      {/* Compact Interface header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1 shrink-0">
        <div className="min-w-0">
          <h2 className="font-brand text-2xl font-bold tracking-tight text-white leading-none">
            Interface
          </h2>
        </div>
        <div className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/[0.07] bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-400">
          <Layers className="w-3.5 h-3.5" />
          <span>Interface Studio</span>
        </div>
      </div>

      {/* Left: Preview + visual settings • Right: Profile & Card settings */}
      <div className="grid grid-cols-1 gap-3 xl:flex-1 xl:min-h-0 xl:grid-cols-[minmax(0,1.08fr)_minmax(500px,1fr)]">
        <div className="flex flex-col gap-3 min-h-0 min-w-0 xl:h-full xl:overflow-hidden">
          <InterfaceVisualPanel
            config={config}
            patch={patch}
            isOwner={isOwner}
            hasPremium={hasPremium}
            apiBase={apiBase}
            totalViews={totalViews}
            profileSlug={profileSlug}
            onUploaded={onUploaded}
            notify={notify}
            discordVerified={discordVerified}
            discordAvatarUrl={discordAvatarUrl}
          />
        </div>

        <InterfaceProfilePanel
          config={config}
          patch={patch}
          isOwner={isOwner}
          canEditOwnerTracking={canEditOwnerTracking}
          hasPremium={hasPremium}
          apiBase={apiBase}
          totalViews={totalViews}
          publicUsername={publicUsername}
          onUploaded={onUploaded}
          notify={notify}
          tagDraft={tagDraft}
          setTagDraft={setTagDraft}
          discordVerified={discordVerified}
          discordAvatarUrl={discordAvatarUrl}
          discordUsername={discordUsername}
          discordInGuild={discordInGuild}
          onConnectDiscord={onConnectDiscord}
        />
      </div>
    </div>
  );
}
