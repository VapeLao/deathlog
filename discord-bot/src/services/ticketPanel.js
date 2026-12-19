import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  EmbedBuilder,
  PermissionFlagsBits,
} from "discord.js";
import { logger } from "../utils/logger.js";

export const DEFAULT_TICKET_PANEL_CHANNEL_ID = "1581457387057844234";

const PANEL_MARKER_ID = "dl_ticket_purchase";

export async function ensureTicketPanel(client, config) {
  const channelId =
    process.env.DISCORD_TICKET_CHANNEL_ID?.trim() || DEFAULT_TICKET_PANEL_CHANNEL_ID;
  if (!channelId) return;

  try {
    const channel = await client.channels.fetch(channelId);
    if (!channel || !channel.isTextBased()) {
      logger.warn("Ticket panel channel not found or not text-based", { channelId });
      return;
    }

    // Check recent messages so we never duplicate the panel on restart
    const recent = await channel.messages.fetch({ limit: 15 });
    const existing = recent.find(
      (msg) =>
        msg.author?.id === client.user?.id &&
        msg.components?.some((row) =>
          row.components?.some((c) => c.customId === PANEL_MARKER_ID)
        )
    );
    if (existing) {
      logger.info("Ticket panel already present in channel", { channelId, messageId: existing.id });
      return;
    }

    const embed = new EmbedBuilder()
      .setColor(0x0a0a0d)
      .setTitle("deathlog.lol  ·  Tickets")
      .setDescription(
        [
          "Choose a category below to open a private ticket.",
          "",
          "**Purchase** — Cash App (`$lightopx`), Crypto (`BTC / LTC / ETH / SOL`), or order activation",
          "**Verification** — Claim the Verified badge (10k+ followers on TikTok, IG, YouTube, or X)",
          "**Support** — Account help, Discord sync, or bug reports",
        ].join("\n")
      )
      .setFooter({ text: "deathlog.lol  •  Private tickets are visible only to you and staff" });

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("dl_ticket_purchase")
        .setLabel("Purchase")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("dl_ticket_verify")
        .setLabel("Verification")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("dl_ticket_support")
        .setLabel("Support")
        .setStyle(ButtonStyle.Secondary)
    );

    const sent = await channel.send({ embeds: [embed], components: [row] });
    logger.info("Posted DEATHLOG ticket panel", { channelId, messageId: sent.id });
  } catch (err) {
    logger.error("Failed to post ticket panel", {
      channelId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

const pendingTicketUsers = new Set();
const ticketCooldowns = new Map();

export function createTicketInteractionHandler(config) {
  return async (interaction) => {
    if (!interaction.isButton()) return;
    if (interaction.guildId !== config.guildId) return;
    const id = interaction.customId;

    if (id === "dl_ticket_close") {
      try {
        const ch = interaction.channel;
        const topic = typeof ch?.topic === "string" ? ch.topic : "";
        const match = /^deathlog\.lol .+ \| owner:(\d{17,20})$/.exec(topic);
        if (!match) {
          await interaction.reply({
            content: "This channel is not a valid ticket.",
            ephemeral: true,
          });
          return;
        }
        const ownerId = match[1];
        const staffRoleIds = [
          process.env.DISCORD_ROLE_STAFF?.trim(),
          process.env.DISCORD_ROLE_DEVELOPER?.trim(),
        ].filter(Boolean);
        const memberPerms = interaction.memberPermissions;
        const isStaff =
          Boolean(memberPerms?.has(PermissionFlagsBits.ManageChannels)) ||
          Boolean(
            interaction.member?.roles?.cache &&
              staffRoleIds.some((rid) => interaction.member.roles.cache.has(rid))
          );

        if (interaction.user.id !== ownerId && !isStaff) {
          await interaction.reply({
            content: "Only the ticket owner or staff can close this ticket.",
            ephemeral: true,
          });
          return;
        }

        await interaction.reply({
          content: "Closing this ticket in 3 seconds...",
          ephemeral: true,
        });
        setTimeout(() => {
          interaction.channel?.delete("Ticket closed via authorized button").catch(() => {});
        }, 3000);
      } catch (err) {
        logger.error("Failed to close ticket", {
          error: err instanceof Error ? err.message : String(err),
        });
      }
      return;
    }

    const typeMap = {
      dl_ticket_purchase: {
        slug: "purchase",
        title: "Purchase Ticket",
        prompt: [
          "Thanks for supporting **deathlog.lol**.",
          "",
          "**Cash App:** `$lightopx`",
          "**Crypto:** BTC, LTC, ETH, or SOL",
          "",
          "Please send:",
          "1. Your `deathlog.lol` username",
          "2. What you are purchasing (Lifetime Premium `$3.99`, Donator, Custom Badge, etc.)",
          "3. Your payment screenshot or TXID",
        ].join("\n"),
      },
      dl_ticket_verify: {
        slug: "verify",
        title: "Verification Ticket",
        prompt: [
          "To claim the official **Verified** badge, please send:",
          "1. Your `deathlog.lol` username",
          "2. Link to your social profile (10k+ followers on TikTok, IG, YouTube, or X)",
          "3. Quick proof that you own the account",
        ].join("\n"),
      },
      dl_ticket_support: {
        slug: "support",
        title: "Support Ticket",
        prompt: [
          "Tell us how we can help:",
          "1. Your `deathlog.lol` username",
          "2. Describe your issue or question (screenshots welcome)",
        ].join("\n"),
      },
    };

    const meta = typeMap[id];
    if (!meta) return;

    const guild = interaction.guild;
    if (!guild) return;

    const user = interaction.user;
    const now = Date.now();
    const lastCreated = ticketCooldowns.get(user.id) || 0;
    if (pendingTicketUsers.has(user.id) || now - lastCreated < 60_000) {
      await interaction.reply({
        content: "Please wait a moment before opening another ticket.",
        ephemeral: true,
      });
      return;
    }

    pendingTicketUsers.add(user.id);
    await interaction.deferReply({ ephemeral: true });

    try {
      const ownerTag = `owner:${user.id}`;

      // Prevent duplicate open tickets by the same user
      const existing = guild.channels.cache.find(
        (ch) =>
          ch.type === ChannelType.GuildText &&
          typeof ch.topic === "string" &&
          ch.topic.includes(ownerTag)
      );
      if (existing) {
        await interaction.editReply({
          content: `You already have an open ticket: <#${existing.id}>`,
        });
        return;
      }

      const safeName = user.username
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")
        .slice(0, 14) || user.id.slice(-6);

      const staffRoleIds = [
        process.env.DISCORD_ROLE_STAFF?.trim(),
        process.env.DISCORD_ROLE_DEVELOPER?.trim(),
      ].filter(Boolean);

      const permissionOverwrites = [
        {
          id: guild.roles.everyone.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        },
        {
          id: interaction.client.user.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        },
        ...staffRoleIds.map((roleId) => ({
          id: roleId,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageMessages,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        })),
      ];

      const parentId = interaction.channel?.parentId || undefined;
      const ticketChannel = await guild.channels.create({
        name: `${meta.slug}-${safeName}`,
        type: ChannelType.GuildText,
        parent: parentId,
        topic: `deathlog.lol ${meta.title} | ${ownerTag}`,
        permissionOverwrites,
      });

      const welcomeEmbed = new EmbedBuilder()
        .setColor(0x0a0a0d)
        .setTitle(`deathlog.lol  ·  ${meta.title}`)
        .setDescription(meta.prompt)
        .setFooter({ text: `Opened by @${user.username}` })
        .setTimestamp();

      const closeRow = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("dl_ticket_close")
          .setLabel("Close Ticket")
          .setStyle(ButtonStyle.Secondary)
      );

      await ticketChannel.send({
        content: `<@${user.id}>`,
        embeds: [welcomeEmbed],
        components: [closeRow],
      });

      ticketCooldowns.set(user.id, Date.now());
      await interaction.editReply({
        content: `Ticket created: <#${ticketChannel.id}>`,
      });
    } catch (err) {
      logger.error("Failed to create ticket channel", {
        error: err instanceof Error ? err.message : String(err),
      });
      await interaction.editReply({
        content:
          "Could not create ticket channel. Make sure the bot has **Manage Channels** permission in this server.",
      });
    } finally {
      pendingTicketUsers.delete(user.id);
    }
  };
}
