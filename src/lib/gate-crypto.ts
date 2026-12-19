export const GATE_COOKIE_NAME = "deathlog_admin_gate_v2";
export const LEGACY_GATE_COOKIE_NAME = "deathlog_admin_gate";
export const GATE_COOKIE_PATH = "/admin";
export const GATE_COOKIE_TTL_SECONDS = 14 * 24 * 60 * 60; // 14 days

export const INTERNAL_GATE_HEADER_TS = "x-deathlog-gate-ts";
export const INTERNAL_GATE_HEADER_NONCE = "x-deathlog-gate-nonce";
export const INTERNAL_GATE_HEADER_SIG = "x-deathlog-gate-sig";
export const INTERNAL_GATE_MAX_SKEW_SEC = 30;

const RESERVED_SLUGS = new Set([
  "admin",
  "studio",
  "api",
  "media",
  "gate-entry",
  "not-found",
  "_next",
  "robots.txt",
  "favicon.svg",
  "favicon.ico",
]);

export function normalizeGateSlug(raw: string | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^\/+|\/+$/g, "");
  if (!/^[a-zA-Z0-9_-]{8,80}$/.test(cleaned)) return null;
  if (RESERVED_SLUGS.has(cleaned.toLowerCase())) return null;
  return cleaned;
}

export function constantTimeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

async function hmacHex(secretKey: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secretKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function generateNonceHex(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function computeGateCookieToken(secretKey: string): Promise<string> {
  return hmacHex(secretKey, "deathlog-stealth-admin-gate-v2");
}

export function signInternalGateProof(
  secretKey: string,
  method: "GET" | "POST",
  slug: string,
  ts: string,
  nonce: string
): Promise<string> {
  return hmacHex(secretKey, `gate-proof-v1:${method}:${slug}:${ts}:${nonce}`);
}

export async function verifyInternalGateProof(opts: {
  secretKey: string;
  method: "GET" | "POST";
  slug: string;
  ts: string | null;
  nonce: string | null;
  sig: string | null;
}): Promise<{ ok: boolean; nonce: string; tsNum: number }> {
  const { secretKey, method, slug, ts, nonce, sig } = opts;
  if (!ts || !nonce || !sig) return { ok: false, nonce: "", tsNum: 0 };
  if (!/^\d{10,13}$/.test(ts)) return { ok: false, nonce: "", tsNum: 0 };
  if (!/^[a-f0-9]{32}$/.test(nonce)) return { ok: false, nonce: "", tsNum: 0 };
  if (!/^[a-f0-9]{64}$/.test(sig)) return { ok: false, nonce: "", tsNum: 0 };

  const tsNum = Number(ts);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > INTERNAL_GATE_MAX_SKEW_SEC) {
    return { ok: false, nonce: "", tsNum: 0 };
  }

  const expected = await signInternalGateProof(secretKey, method, slug, ts, nonce);
  const match = constantTimeEqual(sig, expected);
  return { ok: match, nonce, tsNum };
}
