import { buildPresenceItem } from "../services/presenceMapper.js";
import { applyWebRolesToGuildMembers } from "../services/roleSync.js";
import { logger } from "../utils/logger.js";

export function createGuildMemberAddHandler({ api, config }) {
  return async (member) => {
    if (member.guild.id !== config.guildId || member.user.bot) return;
    const item = buildPresenceItem(member, member.presence, config.roleMap, true);
    const res = await api.syncPresences([item]);
    if (res.ok) {
      if (Array.isArray(res.data?.desiredRoles) && res.data.desiredRoles.length > 0) {
        await applyWebRolesToGuildMembers(member.guild, res.data.desiredRoles, config);
      }
      logger.info("Activated profile on guildMemberAdd", {
        userId: member.user.id,
        username: member.user.username,
      });
    } else {
      logger.error("Failed guildMemberAdd sync", {
        userId: member.user.id,
        error: res.error,
      });
    }
  };
}
