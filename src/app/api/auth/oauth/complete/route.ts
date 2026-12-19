import { NextRequest, NextResponse } from "next/server";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import {
  createMemberSession,
  MEMBER_COOKIE_PATH,
  MEMBER_SESSION_COOKIE_NAME,
} from "@/lib/member-auth";
import {
  findOrCreateOAuthMember,
  linkMemberDiscordOAuth,
  recordMemberReferral,
} from "@/lib/member-store";
import {
  OAUTH_PENDING_COOKIE_NAME,
  verifyPendingOAuth,
} from "@/lib/oauth-pending";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET(req: NextRequest) {
  const pending = verifyPendingOAuth(req.cookies.get(OAUTH_PENDING_COOKIE_NAME)?.value);
  if (!pending) {
    return NextResponse.json({ ok: false, error: "Session expired." }, { status: 401, headers: NO_STORE });
  }
  return NextResponse.json(
    {
      ok: true,
      provider: pending.provider,
      displayName: pending.displayName,
      avatarUrl: pending.avatarUrl,
      suggestedName: pending.suggestedName,
    },
    { headers: NO_STORE }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin." }, { status: 403, headers: NO_STORE });
  }

  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`oauth-complete:${ip}`, 12, 10 * 60_000))) {
    return NextResponse.json({ error: "Too many attempts. Slow down." }, { status: 429, headers: NO_STORE });
  }

  const pending = verifyPendingOAuth(req.cookies.get(OAUTH_PENDING_COOKIE_NAME)?.value);
  if (!pending) {
    return NextResponse.json(
      { error: "Your sign-up session expired. Please sign in again." },
      { status: 401, headers: NO_STORE }
    );
  }

  const body = (await req.json().catch(() => null)) as { username?: unknown } | null;
  const chosenUsername =
    typeof body?.username === "string"
      ? body.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "")
      : "";

  if (chosenUsername.length < 2 || chosenUsername.length > 32) {
    return NextResponse.json(
      { error: "Username must be between 2 and 32 characters." },
      { status: 400, headers: NO_STORE }
    );
  }

  try {
    const member = await findOrCreateOAuthMember({
      provider: pending.provider,
      subject: pending.subject,
      email: pending.email,
      suggestedName: chosenUsername,
      displayName: chosenUsername,
      avatarUrl: pending.avatarUrl,
      discordUserId: pending.discordUserId,
      strictUsername: true,
    });

    if (pending.provider === "discord" && pending.discordUserId) {
      await linkMemberDiscordOAuth(member.id, {
        discordUserId: pending.discordUserId,
        discordUsername: pending.discordUsername || chosenUsername,
        discordAvatarUrl: pending.avatarUrl,
        inGuild: Boolean(pending.discordInGuild),
      }).catch(() => {});
    }

    if (pending.refSlug) {
      await recordMemberReferral(member.id, pending.refSlug, ip).catch(() => {});
    }

    const rawToken = await createMemberSession(member.id, req.headers.get("user-agent") || "");

    const res = NextResponse.json(
      {
        ok: true,
        username: member.username,
        redirectTo: pending.nextPath || "/overview",
      },
      { headers: NO_STORE }
    );
    res.cookies.set(OAUTH_PENDING_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    res.cookies.set(MEMBER_SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: MEMBER_COOKIE_PATH,
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not claim that username." },
      { status: 400, headers: NO_STORE }
    );
  }
}
