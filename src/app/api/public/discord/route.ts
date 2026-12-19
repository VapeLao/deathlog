import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";
import { fetchDiscordPresence } from "@/lib/discord";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getPublishedMemberBySlug } from "@/lib/member-store";
import { getPublishedProfile } from "@/lib/profile-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  // Profiles are members-only, so live Discord presence is members-only too.
  const viewer = await getAuthenticatedMember();
  if (!viewer) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`pub-disc:${ip}`, 30, 60_000)) {
    return NextResponse.json(
      { ok: false, error: "Rate limit exceeded" },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  const profileSlug = req.nextUrl.searchParams.get("profile")?.trim().toLowerCase() || "";
  const cacheHeaders = { "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate" };

  let discordUserId = "";
  let discordEnabled = false;

  if (profileSlug) {
    const member = await getPublishedMemberBySlug(profileSlug);
    if (!member) {
      return NextResponse.json({ ok: false, disabled: true }, { headers: cacheHeaders });
    }
    discordEnabled = member.config.discord.enabled;
    discordUserId = member.config.discord.userId;
  } else {
    const { config } = await getPublishedProfile();
    discordEnabled = config.discord.enabled;
    discordUserId = config.discord.userId;
  }

  if (!discordEnabled || !discordUserId) {
    return NextResponse.json({ ok: false, disabled: true }, { headers: cacheHeaders });
  }

  const presence = await fetchDiscordPresence(discordUserId, false);
  return NextResponse.json(presence, { headers: cacheHeaders });
}
