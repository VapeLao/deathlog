"use client";

import React, { useId } from "react";
import {
  siApplemusic,
  siBitcoin,
  siBluesky,
  siBuymeacoffee,
  siCashapp,
  siDiscord,
  siEthereum,
  siFacebook,
  siGithub,
  siGitlab,
  siInstagram,
  siKick,
  siKofi,
  siLastdotfm,
  siNamemc,
  siOnlyfans,
  siPatreon,
  siPaypal,
  siPinterest,
  siPlaystation,
  siReddit,
  siRoblox,
  siSnapchat,
  siSolana,
  siSoundcloud,
  siSpotify,
  siSteam,
  siTelegram,
  siThreads,
  siTiktok,
  siTwitch,
  siVenmo,
  siX,
  siYoutube,
} from "simple-icons";
import {
  BadgeCheck,
  Code2,
  Crown,
  Flame,
  Gem,
  Globe,
  Heart,
  Music,
  ShieldCheck,
  Sparkles,
  Star,
  Terminal,
  Users,
  Zap,
} from "lucide-react";

export const SOCIAL_PLATFORMS = [
  { id: "snapchat", name: "Snapchat", color: "#FFFC00", placeholder: "https://snapchat.com/add/..." },
  { id: "youtube", name: "YouTube", color: "#FF0033", placeholder: "https://youtube.com/@..." },
  { id: "discord", name: "Discord", color: "#5865F2", placeholder: "https://discord.com/users/..." },
  { id: "spotify", name: "Spotify", color: "#1DB954", placeholder: "https://open.spotify.com/user/..." },
  { id: "instagram", name: "Instagram", color: "#E1306C", placeholder: "https://instagram.com/..." },
  { id: "x", name: "X", color: "#E4E4E7", placeholder: "https://x.com/..." },
  { id: "tiktok", name: "TikTok", color: "#FE2C55", placeholder: "https://tiktok.com/@..." },
  { id: "telegram", name: "Telegram", color: "#26A5E4", placeholder: "https://t.me/..." },
  { id: "soundcloud", name: "SoundCloud", color: "#FF5500", placeholder: "https://soundcloud.com/..." },
  { id: "paypal", name: "PayPal", color: "#0070BA", placeholder: "https://paypal.me/..." },
  { id: "github", name: "GitHub", color: "#FFFFFF", placeholder: "https://github.com/..." },
  { id: "roblox", name: "Roblox", color: "#D4D4D8", placeholder: "https://roblox.com/users/..." },
  { id: "cashapp", name: "CashApp", color: "#00D632", placeholder: "https://cash.app/$..." },
  { id: "venmo", name: "Venmo", color: "#008CFF", placeholder: "https://venmo.com/..." },
  { id: "playstation", name: "PlayStation", color: "#0070D1", placeholder: "https://psnprofiles.com/..." },
  { id: "xbox", name: "Xbox", color: "#107C10", placeholder: "https://xboxgamertag.com/search/..." },
  { id: "applemusic", name: "Apple Music", color: "#FA243C", placeholder: "https://music.apple.com/..." },
  { id: "gitlab", name: "GitLab", color: "#FC6D26", placeholder: "https://gitlab.com/..." },
  { id: "twitch", name: "Twitch", color: "#9146FF", placeholder: "https://twitch.tv/..." },
  { id: "reddit", name: "Reddit", color: "#FF4500", placeholder: "https://reddit.com/u/..." },
  { id: "bluesky", name: "Bluesky", color: "#0085FF", placeholder: "https://bsky.app/profile/..." },
  { id: "namemc", name: "NameMC", color: "#E4E4E7", placeholder: "https://namemc.com/profile/..." },
  { id: "onlyfans", name: "OnlyFans", color: "#00AFF0", placeholder: "https://onlyfans.com/..." },
  { id: "linkedin", name: "LinkedIn", color: "#0A66C2", placeholder: "https://linkedin.com/in/..." },
  { id: "steam", name: "Steam", color: "#E4E4E7", placeholder: "https://steamcommunity.com/id/..." },
  { id: "kick", name: "Kick", color: "#53FC18", placeholder: "https://kick.com/..." },
  { id: "pinterest", name: "Pinterest", color: "#E60023", placeholder: "https://pinterest.com/..." },
  { id: "lastfm", name: "Last.fm", color: "#D51007", placeholder: "https://last.fm/user/..." },
  { id: "statsfm", name: "Stats.fm", color: "#1ED760", placeholder: "https://stats.fm/..." },
  { id: "buymeacoffee", name: "Buy Me a Coffee", color: "#FFDD00", placeholder: "https://buymeacoffee.com/..." },
  { id: "kofi", name: "Ko-fi", color: "#FF5E5B", placeholder: "https://ko-fi.com/..." },
  { id: "facebook", name: "Facebook", color: "#1877F2", placeholder: "https://facebook.com/..." },
  { id: "threads", name: "Threads", color: "#FFFFFF", placeholder: "https://threads.net/@..." },
  { id: "patreon", name: "Patreon", color: "#FF424D", placeholder: "https://patreon.com/..." },
  { id: "bitcoin", name: "Bitcoin", color: "#F7931A", placeholder: "bitcoin:..." },
  { id: "ethereum", name: "Ethereum", color: "#A1A1AA", placeholder: "ethereum:..." },
  { id: "solana", name: "Solana", color: "#9945FF", placeholder: "solana:..." },
  { id: "email", name: "Email", color: "#E4E4E7", placeholder: "mailto:you@deathlog.lol" },
  { id: "custom", name: "Custom URL", color: "#E4E4E7", placeholder: "https://..." },
] as const;

const OFFICIAL_SIMPLE_ICONS: Record<string, { path: string; color: string }> = {
  discord: { path: siDiscord.path, color: "#5865F2" },
  soundcloud: { path: siSoundcloud.path, color: "#FF5500" },
  github: { path: siGithub.path, color: "#FFFFFF" },
  kick: { path: siKick.path, color: "#53FC18" },
  twitch: { path: siTwitch.path, color: "#9146FF" },
  reddit: { path: siReddit.path, color: "#FF4500" },
  lastfm: { path: siLastdotfm.path, color: "#D51007" },
  snapchat: { path: siSnapchat.path, color: "#FFFC00" },
  spotify: { path: siSpotify.path, color: "#1DB954" },
  x: { path: siX.path, color: "#FFFFFF" },
  telegram: { path: siTelegram.path, color: "#26A5E4" },
  roblox: { path: siRoblox.path, color: "#FFFFFF" },
  cashapp: { path: siCashapp.path, color: "#00D632" },
  venmo: { path: siVenmo.path, color: "#008CFF" },
  playstation: { path: siPlaystation.path, color: "#0070D1" },
  applemusic: { path: siApplemusic.path, color: "#FA243C" },
  bluesky: { path: siBluesky.path, color: "#1185FE" },
  namemc: { path: siNamemc.path, color: "#FFFFFF" },
  onlyfans: { path: siOnlyfans.path, color: "#00AFF0" },
  steam: { path: siSteam.path, color: "#E4E4E7" },
  pinterest: { path: siPinterest.path, color: "#E60023" },
  buymeacoffee: { path: siBuymeacoffee.path, color: "#FFDD00" },
  kofi: { path: siKofi.path, color: "#FF5E5B" },
  facebook: { path: siFacebook.path, color: "#0866FF" },
  threads: { path: siThreads.path, color: "#FFFFFF" },
  patreon: { path: siPatreon.path, color: "#FFFFFF" },
  bitcoin: { path: siBitcoin.path, color: "#F7931A" },
  ethereum: { path: siEthereum.path, color: "#C4C8FF" },
};

export function SocialPlatformIcon({
  platform,
  className = "w-4 h-4",
  colored = false,
}: {
  platform: string;
  className?: string;
  colored?: boolean;
}) {
  const uid = useId().replace(/:/g, "");
  const key = platform.toLowerCase();

  // Authentic multi-color official brand SVGs (when colored) + exact official paths (when monochrome)
  if (key === "instagram") {
    if (colored) {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <radialGradient id={`ig-${uid}`} cx="30%" cy="107%" r="150%">
              <stop offset="0%" stopColor="#FDF497" />
              <stop offset="8%" stopColor="#FDF497" />
              <stop offset="45%" stopColor="#FD5949" />
              <stop offset="68%" stopColor="#D6249F" />
              <stop offset="100%" stopColor="#285AEB" />
            </radialGradient>
          </defs>
          <path fill={`url(#ig-${uid})`} d={siInstagram.path} />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d={siInstagram.path} />
      </svg>
    );
  }

  if (key === "youtube") {
    if (colored) {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#FF0033" d={siYoutube.path} />
          <path fill="#FFFFFF" d="M9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d={siYoutube.path} />
      </svg>
    );
  }

  if (key === "paypal") {
    if (colored) {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            fill="#003087"
            d="M7.076 21.337H2.47a.641.641 0 0 1-.633-.74L4.944.901C5.026.382 5.474 0 5.998 0h7.46c2.57 0 4.578.543 5.69 1.81 1.01 1.15 1.304 2.42 1.012 4.287-.023.143-.047.288-.077.437-.983 5.05-4.349 6.797-8.647 6.797h-2.19c-.524 0-.968.382-1.05.9l-1.12 7.106z"
          />
          <path
            fill="#009CDE"
            d="M19.86 7.057c-.877 4.504-3.881 6.066-7.717 6.066H10.19a.945.945 0 0 0-.933.798l-.999 6.332-.283 1.795a.498.498 0 0 0 .492.576h3.448c.414 0 .766-.301.83-.71l.034-.177.659-4.173.042-.23a.84.84 0 0 1 .83-.71h.523c3.386 0 6.036-1.375 6.811-5.352.323-1.662.156-3.05-.699-4.027a3.34 3.34 0 0 0-.955-.735c-.02.185-.049.369-.08.547z"
          />
          <path
            fill="#012169"
            d="M18.92 6.66a7.3 7.3 0 0 0-.902-.202 11.4 11.4 0 0 0-1.81-.132h-5.487a.838.838 0 0 0-.829.71L8.724 14.43l-.034.215a.945.945 0 0 1 .933-.798h1.953c3.836 0 6.84-1.562 7.717-6.066.026-.134.048-.266.067-.395a4.85 4.85 0 0 0-.44-.726z"
          />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d={siPaypal.path} />
      </svg>
    );
  }

  if (key === "gitlab") {
    if (colored) {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#E24329" d="M23.6 9.593l-.033-.086L20.3.98a.851.851 0 0 0-.336-.405.875.875 0 0 0-1.001.055.875.875 0 0 0-.29.439l-2.206 6.748H7.537L5.33 1.069a.857.857 0 0 0-.29-.44.875.875 0 0 0-1.001-.055.851.851 0 0 0-.336.405L.433 9.507l-.033.086a6.066 6.066 0 0 0 2.011 7.01l.011.008.03.022 4.976 3.728 2.462 1.863 1.499 1.132a1.008 1.008 0 0 0 1.22 0l1.499-1.132 2.462-1.863 5.006-3.75.012-.009a6.068 6.068 0 0 0 2.011-7.009z" />
          <path fill="#FC6D26" d="M12 22.86l4.467-13.75H7.533L12 22.86z" />
          <path fill="#FCA326" d="M12 22.86L7.533 9.11H1.05L12 22.86zm0 0l4.467-13.75h6.483L12 22.86z" opacity="0.65" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d={siGitlab.path} />
      </svg>
    );
  }

  if (key === "solana") {
    if (colored) {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`sol-${uid}`} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#9945FF" />
              <stop offset="50%" stopColor="#19FB9B" />
              <stop offset="100%" stopColor="#00FFA3" />
            </linearGradient>
          </defs>
          <path fill={`url(#sol-${uid})`} d={siSolana.path} />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d={siSolana.path} />
      </svg>
    );
  }

  if (key === "xbox") {
    const xboxPath =
      "M4.102 21.033C6.211 22.881 8.977 24 12 24c3.026 0 5.789-1.119 7.902-2.967 1.877-1.912-4.316-8.709-7.902-11.417-3.582 2.708-9.779 9.505-7.898 11.417zm11.16-14.406c2.5 2.961 7.484 10.313 6.076 12.912C23.002 17.48 24 14.861 24 12.004c0-3.34-1.365-6.362-3.57-8.536 0 0-.027-.022-.082-.042-.063-.022-.152-.045-.281-.045-.592 0-1.985.446-4.805 3.246zM3.654 3.426c-.057.02-.082.041-.086.042C1.365 5.642 0 8.664 0 12.004c0 2.854.998 5.473 2.661 7.533-1.401-2.605 3.579-9.951 6.08-12.91-2.82-2.8-4.213-3.246-4.805-3.246-.129 0-.219.023-.282.045zM12 3.551S9.055 1.828 6.755 1.746c-.903-.033-1.454.295-1.521.339C7.379.713 9.602 0 12 0c2.398 0 4.621.713 6.766 2.085-.067-.044-.618-.372-1.521-.339C14.945 1.828 12 3.551 12 3.551z";
    return (
      <svg
        viewBox="0 0 24 24"
        fill={colored ? "#107C10" : "currentColor"}
        className={className}
        aria-hidden="true"
      >
        <path d={xboxPath} />
      </svg>
    );
  }

  if (key === "linkedin") {
    const liPath =
      "M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z";
    return (
      <svg
        viewBox="0 0 24 24"
        fill={colored ? "#0A66C2" : "currentColor"}
        className={className}
        aria-hidden="true"
      >
        <path d={liPath} />
      </svg>
    );
  }

  if (key === "tiktok") {
    if (colored) {
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path fill="#25F4EE" d={siTiktok.path} transform="translate(-0.7 -0.5)" />
          <path fill="#FE2C55" d={siTiktok.path} transform="translate(0.7 0.5)" />
          <path fill="#FFFFFF" d={siTiktok.path} />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
        <path d={siTiktok.path} />
      </svg>
    );
  }

  const official = OFFICIAL_SIMPLE_ICONS[key];
  if (official) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill={colored ? official.color : "currentColor"}
        className={className}
        aria-hidden="true"
      >
        <path d={official.path} />
      </svg>
    );
  }

  if (colored) {
    switch (key) {
      case "snapchat":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FFFC00"
              d="M12 2.5c-3.4 0-5.4 2.4-5.4 5.7 0 .8.1 1.7.2 2.4-.5.2-1.1.1-1.5-.1-.4-.2-.9-.1-1.1.3-.2.5.1 1 .7 1.3.7.3 1.4.5 1.5.9.1.5-.8 2.2-3 3.2-.5.2-.7.7-.4 1.1.3.4 1.1.7 2.2.9.2.6.4 1.2.8 1.3.4.1 1-.1 1.9-.1.9 0 1.8.8 4.1.8s3.2-.8 4.1-.8c.9 0 1.5.2 1.9.1.4-.1.6-.7.8-1.3 1.1-.2 1.9-.5 2.2-.9.3-.4.1-.9-.4-1.1-2.2-1-3.1-2.7-3-3.2.1-.4.8-.6 1.5-.9.6-.3.9-.8.7-1.3-.2-.4-.7-.5-1.1-.3-.4.2-1 .3-1.5.1.1-.7.2-1.6.2-2.4 0-3.3-2-5.7-5.4-5.7z"
            />
          </svg>
        );
      case "youtube":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FF0033"
              d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8z"
            />
            <path fill="#FFFFFF" d="M9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
          </svg>
        );
      case "discord":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#5865F2"
              d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"
            />
          </svg>
        );
      case "spotify":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#1DB954"
              d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12S6.2 22.5 12 22.5 22.5 17.8 22.5 12 17.8 1.5 12 1.5zm4.82 15.14a.79.79 0 0 1-1.08.26c-2.96-1.81-6.69-2.22-11.08-1.22a.79.79 0 1 1-.35-1.54c4.8-1.1 8.92-.63 12.25 1.41.37.23.49.72.26 1.09zm1.29-2.86a.99.99 0 0 1-1.36.33c-3.39-2.08-8.56-2.69-12.57-1.47a.99.99 0 1 1-.58-1.89c4.58-1.39 10.28-.72 14.18 1.68.46.28.61.89.33 1.35zm.11-2.98C14.15 8.38 7.44 8.16 3.56 9.34a1.18 1.18 0 1 1-.69-2.27c4.46-1.35 11.87-1.09 16.56 1.7a1.18 1.18 0 0 1-1.21 2.03z"
            />
          </svg>
        );
      case "instagram":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <defs>
              <radialGradient id={`ig-${uid}`} cx="30%" cy="107%" r="150%">
                <stop offset="0%" stopColor="#FDF497" />
                <stop offset="8%" stopColor="#FDF497" />
                <stop offset="45%" stopColor="#FD5949" />
                <stop offset="68%" stopColor="#D6249F" />
                <stop offset="100%" stopColor="#285AEB" />
              </radialGradient>
            </defs>
            <rect x="2" y="2" width="20" height="20" rx="5.5" fill={`url(#ig-${uid})`} />
            <rect x="5.5" y="5.5" width="13" height="13" rx="3.8" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
            <circle cx="12" cy="12" r="3.1" fill="none" stroke="#FFFFFF" strokeWidth="1.7" />
            <circle cx="15.9" cy="8.1" r="0.95" fill="#FFFFFF" />
          </svg>
        );
      case "x":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#D4D4D8"
              d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"
            />
          </svg>
        );
      case "tiktok":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#25F4EE"
              d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
              transform="translate(-0.7 -0.5)"
            />
            <path
              fill="#FE2C55"
              d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
              transform="translate(0.7 0.5)"
            />
            <path
              fill="#FFFFFF"
              d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z"
            />
          </svg>
        );
      case "telegram":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#26A5E4"
              d="M21.9 4.2 18.6 19.8c-.25 1.1-.9 1.37-1.82.85l-5.04-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.14 9.36-8.46c.4-.36-.09-.56-.63-.2L5.82 13.45.85 11.9c-1.08-.34-1.1-1.08.23-1.6L20.5 2.82c.9-.34 1.69.2 1.4 1.38z"
            />
          </svg>
        );
      case "soundcloud":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FF5500"
              d="M18.2 11.4a3.8 3.8 0 0 0-1.1.16A5.2 5.2 0 0 0 12 7.5a5 5 0 0 0-1.6.27v10.23h7.8a3.3 3.3 0 0 0 0-6.6zM8.5 9.2a.8.8 0 0 0-.8.8v7.2a.8.8 0 0 0 1.6 0V10a.8.8 0 0 0-.8-.8zm-2.6 1.8a.8.8 0 0 0-.8.8v5.4a.8.8 0 0 0 1.6 0v-5.4a.8.8 0 0 0-.8-.8zm-2.6 1.9a.8.8 0 0 0-.8.8v3.5a.8.8 0 0 0 1.6 0v-3.5a.8.8 0 0 0-.8-.8z"
            />
          </svg>
        );
      case "paypal":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#003087"
              d="M7.08 20.5H4.3a.62.62 0 0 1-.61-.72L6.26 3.55a.95.95 0 0 1 .94-.8h6.25c2.95 0 4.86 1.48 4.4 4.38-.46 2.95-2.5 4.62-5.48 4.62h-2.52l-.86 5.45-.52 2.66a.8.8 0 0 1-.79.64h-.6z"
            />
            <path
              fill="#009CDE"
              d="M19.35 8.2c-.35 2.4-2.1 4.1-5.05 4.1h-2.25l-.95 5.95-.3 1.9a.55.55 0 0 1-.54.47H7.65a.45.45 0 0 1-.44-.53l1.62-10.2a.8.8 0 0 1 .79-.68h3.48c2.65 0 4.55-.85 5.25-3.2.65.58 1.15 1.32 1 2.19z"
            />
          </svg>
        );
      case "github":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FFFFFF"
              d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"
            />
          </svg>
        );
      case "roblox":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#D4D4D8"
              d="M6.4 2 2 17.6 17.6 22 22 6.4 6.4 2zm7.5 11.9-3.8-1.1 1.1-3.8 3.8 1.1-1.1 3.8z"
            />
          </svg>
        );
      case "cashapp":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="5" fill="#00D632" />
            <path
              fill="#0A0A0D"
              d="M13.15 7.4c.9.18 1.62.48 2.26.98l.94-1.2a5.4 5.4 0 0 0-2.64-1.26V4.5h-1.6v1.36c-2 .24-3.3 1.44-3.3 3.12 0 1.84 1.28 2.8 3.36 3.28 1.6.4 2.08.8 2.08 1.6 0 .88-.8 1.44-2 1.44-1.2 0-2.16-.4-2.88-1.12l-1.04 1.28c.8.72 1.92 1.28 3.28 1.44v1.36h1.6v-1.36c2.08-.24 3.44-1.52 3.44-3.28 0-1.92-1.2-2.88-3.44-3.44-1.52-.4-2-.72-2-1.44 0-.72.64-1.28 1.94-1.26z"
            />
          </svg>
        );
      case "venmo":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#008CFF"
              d="M19.4 3.2c.75 1.23 1.09 2.5 1.09 4.1 0 5.11-4.36 11.75-7.9 16.4H5.3L2.4 4.1l6.45-.61 1.54 12.4c1.43-2.34 3.2-6.02 3.2-8.52 0-1.53-.26-2.57-.68-3.42l6.49-.75z"
            />
          </svg>
        );
      case "playstation":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#0070D1"
              d="M8.98 3.6v16.1l3.32 1.15V8.3c0-.72.32-1.15.82-.98.62.2.82.8.82 1.56v4.8c2.68 1.32 4.78.02 4.78-3.48 0-3.42-1.28-4.96-5.08-6.28L8.98 3.6zM1.5 16.95c-1.26.72-.88 2.22 1.08 2.78 1.92.55 3.96.46 5.82-.2v-2.3l-2.58.88c-.82.28-1.58.24-1.8-.14-.22-.36.16-.75.98-1.04l3.4-1.16v-2.38L1.5 16.95zm21.1-.98c-1.7-.58-3.82-.66-5.7-.16l-3.18 1.12v2.4l5.2-1.82c.78-.28 1.5-.24 1.72.14.22.38-.16.75-.96 1.04l-5.96 2.08v2.32l8.7-3.12c2.02-.72 2.36-3.26.18-4z"
            />
          </svg>
        );
      case "xbox":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#107C10"
              d="M12 1.8C6.37 1.8 1.8 6.37 1.8 12S6.37 22.2 12 22.2 22.2 17.63 22.2 12 17.63 1.8 12 1.8zm5.35 3.35c-1.78.66-3.68 2.05-5.35 3.74-1.67-1.69-3.57-3.08-5.35-3.74A8.62 8.62 0 0 1 12 3.38c1.99 0 3.84.66 5.35 1.77zM4.72 7.12c1.85 1.48 3.92 3.88 5.56 6.42-1.45 1.62-3.02 3.44-4.32 4.78A8.6 8.6 0 0 1 3.38 12c0-1.8.56-3.48 1.34-4.88zm14.56 0c.78 1.4 1.34 3.08 1.34 4.88a8.6 8.6 0 0 1-2.58 6.32c-1.3-1.34-2.87-3.16-4.32-4.78 1.64-2.54 3.71-4.94 5.56-6.42zM12 15.22c1.64 1.56 3.16 3.18 4.18 4.24A8.6 8.6 0 0 1 12 20.62a8.6 8.6 0 0 1-4.18-1.16c1.02-1.06 2.54-2.68 4.18-4.24z"
            />
          </svg>
        );
      case "applemusic":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="2" y="2" width="20" height="20" rx="5" fill="#FA243C" />
            <path
              fill="#FFFFFF"
              d="M16.5 6.4 10 7.75v7.55a2.15 2.15 0 1 1-1.45-2.02V7.2c0-.46.32-.85.77-.95l6.85-1.4a.85.85 0 0 1 1.03.83v8.42a2.15 2.15 0 1 1-1.45-2.02V6.4h.75z"
            />
          </svg>
        );
      case "gitlab":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path fill="#E24329" d="M12 21.4 16 9.1H8l4 12.3z" />
            <path fill="#FC6D26" d="M12 21.4 8 9.1H2.4L12 21.4zM12 21.4 16 9.1h5.6L12 21.4z" />
            <path fill="#FCA326" d="M2.4 9.1 1.2 12.8c-.11.34.01.72.3.93L12 21.4 2.4 9.1zm19.2 0 1.2 3.7c.11.34-.01.72-.3.93L12 21.4l9.6-12.3z" />
            <path fill="#E24329" d="M2.4 9.1H8L5.6 1.7a.42.42 0 0 0-.8 0L2.4 9.1zm19.2 0H16l2.4-7.4a.42.42 0 0 1 .8 0l2.4 7.4z" />
          </svg>
        );
      case "twitch":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path fill="#9146FF" d="M4.3 2 2 5.9v13.9h5.1V22h3.1l2.2-2.2h3.5L22 13.7V2H4.3z" />
            <path fill="#FFFFFF" d="M19.8 12.8 16.4 16.2h-4l-2.1 2.1v-2.1H6.6V4.2h13.2v8.6z" />
            <path fill="#9146FF" d="M15.4 7h2v5.2h-2V7zm-5.2 0h2v5.2h-2V7z" />
          </svg>
        );
      case "reddit":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="10.5" fill="#FF4500" />
            <circle cx="17.2" cy="6.8" r="1.2" fill="#FFFFFF" />
            <path fill="none" stroke="#FFFFFF" strokeWidth="1.2" d="M12.5 9.2 13.8 5.8l2.5.7" />
            <ellipse cx="12" cy="14" rx="6.2" ry="4.4" fill="#FFFFFF" />
            <circle cx="6.2" cy="12.8" r="1.4" fill="#FFFFFF" />
            <circle cx="17.8" cy="12.8" r="1.4" fill="#FFFFFF" />
            <circle cx="9.8" cy="13.5" r="1.05" fill="#FF4500" />
            <circle cx="14.2" cy="13.5" r="1.05" fill="#FF4500" />
            <path fill="none" stroke="#FF4500" strokeWidth="1.15" strokeLinecap="round" d="M9.6 16c.8.65 1.6.9 2.4.9s1.6-.25 2.4-.9" />
          </svg>
        );
      case "vk":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#0077FF"
              d="M12.8 17.5c-5.9 0-9.3-4.1-9.4-10.9h3c.1 5 2.3 7.1 4.1 7.6V6.6h2.8v4.3c1.7-.2 3.5-2.1 4.1-4.3h2.8c-.5 2.7-2.4 4.7-3.8 5.5 1.4.7 3.6 2.4 4.4 5.4h-3.1c-.7-2.1-2.3-3.7-4.4-3.9v3.9h-.5z"
            />
          </svg>
        );
      case "bluesky":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#0085FF"
              d="M5.7 4.4c2.5 1.9 5.2 5.7 6.3 7.8 1.1-2.1 3.8-5.9 6.3-7.8 1.8-1.4 4.7-2.4 4.7.9 0 .7-.4 5.5-.6 6.3-.8 2.8-3.6 3.5-6.1 3.1 4.4.7 5.5 3.2 3.1 5.7-4.6 4.7-6.6-1.2-7.1-2.7-.1-.3-.2-.4-.3-.4s-.2.1-.3.4c-.5 1.5-2.5 7.4-7.1 2.7-2.4-2.5-1.3-5 3.1-5.7-2.5.4-5.3-.3-6.1-3.1-.2-.8-.6-5.6-.6-6.3 0-3.3 2.9-2.3 4.7-.9z"
            />
          </svg>
        );
      case "namemc":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FFFFFF"
              d="M3 3h18v18H3V3zm3.2 3.2v11.6h3.2V9.4h4.2v8.4h3.2V6.2H6.2z"
            />
          </svg>
        );
      case "onlyfans":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#00AFF0"
              d="M9.6 5.2a6.8 6.8 0 1 0 0 13.6 6.8 6.8 0 0 0 0-13.6zm0 9.6a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6zm7.6-9.1c-1.8 0-3.2 1.1-3.8 2.8l-1.9 6.6a.6.6 0 0 0 .58.77h2.5a.8.8 0 0 0 .77-.58l.7-2.4h2.8a.8.8 0 0 0 .77-.58l.45-1.58a.55.55 0 0 0-.53-.7h-2.5l.42-1.45h3.55a.8.8 0 0 0 .77-.58l.45-1.58a.55.55 0 0 0-.53-.72h-4.9z"
            />
          </svg>
        );
      case "linkedin":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#0A66C2"
              d="M6.5 8.5v11H3v-11h3.5zm.2-3.4a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0zM21 13.2v6.3h-3.5v-5.7c0-1.4-.5-2.4-1.8-2.4-1 0-1.6.7-1.9 1.3-.1.2-.1.6-.1.9v5.9h-3.5s.05-9.6 0-11h3.5v1.6c.5-.7 1.3-1.8 3.2-1.8 2.3 0 4.1 1.5 4.1 4.9z"
            />
          </svg>
        );
      case "steam":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#E4E4E7"
              d="M11.98 1.5C6.45 1.5 1.92 5.77 1.53 11.2l5.6 2.31a2.95 2.95 0 0 1 1.68-.52l2.5-3.63v-.05a3.94 3.94 0 1 1 3.94 3.94h-.09l-3.57 2.55a2.96 2.96 0 0 1-5.86.62L1.74 14.8A10.5 10.5 0 1 0 11.98 1.5zm-4.1 15.1-.9-.37a2.22 2.22 0 0 0 4.08-1.2 2.22 2.22 0 0 0-3.11-2.04l.93.38a1.63 1.63 0 1 1-1 3.23zm7.37-4.7a2.62 2.62 0 1 0 0-5.24 2.62 2.62 0 0 0 0 5.24zm0-1.05a1.57 1.57 0 1 1 0-3.14 1.57 1.57 0 0 1 0 3.14z"
            />
          </svg>
        );
      case "kick":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#53FC18"
              d="M4 3h5.5v6.2h2.2V6.6h2.7V4h5.6v5.4h-2.7v2.7h-2.1v2.1h2.1v2.7H20V21h-5.6v-2.6h-2.7v-2.6H9.5V21H4V3z"
            />
          </svg>
        );
      case "pinterest":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#E60023"
              d="M12 2a10 10 0 0 0-3.65 19.31c-.05-.82-.1-2.08.02-2.97l.9-3.83s-.23-.46-.23-1.14c0-1.07.62-1.87 1.4-1.87.66 0 .98.5.98 1.09 0 .66-.42 1.66-.64 2.58-.18.77.39 1.4 1.15 1.4 1.38 0 2.44-1.46 2.44-3.56 0-1.86-1.34-3.16-3.25-3.16-2.21 0-3.51 1.66-3.51 3.38 0 .67.26 1.39.58 1.78a.23.23 0 0 1 .05.22l-.22.88c-.03.14-.11.17-.26.1-1-.46-1.62-1.91-1.62-3.08 0-2.5 1.82-4.8 5.25-4.8 2.75 0 4.9 1.96 4.9 4.59 0 2.74-1.73 4.94-4.12 4.94-.8 0-1.56-.42-1.82-.91l-.5 1.89c-.18.7-.67 1.57-1 2.1A10 10 0 1 0 12 2z"
            />
          </svg>
        );
      case "lastfm":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="2" y="4" width="20" height="16" rx="4" fill="#D51007" />
            <path
              fill="#FFFFFF"
              d="M10.4 14.9c-.65.62-1.5.95-2.5.95-2.05 0-3.4-1.48-3.4-3.85S5.85 8.15 7.9 8.15c1.5 0 2.55.72 3.15 2.05l.9 2.15c.42.98.98 1.65 2.12 1.65.98 0 1.68-.5 1.68-1.22 0-.68-.5-.98-1.45-1.25l-.82-.24c-1.42-.42-2.2-1.15-2.2-2.45 0-1.58 1.28-2.6 3.05-2.6 1.52 0 2.65.62 3.25 1.8l-1.35.75c-.38-.68-1-1.08-1.9-1.08-.92 0-1.52.45-1.52 1.08 0 .58.42.88 1.35 1.15l.82.24c1.62.48 2.38 1.25 2.38 2.55 0 1.72-1.35 2.85-3.25 2.85-1.8 0-2.95-.95-3.6-2.4l-.82-1.9c-.38-.9-.95-1.45-1.88-1.45-1.18 0-1.92.88-1.92 2.28 0 1.4.74 2.28 1.92 2.28.72 0 1.3-.3 1.72-.8l.78 1.33z"
            />
          </svg>
        );
      case "statsfm":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <rect x="4" y="10" width="3.8" height="10" rx="1.6" fill="#1ED760" />
            <rect x="10.1" y="4" width="3.8" height="16" rx="1.6" fill="#1ED760" />
            <rect x="16.2" y="13" width="3.8" height="7" rx="1.6" fill="#1ED760" />
          </svg>
        );
      case "buymeacoffee":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FFDD00"
              d="M6.5 7h11l-1.1 12.2a2 2 0 0 1-2 1.8H9.6a2 2 0 0 1-2-1.8L6.5 7zm-1-2.5h13a1 1 0 0 1 1 1V6H4.5v-.5a1 1 0 0 1 1-1z"
            />
            <path fill="#0B0B0D" d="M8.5 11h7l-.3 3.5h-6.4L8.5 11z" />
          </svg>
        );
      case "kofi":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FFFFFF"
              d="M4 6.5h12.2a3.3 3.3 0 0 1 0 6.6H15v2.4A3.5 3.5 0 0 1 11.5 19h-4A3.5 3.5 0 0 1 4 15.5v-9zm12.2 4.6a1.3 1.3 0 0 0 0-2.6H15v2.6h1.2z"
            />
            <path
              fill="#FF5E5B"
              d="M9.5 15.2s-2.6-1.7-2.6-3.4a1.55 1.55 0 0 1 2.6-1.1 1.55 1.55 0 0 1 2.6 1.1c0 1.7-2.6 3.4-2.6 3.4z"
            />
          </svg>
        );
      case "facebook":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="10.2" fill="#1877F2" />
            <path
              fill="#FFFFFF"
              d="M15.6 12.8l.45-2.9h-2.8V8c0-.8.39-1.57 1.64-1.57h1.27V3.95s-1.15-.2-2.25-.2c-2.3 0-3.8 1.39-3.8 3.91v2.24H7.5v2.9h2.61v7.05a10.4 10.4 0 0 0 3.14 0V12.8h2.35z"
            />
          </svg>
        );
      case "threads":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FFFFFF"
              d="M12.18 22.5C6.46 22.5 2.5 18.42 2.5 12S6.46 1.5 12.18 1.5c4.37 0 7.77 2.24 9.03 5.95l-2.02.67c-.95-2.79-3.55-4.46-7.01-4.46-4.49 0-7.5 3.17-7.5 8.34s3.01 8.34 7.5 8.34c2.88 0 5.14-1.26 6.13-3.4.55-1.18.67-2.59.35-3.79-.34-1.26-1.19-2.2-2.46-2.72-.23 2.75-1.45 4.92-3.93 5.06-1.93.11-3.58-1.08-3.7-2.85-.14-1.98 1.44-3.36 3.93-3.5 1.07-.06 2.02.07 2.83.34-.13-1.23-.82-1.98-2.27-2.04-1.21-.05-2.08.43-2.55 1.38l-1.8-.93c.82-1.64 2.36-2.55 4.42-2.46 2.92.12 4.46 1.88 4.47 5.01 1.72.76 2.85 2.09 3.3 3.84.46 1.78.26 3.74-.54 5.44-1.35 2.89-4.38 4.68-8.18 4.68zm.26-8.95c-1.36.08-2.06.71-2 1.54.05.78.79 1.3 1.78 1.24 1.38-.08 2.13-1.17 2.26-2.78-.65-.19-1.34-.24-2.04 0z"
            />
          </svg>
        );
      case "patreon":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#FF424D"
              d="M21.4 8.65c-.01-3.05-2.38-5.54-5.17-6.44-3.47-1.12-8.04-.96-11.35.6C.86 4.71-.39 8.85-.45 12.97c-.04 3.38.3 12.28 5.1 12.34 3.57.04 4.1-4.56 5.75-6.78 1.18-1.58 2.7-2.03 4.57-2.49 3.82-.94 6.45-3.95 6.43-7.39z"
              transform="translate(1.5 0) scale(0.92)"
            />
          </svg>
        );
      case "bitcoin":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="10.2" fill="#F7931A" />
            <path
              fill="#FFFFFF"
              d="M15.4 10.7c.25-1.65-1-2.55-2.72-3.14l.56-2.22-1.35-.34-.54 2.16-1.08-.26.54-2.18-1.35-.34-.56 2.22-2.72-.68-.36 1.44s1 .23.98.25c.55.14.65.5.63.79l-1.52 6.08c-.07.18-.26.44-.68.34.01.02-.98-.24-.98-.24l-.67 1.54 2.57.64-.56 2.24 1.35.34.56-2.22 1.08.27-.56 2.2 1.35.34.56-2.24c2.3.44 4.04.26 4.77-1.82.59-1.68-.03-2.65-1.24-3.28.88-.2 1.55-.78 1.73-1.97zm-3.1 4.35c-.42 1.68-3.24.77-4.16.54l.74-2.97c.92.23 3.86.68 3.42 2.43zm.42-4.38c-.38 1.53-2.73.75-3.49.56l.67-2.7c.76.19 3.22.54 2.82 2.14z"
            />
          </svg>
        );
      case "ethereum":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path fill="#D4D4D8" d="M12 2.2 6.2 12.1 12 15.6l5.8-3.5L12 2.2z" />
            <path fill="#A1A1AA" d="M12 16.8 6.2 13.3 12 21.8l5.8-8.5-5.8 3.5z" />
          </svg>
        );
      case "litecoin":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="10.2" fill="#345D9D" />
            <path fill="#FFFFFF" d="M10.4 6.5h2.4l-1.2 4.6 2-.7-.4 1.5-2 .7-.8 3h5.2l-.5 2H7.6l1.3-4.9-1.5.5.4-1.5 1.5-.5 1.1-4.7z" />
          </svg>
        );
      case "solana":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <defs>
              <linearGradient id={`sol-${uid}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#9945FF" />
                <stop offset="100%" stopColor="#14F195" />
              </linearGradient>
            </defs>
            <path
              fill={`url(#sol-${uid})`}
              d="M6.4 6.2h12.2l-2 2.4H4.4l2-2.4zm0 9.2h12.2l-2 2.4H4.4l2-2.4zm10.2-4.6H4.4l2 2.4h12.2l-2-2.4z"
            />
          </svg>
        );
      case "xrp":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#D4D4D8"
              d="M4.5 4.8h2.8l4.7 4.7 4.7-4.7h2.8l-6.1 6.1a2 2 0 0 1-2.8 0L4.5 4.8zm0 14.4h2.8l4.7-4.7 4.7 4.7h2.8l-6.1-6.1a2 2 0 0 0-2.8 0l-6.1 6.1z"
            />
          </svg>
        );
      case "monero":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <circle cx="12" cy="12" r="10.2" fill="#FF6600" />
            <path
              fill="#FFFFFF"
              d="M12 13.8 7.5 9.3v6.2H4.2A9.8 9.8 0 0 0 12 22a9.8 9.8 0 0 0 7.8-6.5h-3.3V9.3L12 13.8z"
            />
          </svg>
        );
      case "email":
        return (
          <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
            <path
              fill="#F4F4F5"
              d="M3.5 5.5h17a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5h-17A1.5 1.5 0 0 1 2 17V7a1.5 1.5 0 0 1 1.5-1.5zm.5 2.2 8 5.4 8-5.4v-.5H4v.5z"
            />
          </svg>
        );
      default:
        return <Globe className={`${className} text-zinc-300`} />;
    }
  }

  switch (key) {
    case "discord":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
        </svg>
      );
    case "github":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56v-2.17c-3.2.7-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.25.45-2.28 1.18-3.08-.12-.29-.51-1.46.11-3.04 0 0 .96-.31 3.16 1.18a10.9 10.9 0 0 1 5.76 0c2.2-1.49 3.16-1.18 3.16-1.18.62 1.58.23 2.75.11 3.04.74.8 1.18 1.83 1.18 3.08 0 4.41-2.69 5.39-5.25 5.67.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
        </svg>
      );
    case "x":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case "instagram":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );
    case "tiktok":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case "youtube":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2 31.4 31.4 0 0 0 0 12a31.4 31.4 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.4-1.9.5-3.8.5-5.8s-.1-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
        </svg>
      );
    case "spotify":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 1.5C6.2 1.5 1.5 6.2 1.5 12S6.2 22.5 12 22.5 22.5 17.8 22.5 12 17.8 1.5 12 1.5zm4.82 15.14a.79.79 0 0 1-1.08.26c-2.96-1.81-6.69-2.22-11.08-1.22a.79.79 0 1 1-.35-1.54c4.8-1.1 8.92-.63 12.25 1.41.37.23.49.72.26 1.09zm1.29-2.86a.99.99 0 0 1-1.36.33c-3.39-2.08-8.56-2.69-12.57-1.47a.99.99 0 1 1-.58-1.89c4.58-1.39 10.28-.72 14.18 1.68.46.28.61.89.33 1.35zm.11-2.98C14.15 8.38 7.44 8.16 3.56 9.34a1.18 1.18 0 1 1-.69-2.27c4.46-1.35 11.87-1.09 16.56 1.7a1.18 1.18 0 0 1-1.21 2.03z" />
        </svg>
      );
    case "twitch":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M4.3 2 2 5.9v13.9h5.1V22h3.1l2.2-2.2h3.5L22 13.7V2H4.3zm15.5 10.8-3.4 3.4h-4l-2.1 2.1v-2.1H6.6V4.2h13.2v8.6zM15.4 7h2v5.2h-2V7zm-5.2 0h2v5.2h-2V7z" />
        </svg>
      );
    case "telegram":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M21.9 4.2 18.6 19.8c-.25 1.1-.9 1.37-1.82.85l-5.04-3.71-2.43 2.34c-.27.27-.5.5-1.02.5l.36-5.14 9.36-8.46c.4-.36-.09-.56-.63-.2L5.82 13.45.85 11.9c-1.08-.34-1.1-1.08.23-1.6L20.5 2.82c.9-.34 1.69.2 1.4 1.38z" />
        </svg>
      );
    case "steam":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M11.98 1.5C6.45 1.5 1.92 5.77 1.53 11.2l5.6 2.31a2.95 2.95 0 0 1 1.68-.52l2.5-3.63v-.05a3.94 3.94 0 1 1 3.94 3.94h-.09l-3.57 2.55a2.96 2.96 0 0 1-5.86.62L1.74 14.8A10.5 10.5 0 1 0 11.98 1.5zm-4.1 15.1-.9-.37a2.22 2.22 0 0 0 4.08-1.2 2.22 2.22 0 0 0-3.11-2.04l.93.38a1.63 1.63 0 1 1-1 3.23zm7.37-4.7a2.62 2.62 0 1 0 0-5.24 2.62 2.62 0 0 0 0 5.24zm0-1.05a1.57 1.57 0 1 1 0-3.14 1.57 1.57 0 0 1 0 3.14z" />
        </svg>
      );
    case "roblox":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M6.4 2 2 17.6 17.6 22 22 6.4 6.4 2zm7.5 11.9-3.8-1.1 1.1-3.8 3.8 1.1-1.1 3.8z" />
        </svg>
      );
    case "snapchat":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 2.5c-3.4 0-5.4 2.4-5.4 5.7 0 .8.1 1.7.2 2.4-.5.2-1.1.1-1.5-.1-.4-.2-.9-.1-1.1.3-.2.5.1 1 .7 1.3.7.3 1.4.5 1.5.9.1.5-.8 2.2-3 3.2-.5.2-.7.7-.4 1.1.3.4 1.1.7 2.2.9.2.6.4 1.2.8 1.3.4.1 1-.1 1.9-.1.9 0 1.8.8 4.1.8s3.2-.8 4.1-.8c.9 0 1.5.2 1.9.1.4-.1.6-.7.8-1.3 1.1-.2 1.9-.5 2.2-.9.3-.4.1-.9-.4-1.1-2.2-1-3.1-2.7-3-3.2.1-.4.8-.6 1.5-.9.6-.3.9-.8.7-1.3-.2-.4-.7-.5-1.1-.3-.4.2-1 .3-1.5.1.1-.7.2-1.6.2-2.4 0-3.3-2-5.7-5.4-5.7z" />
        </svg>
      );
    case "onlyfans":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M9.6 5.2a6.8 6.8 0 1 0 0 13.6 6.8 6.8 0 0 0 0-13.6zm0 9.6a2.8 2.8 0 1 1 0-5.6 2.8 2.8 0 0 1 0 5.6zm7.6-9.1c-1.8 0-3.2 1.1-3.8 2.8l-1.9 6.6a.6.6 0 0 0 .58.77h2.5a.8.8 0 0 0 .77-.58l.7-2.4h2.8a.8.8 0 0 0 .77-.58l.45-1.58a.55.55 0 0 0-.53-.7h-2.5l.42-1.45h3.55a.8.8 0 0 0 .77-.58l.45-1.58a.55.55 0 0 0-.53-.72h-4.9z" />
        </svg>
      );
    case "kick":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M4 3h5.5v6.2h2.2V6.6h2.7V4h5.6v5.4h-2.7v2.7h-2.1v2.1h2.1v2.7H20V21h-5.6v-2.6h-2.7v-2.6H9.5V21H4V3z" />
        </svg>
      );
    case "soundcloud":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M18.2 11.4a3.8 3.8 0 0 0-1.1.16A5.2 5.2 0 0 0 12 7.5a5 5 0 0 0-1.6.27v10.23h7.8a3.3 3.3 0 0 0 0-6.6zM8.5 9.2a.8.8 0 0 0-.8.8v7.2a.8.8 0 0 0 1.6 0V10a.8.8 0 0 0-.8-.8zm-2.6 1.8a.8.8 0 0 0-.8.8v5.4a.8.8 0 0 0 1.6 0v-5.4a.8.8 0 0 0-.8-.8zm-2.6 1.9a.8.8 0 0 0-.8.8v3.5a.8.8 0 0 0 1.6 0v-3.5a.8.8 0 0 0-.8-.8z" />
        </svg>
      );
    case "paypal":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M7.08 20.5H4.3a.62.62 0 0 1-.61-.72L6.26 3.55a.95.95 0 0 1 .94-.8h6.25c2.95 0 4.86 1.48 4.4 4.38-.46 2.95-2.5 4.62-5.48 4.62h-2.52l-.86 5.45-.52 2.66a.8.8 0 0 1-.79.64h-.6zm12.27-12.3c-.35 2.4-2.1 4.1-5.05 4.1h-2.25l-.95 5.95-.3 1.9a.55.55 0 0 1-.54.47H7.65a.45.45 0 0 1-.44-.53l1.62-10.2a.8.8 0 0 1 .79-.68h3.48c2.65 0 4.55-.85 5.25-3.2.65.58 1.15 1.32 1 2.19z" />
        </svg>
      );
    case "email":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m3.5 7 8.5 6 8.5-6" />
        </svg>
      );
    case "cashapp":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M13.3 6.2c1.1.2 2 .6 2.8 1.2l1.2-1.5a6.8 6.8 0 0 0-3.3-1.6V2.5h-2v1.7c-2.5.3-4.1 1.8-4.1 3.9 0 2.3 1.6 3.5 4.2 4.1 2 .5 2.6 1 2.6 2 0 1.1-1 1.8-2.5 1.8-1.5 0-2.7-.5-3.6-1.4l-1.3 1.6c1 .9 2.4 1.6 4.1 1.8v1.7h2V18c2.6-.3 4.3-1.9 4.3-4.1 0-2.4-1.5-3.6-4.3-4.3-1.9-.5-2.5-.9-2.5-1.8 0-.9.8-1.6 2.4-1.6z" />
        </svg>
      );
    case "venmo":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M19.4 3.2c.75 1.23 1.09 2.5 1.09 4.1 0 5.11-4.36 11.75-7.9 16.4H5.3L2.4 4.1l6.45-.61 1.54 12.4c1.43-2.34 3.2-6.02 3.2-8.52 0-1.53-.26-2.57-.68-3.42l6.49-.75z" />
        </svg>
      );
    case "playstation":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M8.98 3.6v16.1l3.32 1.15V8.3c0-.72.32-1.15.82-.98.62.2.82.8.82 1.56v4.8c2.68 1.32 4.78.02 4.78-3.48 0-3.42-1.28-4.96-5.08-6.28L8.98 3.6zM1.5 16.95c-1.26.72-.88 2.22 1.08 2.78 1.92.55 3.96.46 5.82-.2v-2.3l-2.58.88c-.82.28-1.58.24-1.8-.14-.22-.36.16-.75.98-1.04l3.4-1.16v-2.38L1.5 16.95zm21.1-.98c-1.7-.58-3.82-.66-5.7-.16l-3.18 1.12v2.4l5.2-1.82c.78-.28 1.5-.24 1.72.14.22.38-.16.75-.96 1.04l-5.96 2.08v2.32l8.7-3.12c2.02-.72 2.36-3.26.18-4z" />
        </svg>
      );
    case "xbox":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 1.8C6.37 1.8 1.8 6.37 1.8 12S6.37 22.2 12 22.2 22.2 17.63 22.2 12 17.63 1.8 12 1.8zm5.35 3.35c-1.78.66-3.68 2.05-5.35 3.74-1.67-1.69-3.57-3.08-5.35-3.74A8.62 8.62 0 0 1 12 3.38c1.99 0 3.84.66 5.35 1.77zM4.72 7.12c1.85 1.48 3.92 3.88 5.56 6.42-1.45 1.62-3.02 3.44-4.32 4.78A8.6 8.6 0 0 1 3.38 12c0-1.8.56-3.48 1.34-4.88zm14.56 0c.78 1.4 1.34 3.08 1.34 4.88a8.6 8.6 0 0 1-2.58 6.32c-1.3-1.34-2.87-3.16-4.32-4.78 1.64-2.54 3.71-4.94 5.56-6.42zM12 15.22c1.64 1.56 3.16 3.18 4.18 4.24A8.6 8.6 0 0 1 12 20.62a8.6 8.6 0 0 1-4.18-1.16c1.02-1.06 2.54-2.68 4.18-4.24z" />
        </svg>
      );
    case "applemusic":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M18.2 3.4 9.5 5.2c-.55.12-.95.61-.95 1.18v8.92a2.65 2.65 0 1 0 1.85 2.52V9.3l6.8-1.4v5.85a2.65 2.65 0 1 0 1.85 2.52V4.35a.95.95 0 0 0-.85-.95z" />
        </svg>
      );
    case "namemc":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M3 3h18v18H3V3zm3.2 3.2v11.6h3.2V9.4h4.2v8.4h3.2V6.2H6.2z" />
        </svg>
      );
    case "lastfm":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M10.58 17.21l-.85-2.32s-1.38 1.54-3.44 1.54c-1.83 0-3.13-1.59-3.13-4.12 0-3.25 1.64-4.41 3.26-4.41 2.33 0 3.06 1.51 3.69 3.43l.84 2.62c.84 2.56 2.43 4.6 7.01 4.6 3.28 0 5.5-1 5.5-3.64 0-2.13-1.22-3.24-3.48-3.77l-1.69-.37c-1.16-.26-1.5-.74-1.5-1.53 0-.9.71-1.43 1.88-1.43 1.27 0 1.95.48 2.06 1.61l2.64-.32c-.21-2.38-1.85-3.36-4.54-3.36-2.38 0-4.7.9-4.7 3.77 0 1.8.87 2.93 3.06 3.46l1.79.42c1.35.32 1.79.87 1.79 1.64 0 .98-.95 1.38-2.75 1.38-2.67 0-3.78-1.4-4.41-3.33l-.87-2.62c-1.11-3.43-2.88-4.7-6.4-4.7C2.46 5.66 0 8.12 0 12.42c0 4.12 2.11 6.34 5.91 6.34 3.06 0 4.67-1.55 4.67-1.55z" />
        </svg>
      );
    case "statsfm":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <rect x="4" y="10" width="3.8" height="10" rx="1.6" />
          <rect x="10.1" y="4" width="3.8" height="16" rx="1.6" />
          <rect x="16.2" y="13" width="3.8" height="7" rx="1.6" />
        </svg>
      );
    case "buymeacoffee":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M5.5 4.5h13a1 1 0 0 1 1 1V6H4.5v-.5a1 1 0 0 1 1-1zm1 2.5h11l-1.1 12.2a2 2 0 0 1-2 1.8H9.6a2 2 0 0 1-2-1.8L6.5 7zm2 4 .3 3.5h6.4l.3-3.5h-7z" />
        </svg>
      );
    case "kofi":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M4 6.5h12.2a3.3 3.3 0 0 1 0 6.6H15v2.4A3.5 3.5 0 0 1 11.5 19h-4A3.5 3.5 0 0 1 4 15.5v-9zm12.2 4.6a1.3 1.3 0 0 0 0-2.6H15v2.6h1.2zm-6.7 4.1s2.6-1.7 2.6-3.4a1.55 1.55 0 0 0-2.6-1.1 1.55 1.55 0 0 0-2.6 1.1c0 1.7 2.6 3.4 2.6 3.4z" />
        </svg>
      );
    case "gitlab":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 21.4 2.4 9.1 5.2 1.7l2.8 7.4h8l2.8-7.4 2.8 7.4L12 21.4z" />
        </svg>
      );
    case "reddit":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm5.8 11.4c0 .5-.3.9-.7 1.1.1.4.1.8.1 1.2 0 2.5-2.8 4.4-6.2 4.4s-6.2-1.9-6.2-4.4c0-.4 0-.8.1-1.2-.4-.2-.7-.6-.7-1.1a1.3 1.3 0 0 1 2.2-.9c1.1-.8 2.6-1.3 4.3-1.3l.9-4.1 3 .6a1 1 0 1 1-.2.8l-2.3-.5-.7 3.2c1.7.1 3.1.5 4.2 1.3a1.3 1.3 0 0 1 2.2.9z" />
        </svg>
      );
    case "vk":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12.8 17.5c-5.9 0-9.3-4.1-9.4-10.9h3c.1 5 2.3 7.1 4.1 7.6V6.6h2.8v4.3c1.7-.2 3.5-2.1 4.1-4.3h2.8c-.5 2.7-2.4 4.7-3.8 5.5 1.4.7 3.6 2.4 4.4 5.4h-3.1c-.7-2.1-2.3-3.7-4.4-3.9v3.9h-.5z" />
        </svg>
      );
    case "bluesky":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M5.7 4.4c2.5 1.9 5.2 5.7 6.3 7.8 1.1-2.1 3.8-5.9 6.3-7.8 1.8-1.4 4.7-2.4 4.7.9 0 .7-.4 5.5-.6 6.3-.8 2.8-3.6 3.5-6.1 3.1 4.4.7 5.5 3.2 3.1 5.7-4.6 4.7-6.6-1.2-7.1-2.7-.1-.3-.2-.4-.3-.4s-.2.1-.3.4c-.5 1.5-2.5 7.4-7.1 2.7-2.4-2.5-1.3-5 3.1-5.7-2.5.4-5.3-.3-6.1-3.1-.2-.8-.6-5.6-.6-6.3 0-3.3 2.9-2.3 4.7-.9z" />
        </svg>
      );
    case "linkedin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M6.5 8.5v11H3v-11h3.5zm.2-3.4a1.9 1.9 0 1 1-3.8 0 1.9 1.9 0 0 1 3.8 0zM21 13.2v6.3h-3.5v-5.7c0-1.4-.5-2.4-1.8-2.4-1 0-1.6.7-1.9 1.3-.1.2-.1.6-.1.9v5.9h-3.5s.05-9.6 0-11h3.5v1.6c.5-.7 1.3-1.8 3.2-1.8 2.3 0 4.1 1.5 4.1 4.9z" />
        </svg>
      );
    case "pinterest":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 2a10 10 0 0 0-3.65 19.31c-.05-.82-.1-2.08.02-2.97l.9-3.83s-.23-.46-.23-1.14c0-1.07.62-1.87 1.4-1.87.66 0 .98.5.98 1.09 0 .66-.42 1.66-.64 2.58-.18.77.39 1.4 1.15 1.4 1.38 0 2.44-1.46 2.44-3.56 0-1.86-1.34-3.16-3.25-3.16-2.21 0-3.51 1.66-3.51 3.38 0 .67.26 1.39.58 1.78a.23.23 0 0 1 .05.22l-.22.88c-.03.14-.11.17-.26.1-1-.46-1.62-1.91-1.62-3.08 0-2.5 1.82-4.8 5.25-4.8 2.75 0 4.9 1.96 4.9 4.59 0 2.74-1.73 4.94-4.12 4.94-.8 0-1.56-.42-1.82-.91l-.5 1.89c-.18.7-.67 1.57-1 2.1A10 10 0 1 0 12 2z" />
        </svg>
      );
    case "facebook":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5z" />
        </svg>
      );
    case "threads":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12.18 22.5C6.46 22.5 2.5 18.42 2.5 12S6.46 1.5 12.18 1.5c4.37 0 7.77 2.24 9.03 5.95l-2.02.67c-.95-2.79-3.55-4.46-7.01-4.46-4.49 0-7.5 3.17-7.5 8.34s3.01 8.34 7.5 8.34c2.88 0 5.14-1.26 6.13-3.4.55-1.18.67-2.59.35-3.79-.34-1.26-1.19-2.2-2.46-2.72-.23 2.75-1.45 4.92-3.93 5.06-1.93.11-3.58-1.08-3.7-2.85-.14-1.98 1.44-3.36 3.93-3.5 1.07-.06 2.02.07 2.83.34-.13-1.23-.82-1.98-2.27-2.04-1.21-.05-2.08.43-2.55 1.38l-1.8-.93c.82-1.64 2.36-2.55 4.42-2.46 2.92.12 4.46 1.88 4.47 5.01 1.72.76 2.85 2.09 3.3 3.84.46 1.78.26 3.74-.54 5.44-1.35 2.89-4.38 4.68-8.18 4.68zm.26-8.95c-1.36.08-2.06.71-2 1.54.05.78.79 1.3 1.78 1.24 1.38-.08 2.13-1.17 2.26-2.78-.65-.19-1.34-.24-2.04 0z" />
        </svg>
      );
    case "patreon":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path
            d="M21.4 8.65c-.01-3.05-2.38-5.54-5.17-6.44-3.47-1.12-8.04-.96-11.35.6C.86 4.71-.39 8.85-.45 12.97c-.04 3.38.3 12.28 5.1 12.34 3.57.04 4.1-4.56 5.75-6.78 1.18-1.58 2.7-2.03 4.57-2.49 3.82-.94 6.45-3.95 6.43-7.39z"
            transform="translate(1.5 0) scale(0.92)"
          />
        </svg>
      );
    case "bitcoin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M12 1.8C6.37 1.8 1.8 6.37 1.8 12S6.37 22.2 12 22.2 22.2 17.63 22.2 12 17.63 1.8 12 1.8zm3.4 8.9c.25-1.65-1-2.55-2.72-3.14l.56-2.22-1.35-.34-.54 2.16-1.08-.26.54-2.18-1.35-.34-.56 2.22-2.72-.68-.36 1.44s1 .23.98.25c.55.14.65.5.63.79l-1.52 6.08c-.07.18-.26.44-.68.34.01.02-.98-.24-.98-.24l-.67 1.54 2.57.64-.56 2.24 1.35.34.56-2.22 1.08.27-.56 2.2 1.35.34.56-2.24c2.3.44 4.04.26 4.77-1.82.59-1.68-.03-2.65-1.24-3.28.88-.2 1.55-.78 1.73-1.97zm-3.1 4.35c-.42 1.68-3.24.77-4.16.54l.74-2.97c.92.23 3.86.68 3.42 2.43zm.42-4.38c-.38 1.53-2.73.75-3.49.56l.67-2.7c.76.19 3.22.54 2.82 2.14z"
          />
        </svg>
      );
    case "litecoin":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M10.4 6.5h2.4l-1.2 4.6 2-.7-.4 1.5-2 .7-.8 3h5.2l-.5 2H7.6l1.3-4.9-1.5.5.4-1.5 1.5-.5 1.1-4.7z" />
        </svg>
      );
    case "xrp":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M4.5 4.8h2.8l4.7 4.7 4.7-4.7h2.8l-6.1 6.1a2 2 0 0 1-2.8 0L4.5 4.8zm0 14.4h2.8l4.7-4.7 4.7 4.7h2.8l-6.1-6.1a2 2 0 0 0-2.8 0l-6.1 6.1z" />
        </svg>
      );
    case "monero":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 11.8L7.5 9.3v6.2H4.2A8 8 0 0 0 12 20a8 8 0 0 0 7.8-4.5h-3.3V9.3L12 13.8z" />
        </svg>
      );
    case "ethereum":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M12 2.2 6.2 12.1 12 15.6l5.8-3.5L12 2.2zm0 14.6-5.8-3.5L12 21.8l5.8-8.5-5.8 3.5z" />
        </svg>
      );
    case "solana":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
          <path d="M6.4 6.2h12.2l-2 2.4H4.4l2-2.4zm0 9.2h12.2l-2 2.4H4.4l2-2.4zm10.2-4.6H4.4l2 2.4h12.2l-2-2.4z" />
        </svg>
      );
    default:
      return <Globe className={className} />;
  }
}

export const BADGE_ICONS = [
  "crown",
  "shield",
  "sparkles",
  "star",
  "flame",
  "zap",
  "code",
  "terminal",
  "music",
  "gem",
] as const;

export function BadgeVectorIcon({
  name,
  className = "w-3.5 h-3.5",
}: {
  name: string;
  className?: string;
}) {
  switch (name) {
    case "crown":
      return <Crown className={className} />;
    case "shield":
      return <ShieldCheck className={className} />;
    case "star":
      return <Star className={className} />;
    case "flame":
      return <Flame className={className} />;
    case "zap":
      return <Zap className={className} />;
    case "code":
      return <Code2 className={className} />;
    case "terminal":
      return <Terminal className={className} />;
    case "music":
      return <Music className={className} />;
    case "gem":
      return <Gem className={className} />;
    case "verified":
      return <BadgeCheck className={className} />;
    case "heart":
      return <Heart className={className} />;
    case "users":
      return <Users className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}
