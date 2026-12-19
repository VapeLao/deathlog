import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SupportedPlatform =
  | "github"
  | "discord"
  | "roblox"
  | "minecraft"
  | "youtube"
  | "tiktok"
  | "instagram"
  | "twitch"
  | "x"
  | "lastfm"
  | "steam"
  | "valorant";

const VALID_PLATFORMS = new Set<SupportedPlatform>([
  "github",
  "discord",
  "roblox",
  "minecraft",
  "youtube",
  "tiktok",
  "instagram",
  "twitch",
  "x",
  "lastfm",
  "steam",
  "valorant",
]);

interface SocialStatResult {
  ok: boolean;
  platform: SupportedPlatform;
  handle: string;
  displayName?: string;
  avatar?: string;
  count?: number;
  secondaryCount?: number;
  countLabel?: string;
  secondaryLabel?: string;
  profileUrl?: string;
  live?: boolean;
  description?: string;
  createdAt?: string;
  verified?: boolean;
  followingCount?: number;
}

const cache = new Map<string, { data: SocialStatResult; expiresAt: number }>();
const CACHE_TTL_MS = 60 * 1000;

function cleanHandle(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, "")
    .replace(/^@/, "")
    .replace(/\/+$/, "")
    .slice(0, 80);
}

function parseCompactNumber(raw: string): number | undefined {
  const m = raw.trim().replace(/,/g, "").match(/^(\d+(?:\.\d+)?)\s*([KMB])?$/i);
  if (!m) return undefined;
  const base = parseFloat(m[1]);
  const suffix = (m[2] || "").toUpperCase();
  const mult = suffix === "B" ? 1_000_000_000 : suffix === "M" ? 1_000_000 : suffix === "K" ? 1_000 : 1;
  return Math.round(base * mult);
}

async function fetchJsonSafe(url: string, init?: RequestInit): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        "User-Agent": "DEATHLOG-SocialStats/1.0",
        ...(init?.headers || {}),
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function fetchHtmlMeta(url: string, extraHeaders?: Record<string, string>): Promise<string | null> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), 6500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        ...(extraHeaders || {}),
      },
    });
    if (!res.ok) return null;
    const text = await res.text();
    return text.slice(0, 3_000_000);
  } catch {
    return null;
  } finally {
    clearTimeout(t);
  }
}

async function resolveStats(platform: SupportedPlatform, rawHandle: string): Promise<SocialStatResult> {
  const handle = cleanHandle(rawHandle);
  if (!handle) {
    return { ok: false, platform, handle: "" };
  }

  if (platform === "github") {
    const user = handle.replace(/^github\.com\//i, "").split("/")[0];
    if (!/^[a-zA-Z0-9-]{1,39}$/.test(user)) return { ok: false, platform, handle: user };
    const data = await fetchJsonSafe(`https://api.github.com/users/${encodeURIComponent(user)}`);
    if (!data || typeof data.login !== "string") {
      return { ok: false, platform, handle: user, profileUrl: `https://github.com/${user}` };
    }
    return {
      ok: true,
      platform,
      handle: data.login,
      displayName: typeof data.name === "string" && data.name ? data.name : data.login,
      avatar: typeof data.avatar_url === "string" ? data.avatar_url : undefined,
      count: typeof data.followers === "number" ? data.followers : undefined,
      countLabel: "followers",
      secondaryCount: typeof data.public_repos === "number" ? data.public_repos : 0,
      secondaryLabel: "repos",
      profileUrl: `https://github.com/${data.login}`,
      live: true,
    };
  }

  if (platform === "discord") {
    const code = handle
      .replace(/^(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\//i, "")
      .split(/[/?#]/)[0];
    if (!/^[a-zA-Z0-9-]{2,32}$/.test(code)) return { ok: false, platform, handle: code };
    const data = await fetchJsonSafe(
      `https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`
    );
    const guild = (data?.guild as Record<string, unknown> | undefined) ?? undefined;
    const iconHash = typeof guild?.icon === "string" ? guild.icon : null;
    const guildId = typeof guild?.id === "string" ? guild.id : null;
    return {
      ok: Boolean(data && typeof data.approximate_member_count === "number"),
      platform,
      handle: code,
      displayName: typeof guild?.name === "string" ? guild.name : `discord.gg/${code}`,
      avatar:
        iconHash && guildId
          ? `https://cdn.discordapp.com/icons/${guildId}/${iconHash}.png?size=128`
          : undefined,
      count: typeof data?.approximate_member_count === "number" ? data.approximate_member_count : undefined,
      countLabel: "members",
      secondaryCount:
        typeof data?.approximate_presence_count === "number" ? data.approximate_presence_count : undefined,
      secondaryLabel: "online",
      profileUrl: `https://discord.gg/${code}`,
      live: Boolean(data),
    };
  }

  if (platform === "minecraft") {
    const user = handle.replace(/^namemc\.com\/profile\//i, "").split(/[/?#]/)[0];
    if (!/^[a-zA-Z0-9_]{2,16}$/.test(user)) return { ok: false, platform, handle: user };
    let uuid = "";
    let username = user;
    const ashcon = await fetchJsonSafe(`https://api.ashcon.app/mojang/v2/user/${encodeURIComponent(user)}`);
    if (typeof ashcon?.uuid === "string") {
      uuid = ashcon.uuid;
      username = typeof ashcon.username === "string" ? ashcon.username : user;
    } else {
      const mojang = await fetchJsonSafe(
        `https://api.mojang.com/users/profiles/minecraft/${encodeURIComponent(user)}`
      );
      if (typeof mojang?.id === "string") {
        uuid = mojang.id;
        username = typeof mojang.name === "string" ? mojang.name : user;
      }
    }
    return {
      ok: Boolean(uuid),
      platform,
      handle: username,
      displayName: username,
      avatar: `https://mc-heads.net/avatar/${encodeURIComponent(uuid || username)}/96`,
      profileUrl: `https://namemc.com/profile/${encodeURIComponent(username)}`,
      live: Boolean(uuid),
    };
  }

  if (platform === "roblox") {
    const user = handle.replace(/^roblox\.com\/users\//i, "").split("/")[0];
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(user)) return { ok: false, platform, handle: user };
    const lookup = await fetchJsonSafe("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ usernames: [user], excludeBannedUsers: false }),
    });
    const first = Array.isArray(lookup?.data) ? (lookup.data[0] as Record<string, unknown> | undefined) : undefined;
    const userId = typeof first?.id === "number" ? first.id : null;
    if (!userId) return { ok: false, platform, handle: user };
    const [followersData, thumbData, userData, friendsData, followingData] = await Promise.all([
      fetchJsonSafe(`https://friends.roblox.com/v1/users/${userId}/followers/count`),
      fetchJsonSafe(
        `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=150x150&format=Png&isCircular=false`
      ),
      fetchJsonSafe(`https://users.roblox.com/v1/users/${userId}`),
      fetchJsonSafe(`https://friends.roblox.com/v1/users/${userId}/friends/count`),
      fetchJsonSafe(`https://friends.roblox.com/v1/users/${userId}/followings/count`),
    ]);
    const thumbItem = Array.isArray(thumbData?.data)
      ? (thumbData.data[0] as Record<string, unknown> | undefined)
      : undefined;
    return {
      ok: true,
      platform,
      handle: typeof first?.name === "string" ? first.name : user,
      displayName: typeof first?.displayName === "string" ? first.displayName : user,
      avatar: typeof thumbItem?.imageUrl === "string" ? thumbItem.imageUrl : undefined,
      count: typeof followersData?.count === "number" ? followersData.count : undefined,
      countLabel: "followers",
      secondaryCount: typeof friendsData?.count === "number" ? friendsData.count : undefined,
      secondaryLabel: "friends",
      followingCount: typeof followingData?.count === "number" ? followingData.count : undefined,
      createdAt: typeof userData?.created === "string" ? userData.created : undefined,
      verified: typeof userData?.hasVerifiedBadge === "boolean" ? userData.hasVerifiedBadge : undefined,
      description: typeof userData?.description === "string" ? userData.description.slice(0, 1000) : undefined,
      profileUrl: `https://www.roblox.com/users/${userId}/profile`,
      live: true,
    };
  }

  if (platform === "youtube") {
    const cleaned = handle.replace(/^youtube\.com\//i, "").replace(/^c\//i, "").replace(/^user\//i, "");
    const isChannelId = /^channel\/(UC[a-zA-Z0-9_-]{20,})/i.test(cleaned);
    const slug = isChannelId
      ? cleaned.replace(/^channel\//i, "").split(/[/?#]/)[0]
      : cleaned.replace(/^@/, "").split(/[/?#]/)[0];
    if (!/^[a-zA-Z0-9._-]{2,60}$/.test(slug)) return { ok: false, platform, handle: slug };
    const profileUrl = isChannelId
      ? `https://www.youtube.com/channel/${slug}`
      : `https://www.youtube.com/@${slug}`;
    const html = await fetchHtmlMeta(profileUrl, {
      Cookie: "CONSENT=YES+cb.20210328-17-p0.en+FX+999",
    });
    let count: number | undefined;
    let displayName = isChannelId ? slug : `@${slug}`;
    let avatar: string | undefined;
    let createdAt: string | undefined;
    let description: string | undefined;
    if (html) {
      // The page header identifies the channel; generic subscriberCountText
      // fields can instead describe recommended channels farther down the page.
      const headerCount = html.match(/"accessibilityLabel":"([0-9,.]+)\s*(thousand|million|billion|[KMB])?\s+subscribers?(?:,|"|\\)/i);
      if (headerCount) {
        const suffix = ({ thousand: "K", million: "M", billion: "B" } as Record<string, string>)[headerCount[2]?.toLowerCase()] ?? (headerCount[2] || "");
        count = parseCompactNumber(`${headerCount[1]}${suffix}`);
      }
      const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/i);
      if (titleMatch?.[1]) {
        displayName = titleMatch[1].replace(/\s*-\s*YouTube$/i, "").trim().slice(0, 64);
      }
      const imgMatch = html.match(/<meta property="og:image" content="([^"]+)"/i);
      if (imgMatch?.[1] && /^https:\/\//i.test(imgMatch[1])) {
        avatar = imgMatch[1];
      }
      const descMatch = html.match(/<meta property="og:description" content="([^"]*)"/i);
      if (descMatch?.[1]) {
        const decoded = descMatch[1]
          .replace(/&quot;/g, '"')
          .replace(/&#39;|&apos;/g, "'")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&amp;/g, "&")
          .trim();
        if (decoded) description = decoded.slice(0, 1000);
      }
      const joinedMatch =
        html.match(/"joinedDateText":\{"content":"([^"]+)"/) ??
        html.match(/"joinedDateText":\{"runs":\[\{"text":"Joined\s*"\},\{"text":"([^"]+)"/) ??
        html.match(/"joinedDateText":\{"runs":\[\{"text":"([^"]+)"/);
      if (joinedMatch?.[1]) {
        const datePart = joinedMatch[1].replace(/^Joined\s+/i, "").trim();
        const parsed = Date.parse(datePart);
        if (Number.isFinite(parsed)) createdAt = new Date(parsed).toISOString();
      }
    }
    if (!createdAt || !description) {
      // The main channel page does not embed the "Joined <date>" metadata;
      // the /about tab does, so fetch it only when those details are missing.
      const aboutHtml = await fetchHtmlMeta(`${profileUrl}/about`, {
        Cookie: "CONSENT=YES+cb.20210328-17-p0.en+FX+999",
      });
      if (aboutHtml) {
        if (!createdAt) {
          const joinedMatch = aboutHtml.match(/"joinedDateText":\{"content":"([^"]+)"/);
          if (joinedMatch?.[1]) {
            const datePart = joinedMatch[1].replace(/^Joined\s+/i, "").trim();
            const parsed = Date.parse(datePart);
            if (Number.isFinite(parsed)) createdAt = new Date(parsed).toISOString();
          }
        }
        if (!description) {
          const descMatch = aboutHtml.match(/<meta property="og:description" content="([^"]*)"/i);
          if (descMatch?.[1]) {
            const decoded = descMatch[1]
              .replace(/&quot;/g, '"')
              .replace(/&#39;|&apos;/g, "'")
              .replace(/&lt;/g, "<")
              .replace(/&gt;/g, ">")
              .replace(/&amp;/g, "&")
              .trim();
            if (decoded) description = decoded.slice(0, 1000);
          }
        }
      }
    }
    return {
      ok: typeof count === "number" || Boolean(avatar),
      platform,
      handle: slug,
      displayName,
      avatar,
      count,
      countLabel: "subscribers",
      createdAt,
      description,
      profileUrl,
      live: typeof count === "number",
    };
  }

  if (platform === "tiktok") {
    const slug = handle.replace(/^tiktok\.com\/@?/i, "").split(/[/?#]/)[0];
    if (!/^[a-zA-Z0-9._]{2,40}$/.test(slug)) return { ok: false, platform, handle: slug };
    const profileUrl = `https://www.tiktok.com/@${slug}`;
    const html = await fetchHtmlMeta(profileUrl);
    let count: number | undefined;
    if (html) {
      const m = html.match(/"followerCount":(\d+)/);
      if (m?.[1]) count = Number(m[1]);
    }
    return {
      ok: typeof count === "number",
      platform,
      handle: slug,
      displayName: `@${slug}`,
      count,
      countLabel: "followers",
      profileUrl,
      live: typeof count === "number",
    };
  }

  if (platform === "twitch") {
    const slug = handle.replace(/^twitch\.tv\//i, "").split(/[/?#]/)[0];
    if (!/^[a-zA-Z0-9_]{2,32}$/.test(slug)) return { ok: false, platform, handle: slug };
    let count: number | undefined;
    try {
      const txt = await fetchHtmlMeta(`https://decapi.me/twitch/followcount/${encodeURIComponent(slug)}`);
      if (txt && /^\d+$/.test(txt.trim())) {
        count = Number(txt.trim());
      }
    } catch {
      // Ignore network failure
    }
    return {
      ok: true,
      platform,
      handle: slug,
      displayName: slug,
      count,
      countLabel: "followers",
      profileUrl: `https://www.twitch.tv/${encodeURIComponent(slug)}`,
      live: typeof count === "number",
    };
  }

  if (platform === "instagram") {
    const slug = handle.replace(/^instagram\.com\//i, "").split(/[/?#]/)[0];
    return {
      ok: true,
      platform,
      handle: slug,
      displayName: `@${slug}`,
      profileUrl: `https://www.instagram.com/${encodeURIComponent(slug)}`,
      live: false,
    };
  }

  if (platform === "x") {
    const slug = handle.replace(/^(x\.com|twitter\.com)\//i, "").split(/[/?#]/)[0];
    return {
      ok: true,
      platform,
      handle: slug,
      displayName: `@${slug}`,
      profileUrl: `https://x.com/${encodeURIComponent(slug)}`,
      live: false,
    };
  }

  if (platform === "lastfm") {
    const slug = handle.replace(/^last\.fm\/user\//i, "").split(/[/?#]/)[0];
    return {
      ok: true,
      platform,
      handle: slug,
      displayName: slug,
      profileUrl: `https://www.last.fm/user/${encodeURIComponent(slug)}`,
      live: false,
    };
  }

  if (platform === "steam") {
    const slug = handle.replace(/^steamcommunity\.com\/(id|profiles)\//i, "").split(/[/?#]/)[0];
    return {
      ok: true,
      platform,
      handle: slug,
      displayName: slug,
      profileUrl: /^\d{17}$/.test(slug)
        ? `https://steamcommunity.com/profiles/${slug}`
        : `https://steamcommunity.com/id/${encodeURIComponent(slug)}`,
      live: false,
    };
  }

  return {
    ok: true,
    platform,
    handle,
    displayName: handle,
    live: false,
  };
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`social-stats:${ip}`, 40, 60_000)) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  const platform = (req.nextUrl.searchParams.get("platform") || "").toLowerCase() as SupportedPlatform;
  const handle = (req.nextUrl.searchParams.get("handle") || "").trim();

  if (!VALID_PLATFORMS.has(platform) || !handle || handle.length > 100) {
    return NextResponse.json({ ok: false, error: "Invalid platform or handle" }, { status: 400 });
  }

  const key = `${platform}:${handle.toLowerCase()}`;
  const cached = cache.get(key);
  if (platform !== "youtube" && cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data, {
      headers: { "Cache-Control": "no-store" },
    });
  }

  const data = await resolveStats(platform, handle);
  if (platform !== "youtube") {
    cache.set(key, { data, expiresAt: Date.now() + (typeof data.count === "number" ? CACHE_TTL_MS : 30_000) });
  }
  if (cache.size > 500) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }

  return NextResponse.json(data, {
    headers: { "Cache-Control": "no-store" },
  });
}
