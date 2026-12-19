import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isEmailConfigured, sendVerificationCodeEmail } from "@/lib/email";
import { validateRealEmail } from "@/lib/email-validator";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

async function ensureEmailVerificationTable() {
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

  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`email-code-ip:${ip}`, 6, 10 * 60_000))) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait a few minutes." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const rawEmail = typeof body?.email === "string" ? body.email : "";
  const check = await validateRealEmail(rawEmail);
  if (!check.ok) {
    return NextResponse.json(
      { error: check.error || "Enter a real email address." },
      { status: 400, headers: NO_STORE }
    );
  }

  if (!(await checkDistributedRateLimit(`email-code-addr:${check.email}`, 3, 10 * 60_000))) {
    return NextResponse.json(
      { error: "Code already sent recently. Check your inbox or Spam folder." },
      { status: 429, headers: NO_STORE }
    );
  }

  if (!isEmailConfigured()) {
    return NextResponse.json(
      { error: "Email delivery is not configured on this server." },
      { status: 503, headers: NO_STORE }
    );
  }

  try {
    const db = await getDb();
    const existing = await db.query<{ id: string }>(
      `SELECT id FROM member_accounts
       WHERE LOWER(email) = $1 OR LOWER(email) = $2
       LIMIT 1`,
      [check.email, check.canonicalEmail]
    );
    if (existing.rows[0]) {
      return NextResponse.json(
        { error: "That email is already linked to an existing account. Sign in instead." },
        { status: 409, headers: NO_STORE }
      );
    }

    await ensureEmailVerificationTable();

    const code = String(crypto.randomInt(100000, 1000000));
    const codeHash = crypto.createHash("sha256").update(`${check.email}:${code}`).digest("hex");
    const id = "evc-" + crypto.randomBytes(8).toString("hex");
    const expiresAt = new Date(Date.now() + 10 * 60_000).toISOString();

    await db.query(
      `DELETE FROM email_verification_codes WHERE LOWER(email) = $1 AND verified_at IS NULL`,
      [check.email]
    );
    await db.query(
      `INSERT INTO email_verification_codes (id, email, code_hash, expires_at) VALUES ($1, $2, $3, $4)`,
      [id, check.email, codeHash, expiresAt]
    );

    const sent = await sendVerificationCodeEmail(check.email, code);
    if (!sent.ok) {
      console.error("[send-email-code] Resend delivery failed:", sent.error);
      return NextResponse.json(
        { error: `Could not send code: ${sent.error || "email provider error"}` },
        { status: 502, headers: NO_STORE }
      );
    }

    return NextResponse.json(
      { ok: true, message: "6-digit code sent! Check your inbox (and Spam)." },
      { headers: NO_STORE }
    );
  } catch (err) {
    console.error("[send-email-code] Unexpected error:", err instanceof Error ? err.message : String(err));
    return NextResponse.json(
      { error: "Server error sending verification code. Please try again." },
      { status: 500, headers: NO_STORE }
    );
  }
}
