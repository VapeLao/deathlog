import { NextRequest, NextResponse } from "next/server";
import { timingSafeStringEqual } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getBotApiSecret } from "@/lib/discord-oauth";

const NO_STORE = { "Cache-Control": "no-store" };
const V2_CLEANUP_FLAG = "profiles_v2_bare_links_reactions";

function verifyBotAuth(req: NextRequest): NextResponse | null {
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
    return NextResponse.json(
      { error: "Unauthorized bot token." },
      { status: 401, headers: NO_STORE }
    );
  }
  return null;
}

async function ensureTables() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS discord_announced_profiles (
      member_id TEXT PRIMARY KEY,
      profile_slug TEXT NOT NULL,
      announced_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS discord_bot_flags (
      flag_key TEXT PRIMARY KEY,
      done_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  return db;
}

export async function GET(req: NextRequest) {
  const authErr = verifyBotAuth(req);
  if (authErr) return authErr;

  const db = await ensureTables();

  const flagRes = await db.query<{ flag_key: string }>(
    `SELECT flag_key FROM discord_bot_flags WHERE flag_key = $1`,
    [V2_CLEANUP_FLAG]
  );
  const needsV2Cleanup = flagRes.rows.length === 0;

  const res = await db.query<{
    id: string;
    uid: number | null;
    profile_slug: string;
    discord_verified_id: string;
  }>(
    `SELECT m.id, m.uid, m.profile_slug, m.discord_verified_id
     FROM member_accounts m
     LEFT JOIN discord_announced_profiles a ON a.member_id = m.id
     WHERE a.member_id IS NULL
       AND m.is_active = TRUE
       AND m.is_banned = FALSE
       AND m.discord_verified = TRUE
       AND m.discord_in_guild = TRUE
       AND m.profile_slug <> ''
     ORDER BY m.uid ASC NULLS LAST, m.created_at ASC
     LIMIT 25`
  );

  const profiles = res.rows.map((row) => ({
    memberId: row.id,
    uid: row.uid,
    slug: row.profile_slug,
    url: `https://deathlog.lol/${row.profile_slug}`,
    discordUserId: row.discord_verified_id || "",
  }));

  return NextResponse.json({ ok: true, needsV2Cleanup, profiles }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  const authErr = verifyBotAuth(req);
  if (authErr) return authErr;

  const body = await req.json().catch(() => null);
  const db = await ensureTables();

  // One-time cleanup flag so the bot wipes old embeds and reposts clean bare links with reactions
  if (body?.resetForV2 === true) {
    await db.query(`DELETE FROM discord_announced_profiles`);
    await db.query(
      `INSERT INTO discord_bot_flags (flag_key, done_at) VALUES ($1, NOW()) ON CONFLICT (flag_key) DO NOTHING`,
      [V2_CLEANUP_FLAG]
    );
    return NextResponse.json({ ok: true, reset: true }, { headers: NO_STORE });
  }

  const items = Array.isArray(body?.items) ? body.items.slice(0, 50) : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "No items provided." }, { status: 400, headers: NO_STORE });
  }

  let marked = 0;
  for (const item of items) {
    const memberId = typeof item?.memberId === "string" ? item.memberId.trim() : "";
    const slug = typeof item?.slug === "string" ? item.slug.trim() : "";
    if (!memberId || !slug) continue;
    await db.query(
      `INSERT INTO discord_announced_profiles (member_id, profile_slug, announced_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (member_id) DO NOTHING`,
      [memberId, slug]
    );
    marked++;
  }

  return NextResponse.json({ ok: true, marked }, { headers: NO_STORE });
}
