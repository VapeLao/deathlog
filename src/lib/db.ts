import crypto from "crypto";
import path from "path";
import fs from "fs";
import { Pool } from "pg";
import { PGlite } from "@electric-sql/pglite";

export interface QueryResult<T = Record<string, unknown>> {
  rows: T[];
  rowCount: number;
}

interface DbAdapter {
  engine: "postgresql" | "pglite";
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<QueryResult<T>>;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS owner_account (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  username TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  totp_secret_enc TEXT NOT NULL DEFAULT '',
  totp_pending_secret_enc TEXT NOT NULL DEFAULT '',
  totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  totp_mode TEXT NOT NULL DEFAULT 'totp_only',
  totp_last_step BIGINT NOT NULL DEFAULT 0,
  totp_recovery_hashes JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE owner_account ADD COLUMN IF NOT EXISTS totp_secret_enc TEXT NOT NULL DEFAULT '';
ALTER TABLE owner_account ADD COLUMN IF NOT EXISTS totp_pending_secret_enc TEXT NOT NULL DEFAULT '';
ALTER TABLE owner_account ADD COLUMN IF NOT EXISTS totp_enabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE owner_account ADD COLUMN IF NOT EXISTS totp_mode TEXT NOT NULL DEFAULT 'totp_only';
ALTER TABLE owner_account ADD COLUMN IF NOT EXISTS totp_last_step BIGINT NOT NULL DEFAULT 0;
ALTER TABLE owner_account ADD COLUMN IF NOT EXISTS totp_recovery_hashes JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES owner_account(id) ON DELETE CASCADE,
  user_agent TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS auth_lockouts (
  lock_key TEXT PRIMARY KEY,
  fail_count INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gate_used_nonces (
  nonce TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_gate_nonces_exp ON gate_used_nonces(expires_at);

CREATE TABLE IF NOT EXISTS profile_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  draft_config JSONB NOT NULL,
  published_config JSONB NOT NULL,
  draft_version INTEGER NOT NULL DEFAULT 1,
  published_version INTEGER NOT NULL DEFAULT 1,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profile_versions (
  id TEXT PRIMARY KEY,
  version_number INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  config JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_assets (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  storage_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  storage_provider TEXT NOT NULL DEFAULT 'local',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_blobs (
  storage_key TEXT PRIMARY KEY,
  mime_type TEXT NOT NULL,
  data_base64 TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS analytics_visits (
  id BIGSERIAL PRIMARY KEY,
  visitor_hash TEXT NOT NULL,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  device TEXT NOT NULL DEFAULT 'Desktop',
  referrer TEXT NOT NULL DEFAULT 'Direct',
  country TEXT NOT NULL DEFAULT 'Unknown',
  ip_address TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  browser TEXT NOT NULL DEFAULT '',
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE analytics_visits ADD COLUMN IF NOT EXISTS ip_address TEXT NOT NULL DEFAULT '';
ALTER TABLE analytics_visits ADD COLUMN IF NOT EXISTS region TEXT NOT NULL DEFAULT '';
ALTER TABLE analytics_visits ADD COLUMN IF NOT EXISTS city TEXT NOT NULL DEFAULT '';
ALTER TABLE analytics_visits ADD COLUMN IF NOT EXISTS browser TEXT NOT NULL DEFAULT '';
ALTER TABLE analytics_visits ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE analytics_visits ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

CREATE INDEX IF NOT EXISTS idx_analytics_visits_date ON analytics_visits(visit_date);
CREATE INDEX IF NOT EXISTS idx_analytics_visits_hash ON analytics_visits(visitor_hash, visit_date);

CREATE TABLE IF NOT EXISTS analytics_link_clicks (
  id BIGSERIAL PRIMARY KEY,
  link_id TEXT NOT NULL,
  label TEXT NOT NULL,
  platform TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_clicks_link ON analytics_link_clicks(link_id);

CREATE TABLE IF NOT EXISTS platform_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  registration_open BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO platform_settings (id, registration_open)
VALUES (1, TRUE)
ON CONFLICT (id) DO NOTHING;

-- Isolated member tables — physically separated from owner tables
CREATE TABLE IF NOT EXISTS member_accounts (
  id TEXT PRIMARY KEY,
  uid INTEGER,
  username TEXT NOT NULL UNIQUE,
  profile_slug TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  password_salt TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  plan TEXT NOT NULL DEFAULT 'free',
  official_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden_badges JSONB NOT NULL DEFAULT '[]'::jsonb,
  max_storage_mb INTEGER NOT NULL DEFAULT 60,
  draft_config JSONB NOT NULL,
  published_config JSONB NOT NULL,
  draft_version INTEGER NOT NULL DEFAULT 1,
  published_version INTEGER NOT NULL DEFAULT 1,
  has_unpublished_changes BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS uid INTEGER;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS email TEXT NOT NULL DEFAULT '';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS official_badges JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS hidden_badges JSONB NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS oauth_provider TEXT NOT NULL DEFAULT '';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS oauth_subject TEXT NOT NULL DEFAULT '';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS referred_by_member_id TEXT REFERENCES member_accounts(id) ON DELETE SET NULL;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_verified BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_verified_id TEXT NOT NULL DEFAULT '';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_username TEXT NOT NULL DEFAULT '';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_avatar_url TEXT NOT NULL DEFAULT '';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_in_guild BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS discord_connected_at TIMESTAMPTZ;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS staff_role TEXT NOT NULL DEFAULT 'none';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS is_banned BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS banned_reason TEXT NOT NULL DEFAULT '';
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS banned_at TIMESTAMPTZ;
ALTER TABLE member_accounts ADD COLUMN IF NOT EXISTS views_offset INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS idx_member_accounts_uid ON member_accounts(uid) WHERE uid IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS idx_member_accounts_oauth ON member_accounts(oauth_provider, oauth_subject) WHERE oauth_provider <> '' AND oauth_subject <> '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_member_accounts_discord_id ON member_accounts(discord_verified_id) WHERE discord_verified = TRUE AND discord_verified_id <> '';

CREATE TABLE IF NOT EXISTS member_sessions (
  token_hash TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  user_agent TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_sessions_member ON member_sessions(member_id);

CREATE TABLE IF NOT EXISTS member_versions (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  config JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_versions_member ON member_versions(member_id, version_number DESC);

CREATE TABLE IF NOT EXISTS member_media_assets (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  filename TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  size_bytes BIGINT NOT NULL,
  storage_key TEXT NOT NULL,
  public_url TEXT NOT NULL,
  storage_provider TEXT NOT NULL DEFAULT 'local',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_media_member ON member_media_assets(member_id, created_at DESC);

CREATE TABLE IF NOT EXISTS member_analytics_visits (
  id BIGSERIAL PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  visitor_hash TEXT NOT NULL,
  visit_date DATE NOT NULL DEFAULT CURRENT_DATE,
  device TEXT NOT NULL DEFAULT 'Desktop',
  referrer TEXT NOT NULL DEFAULT 'Direct',
  country TEXT NOT NULL DEFAULT 'Unknown',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_visits_member_date ON member_analytics_visits(member_id, visit_date);
CREATE INDEX IF NOT EXISTS idx_member_visits_member_hash ON member_analytics_visits(member_id, visitor_hash, visit_date);

CREATE TABLE IF NOT EXISTS member_analytics_clicks (
  id BIGSERIAL PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  link_id TEXT NOT NULL,
  label TEXT NOT NULL,
  platform TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_clicks_member_link ON member_analytics_clicks(member_id, link_id);

CREATE TABLE IF NOT EXISTS member_referrals (
  id TEXT PRIMARY KEY,
  referrer_member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  referred_member_id TEXT NOT NULL UNIQUE REFERENCES member_accounts(id) ON DELETE CASCADE,
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_member_referrals_referrer ON member_referrals(referrer_member_id, created_at DESC);

CREATE TABLE IF NOT EXISTS verification_requests (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  profile_url TEXT NOT NULL,
  followers_count INTEGER NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending',
  reviewer_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_verification_requests_member ON verification_requests(member_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_verification_requests_status ON verification_requests(status, created_at DESC);

CREATE TABLE IF NOT EXISTS discord_link_codes (
  code TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES member_accounts(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discord_link_codes_member ON discord_link_codes(member_id);

CREATE TABLE IF NOT EXISTS discord_presence_cache (
  discord_user_id TEXT PRIMARY KEY,
  payload JSONB NOT NULL,
  is_in_guild BOOLEAN NOT NULL DEFAULT TRUE,
  is_boosting BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
`;

const globalForDb = globalThis as unknown as {
  __deathlogDbPromise?: Promise<DbAdapter>;
};

export function parseAndValidateCaCert(rawCa: string): string {
  const trimmed = rawCa.trim();
  const decoded = trimmed.includes("BEGIN CERTIFICATE")
    ? trimmed.replace(/\\n/g, "\n")
    : Buffer.from(trimmed, "base64").toString("utf8").trim();

  if (
    !decoded.includes("-----BEGIN CERTIFICATE-----") ||
    !decoded.includes("-----END CERTIFICATE-----")
  ) {
    throw new Error("DATABASE_CA_CERT is not a valid PEM X.509 certificate.");
  }

  // Validate structural integrity of the certificate without logging its contents
  try {
    new crypto.X509Certificate(decoded);
  } catch {
    throw new Error("DATABASE_CA_CERT failed X.509 structural validation.");
  }

  return decoded;
}

export function resolvePostgresSslConfig(dbUrl: string):
  | { rejectUnauthorized: true; ca: string }
  | { rejectUnauthorized: false }
  | undefined {
  const isProd = process.env.NODE_ENV === "production";
  const useSsl =
    dbUrl.includes("supabase") ||
    dbUrl.includes("neon.tech") ||
    dbUrl.includes("sslmode=require") ||
    isProd;

  if (!useSsl) return undefined;

  const rawCa = process.env.DATABASE_CA_CERT?.trim();
  if (rawCa) {
    const ca = parseAndValidateCaCert(rawCa);
    return { rejectUnauthorized: true, ca };
  }

  // Fail closed in production: NEVER fall back to rejectUnauthorized: false
  if (isProd) {
    throw new Error(
      "Database TLS fail-closed: DATABASE_CA_CERT is required in production when DATABASE_URL is configured."
    );
  }

  // Local development only: require explicit opt-in if connecting to remote DB without CA cert
  if (process.env.ALLOW_INSECURE_DEV_DB_TLS?.trim().toLowerCase() === "true") {
    console.warn(
      "[deathlog] Local dev only: ALLOW_INSECURE_DEV_DB_TLS=true enabled (unverified DB TLS)."
    );
    return { rejectUnauthorized: false };
  }

  throw new Error(
    "Database TLS error: set DATABASE_CA_CERT (or omit DATABASE_URL to use local PGlite; in local dev only, ALLOW_INSECURE_DEV_DB_TLS=true is supported)."
  );
}

async function createDb(): Promise<DbAdapter> {
  const dbUrl = process.env.DATABASE_URL?.trim();

  if (dbUrl) {
    const sslConfig = resolvePostgresSslConfig(dbUrl);

    const pool = new Pool({
      connectionString: dbUrl,
      ssl: sslConfig,
      max: 10,
    });

    await pool.query(SCHEMA_SQL);

    // Enable PostgreSQL / Supabase Row Level Security (RLS) on every table with zero public policies.
    await pool
      .query(`
        ALTER TABLE owner_account ENABLE ROW LEVEL SECURITY;
        ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE auth_lockouts ENABLE ROW LEVEL SECURITY;
        ALTER TABLE gate_used_nonces ENABLE ROW LEVEL SECURITY;
        ALTER TABLE profile_state ENABLE ROW LEVEL SECURITY;
        ALTER TABLE profile_versions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
        ALTER TABLE media_blobs ENABLE ROW LEVEL SECURITY;
        ALTER TABLE analytics_visits ENABLE ROW LEVEL SECURITY;
        ALTER TABLE analytics_link_clicks ENABLE ROW LEVEL SECURITY;
        ALTER TABLE platform_settings ENABLE ROW LEVEL SECURITY;
        ALTER TABLE member_accounts ENABLE ROW LEVEL SECURITY;
        ALTER TABLE member_sessions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE member_versions ENABLE ROW LEVEL SECURITY;
        ALTER TABLE member_media_assets ENABLE ROW LEVEL SECURITY;
        ALTER TABLE member_analytics_visits ENABLE ROW LEVEL SECURITY;
        ALTER TABLE member_analytics_clicks ENABLE ROW LEVEL SECURITY;
        ALTER TABLE member_referrals ENABLE ROW LEVEL SECURITY;
        ALTER TABLE verification_requests ENABLE ROW LEVEL SECURITY;
        ALTER TABLE discord_link_codes ENABLE ROW LEVEL SECURITY;
        ALTER TABLE discord_presence_cache ENABLE ROW LEVEL SECURITY;
      `)
      .catch(() => {});

    return {
      engine: "postgresql",
      async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
        const res = await pool.query(sql, params);
        return { rows: res.rows as T[], rowCount: res.rowCount ?? res.rows.length };
      },
    };
  }

  // Embedded real PostgreSQL (PGlite) persisted to ./data/pgdata for zero-friction local dev
  const pgDir = process.env.PGLITE_DATA_DIR?.trim() || path.join(process.cwd(), "data", "pgdata");
  fs.mkdirSync(pgDir, { recursive: true });
  const pglite = new PGlite(pgDir);
  await pglite.waitReady;
  await pglite.exec(SCHEMA_SQL);

  return {
    engine: "pglite",
    async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []) {
      const res = await pglite.query<T>(sql, params);
      return { rows: res.rows, rowCount: res.affectedRows ?? res.rows.length };
    },
  };
}

export function getDb(): Promise<DbAdapter> {
  if (!globalForDb.__deathlogDbPromise) {
    globalForDb.__deathlogDbPromise = createDb();
  }
  return globalForDb.__deathlogDbPromise;
}
