import crypto from "crypto";
import { getDb } from "./db";
import { hashPassword } from "./auth";
import { assignDiscordRoleForProduct, ensurePaymentOrdersTable, fulfillPaidOrder } from "./payments";
import { DEFAULT_PROFILE_CONFIG } from "./types";
import type { OfficialBadgeId } from "./member-store";

export type StaffRole = "none" | "moderator" | "founder";

export interface ControlUserRow {
  id: string;
  uid: number;
  username: string;
  profileSlug: string;
  email: string;
  plan: "free" | "premium";
  staffRole: StaffRole;
  isActive: boolean;
  isBanned: boolean;
  bannedReason: string;
  discordVerified: boolean;
  discordVerifiedId: string;
  discordUsername: string;
  discordInGuild: boolean;
  officialBadges: OfficialBadgeId[];
  maxStorageMb: number;
  usedStorageMb: number;
  totalViews: number;
  activeSessions: number;
  createdAt: string;
}

export interface ControlOrderRow {
  id: string;
  handle: string;
  productId: string;
  method: string;
  amountCents: number;
  status: string;
  txHash: string;
  discordRoleAssigned: boolean;
  createdAt: string;
  paidAt: string | null;
}

export interface ControlMediaRow {
  id: string;
  memberId: string;
  username: string;
  category: string;
  filename: string;
  mimeType: string;
  sizeMb: number;
  publicUrl: string;
  createdAt: string;
}

export interface ControlPromoRow {
  code: string;
  reward: "premium" | "verified" | "donor";
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export interface ControlAuditRow {
  id: string;
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  details: string;
  createdAt: string;
}

export interface PlatformSettingsState {
  maintenanceMode: boolean;
  registrationsLocked: boolean;
  announcementEnabled: boolean;
  announcementText: string;
}

export interface ControlSnapshot {
  viewerRole: "founder" | "moderator";
  viewerName: string;
  stats: {
    totalUsers: number;
    activeUsers: number;
    premiumUsers: number;
    bannedUsers: number;
    discordVerifiedUsers: number;
    inGuildUsers: number;
    totalViews: number;
    totalStorageMb: number;
    totalOrders: number;
    paidRevenueCents: number;
    totalMediaFiles: number;
    activePromoCodes: number;
  };
  envHealth: {
    discordOAuth: boolean;
    discordBot: boolean;
    googleOAuth: boolean;
    stripe: boolean;
    paypal: boolean;
    btc: boolean;
    ltc: boolean;
    r2Storage: boolean;
  };
  platform: PlatformSettingsState;
  users: ControlUserRow[];
  orders: ControlOrderRow[];
  media: ControlMediaRow[];
  promos: ControlPromoRow[];
  auditLogs: ControlAuditRow[];
}

let controlSchemaReady = false;

export async function ensureControlTables() {
  if (controlSchemaReady) return;
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS control_platform_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
      registrations_locked BOOLEAN NOT NULL DEFAULT FALSE,
      announcement_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      announcement_text TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.query(`
    INSERT INTO control_platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS promo_codes (
      code TEXT PRIMARY KEY,
      reward TEXT NOT NULL,
      max_uses INTEGER NOT NULL DEFAULT 1,
      used_count INTEGER NOT NULL DEFAULT 0,
      active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS control_audit_log (
      id TEXT PRIMARY KEY,
      actor TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      target TEXT NOT NULL DEFAULT '',
      details TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  controlSchemaReady = true;
}

export async function logControlAudit(
  actor: string,
  actorRole: string,
  action: string,
  target = "",
  details = ""
) {
  await ensureControlTables();
  const db = await getDb();
  const id = `aud_${crypto.randomBytes(8).toString("hex")}`;
  await db.query(
    `INSERT INTO control_audit_log (id, actor, actor_role, action, target, details)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [id, actor.slice(0, 64), actorRole, action.slice(0, 64), target.slice(0, 80), details.slice(0, 200)]
  );
}

function parseEnvList(key: string): Set<string> {
  return new Set(
    (process.env[key] || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean)
  );
}

export function isEnvFounder(username?: string | null, discordId?: string | null): boolean {
  const founderNames = parseEnvList("FOUNDER_USERNAMES");
  const founderDiscordIds = parseEnvList("FOUNDER_DISCORD_IDS");
  if (username && founderNames.has(username.trim().toLowerCase())) return true;
  if (discordId && founderDiscordIds.has(discordId.trim().toLowerCase())) return true;
  return false;
}

export async function getMemberStaffRole(memberId: string): Promise<StaffRole> {
  const db = await getDb();
  const res = await db.query<{
    username: string;
    discord_verified_id: string | null;
    staff_role: string | null;
  }>(
    "SELECT username, discord_verified_id, staff_role FROM member_accounts WHERE id = $1 LIMIT 1",
    [memberId]
  );
  const row = res.rows[0];
  if (!row) return "none";
  if (isEnvFounder(row.username, row.discord_verified_id)) return "founder";
  if (row.staff_role === "founder" || row.staff_role === "moderator") {
    return row.staff_role;
  }
  return "none";
}

function parseBadges(raw: unknown): OfficialBadgeId[] {
  if (Array.isArray(raw)) return raw as OfficialBadgeId[];
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as OfficialBadgeId[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}

export async function getPlatformSettings(): Promise<PlatformSettingsState> {
  await ensureControlTables();
  const db = await getDb();
  const res = await db.query<{
    maintenance_mode: boolean;
    registrations_locked: boolean;
    announcement_enabled: boolean;
    announcement_text: string;
  }>(
    "SELECT maintenance_mode, registrations_locked, announcement_enabled, announcement_text FROM control_platform_settings WHERE id = 1 LIMIT 1"
  );
  const r = res.rows[0];
  return {
    maintenanceMode: Boolean(r?.maintenance_mode),
    registrationsLocked: Boolean(r?.registrations_locked),
    announcementEnabled: Boolean(r?.announcement_enabled),
    announcementText: r?.announcement_text || "",
  };
}

export async function getControlSnapshot(
  viewerRole: "founder" | "moderator",
  viewerName = "founder"
): Promise<ControlSnapshot> {
  const db = await getDb();
  await ensurePaymentOrdersTable();
  await ensureControlTables();

  const usersRes = await db.query<{
    id: string;
    uid: number | null;
    username: string;
    profile_slug: string;
    email: string;
    plan: string;
    staff_role: string;
    is_active: boolean;
    is_banned: boolean;
    banned_reason: string;
    discord_verified: boolean;
    discord_verified_id: string;
    discord_username: string;
    discord_in_guild: boolean;
    official_badges: unknown;
    max_storage_mb: number;
    used_bytes: string;
    total_views: string;
    views_offset: number | null;
    active_sessions: string;
    created_at: string;
  }>(`
    SELECT
      m.id, m.uid, m.username, m.profile_slug, m.email, m.plan, m.staff_role,
      m.is_active, m.is_banned, m.banned_reason, m.discord_verified,
      m.discord_verified_id, m.discord_username, m.discord_in_guild,
      m.official_badges, m.max_storage_mb, COALESCE(m.views_offset, 0) AS views_offset,
      COALESCE((SELECT SUM(size_bytes) FROM member_media_assets a WHERE a.member_id = m.id), 0)::text AS used_bytes,
      COALESCE((SELECT COUNT(*) FROM member_analytics_visits v WHERE v.member_id = m.id), 0)::text AS total_views,
      COALESCE((SELECT COUNT(*) FROM member_sessions s WHERE s.member_id = m.id AND s.expires_at > NOW()), 0)::text AS active_sessions,
      m.created_at
    FROM member_accounts m
    ORDER BY COALESCE(m.uid, 999999) ASC, m.created_at ASC
  `);

  const users: ControlUserRow[] = usersRes.rows.map((r) => {
    const effRole: StaffRole = isEnvFounder(r.username, r.discord_verified_id)
      ? "founder"
      : r.staff_role === "founder" || r.staff_role === "moderator"
        ? r.staff_role
        : "none";
    return {
      id: r.id,
      uid: r.uid ?? 0,
      username: r.username,
      profileSlug: r.profile_slug,
      email: viewerRole === "founder" ? r.email : "",
      plan: r.plan === "premium" ? "premium" : "free",
      staffRole: effRole,
      isActive: Boolean(r.is_active),
      isBanned: Boolean(r.is_banned),
      bannedReason: r.banned_reason || "",
      discordVerified: Boolean(r.discord_verified),
      discordVerifiedId: r.discord_verified_id || "",
      discordUsername: r.discord_username || "",
      discordInGuild: Boolean(r.discord_in_guild),
      officialBadges: parseBadges(r.official_badges),
      maxStorageMb: r.max_storage_mb ?? (r.plan === "premium" ? 25 : 10),
      usedStorageMb: Number((Number(r.used_bytes || 0) / (1024 * 1024)).toFixed(1)),
      totalViews: Math.max(0, Number(r.total_views || 0) + Number(r.views_offset || 0)),
      activeSessions: Number(r.active_sessions || 0),
      createdAt: String(r.created_at),
    };
  });

  const platform = await getPlatformSettings();

  let orders: ControlOrderRow[] = [];
  let media: ControlMediaRow[] = [];
  let promos: ControlPromoRow[] = [];
  let auditLogs: ControlAuditRow[] = [];
  let totalOrders = 0;
  let paidRevenueCents = 0;

  const auditRes = await db.query<{
    id: string;
    actor: string;
    actor_role: string;
    action: string;
    target: string;
    details: string;
    created_at: string;
  }>("SELECT * FROM control_audit_log ORDER BY created_at DESC LIMIT 50");
  auditLogs = auditRes.rows.map((a) => ({
    id: a.id,
    actor: a.actor,
    actorRole: a.actor_role,
    action: a.action,
    target: a.target,
    details: a.details,
    createdAt: String(a.created_at),
  }));

  if (viewerRole === "founder") {
    const ordersRes = await db.query<{
      id: string;
      handle: string;
      product_id: string;
      method: string;
      amount_cents: number;
      status: string;
      tx_hash: string;
      discord_role_assigned: boolean;
      created_at: string;
      paid_at: string | null;
    }>("SELECT * FROM payment_orders ORDER BY created_at DESC LIMIT 60");
    orders = ordersRes.rows.map((o) => ({
      id: o.id,
      handle: o.handle,
      productId: o.product_id,
      method: o.method,
      amountCents: o.amount_cents,
      status: o.status,
      txHash: o.tx_hash || "",
      discordRoleAssigned: Boolean(o.discord_role_assigned),
      createdAt: String(o.created_at),
      paidAt: o.paid_at ? String(o.paid_at) : null,
    }));

    const revRes = await db.query<{ cnt: string; rev: string }>(
      "SELECT COUNT(*)::text AS cnt, COALESCE(SUM(CASE WHEN status = 'paid' THEN amount_cents ELSE 0 END), 0)::text AS rev FROM payment_orders"
    );
    totalOrders = Number(revRes.rows[0]?.cnt || 0);
    paidRevenueCents = Number(revRes.rows[0]?.rev || 0);

    const mediaRes = await db.query<{
      id: string;
      member_id: string;
      username: string;
      category: string;
      filename: string;
      mime_type: string;
      size_bytes: number;
      public_url: string;
      created_at: string;
    }>(`
      SELECT a.id, a.member_id, m.username, a.category, a.filename, a.mime_type, a.size_bytes, a.public_url, a.created_at
      FROM member_media_assets a
      JOIN member_accounts m ON m.id = a.member_id
      ORDER BY a.created_at DESC
      LIMIT 60
    `);
    media = mediaRes.rows.map((m) => ({
      id: m.id,
      memberId: m.member_id,
      username: m.username,
      category: m.category,
      filename: m.filename,
      mimeType: m.mime_type,
      sizeMb: Number((Number(m.size_bytes || 0) / (1024 * 1024)).toFixed(2)),
      publicUrl: m.public_url,
      createdAt: String(m.created_at),
    }));

    const promoRes = await db.query<{
      code: string;
      reward: string;
      max_uses: number;
      used_count: number;
      active: boolean;
      created_at: string;
    }>("SELECT * FROM promo_codes ORDER BY created_at DESC LIMIT 50");
    promos = promoRes.rows.map((p) => ({
      code: p.code,
      reward: (p.reward === "verified" || p.reward === "donor" ? p.reward : "premium") as
        | "premium"
        | "verified"
        | "donor",
      maxUses: p.max_uses,
      usedCount: p.used_count,
      active: Boolean(p.active),
      createdAt: String(p.created_at),
    }));
  }

  return {
    viewerRole,
    viewerName,
    stats: {
      totalUsers: users.length,
      activeUsers: users.filter((u) => u.isActive && !u.isBanned).length,
      premiumUsers: users.filter((u) => u.plan === "premium").length,
      bannedUsers: users.filter((u) => u.isBanned).length,
      discordVerifiedUsers: users.filter((u) => u.discordVerified).length,
      inGuildUsers: users.filter((u) => u.discordInGuild).length,
      totalViews: users.reduce((s, u) => s + u.totalViews, 0),
      totalStorageMb: Number(users.reduce((s, u) => s + u.usedStorageMb, 0).toFixed(1)),
      totalOrders,
      paidRevenueCents,
      totalMediaFiles: media.length,
      activePromoCodes: promos.filter((p) => p.active && p.usedCount < p.maxUses).length,
    },
    envHealth: {
      discordOAuth: Boolean(process.env.DISCORD_CLIENT_ID && process.env.DISCORD_CLIENT_SECRET),
      discordBot: Boolean(process.env.DISCORD_BOT_TOKEN && process.env.DISCORD_GUILD_ID),
      googleOAuth: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      stripe: Boolean(process.env.STRIPE_SECRET_KEY),
      paypal: Boolean(process.env.PAYPAL_CLIENT_ID && process.env.PAYPAL_CLIENT_SECRET),
      btc: Boolean(process.env.CRYPTO_BTC_ADDRESS),
      ltc: Boolean(process.env.CRYPTO_LTC_ADDRESS),
      r2Storage: Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_BUCKET_NAME),
    },
    platform,
    users,
    orders,
    media,
    promos,
    auditLogs,
  };
}

// === USER MANAGEMENT ACTIONS ===

export async function controlCreateUser(opts: {
  username: string;
  password: string;
  plan?: "free" | "premium";
  staffRole?: StaffRole;
}) {
  const db = await getDb();
  const clean = opts.username.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  if (clean.length < 2) throw new Error("Username must be at least 2 characters.");
  if (opts.password.length < 6) throw new Error("Password must be at least 6 characters.");

  const { hash, salt } = await hashPassword(opts.password);
  const id = `usr-${crypto.randomBytes(8).toString("hex")}`;
  const uidRes = await db.query<{ next_uid: number }>(
    "SELECT COALESCE(MAX(uid), 0) + 1 AS next_uid FROM member_accounts"
  );
  const uid = Number(uidRes.rows[0]?.next_uid || 1);

  const blankCfg = {
    ...DEFAULT_PROFILE_CONFIG,
    profile: { ...DEFAULT_PROFILE_CONFIG.profile, username: clean, displayName: clean },
  };

  await db.query(
    `INSERT INTO member_accounts (
      id, uid, username, profile_slug, password_hash, password_salt,
      plan, staff_role, is_active, draft_config, published_config, published_version
    ) VALUES ($1, $2, $3, $3, $4, $5, $6, $7, TRUE, $8::jsonb, $8::jsonb, 1)`,
    [
      id,
      uid,
      clean,
      hash,
      salt,
      opts.plan === "premium" ? "premium" : "free",
      opts.staffRole === "founder" || opts.staffRole === "moderator" ? opts.staffRole : "none",
      JSON.stringify(blankCfg),
    ]
  );
  return { id, uid, username: clean };
}

export async function controlUpdateUserPlan(memberId: string, plan: "free" | "premium") {
  const db = await getDb();
  const nextQuota = plan === "premium" ? 25 : 10;
  await db.query(
    "UPDATE member_accounts SET plan = $1, max_storage_mb = $2, updated_at = NOW() WHERE id = $3",
    [plan, nextQuota, memberId]
  );
}

export async function controlUpdateUserRole(memberId: string, role: StaffRole) {
  const db = await getDb();
  await db.query("UPDATE member_accounts SET staff_role = $1, updated_at = NOW() WHERE id = $2", [
    role,
    memberId,
  ]);
}

export async function controlUpdateUsername(memberId: string, newUsername: string) {
  const db = await getDb();
  const clean = newUsername.trim().toLowerCase().replace(/[^a-z0-9._-]/g, "");
  if (clean.length < 2) throw new Error("Username must be at least 2 characters.");
  await db.query(
    "UPDATE member_accounts SET username = $1, profile_slug = $1, updated_at = NOW() WHERE id = $2",
    [clean, memberId]
  );
}

export async function controlSetUserUid(memberId: string, newUid: number) {
  const db = await getDb();
  const clamped = Math.max(1, Math.floor(newUid));
  await db.query("UPDATE member_accounts SET uid = $1, updated_at = NOW() WHERE id = $2", [
    clamped,
    memberId,
  ]);
}

export async function controlResetUserPassword(memberId: string, newPassword: string) {
  if (newPassword.length < 6) throw new Error("Password must be at least 6 characters.");
  const db = await getDb();
  const { hash, salt } = await hashPassword(newPassword);
  await db.query(
    "UPDATE member_accounts SET password_hash = $1, password_salt = $2, updated_at = NOW() WHERE id = $3",
    [hash, salt, memberId]
  );
  await db.query("DELETE FROM member_sessions WHERE member_id = $1", [memberId]);
}

export async function controlSetUserEmail(memberId: string, email: string) {
  const db = await getDb();
  await db.query("UPDATE member_accounts SET email = $1, updated_at = NOW() WHERE id = $2", [
    email.trim().toLowerCase().slice(0, 120),
    memberId,
  ]);
}

export async function controlOverrideDiscordStatus(
  memberId: string,
  verified: boolean,
  inGuild: boolean
) {
  const db = await getDb();
  await db.query(
    `UPDATE member_accounts
     SET discord_verified = $1, discord_in_guild = $2, updated_at = NOW()
     WHERE id = $3`,
    [verified, inGuild, memberId]
  );
}

export async function controlKickUserSessions(memberId: string) {
  const db = await getDb();
  await db.query("DELETE FROM member_sessions WHERE member_id = $1", [memberId]);
}

export async function controlKickAllNonStaffSessions() {
  const db = await getDb();
  await db.query(`
    DELETE FROM member_sessions
    WHERE member_id IN (SELECT id FROM member_accounts WHERE staff_role = 'none')
  `);
}

export async function controlResetUserProfileConfig(memberId: string) {
  const db = await getDb();
  const row = await db.query<{ username: string }>(
    "SELECT username FROM member_accounts WHERE id = $1 LIMIT 1",
    [memberId]
  );
  const uname = row.rows[0]?.username || "user";
  const blank = {
    ...DEFAULT_PROFILE_CONFIG,
    profile: { ...DEFAULT_PROFILE_CONFIG.profile, username: uname, displayName: uname },
  };
  await db.query(
    "UPDATE member_accounts SET draft_config = $1::jsonb, published_config = $1::jsonb, updated_at = NOW() WHERE id = $2",
    [JSON.stringify(blank), memberId]
  );
}

export async function controlWipeUserViews(memberId: string) {
  const db = await getDb();
  await db.query("DELETE FROM member_analytics_visits WHERE member_id = $1", [memberId]);
  await db.query("DELETE FROM member_analytics_clicks WHERE member_id = $1", [memberId]);
  await db.query("UPDATE member_accounts SET views_offset = 0, updated_at = NOW() WHERE id = $1", [memberId]);
}

export async function controlSetUserViews(memberId: string, targetViews: number) {
  const db = await getDb();
  const safeTarget = Math.max(0, Math.min(10_000_000, Math.floor(targetViews)));
  const countRes = await db.query<{ c: string }>(
    "SELECT COUNT(*)::text AS c FROM member_analytics_visits WHERE member_id = $1",
    [memberId]
  );
  const realViews = Number(countRes.rows[0]?.c ?? 0);
  const offset = safeTarget - realViews;
  await db.query(
    "UPDATE member_accounts SET views_offset = $2, updated_at = NOW() WHERE id = $1",
    [memberId, offset]
  );
  return safeTarget;
}

export async function controlSetUserBan(memberId: string, banned: boolean, reason = "") {
  const db = await getDb();
  if (banned) {
    await db.query(
      `UPDATE member_accounts
       SET is_banned = TRUE, is_active = FALSE, banned_reason = $1, banned_at = NOW(), updated_at = NOW()
       WHERE id = $2`,
      [reason.trim().slice(0, 200), memberId]
    );
    await db.query("DELETE FROM member_sessions WHERE member_id = $1", [memberId]);
  } else {
    await db.query(
      `UPDATE member_accounts
       SET is_banned = FALSE, is_active = TRUE, banned_reason = '', banned_at = NULL, updated_at = NOW()
       WHERE id = $1`,
      [memberId]
    );
  }
}

export async function controlSetUserActive(memberId: string, active: boolean) {
  const db = await getDb();
  await db.query("UPDATE member_accounts SET is_active = $1, updated_at = NOW() WHERE id = $2", [
    active,
    memberId,
  ]);
}

export async function controlSetUserBadges(memberId: string, badges: OfficialBadgeId[]) {
  const db = await getDb();
  const unique = Array.from(new Set(badges));
  await db.query(
    "UPDATE member_accounts SET official_badges = $1::jsonb, updated_at = NOW() WHERE id = $2",
    [JSON.stringify(unique), memberId]
  );
}

export async function controlSetUserStorageQuota(memberId: string, maxStorageMb: number) {
  const db = await getDb();
  const clamped = Math.min(2000, Math.max(5, Math.round(maxStorageMb)));
  await db.query(
    "UPDATE member_accounts SET max_storage_mb = $1, updated_at = NOW() WHERE id = $2",
    [clamped, memberId]
  );
}

export async function controlDeleteUser(memberId: string) {
  const db = await getDb();
  await db.query("DELETE FROM member_accounts WHERE id = $1", [memberId]);
}

export async function controlResetAllUids(): Promise<number> {
  const db = await getDb();
  const res = await db.query<{ id: string }>(
    "SELECT id FROM member_accounts ORDER BY created_at ASC, id ASC"
  );
  await db.query("UPDATE member_accounts SET uid = NULL");
  let nextUid = 1;
  for (const row of res.rows) {
    await db.query("UPDATE member_accounts SET uid = $1 WHERE id = $2", [nextUid, row.id]);
    nextUid += 1;
  }
  return res.rows.length;
}

export async function controlGrantEarlyToAll(): Promise<number> {
  const db = await getDb();
  const res = await db.query<{ id: string; official_badges: unknown }>(
    "SELECT id, official_badges FROM member_accounts"
  );
  let updated = 0;
  for (const r of res.rows) {
    const cur = parseBadges(r.official_badges);
    if (!cur.includes("early")) {
      await db.query("UPDATE member_accounts SET official_badges = $1::jsonb WHERE id = $2", [
        JSON.stringify([...cur, "early"]),
        r.id,
      ]);
      updated += 1;
    }
  }
  return updated;
}

// === PLATFORM, PROMO, MEDIA & DISCORD PUSH ACTIONS ===

export async function controlUpdatePlatformSettings(patch: Partial<PlatformSettingsState>) {
  await ensureControlTables();
  const cur = await getPlatformSettings();
  const next: PlatformSettingsState = {
    maintenanceMode: patch.maintenanceMode ?? cur.maintenanceMode,
    registrationsLocked: patch.registrationsLocked ?? cur.registrationsLocked,
    announcementEnabled: patch.announcementEnabled ?? cur.announcementEnabled,
    announcementText: patch.announcementText ?? cur.announcementText,
  };
  const db = await getDb();
  await db.query(
    `UPDATE control_platform_settings
     SET maintenance_mode = $1,
         registrations_locked = $2,
         announcement_enabled = $3,
         announcement_text = $4,
         updated_at = NOW()
     WHERE id = 1`,
    [
      next.maintenanceMode,
      next.registrationsLocked,
      next.announcementEnabled,
      next.announcementText.slice(0, 220),
    ]
  );
}

export async function controlCreatePromoCode(
  reward: "premium" | "verified" | "donor",
  maxUses: number,
  customCode?: string
): Promise<string> {
  await ensureControlTables();
  const db = await getDb();
  const code =
    customCode?.trim().toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24) ||
    `DL-${crypto.randomBytes(2).toString("hex").toUpperCase()}-${crypto
      .randomBytes(2)
      .toString("hex")
      .toUpperCase()}`;
  const clampedUses = Math.min(1000, Math.max(1, Math.floor(maxUses || 1)));
  await db.query(
    `INSERT INTO promo_codes (code, reward, max_uses, used_count, active)
     VALUES ($1, $2, $3, 0, TRUE)
     ON CONFLICT (code) DO UPDATE SET reward = EXCLUDED.reward, max_uses = EXCLUDED.max_uses, active = TRUE`,
    [code, reward, clampedUses]
  );
  return code;
}

export async function controlDeletePromoCode(code: string) {
  await ensureControlTables();
  const db = await getDb();
  await db.query("DELETE FROM promo_codes WHERE code = $1", [code]);
}

export async function controlDeleteMediaFile(assetId: string) {
  const db = await getDb();
  await db.query("DELETE FROM member_media_assets WHERE id = $1", [assetId]);
}

export async function controlPushDiscordRole(memberId: string, productId: string) {
  const db = await getDb();
  const res = await db.query<{ discord_verified_id: string }>(
    "SELECT discord_verified_id FROM member_accounts WHERE id = $1 LIMIT 1",
    [memberId]
  );
  const discordId = res.rows[0]?.discord_verified_id || "";
  if (!discordId) return { assigned: false, reason: "User has no linked Discord ID." };
  return assignDiscordRoleForProduct(discordId, productId);
}

export async function controlFulfillOrder(orderId: string) {
  return fulfillPaidOrder(orderId);
}
