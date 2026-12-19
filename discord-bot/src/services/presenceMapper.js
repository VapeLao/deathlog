const ROLE_NAME_TO_BADGE = {
  founder: "founder",
  early: "early",
  developer: "developer",
  dev: "developer",
  donor: "donor",
  donador: "donor",
  booster: "booster",
  "server booster": "booster",
  verified: "verified",
  "10 friends": "recruiter",
  recruiter: "recruiter",
  christmas: "christmas",
  navidad: "christmas",
  xmas: "christmas",
  iphone: "iphone",
  android: "android",
};

function resolveActivityImage(applicationId, rawImage) {
  if (!rawImage) return null;
  if (rawImage.startsWith("mp:external/")) {
    const idx = rawImage.indexOf("https/");
    if (idx !== -1) return "https://" + rawImage.slice(idx + 6);
    const httpIdx = rawImage.indexOf("http/");
    if (httpIdx !== -1) return "http://" + rawImage.slice(httpIdx + 5);
    return null;
  }
  if (rawImage.startsWith("spotify:")) {
    return `https://i.scdn.co/image/${rawImage.slice(8)}`;
  }
  if (applicationId) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${rawImage}.png`;
  }
  return null;
}

export function extractRoleBadges(member, roleMap = {}) {
  const badges = new Set();
  const roles = member?.roles?.cache;
  if (!roles) return [];

  for (const [badgeId, configuredRoleId] of Object.entries(roleMap)) {
    if (configuredRoleId && roles.has(configuredRoleId)) {
      badges.add(badgeId);
    }
  }

  for (const role of roles.values()) {
    const normalized = String(role.name || "").trim().toLowerCase();
    if (ROLE_NAME_TO_BADGE[normalized]) {
      badges.add(ROLE_NAME_TO_BADGE[normalized]);
    }
  }

  if (member?.premiumSince || member?.premiumSinceTimestamp) {
    badges.add("booster");
  }

  return Array.from(badges);
}

export function buildPresenceItem(member, presenceObj, roleMap = {}, isInGuild = true) {
  const user = member?.user;
  const userId = user?.id || member?.id || "";
  const avatarUrl =
    typeof user?.displayAvatarURL === "function"
      ? user.displayAvatarURL({ extension: "png", size: 256 })
      : "";
  const avatarDecorationUrl =
    typeof user?.avatarDecorationURL === "function"
      ? user.avatarDecorationURL({ size: 256 }) || null
      : null;

  if (!isInGuild) {
    return {
      discordUserId: userId,
      isInGuild: false,
      isBoosting: false,
      roleBadges: [],
      presence: {
        ok: false,
        userId,
        username: user?.username || "",
        displayName: member?.displayName || user?.globalName || user?.username || "",
        avatarUrl,
        avatarDecorationUrl,
        status: "offline",
        customStatus: null,
        spotify: null,
        activity: null,
      },
    };
  }

  const p = presenceObj || member?.presence || null;
  const rawStatus = p?.status || "offline";
  const status = ["online", "idle", "dnd", "offline"].includes(rawStatus)
    ? rawStatus
    : "offline";
  const activities = Array.isArray(p?.activities) ? p.activities : [];

  const customAct = activities.find((a) => a.type === 4);
  const customStatus = customAct?.state
    ? `${customAct.emoji?.name ? `${customAct.emoji.name} ` : ""}${customAct.state}`.trim()
    : null;

  const spotifyAct = activities.find(
    (a) => a.type === 2 && (a.name === "Spotify" || a.id === "spotify:1")
  );
  let spotify = null;
  if (spotifyAct) {
    const largeImg = spotifyAct.assets?.largeImage || "";
    const albumArtUrl = largeImg.startsWith("spotify:")
      ? `https://i.scdn.co/image/${largeImg.slice(8)}`
      : resolveActivityImage(spotifyAct.applicationId, largeImg);
    spotify = {
      trackId: spotifyAct.syncId || null,
      song: spotifyAct.details || "Unknown Track",
      artist: (spotifyAct.state || "").replace(/;\s*/g, ", "),
      album: spotifyAct.assets?.largeText || "",
      albumArtUrl,
      startMs: spotifyAct.timestamps?.start ? new Date(spotifyAct.timestamps.start).getTime() : null,
      endMs: spotifyAct.timestamps?.end ? new Date(spotifyAct.timestamps.end).getTime() : null,
    };
  }

  const mainAct = activities.find((a) => a.type !== 4 && a !== spotifyAct);
  let activity = null;
  if (mainAct) {
    activity = {
      name: mainAct.name || "",
      type: Number(mainAct.type ?? 0),
      details: mainAct.details || null,
      state: mainAct.state || null,
      largeImageUrl: resolveActivityImage(mainAct.applicationId, mainAct.assets?.largeImage),
      smallImageUrl: resolveActivityImage(mainAct.applicationId, mainAct.assets?.smallImage),
      startMs: mainAct.timestamps?.start ? new Date(mainAct.timestamps.start).getTime() : null,
    };
  }

  const isBoosting = Boolean(member?.premiumSince || member?.premiumSinceTimestamp);
  const roleBadges = extractRoleBadges(member, roleMap);
  const premiumRoleId = (process.env.DISCORD_ROLE_PREMIUM || "").trim();
  const hasPremiumRole = Boolean(
    (premiumRoleId && member?.roles?.cache?.has(premiumRoleId)) ||
      member?.roles?.cache?.some((r) => String(r.name || "").trim().toLowerCase() === "premium")
  );

  return {
    discordUserId: userId,
    isInGuild: true,
    isBoosting,
    hasPremiumRole,
    roleBadges,
    presence: {
      ok: true,
      userId,
      username: user?.username || "",
      displayName: member?.displayName || user?.globalName || user?.username || "",
      avatarUrl,
      avatarDecorationUrl,
      status,
      customStatus,
      spotify,
      activity,
    },
  };
}
