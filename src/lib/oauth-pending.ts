import crypto from "crypto";

export const OAUTH_PENDING_COOKIE_NAME = "dl_oauth_pending";

export interface PendingOAuthPayload {
  provider: "google" | "discord";
  subject: string;
  email: string;
  displayName: string;
  suggestedName: string;
  avatarUrl: string;
  discordUserId?: string;
  discordUsername?: string;
  discordInGuild?: boolean;
  refSlug?: string;
  nextPath?: string;
  exp: number;
}

function getSigningKey(): string {
  const key =
    process.env.SESSION_SECRET?.trim() ||
    process.env.DISCORD_CLIENT_SECRET?.trim() ||
    process.env.ANALYTICS_SALT?.trim() ||
    "";
  if (key.length >= 16) return key;
  if (process.env.NODE_ENV === "production") {
    throw new Error("Missing SESSION_SECRET for OAuth pending token signing.");
  }
  return "deathlog-dev-oauth-pending-key";
}

export function signPendingOAuth(payload: Omit<PendingOAuthPayload, "exp">): string {
  const full: PendingOAuthPayload = {
    ...payload,
    exp: Date.now() + 15 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(full), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningKey())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyPendingOAuth(token: string | undefined): PendingOAuthPayload | null {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;

  const expected = crypto
    .createHmac("sha256", getSigningKey())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as PendingOAuthPayload;
    if (!parsed || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    if (parsed.provider !== "google" && parsed.provider !== "discord") return null;
    if (!parsed.subject) return null;
    return parsed;
  } catch {
    return null;
  }
}
