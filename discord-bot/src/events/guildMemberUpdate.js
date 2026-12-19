import { buildPresenceItem } from "../services/presenceMapper.js";
import { logger } from "../utils/logger.js";

export function createGuildMemberUpdateHandler({ api, config }) {
  return async (_oldMember, newMember) => {
    if (newMember.guild.id !== config.guildId || newMember.user.bot) return;
    const item = buildPresenceItem(newMember, newMember.presence, config.roleMap, true);
    const res = await api.syncPresences([item]);
    if (!res.ok) {
      logger.warn("Failed guildMemberUpdate sync", {
        userId: newMember.user.id,
        error: res.error,
      });
    }
  };
}
