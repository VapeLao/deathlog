import { NextResponse } from "next/server";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getMemberBootstrap } from "@/lib/member-store";
import { isDiscordOAuthConfigured } from "@/lib/discord-oauth";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const boot = await getMemberBootstrap(member.id);
  if (!boot) {
    return NextResponse.json({ error: "Account not found" }, { status: 404, headers: NO_STORE });
  }

  return NextResponse.json(
    {
      connected: boot.discordVerified,
      discordUserId: boot.discordVerifiedId,
      discordUsername: boot.discordUsername,
      discordAvatarUrl: boot.discordAvatarUrl,
      inGuild: boot.discordInGuild,
      connectedAt: boot.discordConnectedAt,
      oauthConfigured: isDiscordOAuthConfigured(),
    },
    { headers: NO_STORE }
  );
}
