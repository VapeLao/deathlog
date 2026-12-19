import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp } from "@/lib/auth";
import {
  createMemberSession,
  getAuthenticatedMember,
  MEMBER_COOKIE_PATH,
  MEMBER_SESSION_COOKIE_NAME,
} from "@/lib/member-auth";
import { getDb } from "@/lib/db";
import {
  findExistingOAuthMember,
  linkMemberDiscordOAuth,
  recordMemberReferral,
} from "@/lib/member-store";
import {
  OAUTH_PENDING_COOKIE_NAME,
  signPendingOAuth,
} from "@/lib/oauth-pending";
import { resolveDiscordGuildMembership } from "@/lib/discord-oauth";
import { sanitizeNextPath } from "@/lib/safe-next";

export const dynamic = "force-dynamic";

type Provider = "google" | "discord";

function getSiteOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\//i.test(configured)) {
    const reqHost = req.headers.get("host") || "";
    if (!reqHost.includes("localhost") && !reqHost.includes("127.0.0.1")) {
      return configured;
    }
  }
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

function redirectToLogin(origin: string, error: string, nextPath: string) {
  const url = new URL("/login", origin);
  url.searchParams.set("oauth_error", error);
  if (nextPath) url.searchParams.set("next", nextPath);
  return NextResponse.redirect(url);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const provider = rawProvider.toLowerCase() as Provider;
  const origin = getSiteOrigin(req);
  const pendingNext = sanitizeNextPath(req.cookies.get("dl_oauth_next")?.value);

  if (provider !== "google" && provider !== "discord") {
    return redirectToLogin(origin, "invalid_provider", pendingNext);
  }

  const code = req.nextUrl.searchParams.get("code") || "";
  const state = req.nextUrl.searchParams.get("state") || "";
  const storedState = req.cookies.get(`dl_oauth_state_${provider}`)?.value || "";

  if (!code || !state || !storedState) {
    return redirectToLogin(origin, "cancelled", pendingNext);
  }

  // Constant-time CSRF state comparison
  const a = Buffer.from(state);
  const b = Buffer.from(storedState);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return redirectToLogin(origin, "invalid_state", pendingNext);
  }

  const clientId =
    provider === "google"
      ? process.env.GOOGLE_CLIENT_ID?.trim()
      : process.env.DISCORD_CLIENT_ID?.trim();
  const clientSecret =
    provider === "google"
      ? process.env.GOOGLE_CLIENT_SECRET?.trim()
      : process.env.DISCORD_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    const setupUrl = new URL("/login", origin);
    setupUrl.searchParams.set("oauth_setup", provider);
    if (pendingNext) setupUrl.searchParams.set("next", pendingNext);
    return NextResponse.redirect(setupUrl);
  }

  const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;

  try {
    let subject = "";
    let email = "";
    let suggestedName = "";
    let displayName = "";
    let avatarUrl = "";
    let discordUserId = "";
    let discordAccessToken = "";
    let discordUsername = "";

    if (provider === "google") {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) throw new Error("google_token_exchange_failed");
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) throw new Error("google_missing_token");

      const userRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (!userRes.ok) throw new Error("google_userinfo_failed");
      const info = (await userRes.json()) as {
        sub?: string;
        email?: string;
        email_verified?: boolean;
        name?: string;
        picture?: string;
      };
      if (!info.sub) throw new Error("google_missing_sub");

      subject = info.sub;
      email = info.email_verified && info.email ? info.email.toLowerCase() : "";
      displayName = info.name || email.split("@")[0] || "member";
      suggestedName = (email.split("@")[0] || info.name || "member").toLowerCase();
      avatarUrl = info.picture || "";
    } else {
      const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
        }),
      });
      if (!tokenRes.ok) throw new Error("discord_token_exchange_failed");
      const tokenJson = (await tokenRes.json()) as { access_token?: string };
      if (!tokenJson.access_token) throw new Error("discord_missing_token");

      const userRes = await fetch("https://discord.com/api/users/@me", {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      });
      if (!userRes.ok) throw new Error("discord_userinfo_failed");
      const info = (await userRes.json()) as {
        id?: string;
        username?: string;
        global_name?: string;
        email?: string;
        verified?: boolean;
        avatar?: string;
      };
      if (!info.id) throw new Error("discord_missing_id");

      subject = info.id;
      discordUserId = info.id;
      discordAccessToken = tokenJson.access_token;
      discordUsername = info.username || "member";
      email = info.verified && info.email ? info.email.toLowerCase() : "";
      displayName = info.global_name || info.username || "member";
      suggestedName = (info.username || "member").toLowerCase();
      if (info.avatar) {
        const ext = info.avatar.startsWith("a_") ? "gif" : "png";
        avatarUrl = `https://cdn.discordapp.com/avatars/${info.id}/${info.avatar}.${ext}?size=256`;
      }
    }

    const preferredHandle = (req.cookies.get("dl_oauth_handle")?.value || "")
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, "")
      .slice(0, 32);

    // Resolve Discord guild membership upfront so both existing & new users get accurate status
    let discordInGuild = false;
    if (provider === "discord" && discordUserId && discordAccessToken) {
      const botToken = process.env.DISCORD_BOT_TOKEN?.trim() || "";
      const guildId = process.env.DISCORD_GUILD_ID?.trim() || "";
      const membership = await resolveDiscordGuildMembership({
        accessToken: discordAccessToken,
        userId: discordUserId,
        guildId,
        botToken,
      });
      discordInGuild = membership.inGuild;
    }

    // If the user is ALREADY signed in (e.g. clicking "Connect Google" or "Connect Discord" in /settings),
    // LINK the provider directly to their existing account instead of sending them to /choose-username!
    const currentMember = await getAuthenticatedMember();
    if (currentMember) {
      const db = await getDb();
      if (provider === "google") {
        // Ensure this Google email/subject is not already owned by a different account
        const conflict = await db.query<{ id: string }>(
          `SELECT id FROM member_accounts
           WHERE id <> $1 AND ((oauth_provider = 'google' AND oauth_subject = $2) OR ($3 <> '' AND LOWER(email) = $3))
           LIMIT 1`,
          [currentMember.id, subject, email]
        );
        if (conflict.rows[0]) {
          return NextResponse.redirect(
            new URL("/settings?oauth_error=already_linked_to_another_account", origin)
          );
        }
        await db.query(
          `UPDATE member_accounts
           SET email = COALESCE(NULLIF($2, ''), email),
               oauth_provider = CASE WHEN oauth_provider = '' OR oauth_provider IS NULL THEN 'google' ELSE oauth_provider END,
               oauth_subject = CASE WHEN oauth_subject = '' OR oauth_subject IS NULL THEN $3 ELSE oauth_subject END,
               updated_at = NOW()
           WHERE id = $1`,
          [currentMember.id, email, subject]
        );
      } else if (provider === "discord" && discordUserId) {
        await linkMemberDiscordOAuth(currentMember.id, {
          discordUserId,
          discordUsername,
          discordAvatarUrl: avatarUrl,
          inGuild: discordInGuild,
        }).catch(() => {});
      }

      const linkedRes = NextResponse.redirect(
        new URL(pendingNext || `/settings?${provider}=connected`, origin)
      );
      linkedRes.headers.set("Cache-Control", "no-store");
      linkedRes.cookies.set(`dl_oauth_state_${provider}`, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/auth/oauth",
        maxAge: 0,
      });
      return linkedRes;
    }

    const existingMember = await findExistingOAuthMember({
      provider,
      subject,
      email,
      discordUserId,
    });

    const refSlug = req.cookies.get("dl_oauth_ref")?.value || "";

    // New user via Google or Discord -> let them choose their own exact username on /choose-username!
    if (!existingMember) {
      const pendingToken = signPendingOAuth({
        provider,
        subject,
        email,
        displayName,
        suggestedName: preferredHandle.length >= 2 ? preferredHandle : suggestedName,
        avatarUrl,
        discordUserId: discordUserId || undefined,
        discordUsername: discordUsername || undefined,
        discordInGuild,
        refSlug: refSlug || undefined,
        nextPath: pendingNext || "/overview",
      });

      const pendingRes = NextResponse.redirect(new URL("/choose-username", origin));
      pendingRes.headers.set("Cache-Control", "no-store");
      pendingRes.cookies.set(OAUTH_PENDING_COOKIE_NAME, pendingToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 60 * 15,
      });
      pendingRes.cookies.set(`dl_oauth_state_${provider}`, "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/auth/oauth",
        maxAge: 0,
      });
      pendingRes.cookies.set("dl_oauth_ref", "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/auth/oauth",
        maxAge: 0,
      });
      pendingRes.cookies.set("dl_oauth_next", "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/auth/oauth",
        maxAge: 0,
      });
      pendingRes.cookies.set("dl_oauth_handle", "", {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/auth/oauth",
        maxAge: 0,
      });
      return pendingRes;
    }

    const member = existingMember;

    if (provider === "discord" && discordUserId) {
      await linkMemberDiscordOAuth(member.id, {
        discordUserId,
        discordUsername,
        discordAvatarUrl: avatarUrl,
        inGuild: discordInGuild,
      }).catch(() => {});
    }

    if (refSlug) {
      await recordMemberReferral(member.id, refSlug, getClientIp(req)).catch(() => {});
    }

    const rawToken = await createMemberSession(member.id, req.headers.get("user-agent") || "");

    const res = NextResponse.redirect(new URL(pendingNext || "/overview", origin));
    res.headers.set("Cache-Control", "no-store");
    res.cookies.set("dl_oauth_ref", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth/oauth",
      maxAge: 0,
    });
    res.cookies.set("dl_oauth_next", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth/oauth",
      maxAge: 0,
    });
    res.cookies.set(`dl_oauth_state_${provider}`, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth/oauth",
      maxAge: 0,
    });
    res.cookies.set("dl_oauth_handle", "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth/oauth",
      maxAge: 0,
    });
    res.cookies.set(MEMBER_SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: MEMBER_COOKIE_PATH,
      maxAge: 14 * 86400,
    });
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "oauth_failed";
    const codeParam = msg.includes("paused") ? "signups_paused" : "oauth_failed";
    return redirectToLogin(origin, codeParam, pendingNext);
  }
}
