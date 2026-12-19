import { buildPresenceItem } from "../services/presenceMapper.js";
import { logger } from "../utils/logger.js";

export function createPresenceUpdateHandler({ api, config }) {
  const debounceMap = new Map();

  return (_oldPresence, newPresence) => {
    if (!newPresence?.guild || newPresence.guild.id !== config.guildId) return;
    const member = newPresence.member;
    if (!member || member.user.bot) return;

    const uid = member.user.id;
    const prev = debounceMap.get(uid);
    if (prev) clearTimeout(prev);

    const timer = setTimeout(async () => {
      debounceMap.delete(uid);
      const item = buildPresenceItem(member, newPresence, config.roleMap, true);
      const res = await api.syncPresences([item]);
      if (!res.ok) {
        logger.warn("Failed to sync presenceUpdate", { userId: uid, error: res.error });
      }
    }, 600);

    debounceMap.set(uid, timer);
  };
}
