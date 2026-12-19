import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { isEmailConfigured, sendPasswordResetEmail } from "@/lib/email";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

async function ensureResetTable() {
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      token_hash TEXT PRIMARY KEY,
      member_id TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      used_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }

  const ip = getClientIp(req);
  const allowed = await checkDistributedRateLimit(`forgot-pw:${ip}`, 5, 15 * 60_000);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many reset requests. Please try again later." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = (await req.json().catch(() => null)) as { email?: unknown } | null;
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Enter a valid recovery email address." },
      { status: 400, headers: NO_STORE }
    );
  }

  // Always return a generic response to prevent account enumeration
  const genericOk = NextResponse.json(
    {
      ok: true,
      message: "If an account is linked to that email, a password reset link has been sent.",
    },
    { headers: NO_STORE }
  );

  if (!isEmailConfigured()) {
    return genericOk;
  }

  try {
    await ensureResetTable();
    const db = await getDb();
    const res = await db.query<{ id: string; username: string }>(
      `SELECT id, username FROM member_accounts WHERE LOWER(email) = $1 AND is_active = TRUE LIMIT 1`,
      [email]
    );
    const member = res.rows[0];
    if (!member) return genericOk;

    const rawToken = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
    const expiresAt = new Date(Date.now() + 30 * 60_000).toISOString();

    await db.query(
      `INSERT INTO password_reset_tokens (token_hash, member_id, expires_at) VALUES ($1, $2, $3)`,
      [tokenHash, member.id, expiresAt]
    );

    const baseUrl =
      process.env.DEATHLOG_API_URL?.trim().replace(/\/$/, "") ||
      req.nextUrl.origin;
    const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

    await sendPasswordResetEmail(email, member.username, resetUrl);
  } catch {
    // Do not leak internal errors on forgot-password
  }

  return genericOk;
}
