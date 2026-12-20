import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";
import { cleanTrackQuery, extractDashPair, parseLrc, splitCamelCase } from "@/lib/lyrics";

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

function compactCompare(s: string): string {
  return normalizeForCompare(s).replace(/\s+/g, "");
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
  "clean",
  "radio edit",
  "edited",
];

function computeTitleScore(candTitleRaw: string, targetTitleRaw: string): number {
  const candTitle = normalizeForCompare(candTitleRaw);
  const normTitle = normalizeForCompare(targetTitleRaw);
  if (!normTitle || !candTitle) return 0;
  if (candTitle === normTitle) return 70;
  const compactCand = candTitle.replace(/\s+/g, "");
  const compactNorm = normTitle.replace(/\s+/g, "");
  if (compactCand === compactNorm) return 65;
  if (candTitle.includes(normTitle) || normTitle.includes(candTitle)) return 36;
  const targetWords = normTitle.split(" ").filter(Boolean);
  const candWords = new Set(candTitle.split(" ").filter(Boolean));
  const matched = targetWords.filter((w) => candWords.has(w) || candTitle.includes(w)).length;
  return targetWords.length > 0 ? Math.round((matched / targetWords.length) * 28) : 0;
}

function computeArtistScore(candArtistRaw: string, targetArtistRaw: string): number {
  const candArtist = normalizeForCompare(candArtistRaw);
  const normArtist = normalizeForCompare(targetArtistRaw);
  if (!normArtist || !candArtist) return 0;
  if (candArtist === normArtist) return 55;
  const compactCand = candArtist.replace(/\s+/g, "");
  const compactNorm = normArtist.replace(/\s+/g, "");
  if (compactCand === compactNorm) return 55;
  if (
    candArtist.includes(normArtist) ||
    normArtist.includes(candArtist) ||
    (compactNorm.length >= 3 && (compactCand.includes(compactNorm) || compactNorm.includes(compactCand)))
  ) {
    return 35;
  }
  const artistWords = normArtist.split(" ").filter(Boolean);
  const matched = artistWords.filter((w) => candArtist.includes(w)).length;
  return artistWords.length > 0 ? Math.round((matched / artistWords.length) * 20) : 0;
}

/**
 * Evaluates whether a synced LRC entry has a healthy timeline (good line count,
 * starts/ends plausibly within track duration, and isn't a censored clean edit).
 */
function scoreLrcQuality(track: LrclibTrack, rawTitleLower: string): number {
  if (!hasSynced(track) || !track.syncedLyrics) return 0;
  const lines = parseLrc(track.syncedLyrics);
  if (lines.length === 0) return -120;

  let q = 0;
  const dur =
    typeof track.duration === "number" && Number.isFinite(track.duration) && track.duration > 0
      ? track.duration
      : 0;

  // Too few timed lines for a full track is usually broken/stubbed
  if (lines.length < 4) q -= 65;
  else if (lines.length < 8 && dur > 60) q -= 25;
  else q += Math.min(14, Math.floor(lines.length / 6));

  const firstTime = lines[0].time;
  const lastTime = lines[lines.length - 1].time;

  if (dur > 0) {
    // Timestamps running far past the end of the track indicate mismatched LRC
    if (lastTime > dur + 12) q -= 60;
    else if (lastTime > dur + 5) q -= 20;

    // Lyrics starting nearly halfway into the song usually indicates a broken offset
    if (dur >= 60 && firstTime > dur * 0.42) q -= 50;
    else if (dur >= 90 && firstTime > 16 && firstTime / dur > 0.08 && lines.length > 20) {
      // Mild penalty for late-shifted duplicates (e.g. an entry starting at 19.7s when canonical starts at 1.3s)
      q -= 12;
    }
  }

  // Deprioritize censored clean/radio edits (multiple " - " redactions) unless user asked for clean
  if (!rawTitleLower.includes("clean") && !rawTitleLower.includes("radio")) {
    const redactedCount = (track.syncedLyrics.match(/(?:\s-\s|^- | -$|—)/gm) || []).length;
    if (redactedCount >= 3) q -= 28;
  }

  return q;
}

function scoreCandidate(
  track: LrclibTrack,
  targetTitle: string,
  targetArtist: string,
  rawTitleLower: string,
  durationSec: number | null,
  durationClusterCount: number,
): number {
  let score = 0;

  // Strongly prefer real timestamped LRC over plain lyrics
  if (hasSynced(track)) score += 130;
  else if (hasPlain(track)) score += 15;
  else return -10000;

  const titleScore = computeTitleScore(track.trackName || "", targetTitle);
  const artistScore = computeArtistScore(track.artistName || "", targetArtist);
  score += titleScore + artistScore;

  // Penalize alternate versions (live, remix, sped up, slowed, clean, etc.) unless requested
  const candTitleLower = (track.trackName || "").toLowerCase();
  const candAlbumLower = (track.albumName || "").toLowerCase();
  for (const kw of VARIANT_KEYWORDS) {
    if ((candTitleLower.includes(kw) || candAlbumLower.includes(kw)) && !rawTitleLower.includes(kw)) {
      score -= 35;
    }
  }

  // LRC timeline sanity & quality
  score += scoreLrcQuality(track, rawTitleLower);

  // Duration matching: critical for accurate LRC timestamp sync with actual audio
  if (
    durationSec !== null &&
    durationSec > 0 &&
    typeof track.duration === "number" &&
    Number.isFinite(track.duration) &&
    track.duration > 0
  ) {
    const diff = Math.abs(track.duration - durationSec);
    if (diff <= 1.5) score += 110;
    else if (diff <= 3) score += 90;
    else if (diff <= 6) score += 65;
    else if (diff <= 12) score += 25;
    else if (diff <= 20) score -= 18;
    else score -= Math.min(130, Math.round(diff * 1.6));
  } else if (durationClusterCount > 1 && hasSynced(track)) {
    // When audio duration isn't known yet, prefer the canonical duration cluster
    // (e.g. 246s album version with 10 submissions over a 206s radio edit with 1 submission).
    score += Math.min(45, (durationClusterCount - 1) * 9);
  }

  return score;
}

function pickBestTrack(
  results: LrclibTrack[],
  targetTitle: string,
  targetArtist: string,
  rawTitle: string,
  durationSec: number | null,
  requireStrongMatch = false,
): LrclibTrack | null {
  const pool = results.filter((t) => hasSynced(t) || hasPlain(t));
  if (pool.length === 0) return null;

  const rawTitleLower = rawTitle.toLowerCase();

  // Pre-compute duration cluster sizes among synced candidates with matching titles
  const syncedWithDur = pool.filter(
    (t) =>
      hasSynced(t) &&
      typeof t.duration === "number" &&
      Number.isFinite(t.duration) &&
      t.duration > 0 &&
      computeTitleScore(t.trackName || "", targetTitle) >= 36,
  );

  let best: LrclibTrack | null = null;
  let bestScore = Number.NEGATIVE_INFINITY;

  for (const track of pool) {
    const titleScore = computeTitleScore(track.trackName || "", targetTitle);
    const artistScore = computeArtistScore(track.artistName || "", targetArtist);

    // Never accept a track whose title doesn't meaningfully match
    if (titleScore < 20) continue;
    if (requireStrongMatch) {
      const hasDurationHit =
        durationSec !== null &&
        durationSec > 0 &&
        typeof track.duration === "number" &&
        Math.abs(track.duration - durationSec) <= 6;
      if (artistScore < 20 && !(titleScore >= 65 && (hasDurationHit || durationSec === null))) {
        continue;
      }
    }

    let clusterCount = 1;
    if (
      hasSynced(track) &&
      typeof track.duration === "number" &&
      Number.isFinite(track.duration) &&
      track.duration > 0
    ) {
      const d = track.duration;
      clusterCount = syncedWithDur.filter(
        (other) => typeof other.duration === "number" && Math.abs(other.duration - d) <= 3,
      ).length;
    }

    const s = scoreCandidate(track, targetTitle, targetArtist, rawTitleLower, durationSec, clusterCount);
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

function addCandidates(pool: Map<string, LrclibTrack>, items: LrclibTrack[]): void {
  for (const item of items) {
    if (!hasSynced(item) && !hasPlain(item)) continue;
    const key =
      typeof item.id === "number"
        ? `id:${item.id}`
        : `${normalizeForCompare(item.trackName || "")}|${normalizeForCompare(item.artistName || "")}|${Math.round(item.duration || 0)}|${hasSynced(item) ? "s" : "p"}`;
    if (!pool.has(key)) pool.set(key, item);
  }
}

function buildArtistVariants(artist: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (val: string) => {
    const t = val.trim();
    if (!t) return;
    const key = t.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(t);
    }
  };
  const spaced = splitCamelCase(artist);
  // Prefer spaced form first ("Chief Keef" before "ChiefKeef") so LRCLIB matches directly
  if (spaced && spaced.toLowerCase() !== artist.toLowerCase()) push(spaced);
  push(artist);
  const primary = artist.split(/\s*(?:,|&|\/|\bfeat\.?\b|\bft\.?\b|\bx\b)\s*/i)[0]?.trim() || "";
  if (primary) {
    const spacedPrimary = splitCamelCase(primary);
    if (spacedPrimary) push(spacedPrimary);
    push(primary);
  }
  return out;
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
  const artistVariants = buildArtistVariants(artist);
  const bestArtistForScoring = artistVariants[0] || artist;

  const durationRaw = params.get("duration");
  const parsedDuration = durationRaw ? Number.parseFloat(durationRaw) : Number.NaN;
  const durationSec =
    Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : null;

  const cacheKey = `v7|${title.toLowerCase()}|${artist.toLowerCase()}|${durationSec ? Math.round(durationSec) : ""}`;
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
  const pool = new Map<string, LrclibTrack>();

  const hasExactSyncedDurationHit = () => {
    for (const cand of pool.values()) {
      if (!hasSynced(cand)) continue;
      if (computeTitleScore(cand.trackName || "", title) < 36) continue;
      if (bestArtistForScoring && computeArtistScore(cand.artistName || "", bestArtistForScoring) < 20) continue;
      if (
        durationSec === null ||
        (typeof cand.duration === "number" && Math.abs(cand.duration - durationSec) <= 3)
      ) {
        return true;
      }
    }
    return false;
  };

  // 1 & 2. Run exact /api/get (when duration > 15s) and /api/search in parallel using the best artist variant
  const primarySearchArtist = artistVariants[0] || "";
  const parallelRequests: Promise<void>[] = [];

  if (primarySearchArtist && durationSec !== null && durationSec > 15) {
    const getParams = new URLSearchParams({
      track_name: title,
      artist_name: primarySearchArtist,
      duration: String(Math.round(durationSec)),
    });
    if (album) getParams.set("album_name", album);
    parallelRequests.push(
      fetchJson(`https://lrclib.net/api/get?${getParams.toString()}`).then((getData) => {
        if (getData !== null) {
          apiReachable = true;
          if (isLrclibTrack(getData)) addCandidates(pool, [getData]);
        }
      }),
    );
  }

  {
    const searchParams = new URLSearchParams({ track_name: title });
    if (primarySearchArtist) searchParams.set("artist_name", primarySearchArtist);
    parallelRequests.push(
      fetchJson(`https://lrclib.net/api/search?${searchParams.toString()}`).then((searchData) => {
        if (searchData !== null) {
          apiReachable = true;
          if (Array.isArray(searchData)) addCandidates(pool, searchData.filter(isLrclibTrack));
        }
      }),
    );
  }

  await Promise.all(parallelRequests);

  // 2b. If no strong synced match yet, try remaining artist variants (e.g. original spaceless or primary artist)
  if (!hasExactSyncedDurationHit() && artistVariants.length > 1) {
    for (const variant of artistVariants.slice(1, 3)) {
      const varParams = new URLSearchParams({
        track_name: title,
        artist_name: variant,
      });
      const varData = await fetchJson(`https://lrclib.net/api/search?${varParams.toString()}`);
      if (varData !== null) {
        apiReachable = true;
        if (Array.isArray(varData)) addCandidates(pool, varData.filter(isLrclibTrack));
      }
      if (hasExactSyncedDurationHit()) break;
    }
  }

  // 3. Fallback: free-text query `q` if structured search didn't yield a strong synced match
  if (!hasExactSyncedDurationHit()) {
    const qText = primarySearchArtist ? `${primarySearchArtist} ${title}` : title;
    const qParams = new URLSearchParams({ q: qText });
    const qData = await fetchJson(`https://lrclib.net/api/search?${qParams.toString()}`);
    if (qData !== null) {
      apiReachable = true;
      if (Array.isArray(qData)) addCandidates(pool, qData.filter(isLrclibTrack));
    }
  }

  // 3b. Fallback: if rawTitle contains "Artist - Title" (common on SoundCloud reuploads where rawArtist is the channel name),
  // try searching with the parsed artist & title pair directly!
  let effectiveTitle = title;
  let effectiveArtist = bestArtistForScoring;
  if (!hasExactSyncedDurationHit()) {
    const dashPair = extractDashPair(rawTitle);
    if (dashPair) {
      const dashQueries: Array<{ t: string; a: string }> = [
        { t: dashPair.right, a: splitCamelCase(dashPair.left) || dashPair.left },
        { t: dashPair.left, a: splitCamelCase(dashPair.right) || dashPair.right },
      ];
      for (const dq of dashQueries) {
        const dp = new URLSearchParams({ track_name: dq.t, artist_name: dq.a });
        const dData = await fetchJson(`https://lrclib.net/api/search?${dp.toString()}`);
        if (dData !== null) {
          apiReachable = true;
          if (Array.isArray(dData)) {
            const valid = dData.filter(isLrclibTrack).filter((c) => hasSynced(c) || hasPlain(c));
            if (valid.length > 0) {
              const pickedDash = pickBestTrack(valid, dq.t, dq.a, rawTitle, durationSec, true);
              if (pickedDash && hasSynced(pickedDash)) {
                addCandidates(pool, valid);
                effectiveTitle = dq.t;
                effectiveArtist = dq.a;
                break;
              }
            }
          }
        }
      }
    }
  }

  // 3c. Fallback: title-only search when uploader/channel artist doesn't match LRCLIB artist
  // (e.g. SoundCloud fan channel or reupload handle). Uses strict matching to avoid unrelated songs.
  let usedTitleOnlyFallback = false;
  if (!hasExactSyncedDurationHit() && artist) {
    const titleOnlyParams = new URLSearchParams({ track_name: title });
    const titleOnlyData = await fetchJson(`https://lrclib.net/api/search?${titleOnlyParams.toString()}`);
    if (titleOnlyData !== null) {
      apiReachable = true;
      if (Array.isArray(titleOnlyData)) {
        const normTarget = normalizeForCompare(title);
        const compactTarget = compactCompare(title);
        const matching = titleOnlyData.filter(isLrclibTrack).filter((cand) => {
          const ct = normalizeForCompare(cand.trackName || "");
          const cc = ct.replace(/\s+/g, "");
          return Boolean(
            ct &&
              normTarget &&
              (ct === normTarget ||
                cc === compactTarget ||
                ct.includes(normTarget) ||
                normTarget.includes(ct)),
          );
        });
        if (matching.length > 0) {
          addCandidates(pool, matching);
          usedTitleOnlyFallback = true;
        }
      }
    }
  }

  // 4. Final fallback: /api/get without duration when pool is still empty
  if (pool.size === 0 && primarySearchArtist) {
    const getParams = new URLSearchParams({ track_name: title, artist_name: primarySearchArtist });
    if (durationSec !== null) getParams.set("duration", String(Math.round(durationSec)));
    if (album) getParams.set("album_name", album);

    const getData = await fetchJson(`https://lrclib.net/api/get?${getParams.toString()}`);
    if (getData !== null) {
      apiReachable = true;
      if (isLrclibTrack(getData)) addCandidates(pool, [getData]);
    }
  }

  const allCandidates = Array.from(pool.values());
  const track = pickBestTrack(
    allCandidates,
    effectiveTitle,
    effectiveArtist,
    rawTitle,
    durationSec,
    usedTitleOnlyFallback && allCandidates.every((c) => computeArtistScore(c.artistName || "", effectiveArtist) < 20),
  );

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
