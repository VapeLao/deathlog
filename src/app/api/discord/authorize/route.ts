import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMember } from "@/lib/member-auth";
import {
  buildDiscordAuthorizeUrl,
  DISCORD_CONNECT_STATE_COOKIE,
  generateOAuthState,
  getDiscordOAuthEnv,
} from "@/lib/discord-oauth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const env = getDiscordOAuthEnv(req);
  const member = await getAuthenticatedMember();

  if (!member) {
    return NextResponse.redirect(new URL("/login?next=/settings", env.origin));
  }

  if (!env.clientId || !env.clientSecret) {
    return NextResponse.redirect(new URL("/settings?discord=not_configured", env.origin));
  }

  const state = generateOAuthState();
  const authUrl = buildDiscordAuthorizeUrl({
    clientId: env.clientId,
    redirectUri: env.redirectUri,
    state,
    includeEmail: false,
  });

  const res = NextResponse.redirect(authUrl);
  res.cookies.set(DISCORD_CONNECT_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/discord",
    maxAge: 600,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
