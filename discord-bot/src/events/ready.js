import { buildPresenceItem } from "../services/presenceMapper.js";
import { applyWebRolesToGuildMembers } from "../services/roleSync.js";
import { logger } from "../utils/logger.js";

export async function syncFullGuild(guild, { api, config }) {
  const members = await guild.members.fetch({ withPresences: true });
  const items = [];

  for (const member of members.values()) {
    if (member.user.bot) continue;
    items.push(buildPresenceItem(member, member.presence, config.roleMap, true));
  }

  let synced = 0;
  let rolesGranted = 0;
  for (let i = 0; i < items.length; i += config.batchSize) {
    const batch = items.slice(i, i + config.batchSize);
    const res = await api.syncPresences(batch);
    if (res.ok) {
      synced += batch.length;
      if (Array.isArray(res.data?.desiredRoles) && res.data.desiredRoles.length > 0) {
        rolesGranted += await applyWebRolesToGuildMembers(guild, res.data.desiredRoles, config);
      }
    } else {
      logger.error("Batch sync failed", {
        batchStart: i,
        batchLength: batch.length,
        error: res.error,
      });
    }
  }

  logger.info("Initial guild member sync completed", {
    guildId: guild.id,
    guildName: guild.name,
    totalMembers: items.length,
    synced,
    rolesGranted,
  });

  return { total: items.length, synced, rolesGranted };
}
