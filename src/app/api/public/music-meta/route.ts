import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface MusicMetaResult {
  ok: boolean;
  title?: string;
  artist?: string;
  coverUrl?: string;
}

const metaCache = new Map<string, { data: MusicMetaResult; expiresAt: number }>();

function extractYouTubeId(parsed: URL): string {
  const host = parsed.hostname.toLowerCase();
  if (host === "youtu.be") {
    return parsed.pathname.split("/").filter(Boolean)[0] ?? "";
  }
  const v = parsed.searchParams.get("v");
  if (v) return v;
  const parts = parsed.pathname.split("/").filter(Boolean);
  if ((parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") && parts[1]) {
    return parts[1];
  }
  return "";
}

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`music-meta:${ip}`, 60, 60_000)) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  const rawUrl = (req.nextUrl.searchParams.get("url") || "").trim();
  if (!rawUrl || rawUrl.length > 400) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const host = parsed.hostname.toLowerCase();
  const isYouTube =
    host === "youtube.com" ||
    host === "www.youtube.com" ||
    host === "m.youtube.com" ||
    host === "music.youtube.com" ||
    host === "youtu.be";
  const isSpotify = host === "open.spotify.com";
  const isSoundCloud = host === "soundcloud.com" || host === "www.soundcloud.com" || host === "m.soundcloud.com";

  if (!isYouTube && !isSpotify && !isSoundCloud) {
    return NextResponse.json({ ok: false });
  }

  const cacheKey = rawUrl.toLowerCase();
  const cached = metaCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return NextResponse.json(cached.data, {
      headers: { "Cache-Control": "public, max-age=600" },
    });
  }

  try {
    let oembedEndpoint = "";
    if (isYouTube) {
      oembedEndpoint = `https://www.youtube.com/oembed?url=${encodeURIComponent(rawUrl)}&format=json`;
    } else if (isSpotify) {
      oembedEndpoint = `https://open.spotify.com/oembed?url=${encodeURIComponent(rawUrl)}`;
    } else if (isSoundCloud) {
      oembedEndpoint = `https://soundcloud.com/oembed?url=${encodeURIComponent(rawUrl)}&format=json`;
    }

    let title = "";
    let artist = "";
    let coverUrl = "";

    const res = await fetch(oembedEndpoint, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(5000),
    });

    if (res.ok) {
      const json = (await res.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      title = (json.title || "").trim();
      artist = (json.author_name || "").trim();
      coverUrl = (json.thumbnail_url || "").trim();
      // SoundCloud oEmbed formats title as "Track Name by Artist Name"
      if (isSoundCloud && title && artist) {
        const suffix = ` by ${artist}`;
        if (title.toLowerCase().endsWith(suffix.toLowerCase()) && title.length > suffix.length) {
          title = title.slice(0, title.length - suffix.length).trim();
        }
      }
    }

    // For Spotify, if oEmbed didn't return author_name, grab artist from embed __NEXT_DATA__
    if (isSpotify && !artist) {
      try {
        const cleanPath = parsed.pathname.replace(/^\/intl-[a-z]{2}(?:-[a-z]{2})?\//i, "/");
        const m = cleanPath.match(/^\/(?:embed\/)?(track|episode|album|playlist)\/([a-zA-Z0-9]{10,40})/);
        if (m) {
          const spRes = await fetch(`https://open.spotify.com/embed/${m[1]}/${m[2]}`, {
            headers: {
              "User-Agent":
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
            },
            signal: AbortSignal.timeout(5000),
          });
          if (spRes.ok) {
            const html = await spRes.text();
            const nd = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
            if (nd?.[1]) {
              const data = JSON.parse(nd[1]) as {
                props?: {
                  pageProps?: {
                    state?: {
                      data?: {
                        entity?: {
                          name?: string;
                          title?: string;
                          subtitle?: string;
                          artists?: Array<{ name?: string }>;
                          visualIdentity?: { image?: Array<{ url?: string }> };
                        };
                      };
                    };
                  };
                };
              };
              const entity = data?.props?.pageProps?.state?.data?.entity;
              if (entity) {
                if (!title) title = (entity.title || entity.name || "").trim();
                artist = (
                  entity.subtitle ||
                  (Array.isArray(entity.artists)
                    ? entity.artists.map((a) => a.name).filter(Boolean).join(", ")
                    : "")
                ).trim();
                if (!coverUrl) coverUrl = entity.visualIdentity?.image?.[0]?.url || "";
              }
            }
          }
        }
      } catch {
        // ignore fallback errors
      }
    }

    if (isYouTube && !coverUrl) {
      const vid = extractYouTubeId(parsed);
      if (vid) coverUrl = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
    }

    const result: MusicMetaResult = {
      ok: Boolean(title || artist || coverUrl),
      title: title || undefined,
      artist: artist || undefined,
      coverUrl: coverUrl.startsWith("https://") ? coverUrl : undefined,
    };

    metaCache.set(cacheKey, { data: result, expiresAt: Date.now() + 10 * 60_000 });
    return NextResponse.json(result, {
      headers: { "Cache-Control": "public, max-age=600" },
    });
  } catch {
    return NextResponse.json({ ok: false });
  }
}
