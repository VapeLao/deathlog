import crypto from "crypto";
import { getDb } from "./db";
import {
  AnalyticsSummary,
  DEFAULT_PROFILE_CONFIG,
  MediaAsset,
  ProfileConfig,
  profileConfigSchema,
  ProfileVersion,
} from "./types";

function mergeWithDefault(raw: unknown): ProfileConfig {
  const parsed = profileConfigSchema.safeParse(raw);
  if (parsed.success) return parsed.data;

  // Deep merge partial saved JSON safely with defaults
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const merged = {
    ...DEFAULT_PROFILE_CONFIG,
    ...obj,
    profile: { ...DEFAULT_PROFILE_CONFIG.profile, ...((obj.profile as object) || {}) },
    intro: { ...DEFAULT_PROFILE_CONFIG.intro, ...((obj.intro as object) || {}) },
    background: { ...DEFAULT_PROFILE_CONFIG.background, ...((obj.background as object) || {}) },
    appearance: { ...DEFAULT_PROFILE_CONFIG.appearance, ...((obj.appearance as object) || {}) },
    music: { ...DEFAULT_PROFILE_CONFIG.music, ...((obj.music as object) || {}) },
    seo: { ...DEFAULT_PROFILE_CONFIG.seo, ...((obj.seo as object) || {}) },
    discord: { ...DEFAULT_PROFILE_CONFIG.discord, ...((obj.discord as object) || {}) },
  };
  const second = profileConfigSchema.safeParse(merged);
  return second.success ? second.data : DEFAULT_PROFILE_CONFIG;
}

async function ensureProfileRow() {
  const db = await getDb();
  const res = await db.query<{
    draft_config: unknown;
    published_config: unknown;
    draft_version: number;
    published_version: number;
    has_unpublished_changes: boolean;
  }>("SELECT draft_config, published_config, draft_version, published_version, has_unpublished_changes FROM profile_state WHERE id = 1");

  if (res.rows.length > 0) return res.rows[0];

  const json = JSON.stringify(DEFAULT_PROFILE_CONFIG);
  await db.query(
    `INSERT INTO profile_state (id, draft_config, published_config, draft_version, published_version, has_unpublished_changes)
     VALUES (1, $1::jsonb, $1::jsonb, 1, 1, FALSE)
     ON CONFLICT (id) DO NOTHING`,
    [json]
  );

  await db.query(
    `INSERT INTO profile_versions (id, version_number, note, config)
     VALUES ($1, 1, 'Initial DEATHLOG profile', $2::jsonb)
     ON CONFLICT (id) DO NOTHING`,
    ["ver-initial", json]
  );

  return {
    draft_config: DEFAULT_PROFILE_CONFIG,
    published_config: DEFAULT_PROFILE_CONFIG,
    draft_version: 1,
    published_version: 1,
    has_unpublished_changes: false,
  };
}

export async function getPublishedProfile(): Promise<{
  config: ProfileConfig;
  totalViews: number;
}> {
  const row = await ensureProfileRow();
  const config = mergeWithDefault(row.published_config);
  const db = await getDb();
  const viewsRes = await db.query<{ count: string }>(
    "SELECT COUNT(*)::text AS count FROM analytics_visits"
  );
  const realViews = Number(viewsRes.rows[0]?.count ?? 0);
  return {
    config,
    totalViews: (config.profile.baseViews ?? 0) + realViews,
  };
}

export async function getAdminBootstrap() {
  const row = await ensureProfileRow();
  const db = await getDb();

  const [assetsRes, versionsRes, analytics] = await Promise.all([
    db.query<{
      id: string;
      category: string;
      filename: string;
      mime_type: string;
      size_bytes: string;
      public_url: string;
      storage_provider: string;
      created_at: string;
    }>("SELECT id, category, filename, mime_type, size_bytes, public_url, storage_provider, created_at FROM media_assets ORDER BY created_at DESC"),
    db.query<{
      id: string;
      version_number: number;
      note: string;
      created_at: string;
    }>("SELECT id, version_number, note, created_at FROM profile_versions ORDER BY version_number DESC LIMIT 15"),
    getAnalyticsSummary(14),
  ]);

  const assets: MediaAsset[] = assetsRes.rows.map((r) => ({
    id: r.id,
    category: r.category,
    filename: r.filename,
    mimeType: r.mime_type,
    sizeBytes: Number(r.size_bytes),
    url: r.public_url,
    storageProvider: r.storage_provider,
    createdAt: new Date(r.created_at).toISOString(),
  }));

  const versions: ProfileVersion[] = versionsRes.rows.map((r) => ({
    id: r.id,
    versionNumber: r.version_number,
    note: r.note,
    createdAt: new Date(r.created_at).toISOString(),
  }));

  return {
    draft: mergeWithDefault(row.draft_config),
    published: mergeWithDefault(row.published_config),
    draftVersion: row.draft_version,
    publishedVersion: row.published_version,
    hasUnpublishedChanges: row.has_unpublished_changes,
    storageEngine: db.engine,
    assets,
    versions,
    analytics,
  };
}

export async function saveProfileDraft(config: ProfileConfig) {
  await ensureProfileRow();
  const db = await getDb();
  const json = JSON.stringify(config);
  const res = await db.query<{ draft_version: number }>(
    `UPDATE profile_state
     SET draft_config = $1::jsonb,
         draft_version = draft_version + 1,
         has_unpublished_changes = TRUE,
         updated_at = NOW()
     WHERE id = 1
     RETURNING draft_version`,
    [json]
  );
  return { draftVersion: res.rows[0]?.draft_version ?? 1, hasUnpublishedChanges: true };
}

export async function publishProfile(config?: ProfileConfig, note = "") {
  const row = await ensureProfileRow();
  const db = await getDb();
  const targetConfig = config ?? mergeWithDefault(row.draft_config);
  const json = JSON.stringify(targetConfig);
  const nextVersion = row.published_version + 1;

  await db.query(
    `UPDATE profile_state
     SET draft_config = $1::jsonb,
         published_config = $1::jsonb,
         draft_version = GREATEST(draft_version, $2),
         published_version = $2,
         has_unpublished_changes = FALSE,
         updated_at = NOW()
     WHERE id = 1`,
    [json, nextVersion]
  );

  const verId = "ver-" + crypto.randomBytes(6).toString("hex");
  await db.query(
    `INSERT INTO profile_versions (id, version_number, note, config)
     VALUES ($1, $2, $3, $4::jsonb)`,
    [verId, nextVersion, note.trim() || `Published v${nextVersion}`, json]
  );

  return { publishedVersion: nextVersion, config: targetConfig };
}

export async function restoreProfileVersion(versionId: string): Promise<ProfileConfig | null> {
  const db = await getDb();
  const res = await db.query<{ config: unknown }>(
    "SELECT config FROM profile_versions WHERE id = $1",
    [versionId]
  );
  if (!res.rows[0]) return null;
  const restored = mergeWithDefault(res.rows[0].config);
  await saveProfileDraft(restored);
  return restored;
}

function detectBrowser(uaRaw: string): string {
  const ua = uaRaw.toLowerCase();
  if (ua.includes("edg/")) return "Edge";
  if (ua.includes("opr/") || ua.includes("opera")) return "Opera";
  if (ua.includes("firefox/")) return "Firefox";
  if (ua.includes("chrome/") && !ua.includes("edg/")) return "Chrome";
  if (ua.includes("safari/") && !ua.includes("chrome/")) return "Safari";
  return "Other";
}

const IN_FLIGHT_OWNER_VISITS = new Map<string, number>();

function normalizeOwnerClientIp(raw: string): string {
  let ip = (raw || "127.0.0.1").split(",")[0].trim().toLowerCase();
  if (ip.startsWith("::ffff:")) ip = ip.slice(7);
  if (ip === "::1" || ip === "0:0:0:0:0:0:0:1" || ip === "localhost") ip = "127.0.0.1";
  return ip || "127.0.0.1";
}

export async function recordVisit(opts: {
  ip: string;
  userAgent: string;
  referrer: string;
  country: string;
  region?: string;
  city?: string;
  latitude?: number | null;
  longitude?: number | null;
}): Promise<boolean> {
  const row = await ensureProfileRow();
  const config = mergeWithDefault(row.published_config);
  const db = await getDb();
  const salt = process.env.ANALYTICS_SALT || "deathlog-analytics-salt";
  const normalizedIp = normalizeOwnerClientIp(opts.ip);

  // Privacy-safe salted hash strictly keyed by normalized IP
  const ipHash = crypto
    .createHash("sha256")
    .update(`${salt}:ip:${normalizedIp}`)
    .digest("hex")
    .slice(0, 28);

  const now = Date.now();
  const prevLock = IN_FLIGHT_OWNER_VISITS.get(ipHash);
  if (prevLock && now - prevLock < 15_000) {
    return false;
  }
  IN_FLIGHT_OWNER_VISITS.set(ipHash, now);
  if (IN_FLIGHT_OWNER_VISITS.size > 4000) {
    for (const [k, ts] of IN_FLIGHT_OWNER_VISITS) {
      if (now - ts > 15_000) IN_FLIGHT_OWNER_VISITS.delete(k);
    }
  }

  if (config.profile.viewCountMode === "per-ip-daily") {
    const existingToday = await db.query<{ id: string }>(
      `SELECT id::text FROM analytics_visits
       WHERE visitor_hash = $1 AND visit_date = CURRENT_DATE
       LIMIT 1`,
      [ipHash]
    );
    if (existingToday.rows.length > 0) return false;
  } else {
    // Strict 1 view per unique IP (all-time)
    const existingEver = await db.query<{ id: string }>(
      `SELECT id::text FROM analytics_visits
       WHERE visitor_hash = $1
       LIMIT 1`,
      [ipHash]
    );
    if (existingEver.rows.length > 0) return false;
  }

  const ua = opts.userAgent.toLowerCase();
  const device = /ipad|tablet/.test(ua)
    ? "Tablet"
    : /mobile|iphone|android/.test(ua)
      ? "Mobile"
      : "Desktop";
  const browser = detectBrowser(opts.userAgent);

  let referrer = "Direct";
  if (opts.referrer) {
    try {
      const host = new URL(opts.referrer).hostname.replace(/^www\./, "");
      if (host && !host.includes("localhost") && !host.includes("deathlog.lol")) {
        referrer = host;
      }
    } catch {
      referrer = "Direct";
    }
  }

  const country = (opts.country || "Unknown").slice(0, 48);
  const region = (opts.region || "").slice(0, 48);
  const city = (opts.city || "").slice(0, 64);
  const latitude = typeof opts.latitude === "number" && Number.isFinite(opts.latitude) ? opts.latitude : null;
  const longitude = typeof opts.longitude === "number" && Number.isFinite(opts.longitude) ? opts.longitude : null;

  await db.query(
    `INSERT INTO analytics_visits (visitor_hash, visit_date, device, referrer, country, ip_address, region, city, browser, latitude, longitude)
     VALUES ($1, CURRENT_DATE, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [ipHash, device, referrer, country, normalizedIp.slice(0, 64), region, city, browser, latitude, longitude]
  );
  return true;
}

export async function recordLinkClick(linkId: string, label: string, platform: string) {
  const db = await getDb();
  await db.query(
    `INSERT INTO analytics_link_clicks (link_id, label, platform)
     VALUES ($1, $2, $3)`,
    [linkId.slice(0, 64), label.slice(0, 80), platform.slice(0, 40)]
  );
}

export async function getAnalyticsSummary(days = 14): Promise<AnalyticsSummary> {
  const db = await getDb();
  const clampedDays = Math.min(90, Math.max(7, days));

  const [totalsRes, dailyRes, devicesRes, refRes, countryRes, linksRes, recentRes, mapRes] = await Promise.all([
    db.query<{
      total: string;
      today: string;
      d7: string;
      d30: string;
      uniq30: string;
    }>(`
      SELECT
        COUNT(*)::text AS total,
        COUNT(*) FILTER (WHERE visit_date = CURRENT_DATE)::text AS today,
        COUNT(*) FILTER (WHERE visit_date >= CURRENT_DATE - INTERVAL '6 days')::text AS d7,
        COUNT(*) FILTER (WHERE visit_date >= CURRENT_DATE - INTERVAL '29 days')::text AS d30,
        COUNT(DISTINCT visitor_hash) FILTER (WHERE visit_date >= CURRENT_DATE - INTERVAL '29 days')::text AS uniq30
      FROM analytics_visits
    `),
    db.query<{ visit_date: string; views: string; uniq: string }>(
      `SELECT visit_date::text AS visit_date, COUNT(*)::text AS views, COUNT(DISTINCT visitor_hash)::text AS uniq
       FROM analytics_visits
       WHERE visit_date >= CURRENT_DATE - ($1::int - 1) * INTERVAL '1 day'
       GROUP BY visit_date
       ORDER BY visit_date ASC`,
      [clampedDays]
    ),
    db.query<{ label: string; count: string }>(
      `SELECT device AS label, COUNT(*)::text AS count
       FROM analytics_visits
       WHERE visit_date >= CURRENT_DATE - INTERVAL '29 days'
       GROUP BY device ORDER BY COUNT(*) DESC LIMIT 6`
    ),
    db.query<{ label: string; count: string }>(
      `SELECT referrer AS label, COUNT(*)::text AS count
       FROM analytics_visits
       WHERE visit_date >= CURRENT_DATE - INTERVAL '29 days'
       GROUP BY referrer ORDER BY COUNT(*) DESC LIMIT 6`
    ),
    db.query<{ label: string; count: string }>(
      `SELECT country AS label, COUNT(*)::text AS count
       FROM analytics_visits
       WHERE visit_date >= CURRENT_DATE - INTERVAL '29 days'
       GROUP BY country ORDER BY COUNT(*) DESC LIMIT 6`
    ),
    db.query<{ link_id: string; label: string; platform: string; clicks: string }>(
      `SELECT link_id, MAX(label) AS label, MAX(platform) AS platform, COUNT(*)::text AS clicks
       FROM analytics_link_clicks
       GROUP BY link_id ORDER BY COUNT(*) DESC LIMIT 8`
    ),
    db.query<{
      id: string;
      ip_address: string;
      country: string;
      region: string;
      city: string;
      latitude: number | null;
      longitude: number | null;
      device: string;
      browser: string;
      referrer: string;
      created_at: string;
    }>(
      `SELECT id::text, ip_address, country, region, city, latitude, longitude, device, browser, referrer, created_at
       FROM analytics_visits
       ORDER BY created_at DESC
       LIMIT 100`
    ),
    db.query<{
      country: string;
      count: string;
      avg_lat: number | null;
      avg_lng: number | null;
      cities: string[] | null;
    }>(
      `SELECT
         country,
         COUNT(*)::text AS count,
         AVG(latitude) FILTER (WHERE latitude IS NOT NULL) AS avg_lat,
         AVG(longitude) FILTER (WHERE longitude IS NOT NULL) AS avg_lng,
         ARRAY_REMOVE(ARRAY_AGG(DISTINCT NULLIF(city, '')), NULL) AS cities
       FROM analytics_visits
       GROUP BY country
       ORDER BY COUNT(*) DESC
       LIMIT 60`
    ),
  ]);

  const t = totalsRes.rows[0];
  const dailyMap = new Map(
    dailyRes.rows.map((r) => [r.visit_date.slice(0, 10), { views: Number(r.views), unique: Number(r.uniq) }])
  );

  const daily: AnalyticsSummary["daily"] = [];
  for (let i = clampedDays - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400_000);
    const iso = d.toISOString().slice(0, 10);
    const hit = dailyMap.get(iso);
    daily.push({
      date: iso,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      views: hit?.views ?? 0,
      unique: hit?.unique ?? 0,
    });
  }

  const toShare = (rows: { label: string; count: string }[]) => {
    const sum = rows.reduce((a, b) => a + Number(b.count), 0) || 1;
    return rows.map((r) => ({
      label: r.label,
      count: Number(r.count),
      pct: Math.round((Number(r.count) / sum) * 100),
    }));
  };

  return {
    totalViews: Number(t?.total ?? 0),
    todayViews: Number(t?.today ?? 0),
    last7DaysViews: Number(t?.d7 ?? 0),
    last30DaysViews: Number(t?.d30 ?? 0),
    uniqueVisitors30d: Number(t?.uniq30 ?? 0),
    daily,
    devices: toShare(devicesRes.rows),
    referrers: toShare(refRes.rows),
    countries: toShare(countryRes.rows),
    topLinks: linksRes.rows.map((r) => ({
      linkId: r.link_id,
      label: r.label,
      platform: r.platform,
      clicks: Number(r.clicks),
    })),
    recentVisitors: recentRes.rows.map((r) => ({
      id: r.id,
      ip: r.ip_address || "Hidden / Legacy",
      country: r.country || "Unknown",
      region: r.region || "",
      city: r.city || "",
      latitude: r.latitude != null ? Number(r.latitude) : null,
      longitude: r.longitude != null ? Number(r.longitude) : null,
      device: r.device || "Desktop",
      browser: r.browser || "",
      referrer: r.referrer || "Direct",
      visitedAt: new Date(r.created_at).toISOString(),
    })),
    countryMap: mapRes.rows.map((r) => ({
      country: r.country || "Unknown",
      count: Number(r.count),
      latitude: r.avg_lat != null ? Number(r.avg_lat) : null,
      longitude: r.avg_lng != null ? Number(r.avg_lng) : null,
      cities: Array.isArray(r.cities) ? r.cities.slice(0, 4) : [],
    })),
  };
}
