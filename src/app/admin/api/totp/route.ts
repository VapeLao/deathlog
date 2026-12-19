import { NextRequest, NextResponse } from "next/server";
import {
  authenticateOwner,
  checkRateLimit,
  getAuthenticatedOwner,
  getClientIp,
  verifySameOrigin,
} from "@/lib/auth";
import {
  beginOwnerTotpSetup,
  confirmOwnerTotpSetup,
  disableOwnerTotp,
  getOwnerTotpStatus,
  regenerateOwnerRecoveryCodes,
  TotpGateMode,
  updateOwnerTotpMode,
} from "@/lib/totp";

const NO_STORE = {
  "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

export async function GET() {
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  const status = await getOwnerTotpStatus();
  return NextResponse.json({ status }, { headers: NO_STORE });
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`owner-totp:${ip}`, 20, 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Try again in a minute." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = await req.json().catch(() => null);
  const action = typeof body?.action === "string" ? body.action : "";

  if (action === "begin-setup") {
    const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
    if (!currentPassword) {
      return NextResponse.json(
        { error: "Enter your current Owner password to configure Google Authenticator." },
        { status: 400, headers: NO_STORE }
      );
    }
    const ok = await authenticateOwner(owner.username, currentPassword);
    if (!ok) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401, headers: NO_STORE }
      );
    }
    const setup = await beginOwnerTotpSetup();
    return NextResponse.json({ ok: true, ...setup }, { headers: NO_STORE });
  }

  if (action === "confirm-setup") {
    const code = typeof body?.code === "string" ? body.code : "";
    const mode: TotpGateMode = body?.mode === "key_and_totp" ? "key_and_totp" : "totp_only";
    const result = await confirmOwnerTotpSetup(code, mode);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE });
    }
    return NextResponse.json(result, { headers: NO_STORE });
  }

  if (action === "set-mode") {
    const mode: TotpGateMode = body?.mode === "key_and_totp" ? "key_and_totp" : "totp_only";
    const code = typeof body?.code === "string" ? body.code : "";
    const result = await updateOwnerTotpMode(mode, code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE });
    }
    return NextResponse.json(result, { headers: NO_STORE });
  }

  if (action === "regenerate-recovery") {
    const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
    const code = typeof body?.code === "string" ? body.code : "";
    const ok = await authenticateOwner(owner.username, currentPassword);
    if (!ok) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401, headers: NO_STORE }
      );
    }
    const result = await regenerateOwnerRecoveryCodes(code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE });
    }
    return NextResponse.json(result, { headers: NO_STORE });
  }

  if (action === "disable") {
    const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
    const code = typeof body?.code === "string" ? body.code : "";
    const ok = await authenticateOwner(owner.username, currentPassword);
    if (!ok) {
      return NextResponse.json(
        { error: "Current password is incorrect." },
        { status: 401, headers: NO_STORE }
      );
    }
    const result = await disableOwnerTotp(code);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE });
    }
    return NextResponse.json(result, { headers: NO_STORE });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400, headers: NO_STORE });
}
