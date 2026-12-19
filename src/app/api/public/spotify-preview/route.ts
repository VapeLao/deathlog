import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface SpotifyPreviewResult {
  ok: boolean;
  previewUrl: string | null;
  title?: string;
  artist?: string;
  coverUrl?: string;
}

const previewCache = new Map<string, { data: SpotifyPreviewResult; expiresAt: number }>();

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`spotify-preview:${ip}`, 60, 60_000)) {
    return NextResponse.json({ ok: false, previewUrl: null }, { status: 429 });
  }

  const rawUrl = (req.nextUrl.searchParams.get("url") || "").trim();
  if (!rawUrl || rawUrl.length > 350) {
    return NextResponse.json({ ok: false, previewUrl: null }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ ok: false, previewUrl: null }, { status: 400 });
  }

  if (parsed.protocol !== "https:" || parsed.hostname.toLowerCase() !== "open.spotify.com") {
    return NextResponse.json({ ok: false, previewUrl: null }, { status: 400 });
  }

  const cleanPath = parsed.pathname.replace(/^\/intl-[a-z]{2}(?:-[a-z]{2})?\//i, "/");
  const match = cleanPath.match(/^\/(?:embed\/)?(track|episode)\/([a-zA-Z0-9]{10,40})/);
  if (!match) {
    return NextResponse.json({ ok: false, previewUrl: null });
  }

  const kind = match[1];
  const id = match[2];
  const cacheKey = `${kind}:${id}`;
  const cached = previewCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data, {
      headers: { "Cache-Control": "public, max-age=600" },
    });
  }

  try {
    const res = await fetch(`https://open.spotify.com/embed/${kind}/${id}`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return NextResponse.json({ ok: false, previewUrl: null });
    }
    const html = await res.text();
    let previewUrl: string | null = null;
    let title: string | undefined;
    let artist: string | undefined;
    let coverUrl: string | undefined;

    const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (nextDataMatch?.[1]) {
      try {
        const json = JSON.parse(nextDataMatch[1]) as {
          props?: {
            pageProps?: {
              state?: {
                data?: {
                  entity?: {
                    name?: string;
                    title?: string;
                    subtitle?: string;
                    artists?: Array<{ name?: string }>;
                    audioPreview?: { url?: string };
                    visualIdentity?: { image?: Array<{ url?: string }> };
                  };
                };
              };
            };
          };
        };
        const entity = json?.props?.pageProps?.state?.data?.entity;
        if (entity) {
          previewUrl = typeof entity.audioPreview?.url === "string" ? entity.audioPreview.url : null;
          title = entity.title || entity.name;
          artist =
            entity.subtitle ||
            (Array.isArray(entity.artists)
              ? entity.artists.map((a) => a.name).filter(Boolean).join(", ")
              : undefined);
          coverUrl = entity.visualIdentity?.image?.[0]?.url;
        }
      } catch {
        // regex fallback below
      }
    }

    if (!previewUrl) {
      const m = html.match(/"audioPreview":\{"url":"(https:\/\/p\.scdn\.co\/mp3-preview\/[^"]+)"/);
      if (m?.[1]) previewUrl = m[1];
    }

    const isSpotifyCdn = (u?: string | null): boolean => {
      if (!u) return false;
      try {
        const parsed = new URL(u);
        return (
          parsed.protocol === "https:" &&
          (parsed.hostname === "p.scdn.co" ||
            parsed.hostname === "i.scdn.co" ||
            parsed.hostname.endsWith(".scdn.co"))
        );
      } catch {
        return false;
      }
    };
    if (!isSpotifyCdn(previewUrl)) previewUrl = null;
    if (!isSpotifyCdn(coverUrl)) coverUrl = undefined;

    const result: SpotifyPreviewResult = {
      ok: Boolean(previewUrl),
      previewUrl,
      title,
      artist,
      coverUrl,
    };

    previewCache.set(cacheKey, { data: result, expiresAt: Date.now() + 15 * 60_000 });
    if (previewCache.size > 500) {
      const first = previewCache.keys().next().value;
      if (first) previewCache.delete(first);
    }

    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=600" },
    });
  } catch {
    return NextResponse.json({ ok: false, previewUrl: null });
  }
}
