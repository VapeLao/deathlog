import type { CustomBadge } from "./types";

export const OFFICIAL_BADGE_IDS = [
  "founder",
  "early",
  "staff",
  "developer",
  "donor",
  "booster",
  "verified",
  "recruiter",
  "christmas",
  "iphone",
  "android",
] as const;

export type OfficialBadgeId = (typeof OFFICIAL_BADGE_IDS)[number];

export const REFERRAL_TARGET_COUNT = 10;
export const EARLY_OG_MAX_UID = 100;
export const VERIFICATION_MIN_FOLLOWERS = 10_000;

export const VERIFICATION_PLATFORMS = [
  "TikTok",
  "Instagram",
  "YouTube",
  "X / Twitter",
  "Twitch",
  "Kick",
  "Other",
] as const;

export type VerificationPlatform = (typeof VERIFICATION_PLATFORMS)[number];

export interface OfficialBadgeMeta {
  id: OfficialBadgeId;
  label: string;
  description: string;
  howToGet: string;
  iconName: string;
  iconUrl: string;
  color: string;
  autoUnlock?: boolean;
  verifiable?: boolean;
}

export const OFFICIAL_BADGE_CATALOG: Record<OfficialBadgeId, OfficialBadgeMeta> = {
  founder: {
    id: "founder",
    label: "Founder",
    description: "Founder & creator of DEATHLOG.",
    howToGet: "DEATHLOG Founder",
    iconName: "crown",
    iconUrl: "/badges/founder.png",
    color: "#FFFFFF",
  },
  early: {
    id: "early",
    label: "Early",
    description: "First 100 OG members (UID #1–#100).",
    howToGet: "First 100 OG members",
    iconName: "flame",
    iconUrl: "/badges/early.png",
    color: "#FFFFFF",
    autoUnlock: true,
  },
  staff: {
    id: "staff",
    label: "Staff Team",
    description: "Official DEATHLOG staff & moderation team.",
    howToGet: "DEATHLOG Staff Team",
    iconName: "shield",
    iconUrl: "/badges/staff.webp",
    color: "#FFFFFF",
  },
  developer: {
    id: "developer",
    label: "Developer",
    description: "DEATHLOG core team & contributors.",
    howToGet: "DEATHLOG team",
    iconName: "code",
    iconUrl: "/badges/developer.webp",
    color: "#FFFFFF",
  },
  donor: {
    id: "donor",
    label: "Donador",
    description: "Project supporter · claim via Discord ticket.",
    howToGet: "Claim via Discord",
    iconName: "heart",
    iconUrl: "/badges/donor.webp",
    color: "#FFFFFF",
  },
  booster: {
    id: "booster",
    label: "Server Booster",
    description: "Boosts our official Discord server.",
    howToGet: "Boost Discord server",
    iconName: "zap",
    iconUrl: "/badges/booster.webp",
    color: "#FFFFFF",
  },
  verified: {
    id: "verified",
    label: "Verified",
    description: "10K+ followers · claim via Discord ticket.",
    howToGet: "10K+ followers",
    iconName: "verified",
    iconUrl: "/badges/verified.svg",
    color: "#FFFFFF",
    verifiable: true,
  },
  recruiter: {
    id: "recruiter",
    label: "10 Friends",
    description: "Invite 10 friends with your link.",
    howToGet: "Invite 10 friends",
    iconName: "users",
    iconUrl: "/badges/recruiter.webp",
    color: "#FFFFFF",
    autoUnlock: true,
  },
  christmas: {
    id: "christmas",
    label: "Christmas",
    description: "Available only December 23–31.",
    howToGet: "Dec 23–31 only",
    iconName: "gift",
    iconUrl: "/badges/christmas.png",
    color: "#FFFFFF",
  },
  iphone: {
    id: "iphone",
    label: "iPhone",
    description: "iPhone user · pick iPhone or Android (one only).",
    howToGet: "Choose in Badges",
    iconName: "smartphone",
    iconUrl: "/badges/iphone.png",
    color: "#FFFFFF",
  },
  android: {
    id: "android",
    label: "Android",
    description: "Android user · pick Android or iPhone (one only).",
    howToGet: "Choose in Badges",
    iconName: "smartphone",
    iconUrl: "/badges/android.png",
    color: "#FFFFFF",
  },
};

export function officialBadgesToProfileBadges(
  ids: OfficialBadgeId[],
  hiddenIds: OfficialBadgeId[] = []
): CustomBadge[] {
  const hiddenSet = new Set(hiddenIds);
  const unique = Array.from(new Set(ids)).filter(
    (id): id is OfficialBadgeId => id in OFFICIAL_BADGE_CATALOG && !hiddenSet.has(id)
  );
  return unique.map((id, idx) => {
    const meta = OFFICIAL_BADGE_CATALOG[id];
    return {
      id: `official-${id}`,
      name: meta.label,
      description: meta.description,
      iconName: meta.iconName,
      iconUrl: meta.iconUrl,
      color: meta.color,
      glow: true,
      visible: true,
      order: idx,
    };
  });
}
