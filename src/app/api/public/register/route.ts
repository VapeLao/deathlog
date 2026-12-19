import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { validateRealEmail } from "@/lib/email-validator";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import {
  createMemberSession,
  MEMBER_COOKIE_PATH,
  MEMBER_SESSION_COOKIE_NAME,
} from "@/lib/member-auth";
import { getPlatformSettings as getControlPlatformSettings } from "@/lib/control-store";
import {
  createMemberAccount,
  getPlatformSettings,
  recordMemberReferral,
} from "@/lib/member-store";

const NO_STORE = { "Cache-Control": "no-store" };

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username must be at least 2 characters.")
    .max(32, "Username max 32 characters.")
    .regex(/^[a-zA-Z0-9._-]+$/, "Only letters, numbers, ., _, and - are allowed."),
  email: z
    .string()
    .trim()
    .min(5, "A real email address is required.")
    .max(120)
    .refine((v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Invalid email address."),
  emailCode: z.string().trim().max(12).optional(),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters.")
    .max(128, "Password max 128 characters."),
  displayName: z.string().trim().max(60).optional(),
  ref: z.string().trim().max(40).optional(),
  turnstileToken: z.string().max(4096).optional(),
});

async function verifyTurnstileIfConfigured(token: string | undefined, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) return true;
  if (!token) return false;
  try {
    const fd = new URLSearchParams();
    fd.set("secret", secret);
    fd.set("response", token);
    fd.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: fd.toString(),
      signal: AbortSignal.timeout(8000),
    });
    const data = await res.json();
    return Boolean(data?.success);
  } catch {
    return false;
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403, headers: NO_STORE });
  }

  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`public-register:${ip}`, 2, 60 * 60_000))) {
    return NextResponse.json(
      { error: "Too many signups from this IP. Try again later." },
      { status: 429, headers: NO_STORE }
    );
  }

  const [settings, controlSettings] = await Promise.all([
    getPlatformSettings(),
    getControlPlatformSettings(),
  ]);
  if (!settings.registrationOpen || controlSettings.registrationsLocked || controlSettings.maintenanceMode) {
    return NextResponse.json(
      { error: "Public registration is temporarily paused." },
      { status: 403, headers: NO_STORE }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid registration fields." },
      { status: 400, headers: NO_STORE }
    );
  }

  const humanOk = await verifyTurnstileIfConfigured(parsed.data.turnstileToken, ip);
  if (!humanOk) {
    return NextResponse.json(
      { error: "Bot verification failed. Please complete the check and try again." },
      { status: 400, headers: NO_STORE }
    );
  }

  // 1. Block fake, disposable, or non-existent email domains
  const emailCheck = await validateRealEmail(parsed.data.email);
  if (!emailCheck.ok) {
    return NextResponse.json(
      { error: emailCheck.error || "Use a real Gmail or email address." },
      { status: 400, headers: NO_STORE }
    );
  }

  // 2. Enforce real 6-digit inbox code when Resend is configured (always active in production)
  if (isEmailConfigured()) {
    const cleanCode = (parsed.data.emailCode || "").replace(/\D/g, "");
    if (cleanCode.length !== 6) {
      return NextResponse.json(
        { error: "Click 'Send Code' and enter the 6-digit code sent to your email." },
        { status: 400, headers: NO_STORE }
      );
    }

    const db = await getDb();
    await db.query(`
      CREATE TABLE IF NOT EXISTS email_verification_codes (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL,
        code_hash TEXT NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        expires_at TIMESTAMPTZ NOT NULL,
        verified_at TIMESTAMPTZ,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const codeRowRes = await db.query<{
      id: string;
      code_hash: string;
      attempts: number;
      expires_at: string;
      verified_at: string | null;
    }>(
      `SELECT id, code_hash, attempts, expires_at, verified_at
       FROM email_verification_codes
       WHERE LOWER(email) = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [emailCheck.email]
    );

    const codeRow = codeRowRes.rows[0];
    if (!codeRow || codeRow.verified_at || new Date(codeRow.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Verification code expired or not requested. Click 'Send Code' again." },
        { status: 400, headers: NO_STORE }
      );
    }

    if (codeRow.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many wrong attempts. Request a new 6-digit code." },
        { status: 429, headers: NO_STORE }
      );
    }

    const expectedHash = crypto
      .createHash("sha256")
      .update(`${emailCheck.email}:${cleanCode}`)
      .digest("hex");

    const a = Buffer.from(expectedHash);
    const b = Buffer.from(codeRow.code_hash);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      await db.query(
        `UPDATE email_verification_codes SET attempts = attempts + 1 WHERE id = $1`,
        [codeRow.id]
      );
      return NextResponse.json(
        { error: "Incorrect 6-digit verification code." },
        { status: 400, headers: NO_STORE }
      );
    }

    await db.query(
      `UPDATE email_verification_codes SET verified_at = NOW() WHERE id = $1`,
      [codeRow.id]
    );
  }

  try {
    const slug = parsed.data.username.trim().toLowerCase();
    const member = await createMemberAccount({
      username: slug,
      profileSlug: slug,
      email: emailCheck.canonicalEmail,
      password: parsed.data.password,
      displayName: parsed.data.displayName || slug,
      maxStorageMb: 10,
    });

    if (parsed.data.ref) {
      await recordMemberReferral(member.id, parsed.data.ref, ip).catch(() => {});
    }

    const rawToken = await createMemberSession(member.id, req.headers.get("user-agent") ?? "");
    const res = NextResponse.json(
      {
        ok: true,
        uid: member.uid,
        username: member.username,
        profileSlug: member.profileSlug,
      },
      { status: 201, headers: NO_STORE }
    );
    res.cookies.set(MEMBER_SESSION_COOKIE_NAME, rawToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: MEMBER_COOKIE_PATH,
      maxAge: 14 * 86400,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create account." },
      { status: 400, headers: NO_STORE }
    );
  }
}
