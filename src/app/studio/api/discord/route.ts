import { NextRequest, NextResponse } from "next/server";
import { fetchDiscordPresence } from "@/lib/discord";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getMemberBootstrap } from "@/lib/member-store";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!(await checkDistributedRateLimit(`studio-discord:${member.id}`, 20, 60_000))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }

  const boot = await getMemberBootstrap(member.id);
  const targetUserId = boot?.discordVerifiedId || boot?.published.discord.userId || "";
  if (!targetUserId) {
    return NextResponse.json({ ok: false, disabled: true });
  }

  // Only allow fetching the authenticated member's own linked Discord presence (no arbitrary userId or cache bypass)
  const presence = await fetchDiscordPresence(targetUserId, false);
  return NextResponse.json(presence, {
    headers: { "Cache-Control": "no-store" },
  });
}
