import crypto from "crypto";
import fs from "fs/promises";
import path from "path";
import { getDb } from "./db";
import { MediaAsset } from "./types";

const ALLOWED_MIME: Record<string, { ext: string; maxBytes: number }> = {
  "image/png": { ext: "png", maxBytes: 15 * 1024 * 1024 },
  "image/jpeg": { ext: "jpg", maxBytes: 15 * 1024 * 1024 },
  "image/webp": { ext: "webp", maxBytes: 15 * 1024 * 1024 },
  "image/gif": { ext: "gif", maxBytes: 25 * 1024 * 1024 },
  "image/avif": { ext: "avif", maxBytes: 15 * 1024 * 1024 },
  "image/bmp": { ext: "bmp", maxBytes: 15 * 1024 * 1024 },
  "image/svg+xml": { ext: "svg", maxBytes: 5 * 1024 * 1024 },
  "image/x-icon": { ext: "ico", maxBytes: 2 * 1024 * 1024 },
  "image/vnd.microsoft.icon": { ext: "ico", maxBytes: 2 * 1024 * 1024 },
  "image/x-win-bitmap": { ext: "cur", maxBytes: 2 * 1024 * 1024 },
  "video/mp4": { ext: "mp4", maxBytes: 100 * 1024 * 1024 },
  "video/x-m4v": { ext: "mp4", maxBytes: 100 * 1024 * 1024 },
  "video/m4v": { ext: "mp4", maxBytes: 100 * 1024 * 1024 },
  "video/webm": { ext: "webm", maxBytes: 100 * 1024 * 1024 },
  "video/quicktime": { ext: "mov", maxBytes: 100 * 1024 * 1024 },
  "video/ogg": { ext: "ogv", maxBytes: 100 * 1024 * 1024 },
  "video/x-matroska": { ext: "mkv", maxBytes: 100 * 1024 * 1024 },
  "audio/mpeg": { ext: "mp3", maxBytes: 35 * 1024 * 1024 },
  "audio/mp3": { ext: "mp3", maxBytes: 35 * 1024 * 1024 },
  "audio/wav": { ext: "wav", maxBytes: 40 * 1024 * 1024 },
  "audio/x-wav": { ext: "wav", maxBytes: 40 * 1024 * 1024 },
  "audio/ogg": { ext: "ogg", maxBytes: 35 * 1024 * 1024 },
  "audio/mp4": { ext: "m4a", maxBytes: 35 * 1024 * 1024 },
  "audio/x-m4a": { ext: "m4a", maxBytes: 35 * 1024 * 1024 },
  "audio/aac": { ext: "aac", maxBytes: 35 * 1024 * 1024 },
  "audio/x-aac": { ext: "aac", maxBytes: 35 * 1024 * 1024 },
  "audio/opus": { ext: "opus", maxBytes: 35 * 1024 * 1024 },
  "audio/webm": { ext: "weba", maxBytes: 35 * 1024 * 1024 },
  "audio/flac": { ext: "flac", maxBytes: 50 * 1024 * 1024 },
};

const VALID_CATEGORIES = new Set([
  "avatar",
  "banner",
  "background",
  "audio",
  "cover",
  "badge",
  "cursor",
  "favicon",
  "icon",
  "general",
]);

const EXT_TO_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".cur": "image/x-win-bitmap",
  ".mp4": "video/mp4",
  ".m4v": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".ogv": "video/ogg",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".opus": "audio/opus",
  ".weba": "audio/webm",
  ".flac": "audio/flac",
};

function inferMimeType(rawMime: string, filename: string): string {
  const clean = (rawMime || "").split(";")[0].trim().toLowerCase();
  if (clean && ALLOWED_MIME[clean]) return clean;
  const ext = path.extname(filename || "").toLowerCase();
  if (ext && EXT_TO_MIME[ext]) return EXT_TO_MIME[ext];
  return clean;
}

function matchesMagicBytes(mime: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  if (mime === "image/png") {
    return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
  }
  if (mime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (mime === "image/gif") {
    const h = buf.subarray(0, 6).toString("ascii");
    return h === "GIF87a" || h === "GIF89a";
  }
  if (mime === "image/webp") {
    return (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString("ascii") === "RIFF" &&
      buf.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  if (mime === "video/mp4" || mime === "video/quicktime" || mime === "video/x-m4v" || mime === "video/m4v") {
    if (buf.length < 8) return false;
    const atom = buf.subarray(4, 8).toString("ascii");
    if (
      atom === "ftyp" ||
      atom === "moov" ||
      atom === "mdat" ||
      atom === "wide" ||
      atom === "free" ||
      atom === "skip" ||
      atom === "pnot"
    ) {
      return true;
    }
    return buf.subarray(0, Math.min(buf.length, 64)).includes(Buffer.from("ftyp"));
  }
  if (mime === "video/webm") {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  return true;
}

export function localUploadsRoot(): string {
  return path.join(process.cwd(), "storage", "uploads");
}

export function isLocalDevMode(): boolean {
  return process.env.NODE_ENV !== "production" && process.env.VERCEL !== "1";
}

function shouldUsePostgresBlobFallback(): boolean {
  return process.env.VERCEL === "1";
}

function getR2Config() {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/$/, "");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

function signR2Request(opts: {
  method: "PUT" | "DELETE";
  host: string;
  canonicalUri: string;
  payloadHash: string;
  contentType?: string;
  accessKeyId: string;
  secretAccessKey: string;
}): Record<string, string> {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const region = "auto";
  const service = "s3";

  const headersMap: Record<string, string> = {
    host: opts.host,
    "x-amz-content-sha256": opts.payloadHash,
    "x-amz-date": amzDate,
  };
  if (opts.contentType) headersMap["content-type"] = opts.contentType;

  const sortedKeys = Object.keys(headersMap).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headersMap[k]}\n`).join("");
  const signedHeaders = sortedKeys.join(";");
  const canonicalRequest = [
    opts.method,
    opts.canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    opts.payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${region}/${service}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    crypto.createHash("sha256").update(canonicalRequest).digest("hex"),
  ].join("\n");

  const hmac = (key: Buffer | string, data: string) =>
    crypto.createHmac("sha256", key).update(data).digest();
  const kDate = hmac(`AWS4${opts.secretAccessKey}`, dateStamp);
  const kRegion = hmac(kDate, region);
  const kService = hmac(kRegion, service);
  const kSigning = hmac(kService, "aws4_request");
  const signature = crypto.createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const out: Record<string, string> = {
    "x-amz-date": amzDate,
    "x-amz-content-sha256": opts.payloadHash,
    Authorization: `AWS4-HMAC-SHA256 Credential=${opts.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`,
  };
  if (opts.contentType) out["Content-Type"] = opts.contentType;
  return out;
}

async function persistMediaBinary(
  safeKey: string,
  mime: string,
  buffer: Buffer
): Promise<{ publicUrl: string; storageProvider: string }> {
  // In local development, save straight to local disk unless explicitly opted into remote storage
  const forceRemoteInDev = process.env.FORCE_REMOTE_STORAGE_IN_DEV?.trim().toLowerCase() === "true";
  if (isLocalDevMode() && !forceRemoteInDev) {
    const destPath = path.join(localUploadsRoot(), safeKey);
    await fs.mkdir(path.dirname(destPath), { recursive: true });
    await fs.writeFile(destPath, buffer);
    return {
      publicUrl: `/api/media/${safeKey}`,
      storageProvider: "local",
    };
  }

  // 1. Prefer Cloudflare R2 (10 GB free, $0 zero-egress) when configured
  const r2 = getR2Config();
  if (r2) {
    const host = `${r2.accountId}.r2.cloudflarestorage.com`;
    const canonicalUri = `/${r2.bucket}/${safeKey
      .split("/")
      .map((s) => encodeURIComponent(s))
      .join("/")}`;
    const payloadHash = crypto.createHash("sha256").update(buffer).digest("hex");
    const headers = signR2Request({
      method: "PUT",
      host,
      canonicalUri,
      payloadHash,
      contentType: mime,
      accessKeyId: r2.accessKeyId,
      secretAccessKey: r2.secretAccessKey,
    });
    const res = await fetch(`https://${host}${canonicalUri}`, {
      method: "PUT",
      headers,
      body: new Uint8Array(buffer),
    });
    if (!res.ok) {
      const txt = await res.text().catch(() => "");
      throw new Error(`Cloudflare R2 upload failed (${res.status}): ${txt.slice(0, 120)}`);
    }
    return {
      publicUrl: `${r2.publicUrl}/${safeKey}`,
      storageProvider: "r2",
    };
  }

  // 2. Optional Supabase Storage when configured
  const supaUrl = process.env.SUPABASE_URL?.trim();
  const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  const supaBucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "deathlog-media";

  if (supaUrl && supaKey) {
    const uploadEndpoint = `${supaUrl.replace(/\/$/, "")}/storage/v1/object/${supaBucket}/${safeKey}`;
    const res = await fetch(uploadEndpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${supaKey}`,
        apikey: supaKey,
        "Content-Type": mime,
        "x-upsert": "true",
      },
      body: new Uint8Array(buffer),
    });
    if (!res.ok) {
      const txt = await res.text();
      throw new Error(`Supabase Storage upload failed: ${txt.slice(0, 160)}`);
    }
    return {
      publicUrl: `${supaUrl.replace(/\/$/, "")}/storage/v1/object/public/${supaBucket}/${safeKey}`,
      storageProvider: "supabase",
    };
  }

  // On Vercel / serverless read-only filesystems, persist directly into PostgreSQL media_blobs
  if (shouldUsePostgresBlobFallback()) {
    const db = await getDb();
    await db.query(
      `INSERT INTO media_blobs (storage_key, mime_type, data_base64, size_bytes)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (storage_key) DO UPDATE
       SET mime_type = EXCLUDED.mime_type, data_base64 = EXCLUDED.data_base64, size_bytes = EXCLUDED.size_bytes`,
      [safeKey, mime, buffer.toString("base64"), buffer.length]
    );
    return {
      publicUrl: `/api/media/${safeKey}`,
      storageProvider: "postgres",
    };
  }

  const destPath = path.join(localUploadsRoot(), safeKey);
  await fs.mkdir(path.dirname(destPath), { recursive: true });
  await fs.writeFile(destPath, buffer);
  return {
    publicUrl: `/api/media/${safeKey}`,
    storageProvider: "local",
  };
}

async function removeMediaBinary(storageProvider: string, storageKey: string): Promise<void> {
  if (storageProvider === "local") {
    const root = path.resolve(localUploadsRoot());
    const filePath = path.resolve(root, storageKey);
    if (filePath.startsWith(root + path.sep)) {
      await fs.unlink(filePath).catch(() => {});
    }
    return;
  }
  if (storageProvider === "postgres") {
    const db = await getDb();
    await db.query("DELETE FROM media_blobs WHERE storage_key = $1", [storageKey]).catch(() => {});
    return;
  }
  if (storageProvider === "r2") {
    const r2 = getR2Config();
    if (r2) {
      const host = `${r2.accountId}.r2.cloudflarestorage.com`;
      const canonicalUri = `/${r2.bucket}/${storageKey
        .split("/")
        .map((s) => encodeURIComponent(s))
        .join("/")}`;
      const emptyHash = crypto.createHash("sha256").update("").digest("hex");
      const headers = signR2Request({
        method: "DELETE",
        host,
        canonicalUri,
        payloadHash: emptyHash,
        accessKeyId: r2.accessKeyId,
        secretAccessKey: r2.secretAccessKey,
      });
      await fetch(`https://${host}${canonicalUri}`, { method: "DELETE", headers }).catch(() => {});
    }
    return;
  }
  if (storageProvider === "supabase") {
    const supaUrl = process.env.SUPABASE_URL?.trim();
    const supaKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const supaBucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "deathlog-media";
    if (supaUrl && supaKey) {
      await fetch(`${supaUrl.replace(/\/$/, "")}/storage/v1/object/${supaBucket}/${storageKey}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${supaKey}`, apikey: supaKey },
      }).catch(() => {});
    }
  }
}

export async function saveUploadedFile(file: File, rawCategory: string): Promise<MediaAsset> {
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "general";
  const mime = inferMimeType(file.type || "", file.name || "");
  const rule = ALLOWED_MIME[mime];
  if (!rule) {
    throw new Error(`Unsupported file type: ${mime || path.extname(file.name || "") || "unknown"}`);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length === 0) throw new Error("Empty file uploaded.");
  if (buffer.length > rule.maxBytes) {
    throw new Error(`File exceeds maximum allowed size (${Math.round(rule.maxBytes / 1024 / 1024)} MB).`);
  }
  if (!matchesMagicBytes(mime, buffer)) {
    throw new Error("File content does not match its declared media type.");
  }

  const id = "ast-" + crypto.randomBytes(8).toString("hex");
  const safeKey = `${category}/${id}.${rule.ext}`;
  const cleanName = (file.name || `${id}.${rule.ext}`).replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);

  const { publicUrl, storageProvider } = await persistMediaBinary(safeKey, mime, buffer);

  const db = await getDb();
  await db.query(
    `INSERT INTO media_assets (id, category, filename, mime_type, size_bytes, storage_key, public_url, storage_provider)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, category, cleanName, mime, buffer.length, safeKey, publicUrl, storageProvider]
  );

  return {
    id,
    category,
    filename: cleanName,
    mimeType: mime,
    sizeBytes: buffer.length,
    url: publicUrl,
    storageProvider,
    createdAt: new Date().toISOString(),
  };
}

export async function deleteMediaAsset(assetId: string): Promise<boolean> {
  const db = await getDb();
  const res = await db.query<{ storage_key: string; storage_provider: string }>(
    "SELECT storage_key, storage_provider FROM media_assets WHERE id = $1",
    [assetId]
  );
  const row = res.rows[0];
  if (!row) return false;

  await removeMediaBinary(row.storage_provider, row.storage_key);

  await db.query("DELETE FROM media_assets WHERE id = $1", [assetId]);
  return true;
}

// Isolated member media upload with strict per-member storage quota and folder prefix
export async function saveMemberUploadedFile(
  memberId: string,
  file: File,
  rawCategory: string,
  maxStorageMb = 60
): Promise<MediaAsset> {
  const buffer = Buffer.from(await file.arrayBuffer());
  return saveMemberUploadedBuffer(
    memberId,
    buffer,
    file.name || "",
    file.type || "",
    rawCategory,
    maxStorageMb
  );
}

export async function saveMemberUploadedBuffer(
  memberId: string,
  buffer: Buffer,
  filename: string,
  rawMime: string,
  rawCategory: string,
  maxStorageMb = 60
): Promise<MediaAsset> {
  if (!/^[a-zA-Z0-9_-]{3,64}$/.test(memberId)) {
    throw new Error("Invalid member identifier.");
  }

  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : "general";
  const mime = inferMimeType(rawMime, filename);
  const rule = ALLOWED_MIME[mime];
  if (!rule) {
    throw new Error(`Unsupported file type: ${mime || path.extname(filename) || "unknown"}`);
  }

  if (buffer.length === 0) throw new Error("Empty file uploaded.");
  if (buffer.length > rule.maxBytes) {
    throw new Error(
      `File exceeds maximum allowed size (${Math.round(rule.maxBytes / 1024 / 1024)} MB).`
    );
  }
  if (!matchesMagicBytes(mime, buffer)) {
    throw new Error("File content does not match its declared media type.");
  }

  const db = await getDb();
  const usageRes = await db.query<{ used: string }>(
    "SELECT COALESCE(SUM(size_bytes), 0)::text AS used FROM member_media_assets WHERE member_id = $1",
    [memberId]
  );
  const usedBytes = Number(usageRes.rows[0]?.used ?? 0);
  const effectiveQuotaMb = isLocalDevMode() ? Math.max(maxStorageMb, 2048) : Math.max(1, maxStorageMb);
  const quotaBytes = effectiveQuotaMb * 1024 * 1024;
  if (!isLocalDevMode() && usedBytes + buffer.length > quotaBytes) {
    throw new Error(
      `Storage limit reached (${(usedBytes / 1024 / 1024).toFixed(1)}/${effectiveQuotaMb} MB). Delete an old file first.`
    );
  }

  const id = "mast-" + crypto.randomBytes(8).toString("hex");
  const safeKey = `members/${memberId}/${category}/${id}.${rule.ext}`;
  const cleanName = (filename || `${id}.${rule.ext}`)
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .slice(0, 120);

  const { publicUrl, storageProvider } = await persistMediaBinary(safeKey, mime, buffer);

  await db.query(
    `INSERT INTO member_media_assets (id, member_id, category, filename, mime_type, size_bytes, storage_key, public_url, storage_provider)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [id, memberId, category, cleanName, mime, buffer.length, safeKey, publicUrl, storageProvider]
  );

  return {
    id,
    category,
    filename: cleanName,
    mimeType: mime,
    sizeBytes: buffer.length,
    url: publicUrl,
    storageProvider,
    createdAt: new Date().toISOString(),
  };
}

function scrubMediaUrlFromConfig(raw: unknown, targetUrl: string): unknown {
  if (!raw || typeof raw !== "object" || !targetUrl) return raw;
  const cfg = JSON.parse(JSON.stringify(raw)) as Record<string, any>;
  if (cfg.profile) {
    if (cfg.profile.avatarUrl === targetUrl) cfg.profile.avatarUrl = "";
    if (cfg.profile.bannerUrl === targetUrl) cfg.profile.bannerUrl = "";
  }
  if (cfg.background) {
    if (cfg.background.mediaUrl === targetUrl) {
      cfg.background.mediaUrl = "";
      if (cfg.background.type === "image" || cfg.background.type === "video") {
        cfg.background.type = "gradient";
      }
    }
  }
  if (cfg.seo) {
    if (cfg.seo.faviconUrl === targetUrl) cfg.seo.faviconUrl = "";
    if (cfg.seo.ogImageUrl === targetUrl) cfg.seo.ogImageUrl = "";
  }
  if (cfg.appearance && cfg.appearance.customCursorUrl === targetUrl) {
    cfg.appearance.customCursorUrl = "";
    cfg.appearance.customCursorEnabled = false;
  }
  if (Array.isArray(cfg.badges)) {
    for (const b of cfg.badges) {
      if (b && b.iconUrl === targetUrl) b.iconUrl = "";
    }
  }
  if (cfg.music && Array.isArray(cfg.music.playlists)) {
    for (const pl of cfg.music.playlists) {
      if (pl && Array.isArray(pl.tracks)) {
        for (const tr of pl.tracks) {
          if (tr && tr.audioUrl === targetUrl) tr.audioUrl = "";
          if (tr && tr.coverUrl === targetUrl) tr.coverUrl = "";
        }
      }
    }
  }
  return cfg;
}

export async function deleteMemberMediaAsset(
  memberId: string,
  assetId: string
): Promise<{ deleted: boolean; deletedUrl?: string }> {
  const db = await getDb();
  const res = await db.query<{ storage_key: string; storage_provider: string; public_url: string }>(
    "SELECT storage_key, storage_provider, public_url FROM member_media_assets WHERE id = $1 AND member_id = $2",
    [assetId, memberId]
  );
  const row = res.rows[0];
  if (!row) return { deleted: false };

  await removeMediaBinary(row.storage_provider, row.storage_key);

  await db.query("DELETE FROM member_media_assets WHERE id = $1 AND member_id = $2", [
    assetId,
    memberId,
  ]);

  // Automatically clear & reset any reference to this deleted file in draft & published configs
  const accRes = await db.query<{ draft_config: unknown; published_config: unknown }>(
    "SELECT draft_config, published_config FROM member_accounts WHERE id = $1 LIMIT 1",
    [memberId]
  );
  const acc = accRes.rows[0];
  if (acc && row.public_url) {
    const nextDraft = scrubMediaUrlFromConfig(acc.draft_config, row.public_url);
    const nextPub = scrubMediaUrlFromConfig(acc.published_config, row.public_url);
    await db.query(
      "UPDATE member_accounts SET draft_config = $1::jsonb, published_config = $2::jsonb, updated_at = NOW() WHERE id = $3",
      [JSON.stringify(nextDraft), JSON.stringify(nextPub), memberId]
    );
  }

  return { deleted: true, deletedUrl: row.public_url };
}

export async function purgeAllMemberMedia(memberId: string): Promise<void> {
  const db = await getDb();
  const res = await db.query<{ id: string }>(
    "SELECT id FROM member_media_assets WHERE member_id = $1",
    [memberId]
  );
  for (const row of res.rows) {
    await deleteMemberMediaAsset(memberId, row.id);
  }
}
