import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  authenticateOwner,
  checkLoginLockout,
  checkRateLimit,
  clearLoginLockout,
  createAdminSession,
  createOwnerAccount,
  getAuthenticatedOwner,
  getClientIp,
  isOwnerInitialized,
  recordFailedLogin,
  revokeAllSessions,
  revokeCurrentSession,
  timingSafeStringEqual,
  updateOwnerPassword,
  verifySameOrigin,
} from "@/lib/auth";

export async function GET() {
  const [initialized, owner] = await Promise.all([
    isOwnerInitialized(),
    getAuthenticatedOwner(),
  ]);
  return NextResponse.json(
    {
      initialized,
      authenticated: Boolean(owner),
      username: owner?.username ?? null,
      requiresSetupKey: Boolean(process.env.ADMIN_SETUP_KEY?.trim()),
      stealthGateEnabled: Boolean(process.env.ADMIN_ACCESS_KEY?.trim()),
      ipAllowlistEnabled: Boolean(process.env.ADMIN_ALLOWED_IPS?.trim()),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

const setupSchema = z.object({
  action: z.literal("setup"),
  username: z.string().trim().min(2).max(32),
  password: z.string().min(10, "Password must be at least 10 characters.").max(128),
  setupKey: z.string().optional(),
});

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
    return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`auth:${ip}`, 15, 60_000)) {
    return NextResponse.json(
      { error: "Too many authentication attempts. Try again shortly." },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (body.action === "logout") {
    await revokeCurrentSession();
    return NextResponse.json({ ok: true });
  }

  if (body.action === "logout-all" || body.action === "lock-gate") {
    const owner = await getAuthenticatedOwner();
    if (!owner) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    await revokeAllSessions(body.action === "lock-gate");
    return NextResponse.json({ ok: true });
  }

  if (body.action === "setup") {
    const lockout = await checkLoginLockout(ip);
    if (lockout.locked) {
      return NextResponse.json(
        { error: `Too many failed attempts. Locked for ${Math.ceil(lockout.retryAfterSec / 60)} min.` },
        { status: 429 }
      );
    }

    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid setup fields." },
        { status: 400 }
      );
    }
    if (await isOwnerInitialized()) {
      return NextResponse.json(
        { error: "Owner account already exists. Registration is permanently closed." },
        { status: 403 }
      );
    }
    const expectedKey = process.env.ADMIN_SETUP_KEY?.trim();
    if (expectedKey && !timingSafeStringEqual(parsed.data.setupKey ?? "", expectedKey)) {
      await recordFailedLogin(ip);
      return NextResponse.json({ error: "Invalid server setup key." }, { status: 403 });
    }
    await createOwnerAccount(parsed.data.username, parsed.data.password);
    await clearLoginLockout(ip);
    await createAdminSession(req.headers.get("user-agent") ?? "");
    return NextResponse.json({ ok: true, username: parsed.data.username });
  }

  if (body.action === "login") {
    const lockout = await checkLoginLockout(ip);
    if (lockout.locked) {
      return NextResponse.json(
        {
          error: `Account temporarily locked due to failed attempts. Retry in ${Math.ceil(
            lockout.retryAfterSec / 60
          )} min.`,
        },
        { status: 429 }
      );
    }

    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Please enter username and password." }, { status: 400 });
    }
    const valid = await authenticateOwner(parsed.data.username, parsed.data.password);
    if (!valid) {
      await recordFailedLogin(ip);
      return NextResponse.json({ error: "Invalid credentials." }, { status: 401 });
    }
    await clearLoginLockout(ip);
    await createAdminSession(req.headers.get("user-agent") ?? "");
    return NextResponse.json({ ok: true, username: parsed.data.username });
  }

  if (body.action === "change-password") {
    const owner = await getAuthenticatedOwner();
    if (!owner) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }
    const parsed = changePwSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "New password must be at least 10 characters." },
        { status: 400 }
      );
    }
    const updated = await updateOwnerPassword(
      parsed.data.currentPassword,
      parsed.data.newPassword,
      req.headers.get("user-agent") ?? ""
    );
    if (!updated) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action." }, { status: 400 });
}
