import { buildPresenceItem } from "../services/presenceMapper.js";
import { logger } from "../utils/logger.js";

export function createGuildMemberRemoveHandler({ api, config }) {
  return async (member) => {
    if (member.guild.id !== config.guildId || member.user?.bot) return;
    const item = buildPresenceItem(member, null, config.roleMap, false);
    const res = await api.syncPresences([item]);
    if (res.ok) {
      logger.info("Deactivated profile on guildMemberRemove", {
        userId: member.user?.id || member.id,
      });
    } else {
      logger.error("Failed guildMemberRemove sync", {
        userId: member.user?.id || member.id,
        error: res.error,
      });
    }
  };
}
