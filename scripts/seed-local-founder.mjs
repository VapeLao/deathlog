import crypto from "crypto";
import fs from "fs";
import path from "path";
import { promisify } from "util";
import { PGlite } from "@electric-sql/pglite";

const scryptAsync = promisify(crypto.scrypt);

const USERNAME = "founder";
const PROFILE_SLUG = "founder";
const EMAIL = "founder@deathlog.local";
const PASSWORD = "deathlog123";
const ALL_OFFICIAL_BADGES = [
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
];

async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, 64);
  return { hash: derived.toString("hex"), salt };
}

function buildFounderProfileConfig() {
  return {
    profile: {
      username: USERNAME,
      displayName: "Founder",
      bio: "DEATHLOG Local Founder Profile",
      bioAnimation: "static",
      bioSpeedMs: 2800,
      statusText: "Building locally",
      statusDot: "online",
      pronouns: "",
      uidLabel: "",
      avatarUrl: "",
      bannerUrl: "",
      bannerHeight: 120,
      bannerFade: true,
      bannerFadeStrength: 92,
      bannerOpacity: 100,
      bannerBlur: 0,
      location: "",
      timezone: "UTC",
      showClock: false,
      clockFormat: "24h",
      clockShowSeconds: false,
      clockShowDate: false,
      metaChipStyle: "glass",
      tags: [],
      ctaLabel: "",
      ctaUrl: "",
      footerText: "",
      showViewCounter: true,
      baseViews: 0,
      viewCountMode: "per-ip",
      viewCounterPosition: "footer",
      viewCounterStyle: "glass",
      viewCounterShowIcon: true,
      viewCounterCompact: false,
      viewCounterLabel: "",
    },
    intro: {
      enabled: true,
      title: "click to enter",
      subtitle: "deathlog.lol",
      blur: 18,
      opacity: 0.86,
      fontSize: 18,
    },
    background: {
      type: "gradient",
      color: "#050508",
      gradientEnd: "#101015",
      mediaUrl: "",
      blur: 4,
      dim: 0.45,
      scale: 105,
      saturation: 100,
      effect: "particles",
      videoAudio: true,
      videoVolume: 0.7,
    },
    appearance: {
      layout: "centered",
      avatarShape: "circle",
      avatarSize: "md",
      avatarRing: "none",
      cardMaxWidth: 0,
      cardPadding: 26,
      entryAnimation: "fade",
      borderStyle: "subtle",
      accentColor: "#FFFFFF",
      secondaryAccent: "#A1A1AA",
      cardColor: "#0A0A0C",
      textColor: "#FFFFFF",
      iconColor: "#E4E4E7",
      glassOpacity: 0.58,
      glassBlur: 20,
      borderOpacity: 0.1,
      borderRadius: 20,
      fontFamily: "outfit",
      usernameEffect: "none",
      cardGlow: false,
      showCopyHandle: true,
      showShareButton: false,
      monochromeSocials: false,
      socialStyle: "glass-icon",
      socialGap: 6,
      socialSize: 38,
      socialRadius: 12,
      socialAlign: "left",
      buttonHoverEffect: "lift",
      hoverTilt: true,
      tiltStrength: 5,
      mouseEffect: "none",
      mouseEffectColor: "",
      mouseEffectSize: 36,
      mouseEffectOpacity: 0.75,
      mouseClickRipple: false,
      hideNativeCursor: false,
      animatedTabTitle: false,
      customCursorEnabled: false,
      customCursorUrl: "",
      audioReactive: false,
      audioReactiveStrength: 1,
      profileShader: "none",
    },
    music: {
      showPlayer: true,
      sourceMode: "upload",
      embedUrl: "",
      playerStyle: "dock",
      playerPosition: "bottom-left",
      playerOpacity: 0.78,
      showVisualizer: true,
      showPlaylistHeader: true,
      showScrubber: true,
      startCollapsed: false,
      activePlaylistId: "pl-main",
      playlists: [
        {
          id: "pl-main",
          name: "Night Rotation",
          enabled: true,
          defaultVolume: 0.65,
          shuffle: false,
          repeat: "all",
          tracks: [],
        },
      ],
    },
    socials: [
      {
        id: "soc-discord",
        platform: "discord",
        label: "Discord",
        url: "https://discord.com/",
        iconUrl: "",
        color: "#5865F2",
        subtitle: "@deathlog",
        visible: true,
        order: 0,
      },
      {
        id: "soc-github",
        platform: "github",
        label: "GitHub",
        url: "https://github.com/",
        iconUrl: "",
        color: "#E4E4E7",
        subtitle: "projects",
        visible: true,
        order: 1,
      },
    ],
    badges: [
      {
        id: "bdg-founder",
        name: "Founder",
        description: "Owner of deathlog.lol",
        iconUrl: "",
        iconName: "crown",
        color: "#A78BFA",
        glow: true,
        visible: true,
        order: 0,
      },
    ],
    seo: {
      title: "DEATHLOG",
      description: "Minimalist personal profile on deathlog.lol",
      faviconUrl: "",
      awayTitle: "",
      siteName: "deathlog.lol",
      ogImageUrl: "",
      ogImageSize: "large",
    },
    discord: {
      enabled: false,
      userId: "",
      showCard: true,
      useDiscordAvatar: true,
      showAvatarDecoration: true,
      syncStatusDot: true,
      showSpotify: true,
      showActivities: true,
      spotifyStyle: "glass",
      spotifyColor: "#1DB954",
      spotifyLabel: "Listening to Spotify",
      spotifyShowCover: true,
      spotifyShowProgress: true,
      spotifyShowEqualizer: true,
      spotifyClickable: true,
      spotifyColorSync: false,
      serverInvite: "",
    },
    widgets: {
      discordServerEnabled: false,
      discordServerButtonLabel: "Join",
      discordServerShowStats: true,
      discordServerBgColor: "#0A0A0D",
      discordServerTextColor: "#FFFFFF",
      discordServerButtonColor: "#FFFFFF",
      discordServerButtonTextColor: "#000000",
      discordServerOpacity: 0.6,
      discordServerContrast: 100,
      discordServerBorderOpacity: 0.12,
      quote: {
        enabled: false,
        label: "Currently",
        text: "",
        author: "",
        style: "glass",
      },
      countdown: {
        enabled: false,
        title: "Countdown",
        targetDate: "",
        completedText: "LIVE NOW",
        style: "glass",
      },
    },
  };
}

async function main() {
  const pgDir = process.env.PGLITE_DATA_DIR?.trim() || path.join(process.cwd(), "data", "pgdata");
  fs.mkdirSync(pgDir, { recursive: true });
  const db = new PGlite(pgDir);
  await db.waitReady;

  await db.exec(`
    CREATE TABLE IF NOT EXISTS owner_account (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      totp_secret_enc TEXT NOT NULL DEFAULT '',
      totp_pending_secret_enc TEXT NOT NULL DEFAULT '',
      totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      totp_mode TEXT NOT NULL DEFAULT 'totp_only',
      totp_last_step BIGINT NOT NULL DEFAULT 0,
      totp_recovery_hashes JSONB NOT NULL DEFAULT '[]'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS member_accounts (
      id TEXT PRIMARY KEY,
      uid INTEGER,
      username TEXT NOT NULL UNIQUE,
      profile_slug TEXT NOT NULL UNIQUE,
      email TEXT NOT NULL DEFAULT '',
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      plan TEXT NOT NULL DEFAULT 'free',
      official_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
      hidden_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
      max_storage_mb INTEGER NOT NULL DEFAULT 60,
      draft_config JSONB NOT NULL,
      published_config JSONB NOT NULL,
      draft_version INTEGER NOT NULL DEFAULT 1,
      published_version INTEGER NOT NULL DEFAULT 1,
      has_unpublished_changes BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS uid INTEGER;
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free';
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS official_badges JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS hidden_badges JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_verified BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_verified_id TEXT NOT NULL DEFAULT '';
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_username TEXT NOT NULL DEFAULT '';
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_avatar_url TEXT NOT NULL DEFAULT '';
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_in_guild BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_connected_at TIMESTAMPTZ;
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS staff_role TEXT NOT NULL DEFAULT 'none';
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS banned_reason TEXT NOT NULL DEFAULT '';
    ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS banned_at TIMESTAMPTZ;
  `);

  const { hash: ownerHash, salt: ownerSalt } = await hashPassword(PASSWORD);
  await db.query(
    `INSERT INTO owner_account (id, username, password_hash, password_salt)
     VALUES (1, $1, $2, $3)
     ON CONFLICT (id) DO UPDATE SET
       username = EXCLUDED.username,
       password_hash = EXCLUDED.password_hash,
       password_salt = EXCLUDED.password_salt,
       updated_at = NOW()`,
    [USERNAME, ownerHash, ownerSalt]
  );

  const { hash: memberHash, salt: memberSalt } = await hashPassword(PASSWORD);
  const profileConfigJson = JSON.stringify(buildFounderProfileConfig());
  const badgesJson = JSON.stringify(ALL_OFFICIAL_BADGES);

  const existingRes = await db.query(
    "SELECT id, uid FROM member_accounts WHERE LOWER(username) = $1 OR LOWER(profile_slug) = $2 LIMIT 1",
    [USERNAME, PROFILE_SLUG]
  );

  let memberId;
  if (existingRes.rows.length > 0) {
    memberId = existingRes.rows[0].id;
    await db.query(
      `UPDATE member_accounts
       SET username = $1,
           profile_slug = $2,
           email = $3,
           password_hash = $4,
           password_salt = $5,
           is_active = TRUE,
           is_banned = FALSE,
           banned_reason = '',
           plan = 'premium',
           staff_role = 'founder',
           max_storage_mb = 500,
           official_badges = $6::jsonb,
           hidden_badges = '[]'::jsonb,
           discord_verified = TRUE,
           discord_verified_id = COALESCE(NULLIF(discord_verified_id, ''), '100000000000000001'),
           discord_username = $7,
           discord_in_guild = TRUE,
           discord_connected_at = COALESCE(discord_connected_at, NOW()),
           updated_at = NOW()
       WHERE id = $8`,
      [USERNAME, PROFILE_SLUG, EMAIL, memberHash, memberSalt, badgesJson, USERNAME, memberId]
    );
  } else {
    memberId = `mem_${crypto.randomBytes(8).toString("hex")}`;
    const uidOneRes = await db.query("SELECT id FROM member_accounts WHERE uid = 1 LIMIT 1");
    let nextUid = 1;
    if (uidOneRes.rows.length > 0) {
      const maxRes = await db.query("SELECT COALESCE(MAX(uid), 0) + 1 AS next_uid FROM member_accounts");
      nextUid = Number(maxRes.rows[0]?.next_uid || 1);
    }

    await db.query(
      `INSERT INTO member_accounts (
         id, uid, username, profile_slug, email, password_hash, password_salt,
         is_active, is_banned, plan, staff_role, max_storage_mb,
         official_badges, hidden_badges,
         discord_verified, discord_verified_id, discord_username, discord_in_guild, discord_connected_at,
         draft_config, published_config
       ) VALUES (
         $1, $2, $3, $4, $5, $6, $7,
         TRUE, FALSE, 'premium', 'founder', 500,
         $8::jsonb, '[]'::jsonb,
         TRUE, '100000000000000001', $9, TRUE, NOW(),
         $10::jsonb, $10::jsonb
       )`,
      [
        memberId,
        nextUid,
        USERNAME,
        PROFILE_SLUG,
        EMAIL,
        memberHash,
        memberSalt,
        badgesJson,
        USERNAME,
        profileConfigJson,
      ]
    );
  }

  await db.close();
  console.log(`Seeded local founder member (${memberId}) and owner_account in ${pgDir}`);
  console.log(`Login: username="${USERNAME}" | password="${PASSWORD}" | slug="/${PROFILE_SLUG}"`);
}

main().catch((err) => {
  console.error("Failed to seed local founder:", err);
  process.exit(1);
});
