import "dotenv/config";

export function loadConfig(env = process.env) {
  const botToken = (env.DISCORD_BOT_TOKEN || "").trim();
  const clientId = (env.DISCORD_CLIENT_ID || "").trim();
  const guildId = (env.DISCORD_GUILD_ID || "").trim();
  const apiUrl = (env.DEATHLOG_API_URL || "").trim().replace(/\/+$/, "");
  const apiSecret = (env.DISCORD_BOT_API_SECRET || env.DEATHLOG_BOT_API_SECRET || "").trim();
  const healthPort = Number(env.HEALTH_PORT || env.PORT || 8080);

  const missing = [];
  if (!botToken) missing.push("DISCORD_BOT_TOKEN");
  if (!clientId) missing.push("DISCORD_CLIENT_ID");
  if (!guildId) missing.push("DISCORD_GUILD_ID");
  if (!apiUrl || !/^https?:\/\//i.test(apiUrl)) missing.push("DEATHLOG_API_URL");
  if (apiSecret.length < 16) missing.push("DISCORD_BOT_API_SECRET (min 16 chars)");

  if (missing.length > 0) {
    throw new Error(`Missing or invalid required environment variables: ${missing.join(", ")}`);
  }

  return {
    botToken,
    clientId,
    guildId,
    apiUrl,
    apiSecret,
    healthPort: Number.isFinite(healthPort) && healthPort > 0 ? healthPort : 8080,
    batchSize: 50,
    roleMap: {
      founder: (env.DISCORD_ROLE_FOUNDER || env.ROLE_FOUNDER || "").trim(),
      early: (env.DISCORD_ROLE_EARLY || env.ROLE_EARLY || "").trim(),
      developer: (env.DISCORD_ROLE_DEVELOPER || env.ROLE_DEVELOPER || "").trim(),
      staff: (env.DISCORD_ROLE_STAFF || env.ROLE_STAFF || "").trim(),
      donor: (env.DISCORD_ROLE_DONOR || env.ROLE_DONOR || "").trim(),
      booster: (env.DISCORD_ROLE_BOOSTER || env.ROLE_BOOSTER || "").trim(),
      verified: (env.DISCORD_ROLE_VERIFIED || env.ROLE_VERIFIED || "").trim(),
      recruiter: (env.DISCORD_ROLE_RECRUITER || env.ROLE_RECRUITER || "").trim(),
      christmas: (env.DISCORD_ROLE_CHRISTMAS || env.ROLE_CHRISTMAS || "").trim(),
      iphone: (env.DISCORD_ROLE_IPHONE || env.ROLE_IPHONE || "").trim(),
      android: (env.DISCORD_ROLE_ANDROID || env.ROLE_ANDROID || "").trim(),
      premium: (env.DISCORD_ROLE_PREMIUM || env.ROLE_PREMIUM || "").trim(),
    },
  };
}
