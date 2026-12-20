import crypto from "crypto";
import { getDb } from "./db";
import { hashPassword } from "./auth";
import { clearAllMemberLockouts } from "./member-auth";
import { isEnvFounder } from "./control-store";
import { normalizeGateSlug } from "./gate-crypto";
import { getPublishedProfile } from "./profile-store";
import { purgeAllMemberMedia } from "./storage";
import {
  EARLY_OG_MAX_UID,
  OFFICIAL_BADGE_IDS,
  OfficialBadgeId,
  officialBadgesToProfileBadges,
  REFERRAL_TARGET_COUNT,
  VERIFICATION_MIN_FOLLOWERS,
  VERIFICATION_PLATFORMS,
} from "./badges";
import {
  AnalyticsSummary,
  DEFAULT_PROFILE_CONFIG,
  MediaAsset,
  ProfileConfig,
  profileConfigSchema,
  ProfileVersion,
} from "./types";

export { OFFICIAL_BADGE_IDS };
export type { OfficialBadgeId };

const RESERVED_PROFILE_SLUGS = new Set([
  "admin",
  "studio",
  "account",
  "overview",
  "settings",
  "analytics",
  "badges",
  "links",
  "profile",
  "colors",
  "background",
  "music",
  "custom",
  "customize",
  "api",
  "media",
  "gate-entry",
  "not-found",
  "_next",
  "robots.txt",
  "favicon.svg",
  "favicon.png",
  "logo.png",
  "favicon.ico",
  "icon.png",
  "apple-icon.png",
  "login",
  "register",
  "signup",
  "signin",
  "owner",
  "system",
  "root",
  "terms",
  "privacy",
  "dmca",
  "help",
  "maintenance",
  "templates",
  "crews",
  "c",
  "pricing",
  "shop",
  "features",
  "upgrades",
  "perks",
  "explore",
  "support",
  "faq",
  "leaderboard",
  "deathlog",
]);

export interface MemberAccountSummary {
  id: string;
  uid: number;
  username: string;
  profileSlug: string;
  email: string;
  displayName: string;
  isActive: boolean;
  plan: "free" | "premium";
  officialBadges: OfficialBadgeId[];
  referralCount: number;
  maxStorageMb: number;
  usedStorageBytes: number;
  totalViews: number;
  publishedVersion: number;
  createdAt: string;
  updatedAt: string;
}

export interface MemberReferralSummary {
  invitedCount: number;
  goal: number;
  unlocked: boolean;
  recentInvites: { slug: string; createdAt: string }[];
}

export interface VerificationRequestItem {
  id: string;
  platform: string;
  profileUrl: string;
  followersCount: number;
  note: string;
  status: "pending" | "approved" | "rejected";
  reviewerNote: string;
  createdAt: string;
  reviewedAt: string | null;
}

export interface MemberSessionSummary {
  id: string;
  userAgent: string;
  createdAt: string;
  expiresAt: string;
}

export interface DiscordLinkCodeInfo {
  code: string;
  expiresAt: string;
}

export interface AdminVerificationRequestItem extends VerificationRequestItem {
  memberId: string;
  memberUid: number;
  memberUsername: string;
  memberSlug: string;
}

export interface PlatformSettings {
  registrationOpen: boolean;
}

export interface PublicPlatformStats {
  totalUsers: number;
  totalViews: number;
  registrationOpen: boolean;
  ownerUsername: string;
}

function parseOfficialBadges(raw: unknown): OfficialBadgeId[] {
  let arr: unknown[] = [];
  if (Array.isArray(raw)) arr = raw;
  else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      arr = [];
    }
  }
  const allowed = new Set<string>(OFFICIAL_BADGE_IDS);
  return arr.filter((x): x is OfficialBadgeId => typeof x === "string" && allowed.has(x));
}

async function ensureMemberUidsBackfilled(): Promise<void> {
  const db = await getDb();
  const missing = await db.query<{ id: string }>(
    "SELECT id FROM member_accounts WHERE uid IS NULL ORDER BY created_at ASC"
  );
  if (missing.rows.length === 0) return;

  const maxRes = await db.query<{ max_uid: string | null }>(
    "SELECT MAX(uid)::text AS max_uid FROM member_accounts"
  );
  let nextUid = Math.max(2, (Number(maxRes.rows[0]?.max_uid ?? 1) || 1) + 1);
  for (const row of missing.rows) {
    await db.query("UPDATE member_accounts SET uid = $1 WHERE id = $2 AND uid IS NULL", [
      nextUid,
      row.id,
    ]);
    nextUid++;
  }
}

export async function getPlatformSettings(): Promise<PlatformSettings> {
  const db = await getDb();
  const res = await db.query<{ registration_open: boolean }>(
    "SELECT registration_open FROM platform_settings WHERE id = 1"
  );
  return { registrationOpen: res.rows[0]?.registration_open ?? true };
}

export async function setPlatformSettings(opts: {
  registrationOpen?: boolean;
}): Promise<PlatformSettings> {
  const db = await getDb();
  if (typeof opts.registrationOpen === "boolean") {
    await db.query(
      `INSERT INTO platform_settings (id, registration_open, updated_at)
       VALUES (1, $1, NOW())
       ON CONFLICT (id) DO UPDATE
       SET registration_open = EXCLUDED.registration_open, updated_at = NOW()`,
      [opts.registrationOpen]
    );
  }
  return getPlatformSettings();
}

export async function getPublicPlatformStats(): Promise<PublicPlatformStats> {
  const db = await getDb();
  const [memberCountRes, memberViewsRes, ownerViewsRes, settings, ownerProf] = await Promise.all([
    db.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM member_accounts WHERE is_active = TRUE"),
    db.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM member_analytics_visits"),
    db.query<{ c: string }>("SELECT COUNT(*)::text AS c FROM analytics_visits"),
    getPlatformSettings(),
    getPublishedProfile(),
  ]);
  const totalUsers = 1 + Number(memberCountRes.rows[0]?.c ?? 0);
  const totalViews =
    Number(ownerViewsRes.rows[0]?.c ?? 0) + Number(memberViewsRes.rows[0]?.c ?? 0);
  return {
    totalUsers,
    totalViews,
    registrationOpen: settings.registrationOpen,
    ownerUsername: ownerProf.config.profile.username || "deathlog",
  };
}

export interface ShowcaseProfileItem {
  slug: string;
  displayName: string;
  layout: string;
  surfaceFx: "none" | "stars" | "shooting" | "rain" | "lightning" | "glitch" | "retro";
  views: number;
  uid?: number;
  discordVerified?: boolean;
  allowManualStatusDot?: boolean;
  config: ProfileConfig;
  isReal: boolean;
}

function sanitizeShowcaseConfig(cfg: ProfileConfig): ProfileConfig {
  return {
    ...cfg,
    designBaseline: undefined,
    designPresentations: undefined,
    intro: {
      ...cfg.intro,
      enabled: false,
    },
    background: {
      ...cfg.background,
      type: cfg.background.type === "video" ? "color" : cfg.background.type,
      mediaUrl: cfg.background.type === "video" ? "" : cfg.background.mediaUrl,
      videoAudio: false,
    },
    appearance: {
      ...cfg.appearance,
      mouseEffect: "none",
      mouseClickRipple: false,
      customCursorEnabled: false,
      animatedTabTitle: false,
      audioReactive: false,
      hoverTilt: false,
      entryAnimation: "fade",
      cardMotion: "none",
    },
  };
}

export async function getShowcaseProfiles(limit = 12): Promise<ShowcaseProfileItem[]> {
  try {
    const db = await getDb();
    const [ownerProf, membersRes] = await Promise.all([
      getPublishedProfile(),
      db.query<{
        uid: number | null;
        profile_slug: string;
        plan: string | null;
        official_badges: unknown;
        hidden_badges: unknown;
        published_config: unknown;
        discord_verified: boolean | null;
        views_offset: number | null;
        real_views: string;
      }>(
        `SELECT
           m.uid,
           m.profile_slug,
           m.plan,
           m.official_badges,
           m.hidden_badges,
           m.published_config,
           m.discord_verified,
           COALESCE(m.views_offset, 0) AS views_offset,
           COALESCE((SELECT COUNT(*) FROM member_analytics_visits v WHERE v.member_id = m.id), 0)::text AS real_views
         FROM member_accounts m
         WHERE m.is_active = TRUE
           AND COALESCE(m.is_banned, FALSE) = FALSE
         ORDER BY
           COALESCE((SELECT COUNT(*) FROM member_analytics_visits v WHERE v.member_id = m.id), 0) DESC,
           m.updated_at DESC
         LIMIT $1`,
        [Math.max(1, Math.min(24, limit))]
      ),
    ]);

    const items: ShowcaseProfileItem[] = [];
    const seenSlugs = new Set<string>();

    // Include founder/owner profile with its exact real config (all badges, layout, lyrics, socials)
    const ownerSlug = (ownerProf.config.profile.username || "").trim().toLowerCase();
    if (
      ownerSlug &&
      (ownerProf.config.profile.avatarUrl ||
        ownerProf.config.profile.bio ||
        ownerProf.config.socials.length > 0)
    ) {
      const sanitizedOwner = sanitizeShowcaseConfig(ownerProf.config);
      items.push({
        slug: ownerSlug,
        displayName: (sanitizedOwner.profile.displayName || ownerSlug).slice(0, 32),
        layout: sanitizedOwner.appearance.layout || "classic-glass",
        surfaceFx: sanitizedOwner.appearance.cardSurface?.surfaceFx ?? "none",
        views: Math.max(0, ownerProf.totalViews),
        uid: 1,
        discordVerified: true,
        allowManualStatusDot: true,
        config: sanitizedOwner,
        isReal: true,
      });
      seenSlugs.add(ownerSlug);
    }

    for (const r of membersRes.rows) {
      const slug = (r.profile_slug || "").trim().toLowerCase();
      if (!slug || seenSlugs.has(slug)) continue;
      const official = parseOfficialBadges(r.official_badges);
      const hidden = parseOfficialBadges(r.hidden_badges);
      const merged = mergeMemberConfig(r.published_config, slug);
      const rawCfg: ProfileConfig = {
        ...merged,
        badges: officialBadgesToProfileBadges(official, hidden),
      };
      const cfg = r.plan === "premium" ? rawCfg : applyFreePlanRestrictions(rawCfg);

      // Only showcase members who have customized at least one visible attribute
      const hasCustomization = Boolean(
        cfg.profile.avatarUrl ||
          cfg.profile.bio ||
          cfg.socials.length > 0 ||
          cfg.music.playlists.some((pl) => pl.tracks.length > 0) ||
          (cfg.music.embedTracks && cfg.music.embedTracks.length > 0)
      );
      if (!hasCustomization) continue;

      const sanitized = sanitizeShowcaseConfig(cfg);
      const views = Math.max(
        0,
        (cfg.profile.baseViews ?? 0) + Number(r.real_views ?? 0) + Number(r.views_offset ?? 0)
      );
      items.push({
        slug,
        displayName: (sanitized.profile.displayName || slug).slice(0, 32),
        layout: sanitized.appearance.layout || "classic-glass",
        surfaceFx: sanitized.appearance.cardSurface?.surfaceFx ?? "none",
        views,
        uid: r.uid ?? 2,
        discordVerified: Boolean(r.discord_verified),
        allowManualStatusDot: false,
        config: sanitized,
        isReal: true,
      });
      seenSlugs.add(slug);
      if (items.length >= limit) break;
    }

    return items;
  } catch {
    return [];
  }
}

export async function checkSlugAvailability(rawSlug: string): Promise<{
  available: boolean;
  slug: string;
  error?: string;
}> {
  const check = await validateNewMemberSlug(rawSlug);
  if (!check.ok) {
    return { available: false, slug: check.slug, error: check.error };
  }
  const db = await getDb();
  const dup = await db.query<{ id: string }>(
    "SELECT id FROM member_accounts WHERE LOWER(username) = $1 OR LOWER(profile_slug) = $1 LIMIT 1",
    [check.slug]
  );
  if (dup.rows.length > 0) {
    return { available: false, slug: check.slug, error: "Username is already taken." };
  }
  return { available: true, slug: check.slug };
}

function mergeMemberConfig(raw: unknown, lockedSlug: string): ProfileConfig {
  const base: ProfileConfig = {
    ...DEFAULT_PROFILE_CONFIG,
    profile: {
      ...DEFAULT_PROFILE_CONFIG.profile,
      username: lockedSlug,
      displayName: lockedSlug,
      baseViews: 0,
      uidLabel: "",
      viewCountMode: "per-ip",
    },
    seo: {
      ...DEFAULT_PROFILE_CONFIG.seo,
      title: `${lockedSlug} — DEATHLOG`,
      description: `Personal profile for @${lockedSlug} on deathlog.lol`,
    },
  };

  const rawObj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  const rawProfile =
    rawObj && rawObj.profile && typeof rawObj.profile === "object"
      ? (rawObj.profile as Record<string, unknown>)
      : null;
  // Preserve an explicitly stored starting count (owner tracking); never invent the
  // schema default of 236 for legacy rows that never stored one.
  const explicitBaseViews =
    typeof rawProfile?.baseViews === "number" && Number.isFinite(rawProfile.baseViews)
      ? rawProfile.baseViews
      : 0;

  const parsed = profileConfigSchema.safeParse(raw);
  if (parsed.success) {
    return {
      ...parsed.data,
      profile: {
        ...parsed.data.profile,
        username: lockedSlug,
        baseViews: explicitBaseViews,
      },
    };
  }

  const obj = rawObj ?? {};
  const merged = {
    ...base,
    ...obj,
    profile: {
      ...base.profile,
      ...((obj.profile as object) || {}),
      username: lockedSlug,
    },
    intro: { ...base.intro, ...((obj.intro as object) || {}) },
    background: { ...base.background, ...((obj.background as object) || {}) },
    appearance: { ...base.appearance, ...((obj.appearance as object) || {}) },
    music: { ...base.music, ...((obj.music as object) || {}) },
    seo: { ...base.seo, ...((obj.seo as object) || {}) },
    discord: { ...base.discord, ...((obj.discord as object) || {}) },
  };
  const second = profileConfigSchema.safeParse(merged);
  return second.success
    ? {
        ...second.data,
        profile: {
          ...second.data.profile,
          username: lockedSlug,
          baseViews: explicitBaseViews,
        },
      }
    : base;
}

export async function validateNewMemberSlug(rawSlug: string): Promise<{
  ok: boolean;
  slug: string;
  error?: string;
}> {
  const slug = rawSlug.trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,32}$/.test(slug)) {
    return {
      ok: false,
      slug,
      error: "Username must be 2–32 characters using lowercase letters, numbers, ., _, -",
    };
  }
  if (RESERVED_PROFILE_SLUGS.has(slug)) {
    return { ok: false, slug, error: `The slug "${slug}" is reserved.` };
  }
  const gateSlug = normalizeGateSlug(process.env.ADMIN_GATE_SLUG);
  if (gateSlug && slug === gateSlug.toLowerCase()) {
    return { ok: false, slug, error: "This slug is reserved." };
  }
  const ownerProfile = await getPublishedProfile();
  if (ownerProfile.config.profile.username.toLowerCase() === slug) {
    return { ok: false, slug, error: "This URL slug belongs to the owner profile." };
  }
  return { ok: true, slug };
}

// --- OWNER-ONLY MANAGEMENT FUNCTIONS ---

export async function listMemberAccounts(): Promise<MemberAccountSummary[]> {
  await ensureMemberUidsBackfilled();
  const db = await getDb();
  const res = await db.query<{
    id: string;
    uid: number | null;
    username: string;
    profile_slug: string;
    email: string;
    is_active: boolean;
    plan: string;
    official_badges: unknown;
    max_storage_mb: number;
    published_config: unknown;
    published_version: number;
    created_at: string;
    updated_at: string;
    used_bytes: string;
    real_views: string;
    referral_count: string;
  }>(`
    SELECT
      m.id,
      m.uid,
      m.username,
      m.profile_slug,
      m.email,
      m.is_active,
      m.plan,
      m.official_badges,
      m.max_storage_mb,
      m.published_config,
      m.published_version,
      m.created_at,
      m.updated_at,
      COALESCE((SELECT SUM(a.size_bytes) FROM member_media_assets a WHERE a.member_id = m.id), 0)::text AS used_bytes,
      COALESCE((SELECT COUNT(*) FROM member_analytics_visits v WHERE v.member_id = m.id), 0)::text AS real_views,
      COALESCE((SELECT COUNT(*) FROM member_referrals r WHERE r.referrer_member_id = m.id), 0)::text AS referral_count
    FROM member_accounts m
    ORDER BY COALESCE(m.uid, 999999) ASC, m.created_at DESC
  `);

  return res.rows.map((r) => {
    const cfg = mergeMemberConfig(r.published_config, r.profile_slug);
    return {
      id: r.id,
      uid: r.uid ?? 2,
      username: r.username,
      profileSlug: r.profile_slug,
      email: r.email || "",
      displayName: cfg.profile.displayName || r.profile_slug,
      isActive: r.is_active,
      plan: r.plan === "premium" ? "premium" : "free",
      officialBadges: parseOfficialBadges(r.official_badges),
      referralCount: Number(r.referral_count ?? 0),
      maxStorageMb: r.max_storage_mb,
      usedStorageBytes: Number(r.used_bytes ?? 0),
      totalViews: (cfg.profile.baseViews ?? 0) + Number(r.real_views ?? 0),
      publishedVersion: r.published_version,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  });
}

export async function createMemberAccount(opts: {
  username: string;
  profileSlug: string;
  password: string;
  email?: string;
  displayName?: string;
  maxStorageMb?: number;
}): Promise<MemberAccountSummary> {
  await ensureMemberUidsBackfilled();
  const cleanUser = opts.username.trim().toLowerCase();
  if (!/^[a-z0-9._-]{2,32}$/.test(cleanUser)) {
    throw new Error("Username must be 2–32 lowercase letters, numbers, ., _, -");
  }
  const slugCheck = await validateNewMemberSlug(opts.profileSlug);
  if (!slugCheck.ok) {
    throw new Error(slugCheck.error || "Invalid profile slug.");
  }

  const db = await getDb();
  const dup = await db.query<{ id: string }>(
    `SELECT id FROM member_accounts WHERE LOWER(username) = $1 OR LOWER(profile_slug) = $2 LIMIT 1`,
    [cleanUser, slugCheck.slug]
  );
  if (dup.rows.length > 0) {
    throw new Error("That username or profile URL is already taken.");
  }

  const maxUidRes = await db.query<{ max_uid: string | null }>(
    "SELECT MAX(uid)::text AS max_uid FROM member_accounts"
  );
  const nextUid = Math.max(2, (Number(maxUidRes.rows[0]?.max_uid ?? 1) || 1) + 1);
  const initialBadges: OfficialBadgeId[] = nextUid <= EARLY_OG_MAX_UID ? ["early"] : [];

  const id = "usr-" + crypto.randomBytes(8).toString("hex");
  const { hash, salt } = await hashPassword(opts.password);
  const maxStorageMb = Math.min(250, Math.max(10, Math.round(opts.maxStorageMb ?? 10)));
  const cleanEmail = (opts.email ?? "").trim().toLowerCase().slice(0, 120);

  const initialConfig: ProfileConfig = {
    ...DEFAULT_PROFILE_CONFIG,
    profile: {
      ...DEFAULT_PROFILE_CONFIG.profile,
      username: slugCheck.slug,
      displayName: (opts.displayName?.trim() || slugCheck.slug).slice(0, 60),
      bio: "",
      statusText: "",
      statusDot: "none",
      pronouns: "",
      location: "",
      showClock: false,
      tags: [],
      ctaLabel: "",
      ctaUrl: "",
      footerText: "",
      showViewCounter: false,
      baseViews: 0,
      uidLabel: "",
    },
    intro: {
      ...DEFAULT_PROFILE_CONFIG.intro,
      enabled: false,
    },
    background: {
      ...DEFAULT_PROFILE_CONFIG.background,
      type: "color",
      color: "#000000",
      gradientEnd: "#000000",
      effect: "none",
    },
    appearance: {
      ...DEFAULT_PROFILE_CONFIG.appearance,
      layout: "centered",
      avatarRing: "none",
      accentColor: "#FFFFFF",
      secondaryAccent: "#A1A1AA",
      cardColor: "#0A0A0C",
      textColor: "#FFFFFF",
      iconColor: "#E4E4E7",
      fontFamily: "outfit",
      usernameEffect: "none",
      cardGlow: false,
      hoverTilt: false,
      profileShader: "none",
      showCopyHandle: false,
      showShareButton: false,
    },
    music: {
      ...DEFAULT_PROFILE_CONFIG.music,
      showPlayer: false,
      playerStyle: "invisible",
    },
    seo: {
      ...DEFAULT_PROFILE_CONFIG.seo,
      title: "",
      description: "",
      faviconUrl: "",
    },
    socials: [],
    badges: [],
  };

  const json = JSON.stringify(initialConfig);
  await db.query(
    `INSERT INTO member_accounts (
      id, uid, username, profile_slug, email, password_hash, password_salt,
      is_active, plan, official_badges, max_storage_mb, draft_config, published_config,
      draft_version, published_version, has_unpublished_changes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, TRUE, 'free', $8::jsonb, $9, $10::jsonb, $10::jsonb, 1, 1, FALSE)`,
    [
      id,
      nextUid,
      cleanUser,
      slugCheck.slug,
      cleanEmail,
      hash,
      salt,
      JSON.stringify(initialBadges),
      maxStorageMb,
      json,
    ]
  );

  await db.query(
    `INSERT INTO member_versions (id, member_id, version_number, note, config)
     VALUES ($1, $2, 1, 'Initial profile', $3::jsonb)`,
    ["mver-" + crypto.randomBytes(6).toString("hex"), id, json]
  );

  const list = await listMemberAccounts();
  return list.find((m) => m.id === id)!;
}

export async function findExistingOAuthMember(opts: {
  provider: "google" | "discord";
  subject: string;
  email?: string;
  discordUserId?: string;
}): Promise<{ id: string; username: string; profileSlug: string } | null> {
  const db = await getDb();
  const cleanEmail = (opts.email ?? "").trim().toLowerCase().slice(0, 120);

  const byOauth = await db.query<{
    id: string;
    username: string;
    profile_slug: string;
    is_active: boolean;
  }>(
    `SELECT id, username, profile_slug, is_active
     FROM member_accounts
     WHERE oauth_provider = $1 AND oauth_subject = $2
     LIMIT 1`,
    [opts.provider, opts.subject]
  );
  if (byOauth.rows[0]) {
    if (!byOauth.rows[0].is_active) throw new Error("Account is paused.");
    return {
      id: byOauth.rows[0].id,
      username: byOauth.rows[0].username,
      profileSlug: byOauth.rows[0].profile_slug,
    };
  }

  const cleanDiscordId = (opts.discordUserId || (opts.provider === "discord" ? opts.subject : "")).trim();
  if (cleanDiscordId && /^\d{17,20}$/.test(cleanDiscordId)) {
    const byDiscordId = await db.query<{
      id: string;
      username: string;
      profile_slug: string;
      is_active: boolean;
      oauth_provider: string | null;
    }>(
      `SELECT id, username, profile_slug, is_active, oauth_provider
       FROM member_accounts
       WHERE discord_verified_id = $1
       LIMIT 1`,
      [cleanDiscordId]
    );
    if (byDiscordId.rows[0]) {
      if (!byDiscordId.rows[0].is_active) throw new Error("Account is paused.");
      if (!byDiscordId.rows[0].oauth_provider) {
        await db.query(
          `UPDATE member_accounts
           SET oauth_provider = $1, oauth_subject = $2, updated_at = NOW()
           WHERE id = $3`,
          [opts.provider, opts.subject, byDiscordId.rows[0].id]
        );
      }
      return {
        id: byDiscordId.rows[0].id,
        username: byDiscordId.rows[0].username,
        profileSlug: byDiscordId.rows[0].profile_slug,
      };
    }
  }

  if (cleanEmail) {
    const byEmail = await db.query<{
      id: string;
      username: string;
      profile_slug: string;
      is_active: boolean;
      is_banned: boolean;
      oauth_provider: string;
    }>(
      `SELECT id, username, profile_slug, is_active, is_banned, oauth_provider
       FROM member_accounts
       WHERE email <> '' AND LOWER(email) = $1
       LIMIT 1`,
      [cleanEmail]
    );
    if (byEmail.rows[0]) {
      if (byEmail.rows[0].is_banned) throw new Error("Account is banned.");
      if (!byEmail.rows[0].is_active) throw new Error("Account is paused.");
      // Only attach OAuth provider if none was linked yet (prevent cross-provider takeover)
      if (!byEmail.rows[0].oauth_provider) {
        await db.query(
          `UPDATE member_accounts
           SET oauth_provider = $1, oauth_subject = $2, updated_at = NOW()
           WHERE id = $3`,
          [opts.provider, opts.subject, byEmail.rows[0].id]
        );
      }
      return {
        id: byEmail.rows[0].id,
        username: byEmail.rows[0].username,
        profileSlug: byEmail.rows[0].profile_slug,
      };
    }
  }

  return null;
}

export async function findOrCreateOAuthMember(opts: {
  provider: "google" | "discord";
  subject: string;
  email?: string;
  suggestedName: string;
  displayName?: string;
  avatarUrl?: string;
  discordUserId?: string;
  strictUsername?: boolean;
}): Promise<{ id: string; username: string; profileSlug: string }> {
  const db = await getDb();
  const cleanEmail = (opts.email ?? "").trim().toLowerCase().slice(0, 120);

  // 1. Existing member linked to this exact OAuth subject
  const byOauth = await db.query<{
    id: string;
    username: string;
    profile_slug: string;
    is_active: boolean;
  }>(
    `SELECT id, username, profile_slug, is_active
     FROM member_accounts
     WHERE oauth_provider = $1 AND oauth_subject = $2
     LIMIT 1`,
    [opts.provider, opts.subject]
  );
  if (byOauth.rows[0]) {
    if (!byOauth.rows[0].is_active) throw new Error("Account is paused.");
    return {
      id: byOauth.rows[0].id,
      username: byOauth.rows[0].username,
      profileSlug: byOauth.rows[0].profile_slug,
    };
  }

  // 1b. Strictly 1 account per Discord ID: if this Discord ID is already linked to any account,
  // reuse that existing account instead of creating a duplicate.
  const cleanDiscordId = (opts.discordUserId || (opts.provider === "discord" ? opts.subject : "")).trim();
  if (cleanDiscordId && /^\d{17,20}$/.test(cleanDiscordId)) {
    const byDiscordId = await db.query<{
      id: string;
      username: string;
      profile_slug: string;
      is_active: boolean;
      oauth_provider: string | null;
    }>(
      `SELECT id, username, profile_slug, is_active, oauth_provider
       FROM member_accounts
       WHERE discord_verified_id = $1
          OR (oauth_provider = 'discord' AND oauth_subject = $1)
       LIMIT 1`,
      [cleanDiscordId]
    );
    if (byDiscordId.rows[0]) {
      if (!byDiscordId.rows[0].is_active) throw new Error("Account is paused.");
      if (!byDiscordId.rows[0].oauth_provider && opts.provider === "discord") {
        await db.query(
          `UPDATE member_accounts
           SET oauth_provider = 'discord', oauth_subject = $1, updated_at = NOW()
           WHERE id = $2`,
          [cleanDiscordId, byDiscordId.rows[0].id]
        );
      }
      return {
        id: byDiscordId.rows[0].id,
        username: byDiscordId.rows[0].username,
        profileSlug: byDiscordId.rows[0].profile_slug,
      };
    }
  }

  // 2. Existing member with matching verified email — link OAuth seamlessly
  if (cleanEmail) {
    const byEmail = await db.query<{
      id: string;
      username: string;
      profile_slug: string;
      is_active: boolean;
      is_banned: boolean;
      oauth_provider: string;
    }>(
      `SELECT id, username, profile_slug, is_active, is_banned, oauth_provider
       FROM member_accounts
       WHERE email <> '' AND LOWER(email) = $1
       LIMIT 1`,
      [cleanEmail]
    );
    if (byEmail.rows[0]) {
      if (byEmail.rows[0].is_banned) throw new Error("Account is banned.");
      if (!byEmail.rows[0].is_active) throw new Error("Account is paused.");
      // Only attach OAuth provider if none was linked yet (prevent cross-provider takeover)
      if (!byEmail.rows[0].oauth_provider) {
        await db.query(
          `UPDATE member_accounts
           SET oauth_provider = $1, oauth_subject = $2, updated_at = NOW()
           WHERE id = $3`,
          [opts.provider, opts.subject, byEmail.rows[0].id]
        );
      }
      return {
        id: byEmail.rows[0].id,
        username: byEmail.rows[0].username,
        profileSlug: byEmail.rows[0].profile_slug,
      };
    }
  }

  // 3. New account via OAuth — enforce public registration master switch
  const settings = await getPlatformSettings();
  if (!settings.registrationOpen) {
    throw new Error("Public registration is paused.");
  }

  // Pick a clean available handle from suggestedName (or strictly enforce exact user-chosen handle)
  let chosenSlug = "";
  if (opts.strictUsername) {
    const exact = opts.suggestedName.trim().toLowerCase();
    if (!/^[a-z0-9._-]{2,32}$/.test(exact)) {
      throw new Error("Username must be 2–32 characters (letters, numbers, ., _, -).");
    }
    const check = await checkSlugAvailability(exact);
    if (!check.available) {
      throw new Error(check.error || "That username is already taken.");
    }
    chosenSlug = check.slug;
  } else {
    const base = opts.suggestedName
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "")
      .slice(0, 22);
    const seed = base.length >= 2 ? base : `dl${crypto.randomBytes(3).toString("hex")}`;

    for (let attempt = 0; attempt < 8; attempt++) {
      const candidate =
        attempt === 0 ? seed : `${seed.slice(0, 20)}${crypto.randomInt(10, 9999)}`;
      const check = await checkSlugAvailability(candidate);
      if (check.available) {
        chosenSlug = check.slug;
        break;
      }
    }
    if (!chosenSlug) {
      chosenSlug = `u${crypto.randomBytes(4).toString("hex")}`;
    }
  }

  const maxUidRes = await db.query<{ max_uid: string | null }>(
    "SELECT MAX(uid)::text AS max_uid FROM member_accounts"
  );
  const nextUid = Math.max(2, (Number(maxUidRes.rows[0]?.max_uid ?? 1) || 1) + 1);
  const id = "usr-" + crypto.randomBytes(8).toString("hex");
  const randomPw = crypto.randomBytes(24).toString("base64url");
  const { hash, salt } = await hashPassword(randomPw);

  const initialConfig: ProfileConfig = {
    ...DEFAULT_PROFILE_CONFIG,
    profile: {
      ...DEFAULT_PROFILE_CONFIG.profile,
      username: chosenSlug,
      displayName: (opts.displayName?.trim() || chosenSlug).slice(0, 60),
      bio: "",
      statusText: "",
      statusDot: "none",
      pronouns: "",
      location: "",
      showClock: false,
      tags: [],
      ctaLabel: "",
      ctaUrl: "",
      footerText: "",
      showViewCounter: false,
      avatarUrl: opts.avatarUrl && /^https?:\/\//i.test(opts.avatarUrl) ? opts.avatarUrl : "",
      baseViews: 0,
      uidLabel: "",
    },
    intro: {
      ...DEFAULT_PROFILE_CONFIG.intro,
      enabled: false,
    },
    background: {
      ...DEFAULT_PROFILE_CONFIG.background,
      type: "color",
      color: "#000000",
      gradientEnd: "#000000",
      effect: "none",
    },
    appearance: {
      ...DEFAULT_PROFILE_CONFIG.appearance,
      layout: "centered",
      avatarRing: "none",
      accentColor: "#FFFFFF",
      secondaryAccent: "#A1A1AA",
      cardColor: "#0A0A0C",
      textColor: "#FFFFFF",
      iconColor: "#E4E4E7",
      fontFamily: "outfit",
      usernameEffect: "none",
      cardGlow: false,
      hoverTilt: false,
      profileShader: "none",
      showCopyHandle: false,
      showShareButton: false,
    },
    music: {
      ...DEFAULT_PROFILE_CONFIG.music,
      showPlayer: false,
      playerStyle: "invisible",
    },
    discord: {
      ...DEFAULT_PROFILE_CONFIG.discord,
      enabled: Boolean(opts.discordUserId),
      userId: opts.discordUserId || "",
    },
    seo: {
      ...DEFAULT_PROFILE_CONFIG.seo,
      title: "",
      description: "",
      faviconUrl: "",
    },
    socials: [],
    badges: [],
  };

  const initialOauthBadges: OfficialBadgeId[] = nextUid <= EARLY_OG_MAX_UID ? ["early"] : [];
  const json = JSON.stringify(initialConfig);
  await db.query(
    `INSERT INTO member_accounts (
      id, uid, username, profile_slug, email, password_hash, password_salt,
      oauth_provider, oauth_subject,
      is_active, plan, official_badges, max_storage_mb, draft_config, published_config,
      draft_version, published_version, has_unpublished_changes
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, TRUE, 'free', $11::jsonb, 10, $10::jsonb, $10::jsonb, 1, 1, FALSE)`,
    [
      id,
      nextUid,
      chosenSlug,
      chosenSlug,
      cleanEmail,
      hash,
      salt,
      opts.provider,
      opts.subject,
      json,
      JSON.stringify(initialOauthBadges),
    ]
  );

  await db.query(
    `INSERT INTO member_versions (id, member_id, version_number, note, config)
     VALUES ($1, $2, 1, 'Initial OAuth profile', $3::jsonb)`,
    ["mver-" + crypto.randomBytes(6).toString("hex"), id, json]
  );

  return { id, username: chosenSlug, profileSlug: chosenSlug };
}

export async function updateMemberAccountAdmin(opts: {
  memberId: string;
  isActive?: boolean;
  maxStorageMb?: number;
  newPassword?: string;
  newProfileSlug?: string;
  revokeSessions?: boolean;
  plan?: "free" | "premium";
  officialBadges?: OfficialBadgeId[];
}): Promise<{ ok: boolean; error?: string }> {
  const db = await getDb();
  const exists = await db.query<{
    id: string;
    profile_slug: string;
    draft_config: unknown;
    published_config: unknown;
  }>(
    "SELECT id, profile_slug, draft_config, published_config FROM member_accounts WHERE id = $1",
    [opts.memberId]
  );
  const row = exists.rows[0];
  if (!row) return { ok: false, error: "Friend account not found." };

  if (opts.newProfileSlug && opts.newProfileSlug.trim().toLowerCase() !== row.profile_slug) {
    const check = await validateNewMemberSlug(opts.newProfileSlug);
    if (!check.ok) return { ok: false, error: check.error || "Invalid URL slug." };
    const dup = await db.query<{ id: string }>(
      "SELECT id FROM member_accounts WHERE LOWER(profile_slug) = $1 AND id <> $2 LIMIT 1",
      [check.slug, opts.memberId]
    );
    if (dup.rows.length > 0) {
      return { ok: false, error: "That profile URL is already used by another friend." };
    }
    const nextDraft = mergeMemberConfig(row.draft_config, check.slug);
    const nextPub = mergeMemberConfig(row.published_config, check.slug);
    await db.query(
      `UPDATE member_accounts
       SET profile_slug = $1,
           draft_config = $2::jsonb,
           published_config = $3::jsonb,
           updated_at = NOW()
       WHERE id = $4`,
      [check.slug, JSON.stringify(nextDraft), JSON.stringify(nextPub), opts.memberId]
    );
  }

  if (typeof opts.isActive === "boolean") {
    await db.query(
      "UPDATE member_accounts SET is_active = $1, updated_at = NOW() WHERE id = $2",
      [opts.isActive, opts.memberId]
    );
    if (!opts.isActive) {
      await db.query("DELETE FROM member_sessions WHERE member_id = $1", [opts.memberId]);
    } else {
      await clearAllMemberLockouts();
    }
  }

  if (typeof opts.maxStorageMb === "number" && Number.isFinite(opts.maxStorageMb)) {
    const clamped = Math.min(250, Math.max(10, Math.round(opts.maxStorageMb)));
    await db.query(
      "UPDATE member_accounts SET max_storage_mb = $1, updated_at = NOW() WHERE id = $2",
      [clamped, opts.memberId]
    );
  }

  if (opts.newPassword) {
    const { hash, salt } = await hashPassword(opts.newPassword);
    await db.query(
      "UPDATE member_accounts SET password_hash = $1, password_salt = $2, updated_at = NOW() WHERE id = $3",
      [hash, salt, opts.memberId]
    );
    await db.query("DELETE FROM member_sessions WHERE member_id = $1", [opts.memberId]);
    await clearAllMemberLockouts();
  } else if (opts.revokeSessions) {
    await db.query("DELETE FROM member_sessions WHERE member_id = $1", [opts.memberId]);
  }

  if (opts.plan === "free" || opts.plan === "premium") {
    await db.query("UPDATE member_accounts SET plan = $1, updated_at = NOW() WHERE id = $2", [
      opts.plan,
      opts.memberId,
    ]);
  }

  if (Array.isArray(opts.officialBadges)) {
    const clean = parseOfficialBadges(opts.officialBadges);
    await db.query(
      "UPDATE member_accounts SET official_badges = $1::jsonb, updated_at = NOW() WHERE id = $2",
      [JSON.stringify(clean), opts.memberId]
    );
  }

  return { ok: true };
}

export async function deleteMemberAccount(memberId: string): Promise<boolean> {
  const db = await getDb();
  const exists = await db.query<{ id: string }>(
    "SELECT id FROM member_accounts WHERE id = $1",
    [memberId]
  );
  if (exists.rows.length === 0) return false;

  await purgeAllMemberMedia(memberId);
  await db.query("DELETE FROM member_accounts WHERE id = $1", [memberId]);
  return true;
}

// --- MEMBER-SCOPED WORKSPACE FUNCTIONS (STRICT WHERE member_id = $1) ---

export async function getMemberBootstrap(memberId: string) {
  const db = await getDb();
  const res = await db.query<{
    id: string;
    uid: number | null;
    username: string;
    profile_slug: string;
    email: string;
    oauth_provider: string;
    discord_verified: boolean;
    discord_verified_id: string;
    discord_username: string | null;
    discord_avatar_url: string | null;
    discord_in_guild: boolean | null;
    discord_connected_at: string | null;
    cache_in_guild: boolean | null;
    official_badges: unknown;
    hidden_badges: unknown;
    plan: string | null;
    max_storage_mb: number;
    draft_config: unknown;
    published_config: unknown;
    draft_version: number;
    published_version: number;
    has_unpublished_changes: boolean;
  }>(
    `SELECT m.id, m.uid, m.username, m.profile_slug, m.email, m.oauth_provider,
            m.discord_verified, m.discord_verified_id, m.discord_username, m.discord_avatar_url,
            m.discord_in_guild, m.discord_connected_at,
            c.is_in_guild AS cache_in_guild,
            m.official_badges, m.hidden_badges, m.plan, m.max_storage_mb, m.draft_config, m.published_config,
            m.draft_version, m.published_version, m.has_unpublished_changes
     FROM member_accounts m
     LEFT JOIN discord_presence_cache c ON c.discord_user_id = m.discord_verified_id
     WHERE m.id = $1 AND m.is_active = TRUE
     LIMIT 1`,
    [memberId]
  );
  const row = res.rows[0];
  if (!row) return null;

  let officialBadges = parseOfficialBadges(row.official_badges);
  const hiddenBadges = parseOfficialBadges(row.hidden_badges);
  const discordVerified = Boolean(row.discord_verified && row.discord_verified_id);
  const discordVerifiedId = discordVerified ? row.discord_verified_id : "";

  const [assetsRes, versionsRes, analytics, referrals, verificationRequests, activeSessions, activeLinkCode] =
    await Promise.all([
      db.query<{
        id: string;
        category: string;
        filename: string;
        mime_type: string;
        size_bytes: string;
        public_url: string;
        storage_provider: string;
        created_at: string;
      }>(
        `SELECT id, category, filename, mime_type, size_bytes, public_url, storage_provider, created_at
         FROM member_media_assets
         WHERE member_id = $1
         ORDER BY created_at DESC`,
        [memberId]
      ),
      db.query<{
        id: string;
        version_number: number;
        note: string;
        created_at: string;
      }>(
        `SELECT id, version_number, note, created_at
         FROM member_versions
         WHERE member_id = $1
         ORDER BY version_number DESC
         LIMIT 15`,
        [memberId]
      ),
      getMemberAnalyticsSummary(memberId, 14),
      getMemberReferralSummary(memberId, officialBadges),
      getMemberVerificationRequests(memberId),
      getMemberSessionsList(memberId),
      getActiveDiscordLinkCode(memberId),
    ]);

  // Safety net: if member reached 10+ friends, guarantee "recruiter" badge is unlocked automatically
  if (referrals.invitedCount >= REFERRAL_TARGET_COUNT && !officialBadges.includes("recruiter")) {
    officialBadges = [...officialBadges, "recruiter"];
    referrals.unlocked = true;
    await db.query(
      "UPDATE member_accounts SET official_badges = $1::jsonb, updated_at = NOW() WHERE id = $2",
      [JSON.stringify(officialBadges), memberId]
    );
  }
  const officialProfileBadges = officialBadgesToProfileBadges(officialBadges, hiddenBadges);

  const assets: MediaAsset[] = assetsRes.rows.map((r) => ({
    id: r.id,
    category: r.category,
    filename: r.filename,
    mimeType: r.mime_type,
    sizeBytes: Number(r.size_bytes),
    url: r.public_url,
    storageProvider: r.storage_provider,
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const versions: ProfileVersion[] = versionsRes.rows.map((r) => ({
    id: r.id,
    versionNumber: r.version_number,
    note: r.note,
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const draftBase = mergeMemberConfig(row.draft_config, row.profile_slug);
  const pubBase = mergeMemberConfig(row.published_config, row.profile_slug);

  const enforceDiscord = (cfg: ProfileConfig): ProfileConfig => ({
    ...cfg,
    badges: officialProfileBadges,
    discord: {
      ...cfg.discord,
      enabled: discordVerified ? cfg.discord.enabled : false,
      userId: discordVerified ? discordVerifiedId : "",
    },
  });

  return {
    memberId: row.id,
    uid: row.uid ?? 2,
    username: row.username,
    profileSlug: row.profile_slug,
    email: row.email || "",
    oauthProvider: row.oauth_provider || "",
    discordVerified,
    discordVerifiedId,
    discordUsername: row.discord_username || "",
    discordAvatarUrl: row.discord_avatar_url || "",
    discordInGuild:
      discordVerified &&
      (row.cache_in_guild !== null && row.cache_in_guild !== undefined
        ? Boolean(row.cache_in_guild)
        : Boolean(row.discord_in_guild)),
    discordConnectedAt: row.discord_connected_at
      ? new Date(row.discord_connected_at).toISOString()
      : null,
    activeLinkCode,
    activeSessions,
    officialBadges,
    hiddenBadges,
    referrals,
    verificationRequests,
    plan: (row.plan === "premium" ? "premium" : "free") as "free" | "premium",
    maxStorageMb: row.max_storage_mb,
    draft: enforceDiscord(draftBase),
    published: enforceDiscord(pubBase),
    draftVersion: row.draft_version,
    publishedVersion: row.published_version,
    hasUnpublishedChanges: row.has_unpublished_changes,
    storageEngine: "isolated",
    assets,
    versions,
    analytics,
  };
}

function isOwnerTrackingAccount(row: {
  staff_role?: string | null;
  uid?: number | null;
  username?: string | null;
  discord_verified_id?: string | null;
}): boolean {
  if (row.staff_role === "founder") return true;
  if (row.uid === 1) return true;
  return isEnvFounder(row.username ?? "", row.discord_verified_id ?? "");
}

function sanitizeStoredMemberConfig(
  config: ProfileConfig,
  opts: {
    slug: string;
    isPremium: boolean;
    ownerTracking: boolean;
    discordVerified: boolean;
    discordVerifiedId: string;
  }
): ProfileConfig {
  const safeBioAnim =
    !opts.isPremium &&
    (config.profile.bioAnimation === "typewriter" || config.profile.bioAnimation === "slide")
      ? "fade"
      : config.profile.bioAnimation;
  return {
    ...config,
    badges: [],
    profile: {
      ...config.profile,
      username: opts.slug,
      baseViews: opts.ownerTracking ? config.profile.baseViews : 0,
      uidLabel: "",
      viewCountMode: opts.ownerTracking ? config.profile.viewCountMode : "per-ip",
      bioAnimation: safeBioAnim,
    },
    appearance: {
      ...config.appearance,
      audioReactive: opts.isPremium ? config.appearance.audioReactive : false,
      animatedTabTitle: opts.isPremium ? config.appearance.animatedTabTitle : false,
    },
    seo: opts.isPremium
      ? config.seo
      : {
          title: "",
          description: "",
          faviconUrl: "",
          awayTitle: "",
          siteName: "deathlog.lol",
          ogImageUrl: "",
          ogImageSize: "large",
        },
    discord: {
      ...config.discord,
      enabled: opts.discordVerified ? config.discord.enabled : false,
      userId: opts.discordVerified ? opts.discordVerifiedId : "",
    },
  };
}

export async function saveMemberDraft(memberId: string, config: ProfileConfig) {
  const db = await getDb();
  const rowRes = await db.query<{
    uid: number | null;
    username: string;
    profile_slug: string;
    plan: string | null;
    official_badges: unknown;
    hidden_badges: unknown;
    discord_verified: boolean;
    discord_verified_id: string;
    staff_role: string | null;
  }>(
    `SELECT uid, username, profile_slug, plan, official_badges, hidden_badges, discord_verified, discord_verified_id, staff_role
     FROM member_accounts WHERE id = $1 AND is_active = TRUE`,
    [memberId]
  );
  const row = rowRes.rows[0];
  if (!row) throw new Error("Account not found.");
  const slug = row.profile_slug;
  const isPremium = row.plan === "premium";
  const officialBadges = parseOfficialBadges(row.official_badges);
  const hiddenBadges = parseOfficialBadges(row.hidden_badges);
  const discordVerified = Boolean(row.discord_verified && row.discord_verified_id);
  const discordVerifiedId = discordVerified ? row.discord_verified_id : "";

  // Enforce assigned profile slug, owner-only tracking fields, bot-verified Discord ID, plan limits, and server-only official badges
  const storedConfig: ProfileConfig = sanitizeStoredMemberConfig(config, {
    slug,
    isPremium,
    ownerTracking: isOwnerTrackingAccount(row),
    discordVerified,
    discordVerifiedId,
  });
  const json = JSON.stringify(storedConfig);

  const res = await db.query<{ draft_version: number }>(
    `UPDATE member_accounts
     SET draft_config = $1::jsonb,
         draft_version = draft_version + 1,
         has_unpublished_changes = TRUE,
         updated_at = NOW()
     WHERE id = $2
     RETURNING draft_version`,
    [json, memberId]
  );
  return {
    config: { ...storedConfig, badges: officialBadgesToProfileBadges(officialBadges, hiddenBadges) },
    draftVersion: res.rows[0]?.draft_version ?? 1,
    hasUnpublishedChanges: true,
  };
}

export async function publishMemberProfile(
  memberId: string,
  config?: ProfileConfig,
  note = ""
) {
  const db = await getDb();
  const rowRes = await db.query<{
    uid: number | null;
    username: string;
    profile_slug: string;
    plan: string | null;
    official_badges: unknown;
    hidden_badges: unknown;
    discord_verified: boolean;
    discord_verified_id: string;
    staff_role: string | null;
    draft_config: unknown;
    published_version: number;
  }>(
    `SELECT uid, username, profile_slug, plan, official_badges, hidden_badges, discord_verified, discord_verified_id, staff_role, draft_config, published_version
     FROM member_accounts
     WHERE id = $1 AND is_active = TRUE`,
    [memberId]
  );
  const row = rowRes.rows[0];
  if (!row) throw new Error("Account not found.");
  const isPremium = row.plan === "premium";
  const officialBadges = parseOfficialBadges(row.official_badges);
  const hiddenBadges = parseOfficialBadges(row.hidden_badges);
  const discordVerified = Boolean(row.discord_verified && row.discord_verified_id);
  const discordVerifiedId = discordVerified ? row.discord_verified_id : "";

  const mergedTarget = mergeMemberConfig(config ?? row.draft_config, row.profile_slug);
  const storedTarget: ProfileConfig = sanitizeStoredMemberConfig(mergedTarget, {
    slug: row.profile_slug,
    isPremium,
    ownerTracking: isOwnerTrackingAccount(row),
    discordVerified,
    discordVerifiedId,
  });
  const json = JSON.stringify(storedTarget);
  const nextVersion = row.published_version + 1;

  await db.query(
    `UPDATE member_accounts
     SET draft_config = $1::jsonb,
         published_config = $1::jsonb,
         draft_version = GREATEST(draft_version, $2),
         published_version = $2,
         has_unpublished_changes = FALSE,
         updated_at = NOW()
     WHERE id = $3`,
    [json, nextVersion, memberId]
  );

  await db.query(
    `INSERT INTO member_versions (id, member_id, version_number, note, config)
     VALUES ($1, $2, $3, $4, $5::jsonb)`,
    [
      "mver-" + crypto.randomBytes(6).toString("hex"),
      memberId,
      nextVersion,
      note.trim() || `Published v${nextVersion}`,
      json,
    ]
  );

  return {
    publishedVersion: nextVersion,
    config: { ...storedTarget, badges: officialBadgesToProfileBadges(officialBadges, hiddenBadges) },
  };
}

// Auto save publishes the sanitized draft immediately (both draft_config and
// published_config) without creating a version-history row.
export async function autosaveMemberProfile(memberId: string, config: ProfileConfig) {
  const db = await getDb();
  const rowRes = await db.query<{
    uid: number | null;
    username: string;
    profile_slug: string;
    plan: string | null;
    official_badges: unknown;
    hidden_badges: unknown;
    discord_verified: boolean;
    discord_verified_id: string;
    staff_role: string | null;
  }>(
    `SELECT uid, username, profile_slug, plan, official_badges, hidden_badges, discord_verified, discord_verified_id, staff_role
     FROM member_accounts
     WHERE id = $1 AND is_active = TRUE`,
    [memberId]
  );
  const row = rowRes.rows[0];
  if (!row) throw new Error("Account not found.");
  const isPremium = row.plan === "premium";
  const officialBadges = parseOfficialBadges(row.official_badges);
  const hiddenBadges = parseOfficialBadges(row.hidden_badges);
  const discordVerified = Boolean(row.discord_verified && row.discord_verified_id);
  const discordVerifiedId = discordVerified ? row.discord_verified_id : "";

  const storedConfig = sanitizeStoredMemberConfig(config, {
    slug: row.profile_slug,
    isPremium,
    ownerTracking: isOwnerTrackingAccount(row),
    discordVerified,
    discordVerifiedId,
  });
  const json = JSON.stringify(storedConfig);

  const res = await db.query<{ published_version: number; draft_version: number }>(
    `UPDATE member_accounts
     SET draft_config = $1::jsonb,
         published_config = $1::jsonb,
         draft_version = GREATEST(draft_version, published_version + 1),
         published_version = published_version + 1,
         has_unpublished_changes = FALSE,
         updated_at = NOW()
     WHERE id = $2 AND is_active = TRUE
     RETURNING published_version, draft_version`,
    [json, memberId]
  );
  const updated = res.rows[0];
  if (!updated) throw new Error("Account not found.");

  const versionsRes = await db.query<{
    id: string;
    version_number: number;
    note: string;
    created_at: string;
  }>(
    `SELECT id, version_number, note, created_at
     FROM member_versions
     WHERE member_id = $1
     ORDER BY version_number DESC
     LIMIT 15`,
    [memberId]
  );
  const versions: ProfileVersion[] = versionsRes.rows.map((r) => ({
    id: r.id,
    versionNumber: r.version_number,
    note: r.note,
    createdAt: new Date(r.created_at).toISOString(),
  }));

  return {
    config: { ...storedConfig, badges: officialBadgesToProfileBadges(officialBadges, hiddenBadges) },
    publishedVersion: updated.published_version,
    draftVersion: updated.draft_version,
    hasUnpublishedChanges: false,
    versions,
  };
}

export async function restoreMemberVersion(
  memberId: string,
  versionId: string
): Promise<ProfileConfig | null> {
  const db = await getDb();
  const res = await db.query<{ config: unknown; profile_slug: string }>(
    `SELECT v.config, m.profile_slug
     FROM member_versions v
     JOIN member_accounts m ON m.id = v.member_id
     WHERE v.id = $1 AND v.member_id = $2 AND m.is_active = TRUE`,
    [versionId, memberId]
  );
  const row = res.rows[0];
  if (!row) return null;
  const restored = mergeMemberConfig(row.config, row.profile_slug);
  await saveMemberDraft(memberId, restored);
  return restored;
}

function applyFreePlanRestrictions(config: ProfileConfig): ProfileConfig {
  const nextPlatformCards = config.widgets.platformCards
    ? { ...config.widgets.platformCards }
    : undefined;
  if (nextPlatformCards) {
    for (const key of ["youtube", "twitch", "roblox", "steam", "valorant", "lastfm"] as const) {
      const existing = nextPlatformCards[key];
      if (existing) {
        nextPlatformCards[key] = { ...existing, enabled: false };
      }
    }
  }

  return {
    ...config,
    profile: {
      ...config.profile,
      bioAnimation:
        config.profile.bioAnimation === "typewriter" || config.profile.bioAnimation === "slide"
          ? "static"
          : config.profile.bioAnimation,
    },
    appearance: {
      ...config.appearance,
      animatedTabTitle: false,
      badgeShimmer: false,
      audioReactive: false,
      mouseClickRipple: false,
      customCursorEnabled: false,
      customCursorUrl: "",
      profileShader: "none",
    },
    music: {
      ...config.music,
      sourceMode: "upload",
      embedUrl: "",
    },
    seo: {
      title: "",
      description: "",
      faviconUrl: "",
      awayTitle: "",
      siteName: "deathlog.lol",
      ogImageUrl: "",
      ogImageSize: "large",
    },
    discord: {
      ...config.discord,
      showSpotify: false,
      spotifyColorSync: false,
    },
    widgets: {
      ...config.widgets,
      milestone: config.widgets.milestone
        ? { ...config.widgets.milestone, enabled: false }
        : undefined,
      visualizer: config.widgets.visualizer
        ? { ...config.widgets.visualizer, enabled: false }
        : undefined,
      platformCards: nextPlatformCards,
    },
  };
}

// --- PUBLIC READ & ISOLATED ANALYTICS FOR FRIEND PROFILES ---

export async function getPublishedMemberBySlug(slug: string): Promise<{
  memberId: string;
  uid: number;
  profileSlug: string;
  config: ProfileConfig;
  totalViews: number;
  discordVerified: boolean;
  discordServerPaused: boolean;
} | null> {
  const clean = slug.trim().toLowerCase();
  if (!clean || RESERVED_PROFILE_SLUGS.has(clean)) return null;

  const db = await getDb();
  const res = await db.query<{
    id: string;
    uid: number | null;
    profile_slug: string;
    plan: string | null;
    official_badges: unknown;
    hidden_badges: unknown;
    published_config: unknown;
    discord_verified: boolean | null;
    discord_in_guild: boolean | null;
    is_in_guild: boolean | null;
    views_offset: number | null;
  }>(
    `SELECT m.id, m.uid, m.profile_slug, m.plan, m.official_badges, m.hidden_badges, m.published_config,
            m.discord_verified, m.discord_in_guild, c.is_in_guild, COALESCE(m.views_offset, 0) AS views_offset
     FROM member_accounts m
     LEFT JOIN discord_presence_cache c ON c.discord_user_id = m.discord_verified_id
     WHERE LOWER(m.profile_slug) = $1 AND m.is_active = TRUE
     LIMIT 1`,
    [clean]
  );
  const row = res.rows[0];
  if (!row) return null;

  const effectiveInGuild =
    row.is_in_guild !== null && row.is_in_guild !== undefined
      ? Boolean(row.is_in_guild)
      : Boolean(row.discord_in_guild);
  // Mandatory Discord membership: profile is only active when Discord is linked AND user is in the official server
  const discordServerPaused = !Boolean(row.discord_verified) || !effectiveInGuild;

  const officialBadges = parseOfficialBadges(row.official_badges);
  const hiddenBadges = parseOfficialBadges(row.hidden_badges);
  const configBase = mergeMemberConfig(row.published_config, row.profile_slug);
  const rawConfig: ProfileConfig = {
    ...configBase,
    badges: officialBadgesToProfileBadges(officialBadges, hiddenBadges),
  };
  const config =
    row.plan === "premium" ? rawConfig : applyFreePlanRestrictions(rawConfig);
  const viewsRes = await db.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM member_analytics_visits WHERE member_id = $1",
    [row.id]
  );
  const realViews = Number(viewsRes.rows[0]?.count ?? 0);

  return {
    memberId: row.id,
    uid: row.uid ?? 2,
    profileSlug: row.profile_slug,
    config,
    totalViews: Math.max(0, (config.profile.baseViews ?? 0) + realViews + Number(row.views_offset ?? 0)),
    discordVerified: Boolean(row.discord_verified),
    discordServerPaused,
  };
}

export async function toggleMemberBadgeVisibility(
  memberId: string,
  badgeId: OfficialBadgeId,
  visible: boolean
): Promise<{ hiddenBadges: OfficialBadgeId[]; officialBadges: OfficialBadgeId[] }> {
  const db = await getDb();
  const res = await db.query<{ official_badges: unknown; hidden_badges: unknown }>(
    "SELECT official_badges, hidden_badges FROM member_accounts WHERE id = $1 AND is_active = TRUE LIMIT 1",
    [memberId]
  );
  const row = res.rows[0];
  if (!row) throw new Error("Account not found.");

  const owned = parseOfficialBadges(row.official_badges);
  if (!owned.includes(badgeId)) {
    throw new Error("You do not own this badge.");
  }

  const currentHidden = new Set(parseOfficialBadges(row.hidden_badges));
  if (visible) {
    currentHidden.delete(badgeId);
  } else {
    currentHidden.add(badgeId);
  }
  const nextHidden = Array.from(currentHidden);
  await db.query(
    "UPDATE member_accounts SET hidden_badges = $1::jsonb, updated_at = NOW() WHERE id = $2",
    [JSON.stringify(nextHidden), memberId]
  );

  return { hiddenBadges: nextHidden, officialBadges: owned };
}

const IN_FLIGHT_MEMBER_VISITS = new Map<string, number>();

function normalizeClientIp(raw: string): string {
  let ip = (raw || "127.0.0.1").split(",")[0].trim().toLowerCase();
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  if (ip === "::1" || ip === "0:0:0:0:0:0:0:1" || ip === "localhost") ip = "127.0.0.1";
  return ip || "127.0.0.1";
}

export async function recordMemberVisit(
  memberId: string,
  viewCountMode: "per-ip" | "per-ip-daily",
  opts: { ip: string; userAgent: string; referrer: string; country: string }
) {
  const db = await getDb();
  const salt = process.env.ANALYTICS_SALT || "deathlog-analytics-salt";
  const normalizedIp = normalizeClientIp(opts.ip);
  const ipHash = crypto
    .createHash("sha256")
    .update(`${salt}:member:${memberId}:ip:${normalizedIp}`)
    .digest("hex")
    .slice(0, 28);

  // Guard against concurrent double-fires (React StrictMode / fast reloads from same IP)
  const lockKey = `${memberId}:${ipHash}`;
  const now = Date.now();
  const prevLock = IN_FLIGHT_MEMBER_VISITS.get(lockKey);
  if (prevLock && now - prevLock < 15_000) {
    return;
  }
  IN_FLIGHT_MEMBER_VISITS.set(lockKey, now);
  if (IN_FLIGHT_MEMBER_VISITS.size > 4000) {
    for (const [k, ts] of IN_FLIGHT_MEMBER_VISITS) {
      if (now - ts > 15_000) IN_FLIGHT_MEMBER_VISITS.delete(k);
    }
  }

  if (viewCountMode === "per-ip-daily") {
    const existingToday = await db.query<{ id: string }>(
      `SELECT id::text FROM member_analytics_visits
       WHERE member_id = $1 AND visitor_hash = $2 AND visit_date = CURRENT_DATE
       LIMIT 1`,
      [memberId, ipHash]
    );
    if (existingToday.rows.length > 0) return;
  } else {
    const existingEver = await db.query<{ id: string }>(
      `SELECT id::text FROM member_analytics_visits
       WHERE member_id = $1 AND visitor_hash = $2
       LIMIT 1`,
      [memberId, ipHash]
    );
    if (existingEver.rows.length > 0) return;
  }

  const ua = opts.userAgent.toLowerCase();
  const device = /ipad|tablet/.test(ua)
    ? "Tablet"
    : /mobile|iphone|android/.test(ua)
      ? "Mobile"
      : "Desktop";

  let referrer = "Direct";
  if (opts.referrer) {
    try {
      const host = new URL(opts.referrer).hostname.replace(/^www\./, "");
      if (host && !host.includes("localhost") && !host.includes("deathlog.lol")) {
        referrer = host;
      }
    } catch {
      referrer = "Direct";
    }
  }

  await db.query(
    `INSERT INTO member_analytics_visits (member_id, visitor_hash, visit_date, device, referrer, country)
     VALUES ($1, $2, CURRENT_DATE, $3, $4, $5)`,
    [memberId, ipHash, device, referrer, (opts.country || "Unknown").slice(0, 48)]
  );
}

export async function recordMemberLinkClick(
  memberId: string,
  linkId: string,
  label: string,
  platform: string
) {
  const db = await getDb();
  await db.query(
    `INSERT INTO member_analytics_clicks (member_id, link_id, label, platform)
     VALUES ($1, $2, $3, $4)`,
    [memberId, linkId.slice(0, 64), label.slice(0, 80), platform.slice(0, 40)]
  );
}

export async function getMemberAnalyticsSummary(
  memberId: string,
  days = 14
): Promise<AnalyticsSummary> {
  const db = await getDb();
  const clampedDays = Math.min(90, Math.max(3, days));

  const [totalsRes, dailyRes, devicesRes, refRes, countryRes, linksRes] = await Promise.all([
    db.query<{
      total: string;
      today: string;
      d7: string;
      d30: string;
      uniq30: string;
    }>(
      `SELECT
        COUNT(*)::text AS total,
        COUNT(*) FILTER (WHERE visit_date = CURRENT_DATE)::text AS today,
        COUNT(*) FILTER (WHERE visit_date >= CURRENT_DATE - INTERVAL '6 days')::text AS d7,
        COUNT(*) FILTER (WHERE visit_date >= CURRENT_DATE - INTERVAL '29 days')::text AS d30,
        COUNT(DISTINCT visitor_hash) FILTER (WHERE visit_date >= CURRENT_DATE - INTERVAL '29 days')::text AS uniq30
      FROM member_analytics_visits
      WHERE member_id = $1`,
      [memberId]
    ),
    db.query<{ visit_date: string; views: string; uniq: string }>(
      `SELECT visit_date::text AS visit_date, COUNT(*)::text AS views, COUNT(DISTINCT visitor_hash)::text AS uniq
       FROM member_analytics_visits
       WHERE member_id = $1 AND visit_date >= CURRENT_DATE - ($2::int - 1) * INTERVAL '1 day'
       GROUP BY visit_date
       ORDER BY visit_date ASC`,
      [memberId, clampedDays]
    ),
    db.query<{ label: string; count: string }>(
      `SELECT device AS label, COUNT(*)::text AS count
       FROM member_analytics_visits
       WHERE member_id = $1 AND visit_date >= CURRENT_DATE - ($2::int - 1) * INTERVAL '1 day'
       GROUP BY device ORDER BY COUNT(*) DESC LIMIT 6`,
      [memberId, clampedDays]
    ),
    db.query<{ label: string; count: string }>(
      `SELECT referrer AS label, COUNT(*)::text AS count
       FROM member_analytics_visits
       WHERE member_id = $1 AND visit_date >= CURRENT_DATE - ($2::int - 1) * INTERVAL '1 day'
       GROUP BY referrer ORDER BY COUNT(*) DESC LIMIT 8`,
      [memberId, clampedDays]
    ),
    db.query<{ label: string; count: string; today_count: string }>(
      `SELECT country AS label,
              COUNT(*)::text AS count,
              COUNT(*) FILTER (WHERE visit_date = CURRENT_DATE)::text AS today_count
       FROM member_analytics_visits
       WHERE member_id = $1 AND visit_date >= CURRENT_DATE - ($2::int - 1) * INTERVAL '1 day'
       GROUP BY country ORDER BY COUNT(*) DESC LIMIT 30`,
      [memberId, clampedDays]
    ),
    db.query<{ link_id: string; label: string; platform: string; clicks: string }>(
      `SELECT link_id, MAX(label) AS label, MAX(platform) AS platform, COUNT(*)::text AS clicks
       FROM member_analytics_clicks
       WHERE member_id = $1 AND created_at >= NOW() - ($2::int) * INTERVAL '1 day'
       GROUP BY link_id ORDER BY COUNT(*) DESC LIMIT 10`,
      [memberId, clampedDays]
    ),
  ]);

  const t = totalsRes.rows[0];
  const dailyMap = new Map(
    dailyRes.rows.map((r) => [
      r.visit_date.slice(0, 10),
      { views: Number(r.views), unique: Number(r.uniq) },
    ])
  );

  const daily: AnalyticsSummary["daily"] = [];
  for (let i = clampedDays - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    const hit = dailyMap.get(iso);
    daily.push({
      date: iso,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      views: hit?.views ?? 0,
      unique: hit?.unique ?? 0,
    });
  }

  const toShare = (rows: { label: string; count: string }[]) => {
    const sum = rows.reduce((a, b) => a + Number(b.count), 0) || 1;
    return rows.map((r) => ({
      label: r.label,
      count: Number(r.count),
      pct: Math.round((Number(r.count) / sum) * 100),
    }));
  };

  return {
    totalViews: Number(t?.total ?? 0),
    todayViews: Number(t?.today ?? 0),
    last7DaysViews: Number(t?.d7 ?? 0),
    last30DaysViews: Number(t?.d30 ?? 0),
    uniqueVisitors30d: Number(t?.uniq30 ?? 0),
    daily,
    devices: toShare(devicesRes.rows),
    referrers: toShare(refRes.rows),
    countries: toShare(countryRes.rows.slice(0, 10)),
    countryMap: countryRes.rows
      .filter((r) => /^[A-Z]{2}$/i.test(r.label.trim()))
      .map((r) => ({
        country: r.label.trim().toUpperCase(),
        count: Number(r.count),
        todayCount: Number(r.today_count ?? 0),
        cities: [],
        latitude: 0,
        longitude: 0,
      })),
    topLinks: linksRes.rows.map((r) => ({
      linkId: r.link_id,
      label: r.label,
      platform: r.platform,
      clicks: Number(r.clicks),
    })),
  };
}


// --- REAL 10-FRIEND REFERRAL SYSTEM & CREATOR VERIFICATION (10K+ FOLLOWERS) ---

export async function recordMemberReferral(
  referredMemberId: string,
  referrerSlugRaw: string | undefined | null,
  signupIp: string
): Promise<{ recorded: boolean; unlockedBadge?: boolean }> {
  const cleanRef = (referrerSlugRaw ?? "").trim().replace(/^@+/, "").toLowerCase();
  if (!cleanRef || !/^[a-z0-9._-]{2,32}$/.test(cleanRef)) {
    return { recorded: false };
  }

  const db = await getDb();
  const refRes = await db.query<{ id: string; official_badges: unknown }>(
    `SELECT id, official_badges
     FROM member_accounts
     WHERE (LOWER(profile_slug) = $1 OR LOWER(username) = $1) AND is_active = TRUE
     LIMIT 1`,
    [cleanRef]
  );
  const referrer = refRes.rows[0];
  if (!referrer || referrer.id === referredMemberId) {
    return { recorded: false };
  }

  // Ensure referred user hasn't already been attributed
  const already = await db.query<{ id: string }>(
    "SELECT id FROM member_referrals WHERE referred_member_id = $1 LIMIT 1",
    [referredMemberId]
  );
  if (already.rows.length > 0) {
    return { recorded: false };
  }

  // Anti-self-farm: on public/production IPs (non-loopback), count at most 1 signup per IP per referrer
  const normIp = (signupIp || "").trim().toLowerCase();
  const isLoopback = !normIp || normIp === "127.0.0.1" || normIp === "::1" || normIp === "::ffff:127.0.0.1";
  const salt = process.env.ANALYTICS_SALT || "deathlog-analytics-salt";
  const ipHash = isLoopback
    ? ""
    : crypto
        .createHash("sha256")
        .update(`${salt}:ref:${referrer.id}:ip:${normIp}`)
        .digest("hex")
        .slice(0, 28);

  if (ipHash) {
    const dupIp = await db.query<{ id: string }>(
      "SELECT id FROM member_referrals WHERE referrer_member_id = $1 AND ip_hash = $2 LIMIT 1",
      [referrer.id, ipHash]
    );
    if (dupIp.rows.length > 0) {
      return { recorded: false };
    }
  }

  await db.query(
    `INSERT INTO member_referrals (id, referrer_member_id, referred_member_id, ip_hash)
     VALUES ($1, $2, $3, $4)`,
    ["mref-" + crypto.randomBytes(6).toString("hex"), referrer.id, referredMemberId, ipHash]
  );
  await db.query(
    "UPDATE member_accounts SET referred_by_member_id = $1 WHERE id = $2 AND referred_by_member_id IS NULL",
    [referrer.id, referredMemberId]
  );

  // Check if referrer reached 10 real friends -> auto-unlock "recruiter" badge!
  const cntRes = await db.query<{ c: string }>(
    "SELECT COUNT(*)::text AS c FROM member_referrals WHERE referrer_member_id = $1",
    [referrer.id]
  );
  const totalInvites = Number(cntRes.rows[0]?.c ?? 0);
  let unlockedBadge = false;

  if (totalInvites >= REFERRAL_TARGET_COUNT) {
    const existing = parseOfficialBadges(referrer.official_badges);
    if (!existing.includes("recruiter")) {
      const next = [...existing, "recruiter"];
      await db.query(
        "UPDATE member_accounts SET official_badges = $1::jsonb, updated_at = NOW() WHERE id = $2",
        [JSON.stringify(next), referrer.id]
      );
      unlockedBadge = true;
    }
  }

  return { recorded: true, unlockedBadge };
}

export async function getMemberReferralSummary(
  memberId: string,
  officialBadges?: OfficialBadgeId[]
): Promise<MemberReferralSummary> {
  const db = await getDb();
  const [cntRes, listRes] = await Promise.all([
    db.query<{ c: string }>(
      "SELECT COUNT(*)::text AS c FROM member_referrals WHERE referrer_member_id = $1",
      [memberId]
    ),
    db.query<{ profile_slug: string; created_at: string }>(
      `SELECT m.profile_slug, r.created_at
       FROM member_referrals r
       JOIN member_accounts m ON m.id = r.referred_member_id
       WHERE r.referrer_member_id = $1
       ORDER BY r.created_at DESC
       LIMIT 15`,
      [memberId]
    ),
  ]);

  const invitedCount = Number(cntRes.rows[0]?.c ?? 0);
  const unlocked =
    invitedCount >= REFERRAL_TARGET_COUNT || Boolean(officialBadges?.includes("recruiter"));

  return {
    invitedCount,
    goal: REFERRAL_TARGET_COUNT,
    unlocked,
    recentInvites: listRes.rows.map((r) => ({
      slug: r.profile_slug,
      createdAt: new Date(r.created_at).toISOString(),
    })),
  };
}

export async function getMemberVerificationRequests(
  memberId: string
): Promise<VerificationRequestItem[]> {
  const db = await getDb();
  const res = await db.query<{
    id: string;
    platform: string;
    profile_url: string;
    followers_count: number;
    note: string;
    status: string;
    reviewer_note: string;
    created_at: string;
    reviewed_at: string | null;
  }>(
    `SELECT id, platform, profile_url, followers_count, note, status, reviewer_note, created_at, reviewed_at
     FROM verification_requests
     WHERE member_id = $1
     ORDER BY created_at DESC
     LIMIT 10`,
    [memberId]
  );

  return res.rows.map((r) => ({
    id: r.id,
    platform: r.platform,
    profileUrl: r.profile_url,
    followersCount: r.followers_count,
    note: r.note || "",
    status:
      r.status === "approved" || r.status === "rejected" ? r.status : "pending",
    reviewerNote: r.reviewer_note || "",
    createdAt: new Date(r.created_at).toISOString(),
    reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : null,
  }));
}

export async function submitVerificationRequest(
  memberId: string,
  opts: {
    platform: string;
    profileUrl: string;
    followersCount: number;
    note?: string;
  }
): Promise<{ ok: true; request: VerificationRequestItem } | { ok: false; error: string }> {
  const platform = opts.platform.trim();
  if (!(VERIFICATION_PLATFORMS as readonly string[]).includes(platform)) {
    return { ok: false, error: "Select a valid social platform." };
  }

  const rawUrl = opts.profileUrl.trim();
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    return { ok: false, error: "Enter a valid https:// profile URL." };
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    return { ok: false, error: "Profile URL must start with https://" };
  }

  const followers = Math.floor(Number(opts.followersCount));
  if (!Number.isFinite(followers) || followers < VERIFICATION_MIN_FOLLOWERS) {
    return {
      ok: false,
      error: `Minimum ${VERIFICATION_MIN_FOLLOWERS.toLocaleString()} followers required to apply for Verified.`,
    };
  }

  const db = await getDb();
  const mRes = await db.query<{ official_badges: unknown }>(
    "SELECT official_badges FROM member_accounts WHERE id = $1 AND is_active = TRUE LIMIT 1",
    [memberId]
  );
  if (!mRes.rows[0]) {
    return { ok: false, error: "Account not found." };
  }
  const badges = parseOfficialBadges(mRes.rows[0].official_badges);
  if (badges.includes("verified")) {
    return { ok: false, error: "Your account is already verified." };
  }

  const pending = await db.query<{ id: string }>(
    "SELECT id FROM verification_requests WHERE member_id = $1 AND status = 'pending' LIMIT 1",
    [memberId]
  );
  if (pending.rows.length > 0) {
    return { ok: false, error: "You already have a verification request pending review." };
  }

  const id = "vreq-" + crypto.randomBytes(6).toString("hex");
  const cleanNote = (opts.note ?? "").trim().slice(0, 300);

  await db.query(
    `INSERT INTO verification_requests (id, member_id, platform, profile_url, followers_count, note, status)
     VALUES ($1, $2, $3, $4, $5, $6, 'pending')`,
    [id, memberId, platform, parsedUrl.toString().slice(0, 260), Math.min(followers, 999_999_999), cleanNote]
  );

  const list = await getMemberVerificationRequests(memberId);
  return { ok: true, request: list[0] };
}

export async function listAllVerificationRequests(): Promise<AdminVerificationRequestItem[]> {
  const db = await getDb();
  const res = await db.query<{
    id: string;
    member_id: string;
    platform: string;
    profile_url: string;
    followers_count: number;
    note: string;
    status: string;
    reviewer_note: string;
    created_at: string;
    reviewed_at: string | null;
    uid: number | null;
    username: string;
    profile_slug: string;
  }>(
    `SELECT v.id, v.member_id, v.platform, v.profile_url, v.followers_count, v.note,
            v.status, v.reviewer_note, v.created_at, v.reviewed_at,
            m.uid, m.username, m.profile_slug
     FROM verification_requests v
     JOIN member_accounts m ON m.id = v.member_id
     ORDER BY CASE WHEN v.status = 'pending' THEN 0 ELSE 1 END, v.created_at DESC
     LIMIT 60`
  );

  return res.rows.map((r) => ({
    id: r.id,
    memberId: r.member_id,
    memberUid: r.uid ?? 2,
    memberUsername: r.username,
    memberSlug: r.profile_slug,
    platform: r.platform,
    profileUrl: r.profile_url,
    followersCount: r.followers_count,
    note: r.note || "",
    status:
      r.status === "approved" || r.status === "rejected" ? r.status : "pending",
    reviewerNote: r.reviewer_note || "",
    createdAt: new Date(r.created_at).toISOString(),
    reviewedAt: r.reviewed_at ? new Date(r.reviewed_at).toISOString() : null,
  }));
}

export async function reviewVerificationRequest(
  requestId: string,
  decision: "approved" | "rejected",
  reviewerNote = ""
): Promise<{ ok: boolean; error?: string }> {
  const db = await getDb();
  const reqRes = await db.query<{ id: string; member_id: string }>(
    "SELECT id, member_id FROM verification_requests WHERE id = $1 LIMIT 1",
    [requestId]
  );
  const row = reqRes.rows[0];
  if (!row) return { ok: false, error: "Verification request not found." };

  await db.query(
    `UPDATE verification_requests
     SET status = $1, reviewer_note = $2, reviewed_at = NOW()
     WHERE id = $3`,
    [decision, reviewerNote.trim().slice(0, 240), requestId]
  );

  if (decision === "approved") {
    const mRes = await db.query<{ official_badges: unknown }>(
      "SELECT official_badges FROM member_accounts WHERE id = $1 LIMIT 1",
      [row.member_id]
    );
    const existing = parseOfficialBadges(mRes.rows[0]?.official_badges);
    if (!existing.includes("verified")) {
      const next = [...existing, "verified"];
      await db.query(
        "UPDATE member_accounts SET official_badges = $1::jsonb, updated_at = NOW() WHERE id = $2",
        [JSON.stringify(next), row.member_id]
      );
    }
  }

  return { ok: true };
}


// --- DISCORD BOT VERIFICATION, ACTIVE SESSIONS & ACCOUNT EMAIL ---

export async function getActiveDiscordLinkCode(
  memberId: string
): Promise<DiscordLinkCodeInfo | null> {
  const db = await getDb();
  const res = await db.query<{ code: string; expires_at: string }>(
    `SELECT code, expires_at
     FROM discord_link_codes
     WHERE member_id = $1 AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 1`,
    [memberId]
  );
  const row = res.rows[0];
  if (!row) return null;
  return { code: row.code, expiresAt: new Date(row.expires_at).toISOString() };
}

export async function createDiscordLinkCode(memberId: string): Promise<DiscordLinkCodeInfo> {
  const db = await getDb();
  await db.query("DELETE FROM discord_link_codes WHERE member_id = $1 OR expires_at <= NOW()", [
    memberId,
  ]);
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    suffix += alphabet[bytes[i] % alphabet.length];
  }
  const code = `DL-${suffix}`;
  const expiresAt = new Date(Date.now() + 15 * 60_000);
  await db.query(
    `INSERT INTO discord_link_codes (code, member_id, expires_at)
     VALUES ($1, $2, $3)`,
    [code, memberId, expiresAt.toISOString()]
  );
  return { code, expiresAt: expiresAt.toISOString() };
}

export async function verifyDiscordLinkCodeByBot(
  rawCode: string,
  rawDiscordUserId: string
): Promise<
  | {
      ok: true;
      memberId: string;
      uid: number;
      username: string;
      profileSlug: string;
      officialBadges: OfficialBadgeId[];
    }
  | { ok: false; error: string }
> {
  const code = rawCode.trim().toUpperCase();
  const discordUserId = rawDiscordUserId.trim();
  if (!/^DL-[A-Z0-9]{6}$/.test(code)) {
    return { ok: false, error: "Invalid verification code format." };
  }
  if (!/^\d{17,20}$/.test(discordUserId)) {
    return { ok: false, error: "Invalid Discord User ID." };
  }

  const db = await getDb();
  const codeRes = await db.query<{ member_id: string; expires_at: string }>(
    `SELECT member_id, expires_at FROM discord_link_codes WHERE code = $1 LIMIT 1`,
    [code]
  );
  const linkRow = codeRes.rows[0];
  if (!linkRow || new Date(linkRow.expires_at).getTime() <= Date.now()) {
    await db.query("DELETE FROM discord_link_codes WHERE code = $1", [code]);
    return { ok: false, error: "Code is invalid or expired. Generate a new code in /overview." };
  }

  // Prevent linking a Discord ID that is already bound to another DEATHLOG account
  const dupDiscord = await db.query<{ id: string }>(
    `SELECT id FROM member_accounts
     WHERE (discord_verified = TRUE AND discord_verified_id = $1 AND id <> $2)
        OR (oauth_provider = 'discord' AND oauth_subject = $1 AND id <> $2)
     LIMIT 1`,
    [discordUserId, linkRow.member_id]
  );
  if (dupDiscord.rows.length > 0) {
    return {
      ok: false,
      error: "This Discord account is already linked to another deathlog.lol account.",
    };
  }

  const mRes = await db.query<{
    id: string;
    uid: number | null;
    username: string;
    profile_slug: string;
    official_badges: unknown;
    draft_config: unknown;
    published_config: unknown;
  }>(
    `SELECT id, uid, username, profile_slug, official_badges, draft_config, published_config
     FROM member_accounts
     WHERE id = $1 AND is_active = TRUE
     LIMIT 1`,
    [linkRow.member_id]
  );
  const member = mRes.rows[0];
  if (!member) {
    return { ok: false, error: "Account not found." };
  }

  // Prevent duplicate Discord associations across different Deathlog accounts
  const dup = await db.query<{ id: string }>(
    `SELECT id FROM member_accounts
     WHERE discord_verified = TRUE AND discord_verified_id = $1 AND id <> $2
     LIMIT 1`,
    [discordUserId, member.id]
  );
  if (dup.rows.length > 0) {
    return { ok: false, error: "This Discord account is already connected to another deathlog.lol account." };
  }

  const nextDraft = mergeMemberConfig(member.draft_config, member.profile_slug);
  const nextPub = mergeMemberConfig(member.published_config, member.profile_slug);
  nextDraft.discord = { ...nextDraft.discord, enabled: true, userId: discordUserId };
  nextPub.discord = { ...nextPub.discord, enabled: true, userId: discordUserId };

  await db.query(
    `UPDATE member_accounts
     SET discord_verified = TRUE,
         discord_verified_id = $1,
         discord_in_guild = TRUE,
         discord_connected_at = COALESCE(discord_connected_at, NOW()),
         draft_config = $2::jsonb,
         published_config = $3::jsonb,
         updated_at = NOW()
     WHERE id = $4`,
    [discordUserId, JSON.stringify(nextDraft), JSON.stringify(nextPub), member.id]
  );
  await db.query("DELETE FROM discord_link_codes WHERE member_id = $1", [member.id]);

  return {
    ok: true,
    memberId: member.id,
    uid: member.uid ?? 2,
    username: member.username,
    profileSlug: member.profile_slug,
    officialBadges: parseOfficialBadges(member.official_badges),
  };
}

export async function linkMemberDiscordOAuth(
  memberId: string,
  opts: {
    discordUserId: string;
    discordUsername: string;
    discordAvatarUrl: string;
    inGuild: boolean;
  }
): Promise<{ ok: true } | { ok: false; code: "invalid_id" | "already_linked" | "not_found"; error: string }> {
  const discordUserId = opts.discordUserId.trim();
  if (!/^\d{17,20}$/.test(discordUserId)) {
    return { ok: false, code: "invalid_id", error: "Invalid Discord User ID." };
  }

  const db = await getDb();

  // Prevent duplicate Discord associations across different Deathlog accounts
  const dup = await db.query<{ id: string }>(
    `SELECT id FROM member_accounts
     WHERE (discord_verified = TRUE AND discord_verified_id = $1 AND id <> $2)
        OR (oauth_provider = 'discord' AND oauth_subject = $1 AND id <> $2)
     LIMIT 1`,
    [discordUserId, memberId]
  );
  if (dup.rows.length > 0) {
    return {
      ok: false,
      code: "already_linked",
      error: "This Discord account is already connected to another deathlog.lol account.",
    };
  }

  const mRes = await db.query<{
    profile_slug: string;
    draft_config: unknown;
    published_config: unknown;
  }>(
    `SELECT profile_slug, draft_config, published_config
     FROM member_accounts
     WHERE id = $1 AND is_active = TRUE
     LIMIT 1`,
    [memberId]
  );
  const row = mRes.rows[0];
  if (!row) {
    return { ok: false, code: "not_found", error: "Account not found." };
  }

  const nextDraft = mergeMemberConfig(row.draft_config, row.profile_slug);
  const nextPub = mergeMemberConfig(row.published_config, row.profile_slug);
  nextDraft.discord = { ...nextDraft.discord, enabled: true, userId: discordUserId };
  nextPub.discord = { ...nextPub.discord, enabled: true, userId: discordUserId };

  await db.query(
    `UPDATE member_accounts
     SET discord_verified = TRUE,
         discord_verified_id = $1,
         discord_username = $2,
         discord_avatar_url = $3,
         discord_in_guild = $4,
         discord_connected_at = NOW(),
         draft_config = $5::jsonb,
         published_config = $6::jsonb,
         updated_at = NOW()
     WHERE id = $7`,
    [
      discordUserId,
      opts.discordUsername.slice(0, 64),
      opts.discordAvatarUrl.slice(0, 300),
      Boolean(opts.inGuild),
      JSON.stringify(nextDraft),
      JSON.stringify(nextPub),
      memberId,
    ]
  );

  await db.query(
    `INSERT INTO discord_presence_cache (discord_user_id, payload, is_in_guild, is_boosting, updated_at)
     VALUES ($1, $2::jsonb, $3, FALSE, NOW())
     ON CONFLICT (discord_user_id) DO UPDATE
     SET is_in_guild = EXCLUDED.is_in_guild,
         updated_at = NOW()`,
    [
      discordUserId,
      JSON.stringify({
        ok: Boolean(opts.inGuild),
        userId: discordUserId,
        username: opts.discordUsername,
        displayName: opts.discordUsername,
        avatarUrl: opts.discordAvatarUrl,
        avatarDecorationUrl: null,
        status: "online",
        customStatus: null,
        spotify: null,
        activity: null,
      }),
      Boolean(opts.inGuild),
    ]
  );

  await db.query("DELETE FROM discord_link_codes WHERE member_id = $1", [memberId]);
  return { ok: true };
}

export async function unlinkMemberDiscord(memberId: string): Promise<void> {
  const db = await getDb();
  const mRes = await db.query<{
    profile_slug: string;
    draft_config: unknown;
    published_config: unknown;
  }>("SELECT profile_slug, draft_config, published_config FROM member_accounts WHERE id = $1", [
    memberId,
  ]);
  const row = mRes.rows[0];
  if (!row) return;

  const nextDraft = mergeMemberConfig(row.draft_config, row.profile_slug);
  const nextPub = mergeMemberConfig(row.published_config, row.profile_slug);
  nextDraft.discord = { ...nextDraft.discord, enabled: false, userId: "" };
  nextPub.discord = { ...nextPub.discord, enabled: false, userId: "" };

  await db.query(
    `UPDATE member_accounts
     SET discord_verified = FALSE,
         discord_verified_id = '',
         discord_username = '',
         discord_avatar_url = '',
         discord_in_guild = FALSE,
         discord_connected_at = NULL,
         draft_config = $1::jsonb,
         published_config = $2::jsonb,
         updated_at = NOW()
     WHERE id = $3`,
    [JSON.stringify(nextDraft), JSON.stringify(nextPub), memberId]
  );
  await db.query("DELETE FROM discord_link_codes WHERE member_id = $1", [memberId]);
}

export async function getMemberSessionsList(memberId: string): Promise<MemberSessionSummary[]> {
  const db = await getDb();
  const res = await db.query<{
    token_hash: string;
    user_agent: string;
    created_at: string;
    expires_at: string;
  }>(
    `SELECT token_hash, user_agent, created_at, expires_at
     FROM member_sessions
     WHERE member_id = $1 AND expires_at > NOW()
     ORDER BY created_at DESC
     LIMIT 10`,
    [memberId]
  );
  return res.rows.map((r) => ({
    id: r.token_hash.slice(0, 12),
    userAgent: r.user_agent || "Unknown browser",
    createdAt: new Date(r.created_at).toISOString(),
    expiresAt: new Date(r.expires_at).toISOString(),
  }));
}

export async function updateMemberEmail(
  memberId: string,
  rawEmail: string
): Promise<{ ok: true; email: string } | { ok: false; error: string }> {
  const email = rawEmail.trim().toLowerCase().slice(0, 120);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  const db = await getDb();
  const dup = await db.query<{ id: string }>(
    "SELECT id FROM member_accounts WHERE LOWER(email) = $1 AND id <> $2 LIMIT 1",
    [email, memberId]
  );
  if (dup.rows.length > 0) {
    return { ok: false, error: "That email is already linked to another account." };
  }
  await db.query("UPDATE member_accounts SET email = $1, updated_at = NOW() WHERE id = $2", [
    email,
    memberId,
  ]);
  return { ok: true, email };
}
