import { logger } from "../utils/logger.js";

const DEFAULT_PROFILES_CHANNEL_ID = "1581458387567251547";
const REACTION_EMOJI_IDS = ["1582234312626020363", "1582234304350650530"];
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

let announcing = false;

async function purgeOldBotMessages(channel, botUserId) {
  let deleted = 0;
  try {
    const messages = await channel.messages.fetch({ limit: 100 });
    for (const msg of messages.values()) {
      if (msg.author?.id !== botUserId) continue;
      await msg.delete().catch(() => {});
      deleted++;
      await sleep(350);
    }
  } catch (err) {
    logger.warn("Could not purge old bot messages in profiles channel", {
      error: err instanceof Error ? err.message : String(err),
    });
  }
  return deleted;
}

export async function announceNewProfiles(client, { api }) {
  if (announcing) return 0;
  announcing = true;

  try {
    const channelId = (process.env.DISCORD_PROFILES_CHANNEL_ID || DEFAULT_PROFILES_CHANNEL_ID).trim();
    if (!channelId) return 0;

    let res = await api.fetchUnannouncedProfiles();
    if (!res.ok) {
      logger.warn("Could not fetch unannounced profiles", { error: res.error });
      return 0;
    }

    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isTextBased()) {
      logger.warn("Profiles announcement channel not found or not text-based", { channelId });
      return 0;
    }

    // One-time cleanup: delete previous bot embeds and repost all active profiles as bare links + reactions
    if (res.data?.needsV2Cleanup) {
      const deleted = await purgeOldBotMessages(channel, client.user?.id);
      await api.resetProfilesForV2();
      logger.info("Purged old profile embeds for V2 bare-link format", { channelId, deleted });
      res = await api.fetchUnannouncedProfiles();
      if (!res.ok) return 0;
    }

    const profiles = Array.isArray(res.data?.profiles) ? res.data.profiles : [];
    if (profiles.length === 0) return 0;

    let posted = 0;
    for (const p of profiles) {
      const slug = String(p.slug || "").trim();
      const url = String(p.url || `https://deathlog.lol/${slug}`).trim();
      if (!slug || !p.memberId) continue;

      try {
        // Send bare URL so Discord renders the clean native OpenGraph card (just like guns.lol)
        const sent = await channel.send({
          content: url,
          allowedMentions: { parse: [] },
        });
        for (const emojiId of REACTION_EMOJI_IDS) {
          await sent.react(emojiId).catch((err) => {
            logger.warn("Failed to react with custom emoji", {
              emojiId,
              slug,
              error: err instanceof Error ? err.message : String(err),
            });
          });
          await sleep(300);
        }
        await api.markProfilesAnnounced([{ memberId: p.memberId, slug }]);
        posted++;
        await sleep(800);
      } catch (err) {
        logger.error("Failed to announce profile to Discord", {
          slug,
          channelId,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    }

    if (posted > 0) {
      logger.info("Announced live bio links with reactions to Discord", { channelId, posted });
    }
    return posted;
  } finally {
    announcing = false;
  }
}
