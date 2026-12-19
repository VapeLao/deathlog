import crypto from "crypto";
import type { NextRequest } from "next/server";

export const DISCORD_API_BASE = "https://discord.com/api/v10";
export const DISCORD_CONNECT_STATE_COOKIE = "dl_discord_connect_state";

export interface DiscordOAuthEnv {
  clientId: string;
  clientSecret: string;
  botToken: string;
  guildId: string;
  redirectUri: string;
  origin: string;
}

export interface DiscordIdentity {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  email: string;
  emailVerified: boolean;
}

export interface DiscordGuildCheckResult {
  ok: boolean;
  inGuild: boolean;
  status: number;
  errorCode?: "missing_config" | "unauthorized" | "rate_limited" | "discord_error";
}

export interface DiscordMembershipResolution {
  inGuild: boolean;
  pendingJoin: boolean;
  alreadyMember: boolean;
  joinAttempted: boolean;
  joinOk: boolean;
  checkOk: boolean;
  errorCode?: string;
}

export interface DiscordGuildJoinResult {
  ok: boolean;
  inGuild: boolean;
  alreadyMember: boolean;
  status: number;
  errorCode?: "missing_config" | "permission_denied" | "rate_limited" | "discord_error";
  errorMessage?: string;
}

export function getSiteOrigin(req: NextRequest): string {
  const configured =
    process.env.DEATHLOG_API_URL?.trim().replace(/\/+$/, "") ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "") ||
    "";
  if (configured && /^https?:\/\//i.test(configured)) {
    const reqHost = req.headers.get("host") || "";
    if (!reqHost.includes("localhost") && !reqHost.includes("127.0.0.1")) {
      return configured;
    }
  }
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export function getDiscordOAuthEnv(req: NextRequest): DiscordOAuthEnv {
  const origin = getSiteOrigin(req);
  const configuredRedirect = process.env.DISCORD_REDIRECT_URI?.trim() || "";
  const isLocal = origin.includes("localhost") || origin.includes("127.0.0.1");
  const redirectUri =
    configuredRedirect && !isLocal ? configuredRedirect : `${origin}/api/discord/callback`;

  return {
    clientId: process.env.DISCORD_CLIENT_ID?.trim() || "",
    clientSecret: process.env.DISCORD_CLIENT_SECRET?.trim() || "",
    botToken: process.env.DISCORD_BOT_TOKEN?.trim() || "",
    guildId: process.env.DISCORD_GUILD_ID?.trim() || "",
    redirectUri,
    origin,
  };
}

export function isDiscordOAuthConfigured(): boolean {
  return Boolean(
    process.env.DISCORD_CLIENT_ID?.trim() && process.env.DISCORD_CLIENT_SECRET?.trim()
  );
}

export function generateOAuthState(): string {
  return crypto.randomBytes(32).toString("base64url");
}

export function verifyOAuthState(received: string, expected: string): boolean {
  if (!received || !expected) return false;
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function buildDiscordAuthorizeUrl(opts: {
  clientId: string;
  redirectUri: string;
  state: string;
  includeEmail?: boolean;
}): string {
  const url = new URL("https://discord.com/api/oauth2/authorize");
  url.searchParams.set("client_id", opts.clientId);
  url.searchParams.set("redirect_uri", opts.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set(
    "scope",
    opts.includeEmail ? "identify email guilds guilds.join" : "identify guilds guilds.join"
  );
  url.searchParams.set("state", opts.state);
  url.searchParams.set("prompt", "consent");
  return url.toString();
}

export async function exchangeDiscordCode(
  opts: {
    code: string;
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  },
  fetchImpl: typeof fetch = fetch
): Promise<{ accessToken: string; tokenType: string; scope: string }> {
  const res = await fetchImpl(`${DISCORD_API_BASE}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: opts.clientId,
      client_secret: opts.clientSecret,
      grant_type: "authorization_code",
      code: opts.code,
      redirect_uri: opts.redirectUri,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`discord_token_exchange_failed:${res.status}:${errText.slice(0, 120)}`);
  }

  const data = (await res.json()) as {
    access_token?: string;
    token_type?: string;
    scope?: string;
  };
  if (!data.access_token) {
    throw new Error("discord_missing_access_token");
  }

  return {
    accessToken: data.access_token,
    tokenType: data.token_type || "Bearer",
    scope: data.scope || "",
  };
}

export async function fetchDiscordIdentity(
  accessToken: string,
  fetchImpl: typeof fetch = fetch
): Promise<DiscordIdentity> {
  const res = await fetchImpl(`${DISCORD_API_BASE}/users/@me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  if (!res.ok) {
    throw new Error(`discord_userinfo_failed:${res.status}`);
  }

  const info = (await res.json()) as {
    id?: string;
    username?: string;
    global_name?: string | null;
    avatar?: string | null;
    email?: string | null;
    verified?: boolean;
  };

  if (!info.id || !/^\d{17,20}$/.test(info.id)) {
    throw new Error("discord_invalid_user_id");
  }

  let avatarUrl = "";
  if (info.avatar) {
    const ext = info.avatar.startsWith("a_") ? "gif" : "png";
    avatarUrl = `https://cdn.discordapp.com/avatars/${info.id}/${info.avatar}.${ext}?size=256`;
  } else {
    const defaultIndex = Number((BigInt(info.id) >> BigInt(22)) % BigInt(6));
    avatarUrl = `https://cdn.discordapp.com/embed/avatars/${defaultIndex}.png`;
  }

  return {
    id: info.id,
    username: info.username || "discord_user",
    displayName: info.global_name || info.username || "discord_user",
    avatarUrl,
    email: info.verified && info.email ? info.email.toLowerCase() : "",
    emailVerified: Boolean(info.verified),
  };
}

/**
 * Automatically adds an authorized Discord user to the official DEATHLOG Discord server
 * using `PUT /guilds/{GUILD_ID}/members/{USER_ID}` with the official Bot Token + User OAuth2 access token.
 * Handles already-joined users (204), new joins (201), rate limits (429), permission errors (401/403), and transient 5xx.
 */
export async function joinOfficialDiscordServer(
  opts: {
    guildId: string;
    userId: string;
    botToken: string;
    userAccessToken: string;
    maxAttempts?: number;
  },
  fetchImpl: typeof fetch = fetch
): Promise<DiscordGuildJoinResult> {
  if (!opts.guildId || !opts.botToken || !opts.userAccessToken || !opts.userId) {
    return {
      ok: false,
      inGuild: false,
      alreadyMember: false,
      status: 0,
      errorCode: "missing_config",
      errorMessage: "Discord bot token or guild ID is not configured on the server.",
    };
  }

  const maxAttempts = Math.min(4, Math.max(1, opts.maxAttempts ?? 3));
  const endpoint = `${DISCORD_API_BASE}/guilds/${encodeURIComponent(opts.guildId)}/members/${encodeURIComponent(opts.userId)}`;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetchImpl(endpoint, {
        method: "PUT",
        headers: {
          Authorization: `Bot ${opts.botToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          access_token: opts.userAccessToken,
        }),
      });

      // 201 Created: user was newly added to the guild
      if (res.status === 201) {
        return { ok: true, inGuild: true, alreadyMember: false, status: 201 };
      }

      // 204 No Content: user is already a member of the guild
      if (res.status === 204) {
        return { ok: true, inGuild: true, alreadyMember: true, status: 204 };
      }

      // 429 Too Many Requests: respect retry_after up to 3s in serverless context
      if (res.status === 429 && attempt < maxAttempts) {
        const body = (await res.json().catch(() => null)) as { retry_after?: number } | null;
        const retryMs = Math.min(3000, Math.max(250, Math.ceil((body?.retry_after ?? 1) * 1000)));
        await new Promise((r) => setTimeout(r, retryMs));
        continue;
      }

      if (res.status === 401 || res.status === 403) {
        return {
          ok: false,
          inGuild: false,
          alreadyMember: false,
          status: res.status,
          errorCode: "permission_denied",
          errorMessage:
            "Bot lacks CREATE_INSTANT_INVITE permission or invalid bot token in the official server.",
        };
      }

      if (res.status >= 500 && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 400));
        continue;
      }

      return {
        ok: false,
        inGuild: false,
        alreadyMember: false,
        status: res.status,
        errorCode: res.status === 429 ? "rate_limited" : "discord_error",
        errorMessage: `Discord API returned HTTP ${res.status}`,
      };
    } catch (err) {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt * 400));
        continue;
      }
      return {
        ok: false,
        inGuild: false,
        alreadyMember: false,
        status: 0,
        errorCode: "discord_error",
        errorMessage: err instanceof Error ? err.message : "Network error reaching Discord API",
      };
    }
  }

  return {
    ok: false,
    inGuild: false,
    alreadyMember: false,
    status: 500,
    errorCode: "discord_error",
    errorMessage: "Exhausted retries joining Discord server.",
  };
}

/**
 * Checks whether the authenticated Discord user is a member of `guildId`
 * by calling `GET /users/@me/guilds` with their OAuth2 access token (`guilds` scope).
 * Handles 401/403, 429 rate limits (respecting `retry_after`), and 5xx with bounded retries.
 * Never throws and never logs sensitive tokens.
 */
export async function checkUserInDiscordGuild(
  opts: {
    accessToken: string;
    guildId: string;
    maxAttempts?: number;
    retryDelayMs?: number;
  },
  fetchImpl: typeof fetch = fetch
): Promise<DiscordGuildCheckResult> {
  const guildId = opts.guildId.trim();
  const accessToken = opts.accessToken.trim();
  if (!guildId || !accessToken) {
    return {
      ok: false,
      inGuild: false,
      status: 0,
      errorCode: "missing_config",
    };
  }

  const maxAttempts = Math.min(4, Math.max(1, opts.maxAttempts ?? 3));
  const baseDelay = Math.max(0, opts.retryDelayMs ?? 350);

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const res = await fetchImpl(`${DISCORD_API_BASE}/users/@me/guilds`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      });

      if (res.ok) {
        const guilds = (await res.json().catch(() => null)) as Array<{ id?: string }> | null;
        if (!Array.isArray(guilds)) {
          return { ok: false, inGuild: false, status: res.status, errorCode: "discord_error" };
        }
        const found = guilds.some((g) => typeof g?.id === "string" && g.id === guildId);
        return { ok: true, inGuild: found, status: res.status };
      }

      if (res.status === 401 || res.status === 403) {
        return { ok: false, inGuild: false, status: res.status, errorCode: "unauthorized" };
      }

      if (res.status === 429 && attempt < maxAttempts) {
        const body = (await res.json().catch(() => null)) as { retry_after?: number } | null;
        const retryMs =
          baseDelay === 0
            ? 0
            : Math.min(3000, Math.max(250, Math.ceil((body?.retry_after ?? 1) * 1000)));
        if (retryMs > 0) await new Promise((r) => setTimeout(r, retryMs));
        continue;
      }

      if (res.status >= 500 && attempt < maxAttempts) {
        if (baseDelay > 0) await new Promise((r) => setTimeout(r, attempt * baseDelay));
        continue;
      }

      return {
        ok: false,
        inGuild: false,
        status: res.status,
        errorCode: res.status === 429 ? "rate_limited" : "discord_error",
      };
    } catch {
      if (attempt < maxAttempts) {
        if (baseDelay > 0) await new Promise((r) => setTimeout(r, attempt * baseDelay));
        continue;
      }
      return {
        ok: false,
        inGuild: false,
        status: 0,
        errorCode: "discord_error",
      };
    }
  }

  return {
    ok: false,
    inGuild: false,
    status: 500,
    errorCode: "discord_error",
  };
}

/**
 * Unified server-membership check & optional auto-join for Discord OAuth callbacks:
 * 1. Calls `GET /users/@me/guilds` to verify real membership in `guildId`.
 * 2. If already in guild -> returns `{ inGuild: true }`.
 * 3. If not in guild and `botToken` is configured -> attempts `joinOfficialDiscordServer` (`guilds.join`),
 *    then re-checks `GET /users/@me/guilds` for real confirmation. Never marks `inGuild = true` without
 *    real evidence from `/users/@me/guilds`; leaves `pendingJoin: true` if join succeeded but not yet confirmed.
 * 4. Resilient to 429/5xx: never throws so OAuth login never breaks.
 */
export async function resolveDiscordGuildMembership(
  opts: {
    accessToken: string;
    userId: string;
    guildId: string;
    botToken?: string;
    maxAttempts?: number;
    retryDelayMs?: number;
  },
  fetchImpl: typeof fetch = fetch
): Promise<DiscordMembershipResolution> {
  const guildId = opts.guildId.trim();
  const botToken = (opts.botToken || "").trim();

  if (!guildId || !opts.accessToken) {
    return {
      inGuild: false,
      pendingJoin: false,
      alreadyMember: false,
      joinAttempted: false,
      joinOk: false,
      checkOk: false,
      errorCode: "missing_config",
    };
  }

  const initialCheck = await checkUserInDiscordGuild(
    {
      accessToken: opts.accessToken,
      guildId,
      maxAttempts: opts.maxAttempts,
      retryDelayMs: opts.retryDelayMs,
    },
    fetchImpl
  );

  if (initialCheck.ok && initialCheck.inGuild) {
    return {
      inGuild: true,
      pendingJoin: false,
      alreadyMember: true,
      joinAttempted: false,
      joinOk: true,
      checkOk: true,
    };
  }

  // If user is not in the guild (or check was inconclusive) and bot auto-join is configured, try guilds.join
  if (botToken && opts.userId) {
    const joinRes = await joinOfficialDiscordServer(
      {
        guildId,
        userId: opts.userId,
        botToken,
        userAccessToken: opts.accessToken,
        maxAttempts: opts.maxAttempts,
      },
      fetchImpl
    );

    if (joinRes.ok) {
      // Confirm real membership via a fresh GET /users/@me/guilds; never assume inGuild=true without evidence
      const confirmCheck = await checkUserInDiscordGuild(
        {
          accessToken: opts.accessToken,
          guildId,
          maxAttempts: 2,
          retryDelayMs: opts.retryDelayMs,
        },
        fetchImpl
      );
      if (confirmCheck.ok && confirmCheck.inGuild) {
        return {
          inGuild: true,
          pendingJoin: false,
          alreadyMember: joinRes.alreadyMember,
          joinAttempted: true,
          joinOk: true,
          checkOk: true,
        };
      }
      return {
        inGuild: false,
        pendingJoin: true,
        alreadyMember: false,
        joinAttempted: true,
        joinOk: true,
        checkOk: confirmCheck.ok,
      };
    }

    return {
      inGuild: false,
      pendingJoin: false,
      alreadyMember: false,
      joinAttempted: true,
      joinOk: false,
      checkOk: initialCheck.ok,
      errorCode: joinRes.errorCode || initialCheck.errorCode,
    };
  }

  return {
    inGuild: false,
    pendingJoin: false,
    alreadyMember: false,
    joinAttempted: false,
    joinOk: false,
    checkOk: initialCheck.ok,
    errorCode: initialCheck.errorCode,
  };
}

export function getBotApiSecret(): string {
  return (
    process.env.DISCORD_BOT_API_SECRET?.trim() ||
    process.env.DEATHLOG_BOT_API_SECRET?.trim() ||
    ""
  );
}
