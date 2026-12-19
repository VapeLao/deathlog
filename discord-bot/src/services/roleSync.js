import { logger } from "../utils/logger.js";

const FALLBACK_ROLE_NAMES = {
  founder: ["founder"],
  early: ["early", "early supporter"],
  developer: ["developer", "dev"],
  staff: ["staff"],
  donor: ["donor", "donador", "donator"],
  verified: ["verified", "verificado"],
  recruiter: ["10 friends", "recruiter"],
  christmas: ["christmas", "navidad", "xmas"],
  iphone: ["iphone"],
  android: ["android"],
  premium: ["premium"],
};

// ONLY auto-create Christmas, iPhone, and Android — NEVER auto-create Founder!
const AUTO_CREATE_ROLES = [
  { key: "christmas", name: "Christmas" },
  { key: "iphone", name: "iPhone" },
  { key: "android", name: "Android" },
];

function resolveGuildRoleId(guild, key, roleMap = {}) {
  const configured = (roleMap[key] || "").trim();
  if (configured && guild.roles.cache.has(configured)) {
    const role = guild.roles.cache.get(configured);
    if (role && !role.managed) return role.id;
  }

  const names = FALLBACK_ROLE_NAMES[key] || [key];
  for (const role of guild.roles.cache.values()) {
    if (role.managed) continue;
    const norm = String(role.name || "").trim().toLowerCase();
    if (names.includes(norm)) {
      return role.id;
    }
  }
  return null;
}

/**
 * Ensures the auto-managed badge roles (Christmas, iPhone, Android) exist in the guild.
 * Never creates a Founder role.
 */
export async function ensureAutoRoles(guild, config = {}) {
  if (!guild?.roles) return;

  try {
    await guild.roles.fetch();
  } catch (err) {
    logger.warn("Could not refresh guild roles before auto-create check", {
      guildId: guild.id,
      error: err instanceof Error ? err.message : String(err),
    });
  }

  const roleMap = config?.roleMap || {};

  for (const { key, name } of AUTO_CREATE_ROLES) {
    const existingId = resolveGuildRoleId(guild, key, roleMap);
    if (existingId) continue;

    try {
      const created = await guild.roles.create({
        name,
        reason: "Auto-created by DEATHLOG bot",
      });
      logger.info("Auto-created Discord role", {
        guildId: guild.id,
        key,
        name,
        roleId: created.id,
      });
    } catch (err) {
      logger.warn("Could not auto-create Discord role (check Manage Roles permission)", {
        guildId: guild.id,
        key,
        name,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }
}

/**
 * Syncs roles/badges/premium from deathlog.lol -> Discord Server.
 * Never touches Discord-managed roles (like Server Booster) and never fails the loop
 * if a single role sits above the bot in the Discord role hierarchy.
 */
export async function applyWebRolesToGuildMembers(guild, desiredRoles, config) {
  if (!Array.isArray(desiredRoles) || desiredRoles.length === 0) return 0;

  let assignedCount = 0;

  for (const entry of desiredRoles) {
    const userId = String(entry?.discordUserId || "").trim();
    if (!userId) continue;

    const member = guild.members.cache.get(userId);
    if (!member || member.user.bot) continue;

    const keysToGrant = new Set();
    const badges = Array.isArray(entry.badges) ? entry.badges : [];
    for (const badge of badges) {
      if (badge === "booster") continue; // Managed by Discord
      keysToGrant.add(badge);
    }

    if (entry.isPremium) {
      keysToGrant.add("premium");
    }

    if (entry.siteRole === "founder" || entry.siteRole === "admin" || entry.siteRole === "mod") {
      keysToGrant.add("staff");
    }

    // Keep iPhone and Android mutually exclusive on Discord
    if (keysToGrant.has("iphone") && keysToGrant.has("android")) {
      keysToGrant.delete("android");
    }

    if (keysToGrant.has("iphone")) {
      const androidRoleId = resolveGuildRoleId(guild, "android", config.roleMap);
      if (androidRoleId && member.roles.cache.has(androidRoleId)) {
        try {
          await member.roles.remove(androidRoleId, "Synced from deathlog.lol (switched to iphone)");
          logger.info("Removed conflicting Android Discord role", {
            userId,
            username: member.user.username,
            roleId: androidRoleId,
          });
        } catch (err) {
          logger.warn("Could not remove conflicting Android Discord role", {
            userId,
            roleId: androidRoleId,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    } else if (keysToGrant.has("android")) {
      const iphoneRoleId = resolveGuildRoleId(guild, "iphone", config.roleMap);
      if (iphoneRoleId && member.roles.cache.has(iphoneRoleId)) {
        try {
          await member.roles.remove(iphoneRoleId, "Synced from deathlog.lol (switched to android)");
          logger.info("Removed conflicting iPhone Discord role", {
            userId,
            username: member.user.username,
            roleId: iphoneRoleId,
          });
        } catch (err) {
          logger.warn("Could not remove conflicting iPhone Discord role", {
            userId,
            roleId: iphoneRoleId,
            error: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }

    for (const key of keysToGrant) {
      const roleId = resolveGuildRoleId(guild, key, config.roleMap);
      if (!roleId) continue;
      if (member.roles.cache.has(roleId)) continue;

      try {
        await member.roles.add(roleId, `Synced from deathlog.lol (${key})`);
        assignedCount++;
        logger.info("Granted Discord role from website", {
          userId,
          username: member.user.username,
          key,
          roleId,
        });
      } catch (err) {
        logger.warn("Could not grant Discord role (check bot role hierarchy/permissions)", {
          userId,
          key,
          roleId,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }
  }

  return assignedCount;
}
