import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";

export const dynamic = "force-dynamic";

export interface DiscordInviteInfo {
  ok: boolean;
  code: string;
  name: string;
  iconUrl: string;
  bannerUrl?: string;
  description?: string;
  onlineCount: number;
  memberCount: number;
  inviteUrl: string;
  error?: string;
}

const inviteCache = new Map<string, { data: DiscordInviteInfo; fetchedAt: number }>();
const INVITE_TTL_MS = 60_000;

function extractInviteCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const match = trimmed.match(
    /(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\/([a-zA-Z0-9-]{2,32})/i
  );
  if (match?.[1]) return match[1];
  if (/^[a-zA-Z0-9-]{2,32}$/.test(trimmed)) return trimmed;
  return "";
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`pub-dinv:${ip}`, 30, 60_000)) {
    return NextResponse.json(
      { ok: false, error: "Rate limit exceeded" },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  const rawCode = req.nextUrl.searchParams.get("code") || "";
  const code = extractInviteCode(rawCode);
  if (!code) {
    return NextResponse.json(
      { ok: false, error: "Invalid Discord invite code." },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  const cached = inviteCache.get(code.toLowerCase());
  if (cached && Date.now() - cached.fetchedAt < INVITE_TTL_MS) {
    return NextResponse.json(cached.data, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  }

  try {
    const res = await fetch(
      `https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true&with_expiration=true`,
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        {
          ok: false,
          code,
          name: "",
          iconUrl: "",
          onlineCount: 0,
          memberCount: 0,
          inviteUrl: `https://discord.gg/${code}`,
          error: "Invite expired or not found.",
        },
        { status: 200, headers: { "Cache-Control": "public, s-maxage=30" } }
      );
    }

    const json = (await res.json()) as {
      code?: string;
      approximate_member_count?: number;
      approximate_presence_count?: number;
      guild?: {
        id?: string;
        name?: string;
        icon?: string | null;
        banner?: string | null;
        splash?: string | null;
        description?: string | null;
      };
    };

    const guild = json.guild;
    const iconUrl =
      guild?.id && guild?.icon
        ? `https://cdn.discordapp.com/icons/${guild.id}/${guild.icon}.${guild.icon.startsWith("a_") ? "gif" : "png"}?size=128`
        : "";
    const bannerHash = guild?.banner || guild?.splash || "";
    const bannerUrl =
      guild?.id && bannerHash
        ? guild?.banner
          ? `https://cdn.discordapp.com/banners/${guild.id}/${bannerHash}.${bannerHash.startsWith("a_") ? "gif" : "png"}?size=480`
          : `https://cdn.discordapp.com/splashes/${guild.id}/${bannerHash}.png?size=480`
        : "";

    const data: DiscordInviteInfo = {
      ok: Boolean(guild?.name),
      code: json.code || code,
      name: guild?.name || "Discord Server",
      iconUrl,
      bannerUrl,
      description: guild?.description || "",
      onlineCount: Number(json.approximate_presence_count ?? 0),
      memberCount: Number(json.approximate_member_count ?? 0),
      inviteUrl: `https://discord.gg/${json.code || code}`,
    };

    if (data.ok) {
      inviteCache.set(code.toLowerCase(), { data, fetchedAt: Date.now() });
    }

    return NextResponse.json(data, {
      headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120" },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        code,
        name: "",
        iconUrl: "",
        onlineCount: 0,
        memberCount: 0,
        inviteUrl: `https://discord.gg/${code}`,
        error: "Could not reach Discord.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
