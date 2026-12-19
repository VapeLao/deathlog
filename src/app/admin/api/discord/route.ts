import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedOwner } from "@/lib/auth";
import { fetchDiscordPresence } from "@/lib/discord";
import { getPublishedProfile } from "@/lib/profile-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const overrideId = req.nextUrl.searchParams.get("userId")?.trim();
  const bypassCache = req.nextUrl.searchParams.get("fresh") === "1";

  let targetUserId = overrideId || "";
  if (!targetUserId) {
    const { config } = await getPublishedProfile();
    if (!config.discord.enabled || !config.discord.userId) {
      return NextResponse.json({ ok: false, disabled: true });
    }
    targetUserId = config.discord.userId;
  }

  const presence = await fetchDiscordPresence(targetUserId, bypassCache);
  return NextResponse.json(presence, {
    headers: { "Cache-Control": "no-store" },
  });
}
