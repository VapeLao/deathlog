import { SlashCommandBuilder } from "discord.js";
import { buildPresenceItem } from "../services/presenceMapper.js";

export const syncCommand = {
  data: new SlashCommandBuilder()
    .setName("sync")
    .setDescription("Force-sync your live Discord status, Spotify & badges with deathlog.lol"),

  async execute(interaction, { api, config }) {
    await interaction.deferReply({ ephemeral: true });
    const member = await interaction.guild.members.fetch({
      user: interaction.user.id,
      withPresences: true,
    });
    const item = buildPresenceItem(member, member.presence, config.roleMap, true);
    const res = await api.syncPresences([item]);

    if (!res.ok) {
      await interaction.editReply(`Sync failed: ${res.error}`);
      return;
    }

    await interaction.editReply(
      `Synced with **deathlog.lol** (status: \`${item.presence.status}\`${
        item.isBoosting ? " · Server Booster active" : ""
      }).`
    );
  },
};
