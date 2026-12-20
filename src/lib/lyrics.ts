export type LyricLine = { time: number; text: string };

/**
 * Matches LRC timestamps: [mm:ss], [mm:ss.xx], [mm:ss.xxx], [mm:ss:xx].
 * Minutes may exceed 99; fraction length determines precision.
 */
const TIMESTAMP_RE = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

const METADATA_RE = /\[(?:ar|al|ti|by|offset|re|ve|length):[^\]]*\]/gi;

const OFFSET_RE = /\[offset:\s*([+-]?\d+)\s*\]/i;

const PLACEHOLDER_ARTISTS = new Set([
  "spotify",
  "youtube",
  "soundcloud",
  "audio track",
  "unknown",
  "unknown artist",
  "various artists",
]);

const JUNK_BRACKET_RE =
  /[\(\[\{]\s*(?:official(?:\s+(?:music|lyric|lyrics|audio|hd|4k))?\s*(?:video|audio|visualizer|mv|m\/v)?|lyrics?(?:\s+video)?|audio(?:\s+only)?|visualizer|music\s+video|mv|m\/v|hd|hq|4k|explicit|clean(?:\s+version)?|full\s+song|prod\.?[^\)\]\}]*|feat\.?[^\)\]\}]*|ft\.?[^\)\]\}]*|with\s+lyrics)\s*[\)\]\}]/gi;

const FEAT_INLINE_RE = /\s+(?:feat\.?|ft\.?|featuring)\s+.+$/i;

const FILE_EXT_RE = /\.(?:mp3|wav|m4a|ogg|flac|aac|opus|webm)$/i;

/**
 * Splits concatenated CamelCase / PascalCase handles commonly used on SoundCloud
 * (e.g. "ChiefKeef" -> "Chief Keef", "PlayboiCarti" -> "Playboi Carti")
 * while keeping acronyms ("DJ", "GBE", "NWA") intact.
 */
export function splitCamelCase(input: string): string {
  return (input || "")
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/**
 * Extracts an "Artist - Title" pair from a raw track title when present
 * (common on SoundCloud reuploads where the uploader channel isn't the real artist).
 */
export function extractDashPair(rawTitle: string): { left: string; right: string } | null {
  const cleaned = (rawTitle || "").trim().replace(FILE_EXT_RE, "").trim();
  const dashMatch = cleaned.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if (!dashMatch) return null;
  const left = dashMatch[1].replace(JUNK_BRACKET_RE, " ").replace(FEAT_INLINE_RE, "").replace(/\s{2,}/g, " ").trim();
  const right = dashMatch[2].replace(JUNK_BRACKET_RE, " ").replace(FEAT_INLINE_RE, "").replace(/\s{2,}/g, " ").trim();
  if (!left || !right) return null;
  return { left, right };
}

export function cleanTrackQuery(rawTitle: string, rawArtist: string): {
  title: string;
  artist: string;
} {
  let title = (rawTitle || "").trim().replace(FILE_EXT_RE, "").trim();
  let artist = (rawArtist || "").trim();

  if (PLACEHOLDER_ARTISTS.has(artist.toLowerCase())) {
    artist = "";
  }

  // Strip YouTube auto-generated channel suffixes like "Artist - Topic" or "ArtistVEVO"
  artist = artist.replace(/\s*-\s*Topic$/i, "").replace(/VEVO$/i, "").trim();

  // Strip SoundCloud oEmbed suffix "Track Name by Artist Name" and
  // Spotify playlist suffixes/prefixes like "Title — Artist" or "Artist - Title"
  if (artist) {
    const lowerArtist = artist.toLowerCase();
    const compactArtist = lowerArtist.replace(/[^a-z0-9]/g, "");
    const bySuffix = ` by ${lowerArtist}`;
    if (title.toLowerCase().endsWith(bySuffix) && title.length > bySuffix.length) {
      title = title.slice(0, title.length - bySuffix.length).trim();
    }
    const dashMatch = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (dashMatch) {
      const left = dashMatch[1].trim();
      const right = dashMatch[2].trim();
      const leftCompact = left.toLowerCase().replace(/[^a-z0-9]/g, "");
      const rightCompact = right.toLowerCase().replace(/[^a-z0-9]/g, "");
      if (
        right.toLowerCase() === lowerArtist ||
        right.toLowerCase().includes(lowerArtist) ||
        (compactArtist.length >= 3 && rightCompact === compactArtist)
      ) {
        title = left;
      } else if (
        left.toLowerCase() === lowerArtist ||
        left.toLowerCase().includes(lowerArtist) ||
        (compactArtist.length >= 3 && leftCompact === compactArtist)
      ) {
        title = right;
      }
    }
  }

  // Split "Artist - Title" when artist is missing or looks like a generic channel
  if (!artist) {
    const dashMatch = title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
    if (dashMatch) {
      const left = dashMatch[1].trim();
      const right = dashMatch[2].trim();
      if (left.length > 0 && right.length > 0) {
        artist = left;
        title = right;
      }
    }
  }

  // Strip common YouTube/upload noise in parentheses/brackets and trailing feat.
  const cleanedTitle = title
    .replace(JUNK_BRACKET_RE, " ")
    .replace(FEAT_INLINE_RE, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  const cleanedArtist = artist
    .replace(FEAT_INLINE_RE, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  return {
    title: cleanedTitle || title,
    artist: cleanedArtist,
  };
}

function roundMs(value: number): number {
  return Math.round(value * 1000) / 1000;
}

export function parseLrc(raw: string): LyricLine[] {
  if (!raw) return [];

  const offsetMatch = raw.match(OFFSET_RE);
  // Per LRC spec: +offset shifts timestamps earlier (subtract), -offset shifts later (add).
  const offsetSec = offsetMatch ? Number(offsetMatch[1]) / 1000 : 0;

  const lines: LyricLine[] = [];
  const seen = new Set<string>();

  for (const rawLine of raw.split(/\r?\n/)) {
    TIMESTAMP_RE.lastIndex = 0;
    const times: number[] = [];
    let match: RegExpExecArray | null;

    while ((match = TIMESTAMP_RE.exec(rawLine)) !== null) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fraction = match[3] ? Number(`0.${match[3]}`) : 0;
      const time = minutes * 60 + seconds + fraction - offsetSec;
      if (Number.isFinite(time)) times.push(roundMs(Math.max(0, time)));
    }

    if (times.length === 0) continue;

    const text = rawLine
      .replace(TIMESTAMP_RE, " ")
      .replace(METADATA_RE, " ")
      .trim();

    if (!text) continue;

    for (const time of times) {
      const key = `${time.toFixed(3)}|${text}`;
      if (seen.has(key)) continue;
      seen.add(key);
      lines.push({ time, text });
    }
  }

  if (lines.length === 0) return [];

  lines.sort((a, b) => a.time - b.time);
  return lines;
}

export function splitPlainLyrics(raw: string): string[] {
  if (!raw) return [];
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);
}

export function synthesizeTimedLines(plainLines: string[], durationSec: number): LyricLine[] {
  const lines = plainLines.map((line) => line.trim()).filter((line) => line.length > 0);
  if (lines.length === 0) return [];
  if (!Number.isFinite(durationSec) || durationSec <= 0) return [];

  const start = durationSec * 0.05;
  const end = durationSec * 0.95;
  const step = lines.length > 1 ? (end - start) / (lines.length - 1) : 0;

  const result: LyricLine[] = [];
  let previous = Number.NEGATIVE_INFINITY;

  for (let i = 0; i < lines.length; i += 1) {
    let time = lines.length === 1 ? start : start + step * i;
    if (time < previous + 0.5) time = previous + 0.5;
    time = Math.round(time * 100) / 100;
    result.push({ time, text: lines[i] });
    previous = time;
  }

  return result;
}
