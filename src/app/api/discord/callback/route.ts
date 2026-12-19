import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { linkMemberDiscordOAuth } from "@/lib/member-store";
import {
  DISCORD_CONNECT_STATE_COOKIE,
  exchangeDiscordCode,
  fetchDiscordIdentity,
  getDiscordOAuthEnv,
  resolveDiscordGuildMembership,
  verifyOAuthState,
} from "@/lib/discord-oauth";

export const dynamic = "force-dynamic";

function redirectSettings(origin: string, status: string, extra?: Record<string, string>) {
  const url = new URL("/settings", origin);
  url.searchParams.set("discord", status);
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      url.searchParams.set(k, v);
    }
  }
  const res = NextResponse.redirect(url);
  res.cookies.set(DISCORD_CONNECT_STATE_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/discord",
    maxAge: 0,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export async function GET(req: NextRequest) {
  const env = getDiscordOAuthEnv(req);
  const member = await getAuthenticatedMember();

  if (!member) {
    return NextResponse.redirect(new URL("/login?next=/settings", env.origin));
  }

  const oauthError = req.nextUrl.searchParams.get("error");
  if (oauthError) {
    return redirectSettings(env.origin, "cancelled");
  }

  const code = req.nextUrl.searchParams.get("code") || "";
  const state = req.nextUrl.searchParams.get("state") || "";
  const storedState = req.cookies.get(DISCORD_CONNECT_STATE_COOKIE)?.value || "";

  if (!code || !state || !storedState) {
    return redirectSettings(env.origin, "cancelled");
  }

  if (!verifyOAuthState(state, storedState)) {
    return redirectSettings(env.origin, "invalid_state");
  }

  if (!env.clientId || !env.clientSecret) {
    return redirectSettings(env.origin, "not_configured");
  }

  try {
    // 1. Exchange authorization code for user access token
    const token = await exchangeDiscordCode({
      code,
      clientId: env.clientId,
      clientSecret: env.clientSecret,
      redirectUri: env.redirectUri,
    });

    // 2. Fetch authenticated Discord user identity
    const identity = await fetchDiscordIdentity(token.accessToken);

    // 3. Verify official server membership via GET /users/@me/guilds (and auto-join if configured)
    const membership = await resolveDiscordGuildMembership({
      accessToken: token.accessToken,
      userId: identity.id,
      guildId: env.guildId,
      botToken: env.botToken,
    });

    // 4. Link Discord account securely (prevents duplicate account linking)
    const linkRes = await linkMemberDiscordOAuth(member.id, {
      discordUserId: identity.id,
      discordUsername: identity.username,
      discordAvatarUrl: identity.avatarUrl,
      inGuild: membership.inGuild,
    });

    if (!linkRes.ok) {
      return redirectSettings(env.origin, linkRes.code);
    }

    if (membership.inGuild) {
      return redirectSettings(env.origin, "connected", {
        joined: membership.alreadyMember ? "existing" : "new",
      });
    }

    if (membership.pendingJoin) {
      return redirectSettings(env.origin, "pending_join");
    }

    if (membership.joinAttempted && !membership.joinOk) {
      return redirectSettings(env.origin, "join_failed", {
        reason: membership.errorCode || "discord_error",
      });
    }

    return redirectSettings(env.origin, "not_in_guild");
  } catch {
    return redirectSettings(env.origin, "failed");
  }
}
