import { NextRequest, NextResponse } from "next/server";
import { timingSafeStringEqual } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { OFFICIAL_BADGE_IDS, OfficialBadgeId } from "@/lib/badges";
import { getBotApiSecret } from "@/lib/discord-oauth";
import type { DiscordPresenceData } from "@/lib/types";

const NO_STORE = { "Cache-Control": "no-store" };

interface BotPresenceItem {
  discordUserId: string;
  isInGuild?: boolean;
  isBoosting?: boolean;
  hasPremiumRole?: boolean;
  roleBadges?: string[];
  presence: DiscordPresenceData;
}

function parseBadges(raw: unknown): OfficialBadgeId[] {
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

/**
 * Secured Bot Presence Ingestion Endpoint:
 * The DEATHLOG Discord Bot pushes live presence snapshots from your Discord server
 * (`presenceUpdate`, `guildMemberUpdate`, and startup sync) to PostgreSQL so the
 * website renders real-time Discord status, Spotify, games & decorations with ZERO
 * dependency on third-party Lanyard servers.
 *
 * Also auto-syncs the official "booster" badge whenever a verified member starts/stops boosting!
 */
export async function POST(req: NextRequest) {
  const secret = getBotApiSecret();
  if (secret.length < 16) {
    return NextResponse.json(
      { error: "DISCORD_BOT_API_SECRET is not configured." },
      { status: 503, headers: NO_STORE }
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token || !timingSafeStringEqual(token, secret)) {
    return NextResponse.json({ error: "Unauthorized bot token." }, { status: 401, headers: NO_STORE });
  }

  const body = await req.json().catch(() => null);
  const rawItems: BotPresenceItem[] = Array.isArray(body?.items)
    ? body.items.slice(0, 100)
    : body?.discordUserId && body?.presence
      ? [body as BotPresenceItem]
      : [];

  if (rawItems.length === 0) {
    return NextResponse.json({ error: "No presence items provided." }, { status: 400, headers: NO_STORE });
  }

  const db = await getDb();
  let updated = 0;
  const desiredRoles: Array<{
    discordUserId: string;
    badges: OfficialBadgeId[];
    isPremium: boolean;
    siteRole: string;
  }> = [];

  for (const item of rawItems) {
    const uid = typeof item?.discordUserId === "string" ? item.discordUserId.trim() : "";
    if (!/^\d{17,20}$/.test(uid) || !item.presence || typeof item.presence !== "object") {
      continue;
    }

    const isInGuild = item.isInGuild !== false;
    const isBoosting = Boolean(item.isBoosting);
    const sanitizedPayload: DiscordPresenceData = {
      ...item.presence,
      ok: isInGuild ? Boolean(item.presence.ok) : false,
      userId: uid,
    };

    await db.query(
      `INSERT INTO discord_presence_cache (discord_user_id, payload, is_in_guild, is_boosting, updated_at)
       VALUES ($1, $2::jsonb, $3, $4, NOW())
       ON CONFLICT (discord_user_id) DO UPDATE
       SET payload = EXCLUDED.payload,
           is_in_guild = EXCLUDED.is_in_guild,
           is_boosting = EXCLUDED.is_boosting,
           updated_at = NOW()`,
      [uid, JSON.stringify(sanitizedPayload), isInGuild, isBoosting]
    );
    updated++;

    // Sync membership status, Discord username/avatar, Server Booster & role-mapped official badges
    const mRes = await db.query<{
      id: string;
      official_badges: unknown;
      plan: string;
      staff_role: string;
    }>(
      `SELECT id, official_badges, plan, staff_role
       FROM member_accounts
       WHERE discord_verified = TRUE AND discord_verified_id = $1`,
      [uid]
    );

    const roleBadgeSet = Array.isArray(item.roleBadges)
      ? new Set(parseBadges(item.roleBadges))
      : null;

    for (const m of mRes.rows) {
      const current = parseBadges(m.official_badges);
      const nextSet = new Set<OfficialBadgeId>(current);

      if (typeof item.isBoosting === "boolean") {
        if (isInGuild && isBoosting) nextSet.add("booster");
        else nextSet.delete("booster");
      }

      if (roleBadgeSet) {
        // Sync role-managed badges (never revoke DB-earned 'early' or 'recruiter')
        for (const roleManaged of [
          "founder",
          "early",
          "developer",
          "staff",
          "donor",
          "verified",
          "christmas",
          "iphone",
          "android",
        ] as OfficialBadgeId[]) {
          if (isInGuild && roleBadgeSet.has(roleManaged)) {
            if (roleManaged === "iphone" && nextSet.has("android")) continue;
            if (roleManaged === "android" && nextSet.has("iphone")) continue;
            nextSet.add(roleManaged);
          }
        }
        if (isInGuild && roleBadgeSet.has("booster")) {
          nextSet.add("booster");
        }
      }

      const grantPremiumFromRole = Boolean(isInGuild && item.hasPremiumRole === true);
      const nextBadges = Array.from(nextSet);
      const isPremiumNow = m.plan === "premium" || grantPremiumFromRole;

      await db.query(
        `UPDATE member_accounts
         SET discord_in_guild = $1,
             discord_username = CASE WHEN $2 <> '' THEN $2 ELSE discord_username END,
             discord_avatar_url = CASE WHEN $3 <> '' THEN $3 ELSE discord_avatar_url END,
             official_badges = $4::jsonb,
             plan = CASE WHEN $6 = TRUE THEN 'premium' ELSE plan END,
             max_storage_mb = CASE WHEN $6 = TRUE AND max_storage_mb < 25 THEN 25 ELSE max_storage_mb END,
             updated_at = NOW()
         WHERE id = $5`,
        [
          isInGuild,
          typeof item.presence.username === "string" ? item.presence.username.slice(0, 64) : "",
          typeof item.presence.avatarUrl === "string" ? item.presence.avatarUrl.slice(0, 300) : "",
          JSON.stringify(nextBadges),
          m.id,
          grantPremiumFromRole,
        ]
      );

      if (isInGuild) {
        desiredRoles.push({
          discordUserId: uid,
          badges: nextBadges,
          isPremium: isPremiumNow,
          siteRole: m.staff_role || "none",
        });
      }
    }
  }

  return NextResponse.json({ ok: true, updated, desiredRoles }, { headers: NO_STORE });
}
