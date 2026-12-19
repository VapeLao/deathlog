import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { getClientIp, hashPassword, verifySameOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }

  const ip = getClientIp(req);
  const allowed = await checkDistributedRateLimit(`reset-pw:${ip}`, 8, 15 * 60_000);
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Please wait a few minutes." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = (await req.json().catch(() => null)) as {
    token?: unknown;
    password?: unknown;
  } | null;

  const rawToken = typeof body?.token === "string" ? body.token.trim() : "";
  const newPassword = typeof body?.password === "string" ? body.password : "";

  if (!/^[a-f0-9]{64}$/i.test(rawToken)) {
    return NextResponse.json({ error: "Invalid or expired reset link." }, { status: 400, headers: NO_STORE });
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    return NextResponse.json(
      { error: "Password must be between 8 and 128 characters." },
      { status: 400, headers: NO_STORE }
    );
  }

  try {
    const db = await getDb();
    const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");

    // Atomically claim single-use reset token to prevent TOCTOU replay
    const tokRes = await db.query<{ member_id: string }>(
      `UPDATE password_reset_tokens
       SET used_at = NOW()
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > NOW()
       RETURNING member_id`,
      [tokenHash]
    );
    const row = tokRes.rows[0];
    if (!row) {
      return NextResponse.json(
        { error: "This reset link has expired or already been used." },
        { status: 400, headers: NO_STORE }
      );
    }

    const { hash, salt } = await hashPassword(newPassword);

    await db.query(
      `UPDATE member_accounts SET password_hash = $1, password_salt = $2, updated_at = NOW() WHERE id = $3`,
      [hash, salt, row.member_id]
    );
    // Invalidate all existing sessions after a password reset
    await db.query(`DELETE FROM member_sessions WHERE member_id = $1`, [row.member_id]);

    return NextResponse.json(
      { ok: true, message: "Password updated. You can now sign in with your new password." },
      { headers: NO_STORE }
    );
  } catch {
    return NextResponse.json(
      { error: "Could not reset password. Request a fresh link." },
      { status: 500, headers: NO_STORE }
    );
  }
}
