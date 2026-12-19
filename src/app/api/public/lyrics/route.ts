import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";
import { cleanTrackQuery } from "@/lib/lyrics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface LrclibTrack {
  id?: number;
  trackName?: string;
  artistName?: string;
  albumName?: string;
  duration?: number;
  instrumental?: boolean;
  plainLyrics?: string | null;
  syncedLyrics?: string | null;
}

interface LyricsResponse {
  ok: boolean;
  found: boolean;
  syncedLyrics: string | null;
  plainLyrics: string | null;
  instrumental: boolean;
  trackDuration?: number | null;
  source: "lrclib" | "none";
  error?: string;
}

const CACHE_TTL_MS = 60 * 60 * 1000;
const CACHE_LIMIT = 200;
const FETCH_TIMEOUT_MS = 8000;
const LRCLIB_USER_AGENT = "deathlog.lol/1.0 (https://deathlog.lol)";

const lyricsCache = new Map<string, { data: LyricsResponse; expiresAt: number }>();

function emptyResponse(ok: boolean): LyricsResponse {
  return {
    ok,
    found: false,
    syncedLyrics: null,
    plainLyrics: null,
    instrumental: false,
    source: "none",
  };
}

function readCache(key: string): LyricsResponse | null {
  const entry = lyricsCache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    lyricsCache.delete(key);
    return null;
  }
  return entry.data;
}

function writeCache(key: string, data: LyricsResponse): void {
  if (lyricsCache.size >= CACHE_LIMIT && !lyricsCache.has(key)) {
    const oldest = lyricsCache.keys().next().value;
    if (oldest !== undefined) lyricsCache.delete(oldest);
  }
  lyricsCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function isLrclibTrack(value: unknown): value is LrclibTrack {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function fetchJson(url: string): Promise<unknown | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": LRCLIB_USER_AGENT,
        Accept: "application/json",
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return (await res.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function hasSynced(track: LrclibTrack): boolean {
  return typeof track.syncedLyrics === "string" && track.syncedLyrics.trim().length > 0;
}

function hasPlain(track: LrclibTrack): boolean {
  return typeof track.plainLyrics === "string" && track.plainLyrics.trim().length > 0;
}

function normalizeForCompare(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const VARIANT_KEYWORDS = [
  "live",
  "remix",
  "sped up",
  "slowed",
  "reverb",
  "nightcore",
  "acoustic",
  "karaoke",
  "instrumental",
  "cover",
  "demo",
  "8d",
];

function scoreCandidate(
  track: LrclibTrack,
  targetTitle: string,
  targetArtist: string,
  rawTitleLower: string,
  durationSec: number | null,
): number {
  let score = 0;

  // Prefer synced lyrics strongly, but still allow title/artist/duration to decide among synced matches
  if (hasSynced(track)) score += 100;
  else if (hasPlain(track)) score += 20;
  else return -10000;

  const candTitle = normalizeForCompare(track.trackName || "");
  const candArtist = normalizeForCompare(track.artistName || "");
  const normTitle = normalizeForCompare(targetTitle);
  const normArtist = normalizeForCompare(targetArtist);

  if (normTitle && candTitle) {
    if (candTitle === normTitle) score += 60;
    else if (candTitle.includes(normTitle) || normTitle.includes(candTitle)) score += 30;
    else {
      const targetWords = normTitle.split(" ").filter(Boolean);
      const matched = targetWords.filter((w) => candTitle.includes(w)).length;
      score += targetWords.length > 0 ? Math.round((matched / targetWords.length) * 25) : 0;
    }
  }

  if (normArtist && candArtist) {
    if (candArtist === normArtist) score += 50;
    else if (candArtist.includes(normArtist) || normArtist.includes(candArtist)) score += 30;
    else {
      const artistWords = normArtist.split(" ").filter(Boolean);
      const matched = artistWords.filter((w) => candArtist.includes(w)).length;
      score += artistWords.length > 0 ? Math.round((matched / artistWords.length) * 20) : 0;
    }
  }

  // Penalize alternate versions (live, remix, sped up, slowed, etc.) unless requested
  const candTitleLower = (track.trackName || "").toLowerCase();
  const candAlbumLower = (track.albumName || "").toLowerCase();
  for (const kw of VARIANT_KEYWORDS) {
    if ((candTitleLower.includes(kw) || candAlbumLower.includes(kw)) && !rawTitleLower.includes(kw)) {
      score -= 35;
    }
  }

  // Duration matching: critical for accurate LRC timestamp sync
  if (
    durationSec !== null &&
    durationSec > 0 &&
    typeof track.duration === "number" &&
    Number.isFinite(track.duration) &&
    track.duration > 0
  ) {
    const diff = Math.abs(track.duration - durationSec);
    if (diff <= 1.5) score += 80;
    else if (diff <= 3) score += 65;
    else if (diff <= 6) score += 45;
    else if (diff <= 12) score += 20;
    else if (diff <= 25) score -= 10;
    else score -= Math.min(80, Math.round(diff));
  }

  return score;
}

function pickBestTrack(
  results: LrclibTrack[],
  targetTitle: string,
  targetArtist: string,
  rawTitle: string,
  durationSec: number | null,
): LrclibTrack | null {
  const pool = results.filter((t) => hasSynced(t) || hasPlain(t));
  if (pool.length === 0) return null;

  const rawTitleLower = rawTitle.toLowerCase();
  let best: LrclibTrack = pool[0];
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const track of pool) {
    const s = scoreCandidate(track, targetTitle, targetArtist, rawTitleLower, durationSec);
    if (s > bestScore) {
      best = track;
      bestScore = s;
    }
  }

  return best;
}

function toResponse(track: LrclibTrack): LyricsResponse {
  const syncedLyrics = hasSynced(track) && track.syncedLyrics ? track.syncedLyrics : null;
  const plainLyrics = hasPlain(track) && track.plainLyrics ? track.plainLyrics : null;
  const found = syncedLyrics !== null || plainLyrics !== null;
  const trackDuration =
    typeof track.duration === "number" && Number.isFinite(track.duration) && track.duration > 0
      ? track.duration
      : null;
  return {
    ok: true,
    found,
    syncedLyrics,
    plainLyrics,
    instrumental: track.instrumental === true,
    trackDuration,
    source: found ? "lrclib" : "none",
  };
}

export async function GET(req: NextRequest) {
  const params = req.nextUrl.searchParams;
  const rawTitle = (params.get("title") || "").trim().slice(0, 200);
  const rawArtist = (params.get("artist") || "").trim().slice(0, 200);
  const album = (params.get("album") || "").trim().slice(0, 200);

  if (!rawTitle) {
    return NextResponse.json(
      { ...emptyResponse(false), error: "missing title" },
      { status: 400 },
    );
  }

  const cleaned = cleanTrackQuery(rawTitle, rawArtist);
  const title = cleaned.title;
  const artist = cleaned.artist;
  const primaryArtist = artist.split(/\s*(?:,|&|\/|\bfeat\.?\b|\bft\.?\b|\bx\b)\s*/i)[0]?.trim() || artist;

  const durationRaw = params.get("duration");
  const parsedDuration = durationRaw ? Number.parseFloat(durationRaw) : Number.NaN;
  const durationSec =
    Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : null;

  const cacheKey = `v6|${title.toLowerCase()}|${artist.toLowerCase()}|${durationSec ? Math.round(durationSec) : ""}`;
  const cached = readCache(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "Cache-Control": "public, max-age=3600" },
    });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`lyrics:${ip}`, 120, 60_000)) {
    return NextResponse.json(emptyResponse(false), { status: 429 });
  }

  let apiReachable = false;
  let track: LrclibTrack | null = null;

  // 1. When artist + plausible full-track duration are known, /api/get returns the exact
  //    duration-matched recording from LRCLIB (best sync accuracy).
  if (artist && durationSec !== null && durationSec > 35) {
    const getParams = new URLSearchParams({
      track_name: title,
      artist_name: artist,
      duration: String(Math.round(durationSec)),
    });
    if (album) getParams.set("album_name", album);

    const getData = await fetchJson(`https://lrclib.net/api/get?${getParams.toString()}`);
    if (getData !== null) {
      apiReachable = true;
      if (isLrclibTrack(getData) && hasSynced(getData)) {
        track = getData;
      }
    }
  }

  // 2. Search LRCLIB with cleaned title + artist and pick the best-scoring candidate
  if (!track) {
    const searchParams = new URLSearchParams({ track_name: title });
    if (artist) searchParams.set("artist_name", artist);

    const searchData = await fetchJson(`https://lrclib.net/api/search?${searchParams.toString()}`);
    if (searchData !== null) {
      apiReachable = true;
      if (Array.isArray(searchData)) {
        track = pickBestTrack(
          searchData.filter(isLrclibTrack),
          title,
          artist,
          rawTitle,
          durationSec,
        );
      }
    }
  }

  // 2b. If multi-artist credit ("Artist A, Artist B") missed, retry with primary artist only
  if (!track && primaryArtist && primaryArtist.toLowerCase() !== artist.toLowerCase()) {
    const primaryParams = new URLSearchParams({
      track_name: title,
      artist_name: primaryArtist,
    });
    const primaryData = await fetchJson(`https://lrclib.net/api/search?${primaryParams.toString()}`);
    if (primaryData !== null) {
      apiReachable = true;
      if (Array.isArray(primaryData)) {
        track = pickBestTrack(
          primaryData.filter(isLrclibTrack),
          title,
          primaryArtist,
          rawTitle,
          durationSec,
        );
      }
    }
  }

  // 3. Fallback: free-text query `q` if structured search missed (e.g. non-standard artist credit)
  if (!track) {
    const qText = artist ? `${artist} ${title}` : title;
    const qParams = new URLSearchParams({ q: qText });
    const qData = await fetchJson(`https://lrclib.net/api/search?${qParams.toString()}`);
    if (qData !== null) {
      apiReachable = true;
      if (Array.isArray(qData)) {
        track = pickBestTrack(
          qData.filter(isLrclibTrack),
          title,
          artist,
          rawTitle,
          durationSec,
        );
      }
    }
  }

  // 3b. Fallback: title-only search when uploader/channel artist doesn't match LRCLIB artist
  if (!track && artist) {
    const titleOnlyParams = new URLSearchParams({ track_name: title });
    const titleOnlyData = await fetchJson(`https://lrclib.net/api/search?${titleOnlyParams.toString()}`);
    if (titleOnlyData !== null) {
      apiReachable = true;
      if (Array.isArray(titleOnlyData)) {
        const normTarget = normalizeForCompare(title);
        const matching = titleOnlyData.filter(isLrclibTrack).filter((cand) => {
          const ct = normalizeForCompare(cand.trackName || "");
          return Boolean(ct && normTarget && (ct === normTarget || ct.includes(normTarget) || normTarget.includes(ct)));
        });
        track = pickBestTrack(matching, title, artist, rawTitle, durationSec);
      }
    }
  }

  // 3c. Fallback: if rawArtist was empty and rawTitle was split on a dash ("Title — Artist" vs "Artist - Title"),
  // try swapped (artist as track_name, title as artist_name).
  if (!track && !rawArtist && artist && title) {
    const swappedParams = new URLSearchParams({ track_name: artist, artist_name: title });
    const swappedData = await fetchJson(`https://lrclib.net/api/search?${swappedParams.toString()}`);
    if (swappedData !== null) {
      apiReachable = true;
      if (Array.isArray(swappedData)) {
        track = pickBestTrack(
          swappedData.filter(isLrclibTrack),
          artist,
          title,
          rawTitle,
          durationSec,
        );
      }
    }
  }

  // 4. Final fallback: /api/get without duration when artist is present
  if (!track && artist) {
    const getParams = new URLSearchParams({ track_name: title, artist_name: artist });
    if (durationSec !== null) getParams.set("duration", String(Math.round(durationSec)));
    if (album) getParams.set("album_name", album);

    const getData = await fetchJson(`https://lrclib.net/api/get?${getParams.toString()}`);
    if (getData !== null) {
      apiReachable = true;
      if (isLrclibTrack(getData) && (hasSynced(getData) || hasPlain(getData))) {
        track = getData;
      }
    }
  }

  const data = track
    ? toResponse(track)
    : apiReachable
      ? emptyResponse(true)
      : emptyResponse(false);

  if (apiReachable) writeCache(cacheKey, data);

  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
