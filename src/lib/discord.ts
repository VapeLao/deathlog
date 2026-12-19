import { getDb } from "./db";
import { DiscordPresenceData } from "./types";

const OFFICIAL_DISCORD_INVITE = "discord.gg/rJCVxDmkm";

interface PresenceCacheEntry {
  data: DiscordPresenceData;
  fetchedAt: number;
}

interface GuildMemberCacheEntry {
  inGuild: boolean;
  fetchedAt: number;
}

const presenceCache = new Map<string, PresenceCacheEntry>();
const guildMemberCache = new Map<string, GuildMemberCacheEntry>();
const CACHE_TTL_MS = 2_000;
const GUILD_CHECK_TTL_MS = 30_000;
const DB_PRESENCE_MAX_AGE_MS = 1000 * 60 * 60 * 24; // 24h fallback freshness

/**
 * 1) Primary source: real-time presence pushed directly by the official DEATHLOG Discord Bot
 *    running inside your Discord server (stored in PostgreSQL `discord_presence_cache`).
 */
async function readBotPresenceFromDb(
  userId: string
): Promise<{ found: boolean; isInGuild: boolean; data?: DiscordPresenceData }> {
  try {
    const db = await getDb();
    const res = await db.query<{
      payload: unknown;
      is_in_guild: boolean;
      updated_at: string;
    }>(
      `SELECT payload, is_in_guild, updated_at
       FROM discord_presence_cache
       WHERE discord_user_id = $1
       LIMIT 1`,
      [userId]
    );
    const row = res.rows[0];
    if (!row) return { found: false, isInGuild: true };

    const age = Date.now() - new Date(row.updated_at).getTime();
    if (age > DB_PRESENCE_MAX_AGE_MS) {
      return { found: false, isInGuild: row.is_in_guild };
    }

    if (!row.is_in_guild) {
      return { found: true, isInGuild: false };
    }

    const parsed =
      typeof row.payload === "string"
        ? (JSON.parse(row.payload) as DiscordPresenceData)
        : (row.payload as DiscordPresenceData);

    if (parsed && typeof parsed === "object" && parsed.ok) {
      return { found: true, isInGuild: true, data: parsed };
    }
    return { found: false, isInGuild: row.is_in_guild };
  } catch {
    return { found: false, isInGuild: true };
  }
}

/**
 * When DISCORD_BOT_TOKEN and DISCORD_GUILD_ID are configured, enforces that the user
 * is an active member of the official DEATHLOG Discord server before syncing presence.
 */
async function checkDeathlogGuildMembership(
  userId: string,
  bypassCache: boolean
): Promise<{ checked: boolean; inGuild: boolean }> {
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  if (!botToken || !guildId) {
    return { checked: false, inGuild: true };
  }

  const cached = guildMemberCache.get(userId);
  if (!bypassCache && cached && Date.now() - cached.fetchedAt < GUILD_CHECK_TTL_MS) {
    return { checked: true, inGuild: cached.inGuild };
  }

  try {
    const res = await fetch(
      `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(userId)}`,
      {
        headers: {
          Authorization: `Bot ${botToken}`,
          Accept: "application/json",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );

    if (res.ok) {
      guildMemberCache.set(userId, { inGuild: true, fetchedAt: Date.now() });
      return { checked: true, inGuild: true };
    }
    if (res.status === 404) {
      guildMemberCache.set(userId, { inGuild: false, fetchedAt: Date.now() });
      return { checked: true, inGuild: false };
    }
    return { checked: false, inGuild: true };
  } catch {
    return { checked: false, inGuild: true };
  }
}

export async function fetchDiscordPresence(
  userId: string,
  bypassCache = false
): Promise<DiscordPresenceData> {
  const cleanId = userId.trim();
  if (!/^\d{17,20}$/.test(cleanId)) {
    return {
      ok: false,
      error: "Invalid Discord User ID.",
      userId: cleanId,
      username: "",
      displayName: "",
      avatarUrl: "",
      status: "offline",
    };
  }

  const cached = presenceCache.get(cleanId);
  if (!bypassCache && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
    return cached.data;
  }

  // 1) Serve live presence directly from our own DEATHLOG Discord Bot cache if available
  const botSnap = await readBotPresenceFromDb(cleanId);
  if (botSnap.found) {
    if (!botSnap.isInGuild) {
      return {
        ok: false,
        needsLanyardJoin: true,
        error: `You must be inside the official DEATHLOG Discord server (${OFFICIAL_DISCORD_INVITE}) to display live presence.`,
        userId: cleanId,
        username: "",
        displayName: "",
        avatarUrl: "",
        status: "offline",
      };
    }
    if (botSnap.data) {
      presenceCache.set(cleanId, { data: botSnap.data, fetchedAt: Date.now() });
      return botSnap.data;
    }
  }

  // 2) Enforce official DEATHLOG Discord server membership when bot credentials are configured
  const guildCheck = await checkDeathlogGuildMembership(cleanId, bypassCache);
  if (guildCheck.checked && !guildCheck.inGuild) {
    return {
      ok: false,
      needsLanyardJoin: true,
      error: `You must join the official DEATHLOG Discord server (${OFFICIAL_DISCORD_INVITE}) first to activate live presence.`,
      userId: cleanId,
      username: "",
      displayName: "",
      avatarUrl: "",
      status: "offline",
    };
  }

  // 3) Exclusively powered by our own DEATHLOG Discord Bot in our official server (no third-party Lanyard)
  return {
    ok: false,
    needsLanyardJoin: true,
    error: `Join the official DEATHLOG Discord server (${OFFICIAL_DISCORD_INVITE}) so our official bot can sync your live status, activities & Spotify in real time.`,
    userId: cleanId,
    username: "",
    displayName: "",
    avatarUrl: "",
    status: "offline",
  };
}
