import { Client, Events, GatewayIntentBits, REST, Routes } from "discord.js";
import { loadConfig } from "./utils/config.js";
import { logger } from "./utils/logger.js";
import { createApiClient } from "./services/apiClient.js";
import { startHealthServer } from "./services/healthServer.js";
import { createTicketInteractionHandler, ensureTicketPanel } from "./services/ticketPanel.js";
import { announceNewProfiles } from "./services/profileAnnouncer.js";
import { ensureAutoRoles } from "./services/roleSync.js";
import { syncFullGuild } from "./events/ready.js";
import { createPresenceUpdateHandler } from "./events/presenceUpdate.js";
import { createGuildMemberAddHandler } from "./events/guildMemberAdd.js";
import { createGuildMemberRemoveHandler } from "./events/guildMemberRemove.js";
import { createGuildMemberUpdateHandler } from "./events/guildMemberUpdate.js";

const config = loadConfig();
const api = createApiClient({
  apiUrl: config.apiUrl,
  apiSecret: config.apiSecret,
});

let botReady = false;
let lastSyncAt = null;
let syncedMembersCount = 0;

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildPresences,
  ],
});

async function registerGuildCommands() {
  const rest = new REST({ version: "10" }).setToken(config.botToken);
  await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), {
    body: [],
  });
  logger.info("Cleared Discord slash commands (auto-sync only)", {
    guildId: config.guildId,
  });
}

client.once(Events.ClientReady, async (readyClient) => {
  logger.info("DEATHLOG Discord bot connected", { tag: readyClient.user.tag });

  try {
    await registerGuildCommands();
  } catch (err) {
    logger.error("Failed to clear slash commands", {
      error: err instanceof Error ? err.message : String(err),
    });
  }

  const runSync = async () => {
    try {
      const guild = await readyClient.guilds.fetch(config.guildId);
      await ensureAutoRoles(guild, config);
      const res = await syncFullGuild(guild, { api, config });
      syncedMembersCount = res.synced;
      lastSyncAt = new Date().toISOString();
      botReady = true;
    } catch (err) {
      logger.error("Failed guild sync", {
        guildId: config.guildId,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  };

  await runSync();
  await ensureTicketPanel(readyClient, config);
  await announceNewProfiles(readyClient, { api });
  setInterval(runSync, 5 * 60 * 1000).unref();
  setInterval(() => {
    announceNewProfiles(readyClient, { api }).catch((err) => {
      logger.error("Profile announcer tick failed", {
        error: err instanceof Error ? err.message : String(err),
      });
    });
  }, 60 * 1000).unref();
});

client.on(Events.InteractionCreate, createTicketInteractionHandler(config));
client.on(Events.PresenceUpdate, createPresenceUpdateHandler({ api, config }));
client.on(Events.GuildMemberAdd, createGuildMemberAddHandler({ api, config }));
client.on(Events.GuildMemberRemove, createGuildMemberRemoveHandler({ api, config }));
client.on(Events.GuildMemberUpdate, createGuildMemberUpdateHandler({ api, config }));

client.on(Events.Error, (err) => {
  logger.error("Discord client error", { error: err.message });
});

const healthServer = startHealthServer({
  port: config.healthPort,
  getStatus: () => ({
    ok: botReady && client.isReady(),
    ready: botReady && client.isReady(),
    wsPingMs: client.ws.ping,
    guildId: config.guildId,
    syncedMembersCount,
    lastSyncAt,
    uptimeSec: Math.round(process.uptime()),
  }),
});

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  logger.info("Shutting down DEATHLOG Discord bot", { signal });
  botReady = false;
  healthServer.close();
  try {
    await client.destroy();
  } catch {
    // ignore
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

client.login(config.botToken).catch((err) => {
  logger.error("Failed to login to Discord", {
    error: err instanceof Error ? err.message : String(err),
  });
  process.exit(1);
});
