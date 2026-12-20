import crypto from "crypto";
import { cookies, headers } from "next/headers";
import { getDb } from "./db";
import { hashPassword, timingSafeStringEqual, verifyPassword } from "./auth";
import { DEFAULT_PROFILE_CONFIG } from "./types";

export const MEMBER_SESSION_COOKIE_NAME = "deathlog_member_session";
export const LOCAL_LOGOUT_COOKIE_NAME = "deathlog_local_logged_out";
export const MEMBER_COOKIE_PATH = "/";
const MEMBER_SESSION_TTL_DAYS = 14;
const DUMMY_SALT = "a9b8c7d6e5f403122334455667788990";

const LOCAL_FOUNDER_USERNAME = "founder";
const LOCAL_FOUNDER_SLUG = "founder";
const LOCAL_FOUNDER_EMAIL = "founder@deathlog.local";
const LOCAL_FOUNDER_PASSWORD = process.env.LOCAL_FOUNDER_PASSWORD || "deathlog123";
const LOCAL_FOUNDER_BADGES = [
  "founder",
  "early",
  "staff",
  "developer",
  "donor",
  "booster",
  "verified",
  "recruiter",
  "christmas",
  "iphone",
  "android",
];

let localFounderSeedPromise: Promise<AuthenticatedMember | null> | null = null;

function isLocalPreviewDb(): boolean {
  return process.env.NODE_ENV !== "production" && !process.env.DATABASE_URL?.trim();
}

async function ensureLocalFounderMember(): Promise<AuthenticatedMember | null> {
  if (!isLocalPreviewDb()) return null;
  if (!localFounderSeedPromise) {
    localFounderSeedPromise = (async () => {
      const db = await getDb();

      const ownerCheck = await db.query<{ id: number }>("SELECT id FROM owner_account WHERE id = 1");
      if (ownerCheck.rows.length === 0) {
        const { hash, salt } = await hashPassword(LOCAL_FOUNDER_PASSWORD);
        await db.query(
          `INSERT INTO owner_account (id, username, password_hash, password_salt)
           VALUES (1, $1, $2, $3)
           ON CONFLICT (id) DO NOTHING`,
          [LOCAL_FOUNDER_USERNAME, hash, salt]
        );
      }

      const existing = await db.query<{
        id: string;
        username: string;
        profile_slug: string;
        plan: string;
        max_storage_mb: number;
      }>(
        `SELECT id, username, profile_slug, plan, max_storage_mb
         FROM member_accounts
         WHERE LOWER(username) = $1 OR LOWER(profile_slug) = $2
         LIMIT 1`,
        [LOCAL_FOUNDER_USERNAME, LOCAL_FOUNDER_SLUG]
      );

      let row = existing.rows[0];
      if (!row) {
        const memberId = `mem_${crypto.randomBytes(8).toString("hex")}`;
        const { hash, salt } = await hashPassword(LOCAL_FOUNDER_PASSWORD);
        const uidOneRes = await db.query<{ id: string }>(
          "SELECT id FROM member_accounts WHERE uid = 1 LIMIT 1"
        );
        let nextUid = 1;
        if (uidOneRes.rows.length > 0) {
          const maxRes = await db.query<{ next_uid: number }>(
            "SELECT COALESCE(MAX(uid), 0) + 1 AS next_uid FROM member_accounts"
          );
          nextUid = Number(maxRes.rows[0]?.next_uid || 1);
        }

        const founderConfig = {
          ...DEFAULT_PROFILE_CONFIG,
          profile: {
            ...DEFAULT_PROFILE_CONFIG.profile,
            username: LOCAL_FOUNDER_USERNAME,
            displayName: "Founder",
            bio: "DEATHLOG Local Founder Profile",
            statusText: "Building locally",
            statusDot: "online" as const,
          },
        };

        await db.query(
          `INSERT INTO member_accounts (
             id, uid, username, profile_slug, email, password_hash, password_salt,
             is_active, is_banned, plan, staff_role, max_storage_mb,
             official_badges, hidden_badges,
             discord_verified, discord_verified_id, discord_username, discord_in_guild, discord_connected_at,
             draft_config, published_config
           ) VALUES (
             $1, $2, $3, $4, $5, $6, $7,
             TRUE, FALSE, 'premium', 'founder', 500,
             $8::jsonb, '[]'::jsonb,
             TRUE, '100000000000000001', $9, TRUE, NOW(),
             $10::jsonb, $10::jsonb
           )`,
          [
            memberId,
            nextUid,
            LOCAL_FOUNDER_USERNAME,
            LOCAL_FOUNDER_SLUG,
            LOCAL_FOUNDER_EMAIL,
            hash,
            salt,
            JSON.stringify(LOCAL_FOUNDER_BADGES),
            LOCAL_FOUNDER_USERNAME,
            JSON.stringify(founderConfig),
          ]
        );

        row = {
          id: memberId,
          username: LOCAL_FOUNDER_USERNAME,
          profile_slug: LOCAL_FOUNDER_SLUG,
          plan: "premium",
          max_storage_mb: 500,
        };
      }

      const effectivePlan: "free" | "premium" = row.plan === "premium" ? "premium" : "free";
      return {
        id: row.id,
        username: row.username,
        profileSlug: row.profile_slug,
        plan: effectivePlan,
        maxStorageMb: Math.max(1, Number(row.max_storage_mb || 25)),
      };
    })().catch((err) => {
      localFounderSeedPromise = null;
      console.error("[deathlog] Failed to ensure local founder account:", err);
      return null;
    });
  }
  return localFounderSeedPromise;
}

function sha256(input: string): string {
  return crypto.createHash("sha256").update(input).digest("hex");
}

export interface AuthenticatedMember {
  id: string;
  username: string;
  profileSlug: string;
  plan: "free" | "premium";
  maxStorageMb: number;
}

export type MemberAuthResult =
  | { ok: true; member: AuthenticatedMember }
  | { ok: false; paused?: boolean };

export async function authenticateMember(
  username: string,
  password: string
): Promise<MemberAuthResult> {
  if (isLocalPreviewDb()) {
    await ensureLocalFounderMember();
  }
  const cleanUser = username.trim().replace(/^@+/, "").toLowerCase();
  const db = await getDb();
  const res = await db.query<{
    id: string;
    username: string;
    profile_slug: string;
    email: string;
    password_hash: string;
    password_salt: string;
    is_active: boolean;
    is_banned: boolean;
    plan: string;
    max_storage_mb: number;
  }>(
    `SELECT id, username, profile_slug, email, password_hash, password_salt, is_active, is_banned, plan, max_storage_mb
     FROM member_accounts
     WHERE LOWER(username) = $1 OR LOWER(profile_slug) = $1 OR (email <> '' AND LOWER(email) = $1)
     LIMIT 1`,
    [cleanUser]
  );

  const row = res.rows[0];
  if (!row) {
    // Burn identical scrypt time to prevent username enumeration
    await hashPassword(password, DUMMY_SALT);
    return { ok: false };
  }

  const userMatches =
    timingSafeStringEqual(row.username.toLowerCase(), cleanUser) ||
    timingSafeStringEqual(row.profile_slug.toLowerCase(), cleanUser) ||
    (row.email.length > 0 && timingSafeStringEqual(row.email.toLowerCase(), cleanUser));
  const passMatches = await verifyPassword(password, row.password_hash, row.password_salt);
  if (!userMatches || !passMatches) {
    return { ok: false };
  }
  if (!row.is_active || row.is_banned) {
    return { ok: false, paused: true };
  }

  const effectivePlan = row.plan === "premium" ? "premium" : "free";
  return {
    ok: true,
    member: {
      id: row.id,
      username: row.username,
      profileSlug: row.profile_slug,
      plan: effectivePlan,
      maxStorageMb: Math.max(1, Number(row.max_storage_mb || (effectivePlan === "premium" ? 25 : 10))),
    },
  };
}

export async function createMemberSession(memberId: string, userAgent = ""): Promise<string> {
  const db = await getDb();
  const rawToken = crypto.randomBytes(32).toString("base64url");
  const tokenHash = sha256(rawToken);
  const expiresAt = new Date(Date.now() + MEMBER_SESSION_TTL_DAYS * 86400_000).toISOString();

  await db.query("DELETE FROM member_sessions WHERE expires_at < NOW()");
  await db.query(
    `INSERT INTO member_sessions (token_hash, member_id, user_agent, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [tokenHash, memberId, userAgent.slice(0, 240), expiresAt]
  );

  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
    process.env.NODE_ENV === "production";
  const jar = await cookies();
  jar.set(MEMBER_SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: MEMBER_COOKIE_PATH,
    maxAge: MEMBER_SESSION_TTL_DAYS * 86400,
  });
  jar.set(LOCAL_LOGOUT_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: MEMBER_COOKIE_PATH,
    maxAge: 0,
  });

  return rawToken;
}

export async function getAuthenticatedMember(): Promise<AuthenticatedMember | null> {
  const jar = await cookies();
  const raw = jar.get(MEMBER_SESSION_COOKIE_NAME)?.value;

  if (raw) {
    const db = await getDb();
    const res = await db.query<{
      id: string;
      username: string;
      profile_slug: string;
      plan: string;
      max_storage_mb: number;
    }>(
      `SELECT m.id, m.username, m.profile_slug, m.plan, m.max_storage_mb
       FROM member_sessions s
       JOIN member_accounts m ON m.id = s.member_id
       WHERE s.token_hash = $1 AND s.expires_at > NOW() AND m.is_active = TRUE AND m.is_banned = FALSE
       LIMIT 1`,
      [sha256(raw)]
    );

    const row = res.rows[0];
    if (row) {
      const effectivePlan = row.plan === "premium" ? "premium" : "free";
      return {
        id: row.id,
        username: row.username,
        profileSlug: row.profile_slug,
        plan: effectivePlan,
        maxStorageMb: effectivePlan === "premium" ? 25 : 10,
      };
    }
  }

  if (isLocalPreviewDb() && jar.get(LOCAL_LOGOUT_COOKIE_NAME)?.value !== "1") {
    return ensureLocalFounderMember();
  }

  return null;
}

export async function revokeCurrentMemberSession(): Promise<void> {
  const jar = await cookies();
  const raw = jar.get(MEMBER_SESSION_COOKIE_NAME)?.value;
  if (raw) {
    const db = await getDb();
    await db.query("DELETE FROM member_sessions WHERE token_hash = $1", [sha256(raw)]);
  }
  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
    process.env.NODE_ENV === "production";
  jar.set(MEMBER_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: MEMBER_COOKIE_PATH,
    maxAge: 0,
  });
  if (isLocalPreviewDb()) {
    jar.set(LOCAL_LOGOUT_COOKIE_NAME, "1", {
      httpOnly: true,
      sameSite: isHttps ? "none" : "lax",
      secure: isHttps,
      path: MEMBER_COOKIE_PATH,
      maxAge: MEMBER_SESSION_TTL_DAYS * 86400,
    });
  }
}

export async function revokeAllMemberSessions(memberId: string): Promise<void> {
  const db = await getDb();
  await db.query("DELETE FROM member_sessions WHERE member_id = $1", [memberId]);
  const hdrs = await headers();
  const isHttps =
    hdrs.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https" ||
    process.env.NODE_ENV === "production";
  const jar = await cookies();
  jar.set(MEMBER_SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: isHttps ? "none" : "lax",
    secure: isHttps,
    path: MEMBER_COOKIE_PATH,
    maxAge: 0,
  });
  if (isLocalPreviewDb()) {
    jar.set(LOCAL_LOGOUT_COOKIE_NAME, "1", {
      httpOnly: true,
      sameSite: isHttps ? "none" : "lax",
      secure: isHttps,
      path: MEMBER_COOKIE_PATH,
      maxAge: MEMBER_SESSION_TTL_DAYS * 86400,
    });
  }
}

export async function updateMemberPassword(
  memberId: string,
  currentPassword: string,
  newPassword: string,
  userAgent = ""
): Promise<boolean> {
  const db = await getDb();
  const res = await db.query<{ password_hash: string; password_salt: string }>(
    "SELECT password_hash, password_salt FROM member_accounts WHERE id = $1 AND is_active = TRUE",
    [memberId]
  );
  const row = res.rows[0];
  if (!row) return false;
  if (!(await verifyPassword(currentPassword, row.password_hash, row.password_salt))) return false;

  const { hash, salt } = await hashPassword(newPassword);
  await db.query(
    "UPDATE member_accounts SET password_hash = $1, password_salt = $2, updated_at = NOW() WHERE id = $3",
    [hash, salt, memberId]
  );

  // Revoke all previous sessions for THIS member only and issue a fresh session
  await db.query("DELETE FROM member_sessions WHERE member_id = $1", [memberId]);
  await createMemberSession(memberId, userAgent);
  return true;
}

// Persistent PostgreSQL-backed brute-force lockout for /studio member logins
export async function checkMemberLoginLockout(
  ip: string,
  username?: string
): Promise<{ locked: boolean; retryAfterSec: number }> {
  const db = await getDb();
  const keys = [`member-ip:${sha256(ip)}`];
  if (username?.trim()) {
    keys.push(`member-user:${sha256(username.trim().toLowerCase())}`);
  }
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

export async function recordFailedMemberLogin(ip: string, username?: string): Promise<void> {
  const db = await getDb();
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

  await bump(`member-ip:${sha256(ip)}`, 5, 15, 10, 60);
  if (username?.trim()) {
    await bump(`member-user:${sha256(username.trim().toLowerCase())}`, 8, 20, 16, 60);
  }
}

export async function clearMemberLoginLockout(ip: string, username?: string): Promise<void> {
  const db = await getDb();
  const keys = [`member-ip:${sha256(ip)}`];
  if (username?.trim()) {
    const clean = username.trim().replace(/^@+/, "").toLowerCase();
    keys.push(`member-user:${sha256(clean)}`);
  }
  await db.query(`DELETE FROM auth_lockouts WHERE lock_key = ANY($1::text[])`, [keys]);
}

export async function clearAllMemberLockouts(): Promise<void> {
  const db = await getDb();
  await db.query(`DELETE FROM auth_lockouts WHERE lock_key LIKE 'member-%'`);
}
