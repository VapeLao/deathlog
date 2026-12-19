import { NextRequest, NextResponse } from "next/server";
import {
  checkGateLockout,
  checkRateLimit,
  clearGateLockout,
  consumeGateNonce,
  getClientIp,
  recordFailedGateAttempt,
  verifySameOrigin,
} from "@/lib/auth";
import {
  computeGateCookieToken,
  constantTimeEqual,
  GATE_COOKIE_NAME,
  GATE_COOKIE_PATH,
  GATE_COOKIE_TTL_SECONDS,
  INTERNAL_GATE_HEADER_NONCE,
  INTERNAL_GATE_HEADER_SIG,
  INTERNAL_GATE_HEADER_TS,
  LEGACY_GATE_COOKIE_NAME,
  normalizeGateSlug,
  verifyInternalGateProof,
} from "@/lib/gate-crypto";
import { getOwnerTotpStatus, verifyOwnerTotpOrRecovery } from "@/lib/totp";

const MAX_BODY_BYTES = 1024;
const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export async function POST(req: NextRequest) {
  const isLocked = process.env.ADMIN_LOCKED?.trim().toLowerCase() === "true";
  const accessKey = process.env.ADMIN_ACCESS_KEY?.trim() || "";
  const gateSlug = normalizeGateSlug(process.env.ADMIN_GATE_SLUG);

  if (isLocked || !gateSlug || accessKey.length < 8) {
    return NextResponse.json({ error: "Not Found" }, { status: 404, headers: NO_STORE_HEADERS });
  }

  // Defense in depth: verify server-minted HMAC proof (blocks direct requests & spoofed headers)
  const verified = await verifyInternalGateProof({
    secretKey: accessKey,
    method: "POST",
    slug: gateSlug,
    ts: req.headers.get(INTERNAL_GATE_HEADER_TS),
    nonce: req.headers.get(INTERNAL_GATE_HEADER_NONCE),
    sig: req.headers.get(INTERNAL_GATE_HEADER_SIG),
  });
  if (!verified.ok) {
    return NextResponse.json({ error: "Not Found" }, { status: 404, headers: NO_STORE_HEADERS });
  }

  // Persistent anti-replay check in PostgreSQL
  const freshNonce = await consumeGateNonce(verified.nonce);
  if (!freshNonce) {
    return NextResponse.json({ error: "Not Found" }, { status: 404, headers: NO_STORE_HEADERS });
  }

  // CSRF / Origin guard
  if (!verifySameOrigin(req)) {
    return NextResponse.json(
      { error: "Invalid request origin." },
      { status: 403, headers: NO_STORE_HEADERS }
    );
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json(
      { error: "Payload too large." },
      { status: 413, headers: NO_STORE_HEADERS }
    );
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`gate-burst:${ip}`, 10, 60_000)) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  // Persistent PostgreSQL brute-force lockout across serverless instances
  const lockout = await checkGateLockout(ip);
  if (lockout.locked) {
    return NextResponse.json(
      {
        error: `Temporarily locked due to failed attempts. Retry in ${Math.ceil(
          lockout.retryAfterSec / 60
        )} min.`,
      },
      { status: 429, headers: NO_STORE_HEADERS }
    );
  }

  const body = await req.json().catch(() => null);
  const providedKey = typeof body?.key === "string" ? body.key.trim() : "";
  const providedTotp = typeof body?.totpCode === "string" ? body.totpCode.trim() : "";

  const totpStatus = await getOwnerTotpStatus();

  if (totpStatus.enabled) {
    // Mode: key_and_totp requires BOTH static ADMIN_ACCESS_KEY and rotating 6-digit TOTP (or recovery code)
    if (totpStatus.mode === "key_and_totp") {
      const keyOk =
        providedKey.length > 0 &&
        providedKey.length <= 256 &&
        constantTimeEqual(providedKey, accessKey);
      if (!keyOk || !providedTotp || providedTotp.length > 64) {
        await recordFailedGateAttempt(ip);
        return NextResponse.json(
          { error: "Access denied." },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
      const totpRes = await verifyOwnerTotpOrRecovery(providedTotp);
      if (!totpRes.ok) {
        await recordFailedGateAttempt(ip);
        return NextResponse.json(
          { error: "Invalid authenticator code." },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
    } else {
      // Mode: totp_only — rotating 6-digit Google Authenticator code (or single-use recovery code) unlocks gate
      const codeInput = providedTotp || providedKey;
      if (!codeInput || codeInput.length > 64) {
        await recordFailedGateAttempt(ip);
        return NextResponse.json(
          { error: "Invalid authenticator code." },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
      const totpRes = await verifyOwnerTotpOrRecovery(codeInput);
      if (!totpRes.ok) {
        await recordFailedGateAttempt(ip);
        return NextResponse.json(
          { error: "Invalid or expired authenticator code." },
          { status: 401, headers: NO_STORE_HEADERS }
        );
      }
    }
  } else {
    // Classic Access Key mode when Google Authenticator has not been activated yet
    if (!providedKey || providedKey.length > 256) {
      await recordFailedGateAttempt(ip);
      return NextResponse.json(
        { error: "Access denied." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }

    const isMatch = constantTimeEqual(providedKey, accessKey);
    if (!isMatch) {
      await recordFailedGateAttempt(ip);
      return NextResponse.json(
        { error: "Access denied." },
        { status: 401, headers: NO_STORE_HEADERS }
      );
    }
  }

  await clearGateLockout(ip);

  const gateToken = await computeGateCookieToken(accessKey);
  const res = NextResponse.json(
    { ok: true, redirectTo: "/admin" },
    { status: 200, headers: NO_STORE_HEADERS }
  );

  const secure = process.env.NODE_ENV === "production";
  res.cookies.set(GATE_COOKIE_NAME, gateToken, {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: GATE_COOKIE_PATH,
    maxAge: GATE_COOKIE_TTL_SECONDS,
  });
  res.cookies.set(LEGACY_GATE_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: 0,
  });

  return res;
}
