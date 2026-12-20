import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import {
  authenticateMember,
  checkMemberLoginLockout,
  clearMemberLoginLockout,
  createMemberSession,
  getAuthenticatedMember,
  LOCAL_LOGOUT_COOKIE_NAME,
  MEMBER_COOKIE_PATH,
  MEMBER_SESSION_COOKIE_NAME,
  recordFailedMemberLogin,
  revokeAllMemberSessions,
  revokeCurrentMemberSession,
  updateMemberPassword,
} from "@/lib/member-auth";
import { deleteMemberAccount, updateMemberEmail } from "@/lib/member-store";
import { validateRealEmail } from "@/lib/email-validator";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const member = await getAuthenticatedMember();
  return NextResponse.json(
    {
      authenticated: Boolean(member),
      username: member?.username ?? null,
      profileSlug: member?.profileSlug ?? null,
    },
    { headers: NO_STORE }
  );
}

const loginSchema = z.object({
  action: z.literal("login"),
  username: z.string().trim().min(1).max(64),
  password: z.string().min(1).max(128),
});

const changePwSchema = z.object({
  action: z.literal("change-password"),
  currentPassword: z.string().min(1),
  newPassword: z.string().min(10, "New password must be at least 10 characters.").max(128),
});

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403, headers: NO_STORE });
  }

  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`member-auth:${ip}`, 15, 60_000))) {
    return NextResponse.json(
      { error: "Too many authentication attempts. Try again shortly." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400, headers: NO_STORE });
  }

  if (body.action === "logout") {
    await revokeCurrentMemberSession();
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }

  if (body.action === "logout-all") {
    const member = await getAuthenticatedMember();
    if (!member) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401, headers: NO_STORE });
    }
    await revokeAllMemberSessions(member.id);
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }

  if (body.action === "login") {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter username and password." },
        { status: 400, headers: NO_STORE }
      );
    }

    const cleanUsername = parsed.data.username.trim().replace(/^@+/, "");
    const lockout = await checkMemberLoginLockout(ip, cleanUsername);
    if (lockout.locked) {
      return NextResponse.json(
        {
          error: `Temporarily locked due to failed attempts. Retry in ${Math.ceil(
            lockout.retryAfterSec / 60
          )} min.`,
        },
        { status: 429, headers: NO_STORE }
      );
    }

    const auth = await authenticateMember(cleanUsername, parsed.data.password);
    if (!auth.ok) {
      if (auth.paused) {
        return NextResponse.json(
          { error: "This account is currently paused by the owner." },
          { status: 403, headers: NO_STORE }
        );
      }
      await recordFailedMemberLogin(ip, cleanUsername);
      return NextResponse.json(
        { error: "Incorrect username or password." },
        { status: 401, headers: NO_STORE }
      );
    }

    const member = auth.member;
    await clearMemberLoginLockout(ip, cleanUsername);
    const rawToken = await createMemberSession(member.id, req.headers.get("user-agent") ?? "");
    const isHttps =
      req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
      process.env.NODE_ENV === "production";
    const res = NextResponse.json(
      { ok: true, username: member.username, profileSlug: member.profileSlug },
      { headers: NO_STORE }
    );
    res.cookies.set(MEMBER_SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: isHttps ? "none" : "lax",
      secure: isHttps,
      path: MEMBER_COOKIE_PATH,
      maxAge: 14 * 86400,
    });
    res.cookies.set(LOCAL_LOGOUT_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: isHttps ? "none" : "lax",
      secure: isHttps,
      path: MEMBER_COOKIE_PATH,
      maxAge: 0,
    });
    return res;
  }

  if (body.action === "change-password") {
    const member = await getAuthenticatedMember();
    if (!member) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401, headers: NO_STORE });
    }
    const parsed = changePwSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "New password must be at least 10 characters." },
        { status: 400, headers: NO_STORE }
      );
    }
    const updated = await updateMemberPassword(
      member.id,
      parsed.data.currentPassword,
      parsed.data.newPassword,
      req.headers.get("user-agent") ?? ""
    );
    if (!updated) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 400, headers: NO_STORE }
      );
    }
    return NextResponse.json({ ok: true }, { headers: NO_STORE });
  }

  if (body.action === "update-email") {
    const member = await getAuthenticatedMember();
    if (!member) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401, headers: NO_STORE });
    }
    const rawEmail = typeof body.email === "string" ? body.email.trim() : "";
    if (rawEmail) {
      const check = await validateRealEmail(rawEmail);
      if (!check.ok) {
        return NextResponse.json({ error: check.error }, { status: 400, headers: NO_STORE });
      }
    }
    const result = await updateMemberEmail(member.id, rawEmail);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE });
    }
    return NextResponse.json({ ok: true, email: result.email }, { headers: NO_STORE });
  }

  if (body.action === "delete-account") {
    const member = await getAuthenticatedMember();
    if (!member) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401, headers: NO_STORE });
    }
    const confirmSlug = typeof body.confirmSlug === "string" ? body.confirmSlug.trim().toLowerCase() : "";
    if (confirmSlug !== member.profileSlug.toLowerCase()) {
      return NextResponse.json(
        { error: `Type "${member.profileSlug}" to confirm account deletion.` },
        { status: 400, headers: NO_STORE }
      );
    }
    await revokeAllMemberSessions(member.id);
    await deleteMemberAccount(member.id);
    const isHttps =
      req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
      process.env.NODE_ENV === "production";
    const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
    res.cookies.set(MEMBER_SESSION_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: isHttps ? "none" : "lax",
      secure: isHttps,
      path: MEMBER_COOKIE_PATH,
      maxAge: 0,
    });
    return res;
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: NO_STORE });
}
