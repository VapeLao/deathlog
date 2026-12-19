import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, verifyPassword, verifySameOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isEmailConfigured, sendVerificationCodeEmail } from "@/lib/email";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { unlinkMemberDiscord } from "@/lib/member-store";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

async function ensureCodesTable() {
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
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin." }, { status: 403, headers: NO_STORE });
  }

  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401, headers: NO_STORE });
  }

  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`conn-verify:${member.id}:${ip}`, 10, 10 * 60_000))) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a few minutes." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    action?: string;
    code?: string;
    password?: string;
  } | null;

  const action = typeof body?.action === "string" ? body.action : "";
  const db = await getDb();
  const userRes = await db.query<{
    id: string;
    email: string;
    oauth_provider: string;
    password_hash: string;
    password_salt: string;
  }>(
    `SELECT id, email, oauth_provider, password_hash, password_salt
     FROM member_accounts WHERE id = $1 LIMIT 1`,
    [member.id]
  );
  const row = userRes.rows[0];
  if (!row) {
    return NextResponse.json({ error: "Account not found." }, { status: 404, headers: NO_STORE });
  }

  const memberEmail = (row.email || "").trim().toLowerCase();
  const codeScopeKey = `conn:${member.id}`;

  // 1. Send 6-digit verification code to the account's verified email
  if (action === "send-code") {
    if (!memberEmail || !memberEmail.includes("@")) {
      return NextResponse.json(
        { error: "No email linked to this account. Use your account password to verify." },
        { status: 400, headers: NO_STORE }
      );
    }
    if (!isEmailConfigured()) {
      return NextResponse.json(
        { error: "Email verification is temporarily unavailable." },
        { status: 503, headers: NO_STORE }
      );
    }

    await ensureCodesTable();
    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = crypto.createHash("sha256").update(`${codeScopeKey}:${code}`).digest("hex");
    const id = "evc-" + crypto.randomBytes(8).toString("hex");
    const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

    await db.query(
      `DELETE FROM email_verification_codes WHERE email = $1 AND verified_at IS NULL`,
      [codeScopeKey]
    );
    await db.query(
      `INSERT INTO email_verification_codes (id, email, code_hash, expires_at) VALUES ($1, $2, $3, $4)`,
      [id, codeScopeKey, codeHash, expiresAt]
    );

    const sent = await sendVerificationCodeEmail(memberEmail, code);
    if (!sent.ok) {
      return NextResponse.json(
        { error: "Could not send verification code. Try again shortly." },
        { status: 502, headers: NO_STORE }
      );
    }

    const masked = memberEmail.replace(/(^[^@]{2})[^@]*(@.*$)/, "$1***$2");
    return NextResponse.json(
      { ok: true, message: `6-digit code sent to ${masked}` },
      { headers: NO_STORE }
    );
  }

  // 2. Verify code (or password fallback if no email) before executing disconnect / change
  const validActions = new Set([
    "disconnect-google",
    "change-google",
    "disconnect-discord",
    "change-discord",
  ]);
  if (!validActions.has(action)) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400, headers: NO_STORE });
  }

  let verified = false;
  const cleanCode = typeof body?.code === "string" ? body.code.replace(/\D/g, "") : "";
  const passwordInput = typeof body?.password === "string" ? body.password : "";

  if (cleanCode.length === 6) {
    await ensureCodesTable();
    const codeRes = await db.query<{
      id: string;
      code_hash: string;
      attempts: number;
      expires_at: string;
      verified_at: string | null;
    }>(
      `SELECT id, code_hash, attempts, expires_at, verified_at
       FROM email_verification_codes
       WHERE email = $1
       ORDER BY created_at DESC
       LIMIT 1`,
      [codeScopeKey]
    );
    const cRow = codeRes.rows[0];
    if (!cRow || cRow.verified_at || new Date(cRow.expires_at).getTime() < Date.now()) {
      return NextResponse.json(
        { error: "Verification code expired. Click 'Send Code' again." },
        { status: 400, headers: NO_STORE }
      );
    }
    if (cRow.attempts >= 5) {
      return NextResponse.json(
        { error: "Too many wrong attempts. Request a new code." },
        { status: 429, headers: NO_STORE }
      );
    }
    const expectedHash = crypto.createHash("sha256").update(`${codeScopeKey}:${cleanCode}`).digest("hex");
    const a = Buffer.from(expectedHash);
    const b = Buffer.from(cRow.code_hash);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      await db.query(`UPDATE email_verification_codes SET attempts = attempts + 1 WHERE id = $1`, [cRow.id]);
      return NextResponse.json({ error: "Incorrect 6-digit verification code." }, { status: 400, headers: NO_STORE });
    }
    await db.query(`UPDATE email_verification_codes SET verified_at = NOW() WHERE id = $1`, [cRow.id]);
    verified = true;
  } else if (passwordInput.length > 0 && row.password_hash && row.password_salt) {
    const okPw = await verifyPassword(passwordInput, row.password_hash, row.password_salt);
    if (!okPw) {
      return NextResponse.json({ error: "Incorrect password." }, { status: 400, headers: NO_STORE });
    }
    verified = true;
  }

  if (!verified) {
    return NextResponse.json(
      { error: "Enter the 6-digit verification code sent to your email (or your password)." },
      { status: 400, headers: NO_STORE }
    );
  }

  // 3. Apply the verified change
  if (action === "disconnect-google" || action === "change-google") {
    await db.query(
      `UPDATE member_accounts
       SET email = '',
           oauth_provider = CASE WHEN oauth_provider = 'google' THEN '' ELSE oauth_provider END,
           oauth_subject = CASE WHEN oauth_provider = 'google' THEN '' ELSE oauth_subject END,
           updated_at = NOW()
       WHERE id = $1`,
      [member.id]
    );
    return NextResponse.json(
      {
        ok: true,
        redirectTo: action === "change-google" ? "/api/auth/oauth/google?next=/settings" : null,
      },
      { headers: NO_STORE }
    );
  }

  if (action === "disconnect-discord" || action === "change-discord") {
    await unlinkMemberDiscord(member.id);
    if (row.oauth_provider === "discord") {
      await db.query(
        `UPDATE member_accounts SET oauth_provider = '', oauth_subject = '', updated_at = NOW() WHERE id = $1`,
        [member.id]
      );
    }
    return NextResponse.json(
      {
        ok: true,
        redirectTo: action === "change-discord" ? "/api/discord/authorize?next=/settings" : null,
      },
      { headers: NO_STORE }
    );
  }

  return NextResponse.json({ ok: true }, { headers: NO_STORE });
}
