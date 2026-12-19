import { DiscordActivityData, DiscordPresenceData } from "./types";

function resolveActivityImage(
  applicationId: string | undefined,
  rawImage: string | undefined
): string | undefined {
  if (!rawImage) return undefined;
  if (rawImage.startsWith("mp:external/")) {
    const idx = rawImage.indexOf("/https/");
    if (idx !== -1) return "https://" + rawImage.slice(idx + 7);
    const httpIdx = rawImage.indexOf("/http/");
    if (httpIdx !== -1) return "http://" + rawImage.slice(httpIdx + 6);
    return undefined;
  }
  if (rawImage.startsWith("spotify:")) {
    return `https://i.scdn.co/image/${rawImage.slice("spotify:".length)}`;
  }
  if (rawImage.startsWith("http://") || rawImage.startsWith("https://")) {
    return rawImage;
  }
  if (applicationId) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${rawImage}.png`;
  }
  return undefined;
}

function buildAvatarUrl(userId: string, avatarHash?: string | null): string {
  if (!avatarHash) {
    const fallbackIdx = Number(BigInt(userId) >> 22n) % 6;
    return `https://cdn.discordapp.com/embed/avatars/${fallbackIdx}.png`;
  }
  const ext = avatarHash.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${userId}/${avatarHash}.${ext}?size=256`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseLanyardData(userId: string, d: any): DiscordPresenceData {
  if (!d?.discord_user) {
    return {
      ok: false,
      needsLanyardJoin: true,
      error: "Join the official DEATHLOG Discord server to activate live sync.",
      userId,
      username: "",
      displayName: "",
      avatarUrl: "",
      status: "offline",
    };
  }

  const u = d.discord_user;
  const rawStatus = String(d.discord_status || "offline");
  const status: DiscordPresenceData["status"] =
    rawStatus === "online" || rawStatus === "idle" || rawStatus === "dnd"
      ? rawStatus
      : "offline";

  const decorationAsset = u.avatar_decoration_data?.asset;
  const avatarDecorationUrl = decorationAsset
    ? `https://cdn.discordapp.com/avatar-decoration-presets/${decorationAsset}.png?size=240&passthrough=true`
    : undefined;

  const activities: Array<{
    type?: number;
    name?: string;
    details?: string;
    state?: string;
    application_id?: string;
    url?: string;
    assets?: { large_image?: string; small_image?: string };
    timestamps?: { start?: number; end?: number };
  }> = Array.isArray(d.activities) ? d.activities : [];

  const customAct = activities.find((a) => a.type === 4);
  const customStatus = customAct?.state?.trim() || undefined;

  let spotify: DiscordPresenceData["spotify"] = null;
  if (d.listening_to_spotify && d.spotify) {
    spotify = {
      trackId: d.spotify.track_id ? String(d.spotify.track_id) : undefined,
      song: String(d.spotify.song || ""),
      artist: String(d.spotify.artist || ""),
      album: String(d.spotify.album || "Spotify"),
      albumArtUrl: String(d.spotify.album_art_url || ""),
      start: d.spotify.timestamps?.start,
      end: d.spotify.timestamps?.end,
    };
  } else {
    const listeningRaw = activities.find((a) => a.type === 2 && (a.details || a.name));
    if (listeningRaw) {
      spotify = {
        song: String(listeningRaw.details || listeningRaw.name || ""),
        artist: String(listeningRaw.state || listeningRaw.name || ""),
        album: String(listeningRaw.name || "Music"),
        albumArtUrl:
          resolveActivityImage(listeningRaw.application_id, listeningRaw.assets?.large_image) ||
          resolveActivityImage(listeningRaw.application_id, listeningRaw.assets?.small_image) ||
          "",
        start: listeningRaw.timestamps?.start,
        end: listeningRaw.timestamps?.end,
      };
    }
  }

  const primaryRaw = activities.find(
    (a) => a.type !== 4 && a.type !== 2 && a.name && a.name.toLowerCase() !== "spotify"
  );
  let activity: DiscordActivityData | null = null;
  if (primaryRaw) {
    const applicationId = primaryRaw.application_id ? String(primaryRaw.application_id) : undefined;
    const largeImage = resolveActivityImage(applicationId, primaryRaw.assets?.large_image);
    const smallImage = resolveActivityImage(applicationId, primaryRaw.assets?.small_image);
    // Only keep the small asset as an overlay when a large image exists and differs from it.
    const smallImageUrl =
      largeImage && smallImage && smallImage !== largeImage ? smallImage : undefined;
    const rawUrl = typeof primaryRaw.url === "string" ? primaryRaw.url.trim() : "";
    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : undefined;
    activity = {
      type: Number(primaryRaw.type ?? 0),
      name: String(primaryRaw.name || ""),
      details: primaryRaw.details ? String(primaryRaw.details) : undefined,
      state: primaryRaw.state ? String(primaryRaw.state) : undefined,
      imageUrl: largeImage || smallImage,
      smallImageUrl,
      startedAt: primaryRaw.timestamps?.start,
      endedAt: primaryRaw.timestamps?.end,
      url,
      applicationId,
    };
  }

  return {
    ok: true,
    userId,
    username: String(u.username || ""),
    displayName: String(u.global_name || u.display_name || u.username || ""),
    avatarUrl: buildAvatarUrl(userId, u.avatar),
    avatarDecorationUrl,
    status,
    customStatus,
    spotify,
    activity,
  };
}
