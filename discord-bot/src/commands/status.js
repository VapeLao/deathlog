import { SlashCommandBuilder } from "discord.js";

export const statusCommand = {
  data: new SlashCommandBuilder()
    .setName("status")
    .setDescription("Check your DEATHLOG Discord bot sync status"),

  async execute(interaction) {
    const member = interaction.member;
    const isBoosting = Boolean(member?.premiumSince || member?.premiumSinceTimestamp);
    await interaction.reply({
      ephemeral: true,
      content: `Connected to official **DEATHLOG** server.\nServer Booster: **${
        isBoosting ? "Active" : "No"
      }**\nManage your connection anytime at **https://deathlog.lol/settings**.`,
    });
  },
};
