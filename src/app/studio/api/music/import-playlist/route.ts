import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getAuthenticatedOwner, verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_TRACKS = 30;

const ALLOWED_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "music.youtube.com",
  "youtu.be",
  "open.spotify.com",
  "soundcloud.com",
  "www.soundcloud.com",
  "m.soundcloud.com",
]);

interface ImportedTrack {
  id: string;
  title: string;
  artist?: string;
  coverUrl?: string;
  url: string;
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now().toString(36).slice(-4)}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
}

async function safeFetchText(targetUrl: string): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    let currentUrl = targetUrl;
    for (let hop = 0; hop < 4; hop++) {
      const parsed = new URL(currentUrl);
      if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
        return null;
      }
      const res = await fetch(parsed.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc) return null;
        currentUrl = new URL(loc, parsed).toString();
        continue;
      }
      if (!res.ok) return null;
      const text = await res.text();
      return text.slice(0, 2_000_000);
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function importYouTubePlaylist(parsed: URL): Promise<ImportedTrack[]> {
  const listId = parsed.searchParams.get("list")?.trim() || "";
  if (listId && /^[a-zA-Z0-9_-]{8,128}$/.test(listId)) {
    const html = await safeFetchText(`https://www.youtube.com/playlist?list=${encodeURIComponent(listId)}`);
    if (html) {
      const tracks: ImportedTrack[] = [];
      const seen = new Set<string>();
      // Extract playlistVideoRenderer blocks from ytInitialData
      const regex =
        /"playlistVideoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]{0,1200}?"title":\{"runs":\[\{"text":"((?:\\.|[^"\\])+)"\}/g;
      let match: RegExpExecArray | null;
      while ((match = regex.exec(html)) !== null && tracks.length < MAX_TRACKS) {
        const vid = match[1];
        if (seen.has(vid)) continue;
        seen.add(vid);
        let title = match[2];
        try {
          title = JSON.parse(`"${title}"`);
        } catch {
          // keep raw
        }
        tracks.push({
          id: makeId("yt", tracks.length),
          title: title.slice(0, 120),
          coverUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${vid}`,
        });
      }
      if (tracks.length > 0) return tracks;

      // Fallback: extract videoIds in order
      const idRegex = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
      while ((match = idRegex.exec(html)) !== null && tracks.length < MAX_TRACKS) {
        const vid = match[1];
        if (seen.has(vid)) continue;
        seen.add(vid);
        tracks.push({
          id: makeId("yt", tracks.length),
          title: `YouTube Track ${tracks.length + 1}`,
          coverUrl: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${vid}`,
        });
      }
      if (tracks.length > 0) return tracks;
    }
  }

  // Single YouTube video fallback via oEmbed
  const vid =
    parsed.hostname.includes("youtu.be")
      ? parsed.pathname.slice(1).split("/")[0]
      : parsed.searchParams.get("v") || "";
  if (vid && /^[a-zA-Z0-9_-]{11}$/.test(vid)) {
    const watchUrl = `https://www.youtube.com/watch?v=${vid}`;
    const oembedText = await safeFetchText(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`
    );
    let title = "YouTube Audio";
    let artist = "";
    let coverUrl = `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
    if (oembedText) {
      try {
        const j = JSON.parse(oembedText) as { title?: string; author_name?: string; thumbnail_url?: string };
        if (typeof j.title === "string" && j.title.trim()) title = j.title.trim().slice(0, 120);
        if (typeof j.author_name === "string" && j.author_name.trim()) artist = j.author_name.trim().slice(0, 120);
        if (typeof j.thumbnail_url === "string" && j.thumbnail_url.startsWith("https://")) coverUrl = j.thumbnail_url;
      } catch {
        // ignore
      }
    }
    return [{ id: makeId("yt", 0), title, artist: artist || undefined, coverUrl, url: watchUrl }];
  }

  return [];
}

async function importSpotifyPlaylist(parsed: URL): Promise<ImportedTrack[]> {
  const parts = parsed.pathname.split("/").filter(Boolean);
  const typeIdx = parts.findIndex((p) => p === "playlist" || p === "album" || p === "track");
  if (typeIdx === -1 || !parts[typeIdx + 1]) return [];
  const kind = parts[typeIdx];
  const spotifyId = parts[typeIdx + 1].split("?")[0];
  if (!/^[a-zA-Z0-9]{10,40}$/.test(spotifyId)) return [];

  if (kind === "track") {
    const trackUrl = `https://open.spotify.com/track/${spotifyId}`;
    const oembedText = await safeFetchText(
      `https://open.spotify.com/oembed?url=${encodeURIComponent(trackUrl)}`
    );
    let title = "Spotify Track";
    let coverUrl = "";
    if (oembedText) {
      try {
        const j = JSON.parse(oembedText) as { title?: string; thumbnail_url?: string };
        if (typeof j.title === "string" && j.title.trim()) title = j.title.trim().slice(0, 120);
        if (typeof j.thumbnail_url === "string" && j.thumbnail_url.startsWith("https://")) {
          coverUrl = j.thumbnail_url;
        }
      } catch {
        // ignore
      }
    }
    return [{ id: makeId("sp", 0), title, coverUrl: coverUrl || undefined, url: trackUrl }];
  }

  // Playlist or Album: fetch Spotify embed page and parse __NEXT_DATA__ trackList
  const html = await safeFetchText(`https://open.spotify.com/embed/${kind}/${spotifyId}`);
  if (!html) return [];

  const tracks: ImportedTrack[] = [];
  const nextDataMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (nextDataMatch?.[1]) {
    try {
      const json = JSON.parse(nextDataMatch[1]) as {
        props?: {
          pageProps?: {
            state?: {
              data?: {
                entity?: {
                  visualIdentity?: { image?: Array<{ url?: string }> };
                  coverArt?: { sources?: Array<{ url?: string }> };
                  trackList?: Array<{ uri?: string; title?: string; subtitle?: string }>;
                };
              };
            };
          };
        };
      };
      const entity = json?.props?.pageProps?.state?.data?.entity;
      const collectionCover =
        entity?.visualIdentity?.image?.[0]?.url ||
        entity?.coverArt?.sources?.[0]?.url ||
        "";
      // Albums share one cover across all tracks; playlists have distinct per-track covers.
      const albumCover =
        kind === "album" && collectionCover.startsWith("https://") ? collectionCover : undefined;
      const list = entity?.trackList ?? [];
      for (const item of list) {
        if (tracks.length >= MAX_TRACKS) break;
        const uri = typeof item.uri === "string" ? item.uri : "";
        const trackId = uri.startsWith("spotify:track:") ? uri.slice("spotify:track:".length) : "";
        if (!trackId || !/^[a-zA-Z0-9]{10,40}$/.test(trackId)) continue;
        const titlePart = typeof item.title === "string" ? item.title.trim() : "Spotify Track";
        const artistPart = typeof item.subtitle === "string" ? item.subtitle.trim() : "";
        tracks.push({
          id: makeId("sp", tracks.length),
          title: titlePart.slice(0, 120),
          artist: artistPart ? artistPart.slice(0, 120) : undefined,
          coverUrl: albumCover,
          url: `https://open.spotify.com/track/${trackId}`,
        });
      }

      // Fetch real per-track cover art via Spotify oEmbed in parallel batches for playlists
      if (kind === "playlist" && tracks.length > 0) {
        const BATCH = 6;
        for (let i = 0; i < tracks.length; i += BATCH) {
          const slice = tracks.slice(i, i + BATCH);
          await Promise.all(
            slice.map(async (tr) => {
              const oembedText = await safeFetchText(
                `https://open.spotify.com/oembed?url=${encodeURIComponent(tr.url)}`
              );
              if (!oembedText) return;
              try {
                const j = JSON.parse(oembedText) as { thumbnail_url?: string };
                if (typeof j.thumbnail_url === "string" && j.thumbnail_url.startsWith("https://")) {
                  tr.coverUrl = j.thumbnail_url;
                }
              } catch {
                // ignore
              }
            })
          );
        }
      }
    } catch {
      // fallback below
    }
  }

  if (tracks.length > 0) return tracks;

  // Fallback regex for spotify:track:<id>
  const seen = new Set<string>();
  const uriRegex = /spotify:track:([a-zA-Z0-9]{22})/g;
  let m: RegExpExecArray | null;
  while ((m = uriRegex.exec(html)) !== null && tracks.length < MAX_TRACKS) {
    if (seen.has(m[1])) continue;
    seen.add(m[1]);
    tracks.push({
      id: makeId("sp", tracks.length),
      title: `Spotify Track ${tracks.length + 1}`,
      url: `https://open.spotify.com/track/${m[1]}`,
    });
  }
  return tracks;
}

async function importSoundCloudPlaylist(parsed: URL): Promise<ImportedTrack[]> {
  const cleanUrl = `https://soundcloud.com${parsed.pathname}`;
  const html = await safeFetchText(cleanUrl);
  if (!html) return [];

  const tracks: ImportedTrack[] = [];
  const seen = new Set<string>();

  // Extract from SoundCloud hydration JSON
  const upgradeScArt = (raw?: string | null): string | undefined => {
    if (!raw || typeof raw !== "string" || !raw.startsWith("https://")) return undefined;
    return raw.replace(/-large\.(jpg|jpeg|png|webp)/i, "-t500x500.$1");
  };
  const hydrationMatch = html.match(/window\.__sc_hydration\s*=\s*(\[[\s\S]*?\]);/);
  if (hydrationMatch?.[1]) {
    try {
      const blocks = JSON.parse(hydrationMatch[1]) as Array<{
        hydratable?: string;
        data?: {
          artwork_url?: string | null;
          user?: { username?: string; avatar_url?: string | null };
          tracks?: Array<{
            permalink_url?: string;
            title?: string;
            artwork_url?: string | null;
            user?: { username?: string; avatar_url?: string | null };
          }>;
          permalink_url?: string;
          title?: string;
        };
      }>;
      for (const block of blocks) {
        if (block.hydratable === "playlist" && Array.isArray(block.data?.tracks)) {
          const playlistCover = upgradeScArt(block.data.artwork_url || block.data.user?.avatar_url);
          for (const t of block.data.tracks) {
            if (tracks.length >= MAX_TRACKS) break;
            if (typeof t.permalink_url === "string" && t.permalink_url.startsWith("https://soundcloud.com/")) {
              if (seen.has(t.permalink_url)) continue;
              seen.add(t.permalink_url);
              const coverUrl = upgradeScArt(t.artwork_url || t.user?.avatar_url) || playlistCover;
              tracks.push({
                id: makeId("sc", tracks.length),
                title: (t.title || `SoundCloud Track ${tracks.length + 1}`).slice(0, 120),
                artist: t.user?.username?.trim().slice(0, 120) || undefined,
                coverUrl,
                url: t.permalink_url,
              });
            }
          }
        } else if (block.hydratable === "sound" && block.data?.permalink_url && tracks.length === 0) {
          tracks.push({
            id: makeId("sc", 0),
            title: (block.data.title || "SoundCloud Track").slice(0, 120),
            artist: block.data.user?.username?.trim().slice(0, 120) || undefined,
            coverUrl: upgradeScArt(block.data.artwork_url || block.data.user?.avatar_url),
            url: block.data.permalink_url,
          });
        }
      }
    } catch {
      // ignore
    }
  }

  if (tracks.length > 0) return tracks;

  // Fallback: single SoundCloud URL
  return [{ id: makeId("sc", 0), title: "SoundCloud Track", url: cleanUrl }];
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }

  const owner = await getAuthenticatedOwner();
  const member = owner ? null : await getAuthenticatedMember();
  const actorId = owner ? `owner:${owner.username}` : member ? `member:${member.id}` : null;
  if (!actorId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  if (!checkRateLimit(`playlist-import:${actorId}`, 15, 60_000)) {
    return NextResponse.json(
      { error: "Too many playlist imports. Please wait a minute." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = (await req.json().catch(() => null)) as { url?: unknown } | null;
  const rawUrl = typeof body?.url === "string" ? body.url.trim() : "";
  if (!rawUrl || rawUrl.length > 500) {
    return NextResponse.json({ error: "Paste a valid playlist URL." }, { status: 400, headers: NO_STORE });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.startsWith("http") ? rawUrl : `https://${rawUrl}`);
  } catch {
    return NextResponse.json({ error: "Invalid URL format." }, { status: 400, headers: NO_STORE });
  }

  const host = parsed.hostname.toLowerCase();
  if (parsed.protocol !== "https:" || !ALLOWED_HOSTS.has(host)) {
    return NextResponse.json(
      { error: "Only YouTube, Spotify, and SoundCloud URLs are supported." },
      { status: 400, headers: NO_STORE }
    );
  }

  let tracks: ImportedTrack[] = [];
  if (host.includes("youtube.com") || host === "youtu.be") {
    tracks = await importYouTubePlaylist(parsed);
  } else if (host === "open.spotify.com") {
    tracks = await importSpotifyPlaylist(parsed);
  } else if (host.includes("soundcloud.com")) {
    tracks = await importSoundCloudPlaylist(parsed);
  }

  if (tracks.length === 0) {
    return NextResponse.json(
      { error: "Could not extract tracks from that playlist. Make sure it is public." },
      { status: 422, headers: NO_STORE }
    );
  }

  return NextResponse.json(
    { ok: true, count: tracks.length, tracks },
    { headers: NO_STORE }
  );
}
