import crypto from "crypto";
import { promisify } from "util";
import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { getDb } from "./db";

const scryptAsync = promisify(crypto.scrypt);

export const SESSION_COOKIE_NAME = "deathlog_admin_session_v2";
export const LEGACY_SESSION_COOKIE_NAME = "deathlog_admin_session";
export const GATE_COOKIE_NAME = "deathlog_admin_gate_v2";
export const LEGACY_GATE_COOKIE_NAME = "deathlog_admin_gate";
export const OWNER_IGNORE_VIEWS_COOKIE = "dl_owner_ignore";
export const ADMIN_COOKIE_PATH = "/admin";
const SESSION_TTL_DAYS = 14;

// Dummy salt used so failed username lookups consume identical scrypt CPU time (prevents user enumeration)
const DUMMY_SALT = "f1e2d3c4b5a69788796a5b4c3d2e1f00";

export async function hashPassword(password: string, salt?: string) {
  const s = salt ?? crypto.randomBytes(16).toString("hex");
  const derived = (await scryptAsync(password, s, 64)) as Buffer;
  return { hash: derived.toString("hex"), salt: s };
}

export async function verifyPassword(
  password: string,
  expectedHash: string,
  salt: string
): Promise<boolean> {
  const actual = (await scryptAsync(password, salt, 64)) as Buffer;
  const expected = Buffer.from(expectedHash, "hex");
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) {
    // Still run timingSafeEqual on equal-length buffer to keep timing uniform
    crypto.timingSafeEqual(ab, ab);
    return false;
  }
  return crypto.timingSafeEqual(ab, bb);
}

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export async function isOwnerInitialized(): Promise<boolean> {
  const db = await getDb();
  const res = await db.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM owner_account");
  return Number(res.rows[0]?.count ?? 0) > 0;
}

export async function createOwnerAccount(username: string, password: string) {
  const db = await getDb();
  const exists = await isOwnerInitialized();
  if (exists) {
    throw new Error("Owner account is already initialized.");
  }
  const { hash, salt } = await hashPassword(password);
  await db.query(
    `INSERT INTO owner_account (id, username, password_hash, password_salt)
     VALUES (1, $1, $2, $3)`,
    [username.trim(), hash, salt]
  );
}

export async function authenticateOwner(username: string, password: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.query<{
    username: string;
    password_hash: string;
    password_salt: string;
  }>("SELECT username, password_hash, password_salt FROM owner_account WHERE id = 1");

  const row = res.rows[0];
  if (!row) {
    // Burn identical scrypt time even when uninitialized
    await scryptAsync(password, DUMMY_SALT, 64);
    return false;
  }
  const userMatches = timingSafeStringEqual(
    row.username.toLowerCase(),
    username.trim().toLowerCase()
  );
  const passMatches = await verifyPassword(password, row.password_hash, row.password_salt);
  return userMatches && passMatches;
}

export async function updateOwnerPassword(
  currentPassword: string,
  newPassword: string,
  userAgent = ""
): Promise<boolean> {
  const db = await getDb();
  const res = await db.query<{ password_hash: string; password_salt: string }>(
    "SELECT password_hash, password_salt FROM owner_account WHERE id = 1"
  );
  const row = res.rows[0];
  if (!row) return false;
  if (!(await verifyPassword(currentPassword, row.password_hash, row.password_salt))) return false;

  const { hash, salt } = await hashPassword(newPassword);
  await db.query(
    "UPDATE owner_account SET password_hash = $1, password_salt = $2, updated_at = NOW() WHERE id = 1",
    [hash, salt]
  );

  // Immediately invalidate ALL existing admin sessions across all devices and rotate current cookie
  await db.query("DELETE FROM admin_sessions");
  await createAdminSession(userAgent);
  return true;
}

export async function createAdminSession(userAgent = ""): Promise<string> {
  const db = await getDb();
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400_000).toISOString();

  await db.query("DELETE FROM admin_sessions WHERE expires_at < NOW()");
  await db.query(
    `INSERT INTO admin_sessions (token_hash, owner_id, user_agent, expires_at)
     VALUES ($1, 1, $2, $3)`,
    [tokenHash, userAgent.slice(0, 240), expiresAt]
  );

  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: ADMIN_COOKIE_PATH,
    maxAge: SESSION_TTL_DAYS * 86400,
  });
  // Expire any legacy root-scoped v1 cookie so browsers never send stale duplicates
  jar.set(LEGACY_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: 0,
  });
  // Non-sensitive analytics flag so the owner's own visits never inflate their view counter
  jar.set(OWNER_IGNORE_VIEWS_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/api/public/analytics",
    maxAge: 365 * 86400,
  });

  return rawToken;
}

export async function revokeCurrentSession(): Promise<void> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE_NAME)?.value;
  if (raw) {
    const db = await getDb();
    await db.query("DELETE FROM admin_sessions WHERE token_hash = $1", [sha256(raw)]);
  }
  const secure = process.env.NODE_ENV === "production";
  jar.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: ADMIN_COOKIE_PATH,
    maxAge: 0,
  });
  jar.set(LEGACY_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: 0,
  });
}

export async function revokeAllSessions(alsoLockGate = false): Promise<void> {
  const db = await getDb();
  await db.query("DELETE FROM admin_sessions");
  const jar = await cookies();
  const secure = process.env.NODE_ENV === "production";
  jar.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: ADMIN_COOKIE_PATH,
    maxAge: 0,
  });
  jar.set(LEGACY_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "strict",
    secure,
    path: "/",
    maxAge: 0,
  });
  if (alsoLockGate) {
    jar.set(GATE_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "strict",
      secure,
      path: ADMIN_COOKIE_PATH,
      maxAge: 0,
    });
    jar.set(LEGACY_GATE_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "strict",
      secure,
      path: "/",
      maxAge: 0,
    });
  }
}

export async function getAuthenticatedOwner(): Promise<{ username: string } | null> {
  const jar = await cookies();
  const raw = jar.get(SESSION_COOKIE_NAME)?.value;
  if (!raw) return null;

  const db = await getDb();
  const res = await db.query<{ username: string }>(
    `SELECT o.username
     FROM admin_sessions s
     JOIN owner_account o ON o.id = s.owner_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()`,
    [sha256(raw)]
  );

  return res.rows[0] ?? null;
}

export function verifySameOrigin(req: NextRequest): boolean {
  // Modern browsers send Sec-Fetch-Site on all fetch/XHR requests — reject cross-site immediately
  const fetchSite = req.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    return false;
  }

  const host = req.headers.get("host")?.toLowerCase();
  const fwdHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim().toLowerCase();
  const validHosts = new Set([host, fwdHost].filter(Boolean));
  if (validHosts.size === 0) return false;

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      return validHosts.has(new URL(origin).host.toLowerCase());
    } catch {
      return false;
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return validHosts.has(new URL(referer).host.toLowerCase());
    } catch {
      return false;
    }
  }

  // Block state-changing requests with neither Origin nor Referer in production
  return process.env.NODE_ENV !== "production";
}

// Persistent PostgreSQL-backed brute-force lockout (survives restarts & serverless cold starts)
export async function checkLoginLockout(ip: string): Promise<{ locked: boolean; retryAfterSec: number }> {
  const db = await getDb();
  const keys = [`ip:${sha256(ip)}`, "global:owner"];
  const res = await db.query<{ lock_key: string; locked_until: string | null }>(
    `SELECT lock_key, locked_until FROM auth_lockouts WHERE lock_key = ANY($1::text[])`,
    [keys]
  );

  const now = Date.now();
  let maxRetry = 0;
  for (const row of res.rows) {
    if (row.locked_until) {
      const until = new Date(row.locked_until).getTime();
      if (until > now) {
        maxRetry = Math.max(maxRetry, Math.ceil((until - now) / 1000));
      }
    }
  }
  return { locked: maxRetry > 0, retryAfterSec: maxRetry };
}

export async function recordFailedLogin(ip: string): Promise<void> {
  const db = await getDb();
  const ipKey = `ip:${sha256(ip)}`;

  const bump = async (key: string, threshold1: number, lock1Min: number, threshold2: number, lock2Min: number) => {
    const existing = await db.query<{ fail_count: number; updated_at: string }>(
      `SELECT fail_count, updated_at FROM auth_lockouts WHERE lock_key = $1`,
      [key]
    );
    const row = existing.rows[0];
    // Reset stale counter after 2 hours of quiet
    const isStale = row && Date.now() - new Date(row.updated_at).getTime() > 2 * 3600_000;
    const nextCount = isStale ? 1 : (row?.fail_count ?? 0) + 1;

    let lockedUntil: string | null = null;
    if (nextCount >= threshold2) {
      lockedUntil = new Date(Date.now() + lock2Min * 60_000).toISOString();
    } else if (nextCount >= threshold1) {
      lockedUntil = new Date(Date.now() + lock1Min * 60_000).toISOString();
    }

    await db.query(
      `INSERT INTO auth_lockouts (lock_key, fail_count, locked_until, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (lock_key) DO UPDATE
       SET fail_count = EXCLUDED.fail_count,
           locked_until = EXCLUDED.locked_until,
           updated_at = NOW()`,
      [key, nextCount, lockedUntil]
    );
  };

  // Per-IP: 5 fails -> 15 min lock, 10 fails -> 60 min lock
  await bump(ipKey, 5, 15, 10, 60);
  // Global botnet defense: 15 fails from any IPs -> 30 min lock, 30 fails -> 2 hour lock
  await bump("global:owner", 15, 30, 30, 120);
}

export async function clearLoginLockout(ip: string): Promise<void> {
  const db = await getDb();
  const ipKey = `ip:${sha256(ip)}`;
  await db.query(`DELETE FROM auth_lockouts WHERE lock_key IN ($1, 'global:owner')`, [ipKey]);
}

// Persistent PostgreSQL-backed brute-force lockout specifically for the Stealth Gate POST unlock
export async function checkGateLockout(
  ip: string
): Promise<{ locked: boolean; retryAfterSec: number }> {
  const db = await getDb();
  const keys = [`gate-ip:${sha256(ip)}`, "gate-global"];
  const res = await db.query<{ lock_key: string; locked_until: string | null }>(
    `SELECT lock_key, locked_until FROM auth_lockouts WHERE lock_key = ANY($1::text[])`,
    [keys]
  );

  const now = Date.now();
  let maxRetry = 0;
  for (const row of res.rows) {
    if (row.locked_until) {
      const until = new Date(row.locked_until).getTime();
      if (until > now) {
        maxRetry = Math.max(maxRetry, Math.ceil((until - now) / 1000));
      }
    }
  }
  return { locked: maxRetry > 0, retryAfterSec: maxRetry };
}

export async function recordFailedGateAttempt(ip: string): Promise<void> {
  const db = await getDb();
  const ipKey = `gate-ip:${sha256(ip)}`;

  const bump = async (
    key: string,
    threshold1: number,
    lock1Min: number,
    threshold2: number,
    lock2Min: number
  ) => {
    const existing = await db.query<{ fail_count: number; updated_at: string }>(
      `SELECT fail_count, updated_at FROM auth_lockouts WHERE lock_key = $1`,
      [key]
    );
    const row = existing.rows[0];
    const isStale = row && Date.now() - new Date(row.updated_at).getTime() > 2 * 3600_000;
    const nextCount = isStale ? 1 : (row?.fail_count ?? 0) + 1;

    let lockedUntil: string | null = null;
    if (nextCount >= threshold2) {
      lockedUntil = new Date(Date.now() + lock2Min * 60_000).toISOString();
    } else if (nextCount >= threshold1) {
      lockedUntil = new Date(Date.now() + lock1Min * 60_000).toISOString();
    }

    await db.query(
      `INSERT INTO auth_lockouts (lock_key, fail_count, locked_until, updated_at)
       VALUES ($1, $2, $3, NOW())
       ON CONFLICT (lock_key) DO UPDATE
       SET fail_count = EXCLUDED.fail_count,
           locked_until = EXCLUDED.locked_until,
           updated_at = NOW()`,
      [key, nextCount, lockedUntil]
    );
  };

  await bump(ipKey, 5, 15, 10, 60);
  await bump("gate-global", 15, 30, 30, 120);
}

export async function clearGateLockout(ip: string): Promise<void> {
  const db = await getDb();
  const ipKey = `gate-ip:${sha256(ip)}`;
  await db.query(`DELETE FROM auth_lockouts WHERE lock_key IN ($1, 'gate-global')`, [ipKey]);
}

// Persistent anti-replay nonce consumption for internal HMAC gate proofs
export async function consumeGateNonce(nonce: string, ttlSec = 90): Promise<boolean> {
  const db = await getDb();
  await db.query("DELETE FROM gate_used_nonces WHERE expires_at < NOW()");
  const expiresAt = new Date(Date.now() + ttlSec * 1000).toISOString();
  const res = await db.query<{ nonce: string }>(
    `INSERT INTO gate_used_nonces (nonce, expires_at)
     VALUES ($1, $2)
     ON CONFLICT (nonce) DO NOTHING
     RETURNING nonce`,
    [nonce, expiresAt]
  );
  return res.rows.length > 0;
}

// Lightweight in-memory sliding-window rate limiter for fast burst protection
const rateBuckets = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const arr = (rateBuckets.get(key) ?? []).filter((ts) => now - ts < windowMs);
  if (arr.length >= maxRequests) {
    rateBuckets.set(key, arr);
    return false;
  }
  arr.push(now);
  rateBuckets.set(key, arr);
  return true;
}

export function normalizeIp(raw: string): string {
  let ip = (raw || "").trim().toLowerCase();
  if (!ip) return "127.0.0.1";
  // Strip IPv4-mapped IPv6 prefix (::ffff:1.2.3.4 -> 1.2.3.4) and normalize loopback
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  if (ip === "::1" || ip === "0:0:0:0:0:0:0:1" || ip === "localhost") return "127.0.0.1";
  // Strip port if present on IPv4 (e.g. 1.2.3.4:54321)
  if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(ip)) {
    ip = ip.split(":")[0];
  }
  return ip.slice(0, 64);
}

export function getClientIp(req: NextRequest): string {
  const trustCf = process.env.TRUST_CLOUDFLARE?.trim().toLowerCase() === "true";
  if (trustCf) {
    const cfIp = req.headers.get("cf-connecting-ip")?.trim();
    if (cfIp) return normalizeIp(cfIp);
  }
  const raw =
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1";
  return normalizeIp(raw);
}
