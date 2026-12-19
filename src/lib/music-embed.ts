export type MusicEmbedProvider = "spotify" | "soundcloud" | "youtube";

export interface ParsedMusicEmbed {
  provider: MusicEmbedProvider;
  embedSrc: string;
  label: string;
  height: number;
}

/**
 * Safely parses a Spotify, SoundCloud, or YouTube URL into an official embeddable iframe URL.
 * Returns null for any unsupported or invalid URL.
 */
export function parseMusicEmbedUrl(raw: string): ParsedMusicEmbed | null {
  const input = raw.trim();
  if (!input) return null;

  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  // 1. Spotify: open.spotify.com/(intl-xx/)?(track|album|playlist|episode)/<id>
  if (host === "open.spotify.com") {
    const cleanPath = url.pathname.replace(/^\/intl-[a-z]{2}(?:-[a-z]{2})?\//i, "/");
    const match = cleanPath.match(/^\/(track|album|playlist|episode)\/([a-zA-Z0-9]{10,40})/);
    if (match) {
      const kind = match[1];
      const id = match[2];
      return {
        provider: "spotify",
        embedSrc: `https://open.spotify.com/embed/${kind}/${id}?utm_source=generator&theme=0`,
        label: `Spotify ${kind.charAt(0).toUpperCase() + kind.slice(1)}`,
        height: kind === "track" || kind === "episode" ? 80 : 152,
      };
    }
  }

  // 2. SoundCloud: soundcloud.com/<artist>/<track-or-set>
  if (host === "soundcloud.com" || host === "m.soundcloud.com") {
    const parts = url.pathname.split("/").filter(Boolean);
    if (parts.length >= 2) {
      const canonical = `https://soundcloud.com/${parts.slice(0, 3).join("/")}`;
      return {
        provider: "soundcloud",
        embedSrc: `https://w.soundcloud.com/player/?url=${encodeURIComponent(
          canonical
        )}&color=%23dc2626&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=false`,
        label: "SoundCloud Player",
        height: 116,
      };
    }
  }

  // 3. YouTube: youtube.com/watch?v=ID, youtu.be/ID, youtube.com/shorts/ID
  if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com" || host === "youtu.be") {
    let videoId = "";
    if (host === "youtu.be") {
      videoId = url.pathname.replace(/^\//, "").split("/")[0] ?? "";
    } else if (url.pathname.startsWith("/shorts/")) {
      videoId = url.pathname.split("/")[2] ?? "";
    } else if (url.pathname.startsWith("/embed/")) {
      videoId = url.pathname.split("/")[2] ?? "";
    } else {
      videoId = url.searchParams.get("v") ?? "";
    }

    if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return {
        provider: "youtube",
        embedSrc: `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`,
        label: "YouTube Audio",
        height: 152,
      };
    }
  }

  return null;
}
