import { NextRequest, NextResponse } from "next/server";
import { timingSafeStringEqual } from "@/lib/auth";
import { verifyDiscordLinkCodeByBot } from "@/lib/member-store";
import { getBotApiSecret } from "@/lib/discord-oauth";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Secured Discord Bot Webhook Endpoint:
 * Your DEATHLOG Discord server bot calls POST /api/bot/verify-discord
 * with header `Authorization: Bearer <DISCORD_BOT_API_SECRET>`
 * and body `{ "code": "DL-XXXXXX", "discordUserId": "123456789012345678" }`
 * when a member runs `/verify DL-XXXXXX` inside your Discord server.
 *
 * Returns `{ ok: true, uid, username, profileSlug, officialBadges }` so your bot
 * can also sync their official deathlog.lol badges as Discord roles.
 */
export async function POST(req: NextRequest) {
  const secret = getBotApiSecret();
  if (secret.length < 16) {
    return NextResponse.json(
      { error: "DISCORD_BOT_API_SECRET is not configured on the server." },
      { status: 503, headers: NO_STORE }
    );
  }

  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token || !timingSafeStringEqual(token, secret)) {
    return NextResponse.json({ error: "Unauthorized bot token." }, { status: 401, headers: NO_STORE });
  }

  const body = await req.json().catch(() => null);
  const code = typeof body?.code === "string" ? body.code : "";
  const discordUserId = typeof body?.discordUserId === "string" ? body.discordUserId : "";

  const result = await verifyDiscordLinkCodeByBot(code, discordUserId);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE });
  }

  return NextResponse.json(
    {
      ok: true,
      uid: result.uid,
      username: result.username,
      profileSlug: result.profileSlug,
      officialBadges: result.officialBadges,
    },
    { headers: NO_STORE }
  );
}
