import crypto from "crypto";
import QRCode from "qrcode";
import { getDb } from "./db";

export type TotpGateMode = "totp_only" | "key_and_totp";

export interface OwnerTotpStatus {
  enabled: boolean;
  mode: TotpGateMode;
  recoveryCodesRemaining: number;
}

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const TOTP_PERIOD_SEC = 30;
const TOTP_DIGITS = 6;
const TOTP_WINDOW = 1; // +/- 30s clock skew tolerance

export function base32Encode(buf: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (let i = 0; i < buf.length; i++) {
    value = (value << 8) | buf[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(raw: string): Buffer {
  const cleaned = raw.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecretBase32(): string {
  // 160-bit secret (RFC 4226 / RFC 6238 recommended minimum for HMAC-SHA1)
  return base32Encode(crypto.randomBytes(20));
}

function deriveEncryptionKey(): Buffer {
  // Prefer dedicated TOTP_ENCRYPTION_KEY, fall back to stable ANALYTICS_SALT / ADMIN_SETUP_KEY
  // Intentionally NOT bound to ADMIN_ACCESS_KEY so rotating the access key never invalidates Google Authenticator.
  const seed =
    process.env.TOTP_ENCRYPTION_KEY?.trim() ||
    process.env.ANALYTICS_SALT?.trim() ||
    process.env.ADMIN_SETUP_KEY?.trim() ||
    "deathlog-local-dev-totp-fallback-key";
  return crypto.createHash("sha256").update(`deathlog:totp:aes256gcm:v1:${seed}`).digest();
}

export function encryptTotpSecret(plainSecret: string): string {
  const key = deriveEncryptionKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([cipher.update(plainSecret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

export function decryptTotpSecret(payload: string): string | null {
  if (!payload || !payload.startsWith("v1:")) return null;
  const parts = payload.split(":");
  if (parts.length !== 4) return null;
  try {
    const key = deriveEncryptionKey();
    const iv = Buffer.from(parts[1], "base64");
    const tag = Buffer.from(parts[2], "base64");
    const data = Buffer.from(parts[3], "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
    return plain || null;
  } catch {
    return null;
  }
}

export function computeTotpAtStep(secretBase32: string, step: number): string {
  const key = base32Decode(secretBase32);
  const counter = Buffer.alloc(8);
  const big = BigInt(step);
  counter.writeBigUInt64BE(big);
  const hmac = crypto.createHmac("sha1", key).update(counter).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  const otp = binary % 10 ** TOTP_DIGITS;
  return String(otp).padStart(TOTP_DIGITS, "0");
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a, "utf8");
  const bb = Buffer.from(b, "utf8");
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function verifyTotpCode(
  secretBase32: string,
  rawCode: string,
  lastUsedStep = 0,
  nowMs = Date.now()
): { ok: boolean; step: number } {
  const cleaned = rawCode.replace(/[\s-]+/g, "").trim();
  if (!/^\d{6}$/.test(cleaned)) {
    return { ok: false, step: 0 };
  }
  const currentStep = Math.floor(nowMs / 1000 / TOTP_PERIOD_SEC);
  for (let delta = -TOTP_WINDOW; delta <= TOTP_WINDOW; delta++) {
    const candidateStep = currentStep + delta;
    if (candidateStep <= lastUsedStep) continue; // anti-replay inside same 30s window
    const expected = computeTotpAtStep(secretBase32, candidateStep);
    if (timingSafeStringEqual(cleaned, expected)) {
      return { ok: true, step: candidateStep };
    }
  }
  return { ok: false, step: 0 };
}

export function buildOtpAuthUri(accountLabel: string, secretBase32: string): string {
  const issuer = "DEATHLOG";
  const label = encodeURIComponent(`${issuer}:${accountLabel}`);
  return `otpauth://totp/${label}?secret=${secretBase32}&issuer=${encodeURIComponent(
    issuer
  )}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD_SEC}`;
}

export async function generateQrSvgDataUrl(otpauthUri: string): Promise<string> {
  const svg = await QRCode.toString(otpauthUri, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 2,
    width: 220,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });
  return `data:image/svg+xml;base64,${Buffer.from(svg, "utf8").toString("base64")}`;
}

function normalizeRecoveryCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

function hashRecoveryCode(raw: string): string {
  const normalized = normalizeRecoveryCode(raw);
  const salt =
    process.env.TOTP_ENCRYPTION_KEY?.trim() ||
    process.env.ANALYTICS_SALT?.trim() ||
    "deathlog-recovery-v1";
  return crypto
    .createHmac("sha256", salt)
    .update(`deathlog:recovery:v1:${normalized}`)
    .digest("hex");
}

export function generateRecoveryCodes(count = 8): { plain: string[]; hashes: string[] } {
  const plain: string[] = [];
  const hashes: string[] = [];
  for (let i = 0; i < count; i++) {
    const hex = crypto.randomBytes(6).toString("hex").toUpperCase(); // 12 hex chars
    const formatted = `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
    plain.push(formatted);
    hashes.push(hashRecoveryCode(formatted));
  }
  return { plain, hashes };
}

function parseRecoveryHashes(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.filter((x): x is string => typeof x === "string" && x.length === 64);
  }
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((x): x is string => typeof x === "string" && x.length === 64);
      }
    } catch {
      return [];
    }
  }
  return [];
}

function parseTotpMode(raw: unknown): TotpGateMode {
  return raw === "key_and_totp" ? "key_and_totp" : "totp_only";
}

export async function getOwnerTotpStatus(): Promise<OwnerTotpStatus> {
  try {
    const db = await getDb();
    const res = await db.query<{
      totp_enabled: boolean;
      totp_mode: string;
      totp_recovery_hashes: unknown;
      totp_secret_enc: string;
    }>(
      "SELECT totp_enabled, totp_mode, totp_recovery_hashes, totp_secret_enc FROM owner_account WHERE id = 1"
    );
    const row = res.rows[0];
    if (!row || !row.totp_enabled || !row.totp_secret_enc) {
      return { enabled: false, mode: "totp_only", recoveryCodesRemaining: 0 };
    }
    const hashes = parseRecoveryHashes(row.totp_recovery_hashes);
    return {
      enabled: true,
      mode: parseTotpMode(row.totp_mode),
      recoveryCodesRemaining: hashes.length,
    };
  } catch {
    return { enabled: false, mode: "totp_only", recoveryCodesRemaining: 0 };
  }
}

export async function beginOwnerTotpSetup(): Promise<{
  manualKey: string;
  otpauthUri: string;
  qrDataUrl: string;
}> {
  const db = await getDb();
  const ownerRes = await db.query<{ username: string }>(
    "SELECT username FROM owner_account WHERE id = 1"
  );
  const username = ownerRes.rows[0]?.username || "owner";
  const secretBase32 = generateTotpSecretBase32();
  const encrypted = encryptTotpSecret(secretBase32);

  await db.query(
    "UPDATE owner_account SET totp_pending_secret_enc = $1, updated_at = NOW() WHERE id = 1",
    [encrypted]
  );

  const otpauthUri = buildOtpAuthUri(username, secretBase32);
  const qrDataUrl = await generateQrSvgDataUrl(otpauthUri);
  // Group Base32 in blocks of 4 for easy manual entry in Google Authenticator
  const manualKey = secretBase32.match(/.{1,4}/g)?.join(" ") || secretBase32;

  return { manualKey, otpauthUri, qrDataUrl };
}

export async function confirmOwnerTotpSetup(
  code: string,
  mode: TotpGateMode
): Promise<{ ok: true; recoveryCodes: string[]; status: OwnerTotpStatus } | { ok: false; error: string }> {
  const db = await getDb();
  const res = await db.query<{ totp_pending_secret_enc: string }>(
    "SELECT totp_pending_secret_enc FROM owner_account WHERE id = 1"
  );
  const pendingEnc = res.rows[0]?.totp_pending_secret_enc;
  if (!pendingEnc) {
    return { ok: false, error: "No pending authenticator setup. Start setup again." };
  }
  const secret = decryptTotpSecret(pendingEnc);
  if (!secret) {
    return { ok: false, error: "Could not read pending setup secret. Restart setup." };
  }

  const check = verifyTotpCode(secret, code, 0);
  if (!check.ok) {
    return {
      ok: false,
      error: "Invalid 6-digit code. Make sure your phone clock is synced and try the current code.",
    };
  }

  const recovery = generateRecoveryCodes(8);
  const safeMode: TotpGateMode = mode === "key_and_totp" ? "key_and_totp" : "totp_only";

  await db.query(
    `UPDATE owner_account
     SET totp_secret_enc = $1,
         totp_pending_secret_enc = '',
         totp_enabled = TRUE,
         totp_mode = $2,
         totp_last_step = $3,
         totp_recovery_hashes = $4::jsonb,
         updated_at = NOW()
     WHERE id = 1`,
    [pendingEnc, safeMode, check.step, JSON.stringify(recovery.hashes)]
  );

  return {
    ok: true,
    recoveryCodes: recovery.plain,
    status: {
      enabled: true,
      mode: safeMode,
      recoveryCodesRemaining: recovery.hashes.length,
    },
  };
}

export async function verifyOwnerTotpOrRecovery(input: string): Promise<{
  ok: boolean;
  usedRecovery?: boolean;
}> {
  const db = await getDb();
  const res = await db.query<{
    totp_enabled: boolean;
    totp_secret_enc: string;
    totp_last_step: string | number;
    totp_recovery_hashes: unknown;
  }>(
    "SELECT totp_enabled, totp_secret_enc, totp_last_step, totp_recovery_hashes FROM owner_account WHERE id = 1"
  );
  const row = res.rows[0];
  if (!row || !row.totp_enabled || !row.totp_secret_enc) {
    return { ok: false };
  }

  const secret = decryptTotpSecret(row.totp_secret_enc);
  if (!secret) return { ok: false };

  const lastStep = Number(row.totp_last_step ?? 0) || 0;
  const cleanedDigits = input.replace(/[\s-]+/g, "").trim();

  // 1. Try 6-digit rotating TOTP code first
  if (/^\d{6}$/.test(cleanedDigits)) {
    const check = verifyTotpCode(secret, cleanedDigits, lastStep);
    if (!check.ok) return { ok: false };
    // Atomic monotonic update to prevent concurrent replay of the same 6-digit code
    const upd = await db.query(
      "UPDATE owner_account SET totp_last_step = $1, updated_at = NOW() WHERE id = 1 AND totp_last_step < $1",
      [check.step]
    );
    return { ok: upd.rowCount > 0, usedRecovery: false };
  }

  // 2. Try single-use 12-char emergency Recovery Code (XXXX-XXXX-XXXX)
  const norm = normalizeRecoveryCode(input);
  if (norm.length >= 10 && norm.length <= 24) {
    const hashes = parseRecoveryHashes(row.totp_recovery_hashes);
    const inputHash = hashRecoveryCode(norm);
    const matchedIdx = hashes.findIndex((h) => timingSafeStringEqual(h, inputHash));
    if (matchedIdx !== -1) {
      const remaining = hashes.filter((_, idx) => idx !== matchedIdx);
      await db.query(
        "UPDATE owner_account SET totp_recovery_hashes = $1::jsonb, updated_at = NOW() WHERE id = 1",
        [JSON.stringify(remaining)]
      );
      return { ok: true, usedRecovery: true };
    }
  }

  return { ok: false };
}

export async function updateOwnerTotpMode(
  mode: TotpGateMode,
  code: string
): Promise<{ ok: true; status: OwnerTotpStatus } | { ok: false; error: string }> {
  const verified = await verifyOwnerTotpOrRecovery(code);
  if (!verified.ok) {
    return { ok: false, error: "Invalid authenticator code." };
  }
  const db = await getDb();
  const safeMode: TotpGateMode = mode === "key_and_totp" ? "key_and_totp" : "totp_only";
  await db.query("UPDATE owner_account SET totp_mode = $1, updated_at = NOW() WHERE id = 1", [
    safeMode,
  ]);
  return { ok: true, status: await getOwnerTotpStatus() };
}

export async function regenerateOwnerRecoveryCodes(
  code: string
): Promise<{ ok: true; recoveryCodes: string[]; status: OwnerTotpStatus } | { ok: false; error: string }> {
  const verified = await verifyOwnerTotpOrRecovery(code);
  if (!verified.ok) {
    return { ok: false, error: "Invalid authenticator code." };
  }
  const recovery = generateRecoveryCodes(8);
  const db = await getDb();
  await db.query(
    "UPDATE owner_account SET totp_recovery_hashes = $1::jsonb, updated_at = NOW() WHERE id = 1",
    [JSON.stringify(recovery.hashes)]
  );
  return {
    ok: true,
    recoveryCodes: recovery.plain,
    status: await getOwnerTotpStatus(),
  };
}

export async function disableOwnerTotp(
  codeOrRecovery: string
): Promise<{ ok: true; status: OwnerTotpStatus } | { ok: false; error: string }> {
  const verified = await verifyOwnerTotpOrRecovery(codeOrRecovery);
  if (!verified.ok) {
    return { ok: false, error: "Invalid authenticator or recovery code." };
  }
  const db = await getDb();
  await db.query(
    `UPDATE owner_account
     SET totp_enabled = FALSE,
         totp_secret_enc = '',
         totp_pending_secret_enc = '',
         totp_last_step = 0,
         totp_recovery_hashes = '[]'::jsonb,
         updated_at = NOW()
     WHERE id = 1`
  );
  return { ok: true, status: await getOwnerTotpStatus() };
}
