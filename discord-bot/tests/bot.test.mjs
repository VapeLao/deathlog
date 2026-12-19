import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/utils/config.js";
import { buildPresenceItem, extractRoleBadges } from "../src/services/presenceMapper.js";
import { createApiClient } from "../src/services/apiClient.js";

test("loadConfig validates required env vars and rejects short secrets", () => {
  assert.throws(() => loadConfig({}), /Missing or invalid required environment variables/);
  assert.throws(
    () =>
      loadConfig({
        DISCORD_BOT_TOKEN: "tok",
        DISCORD_CLIENT_ID: "123",
        DISCORD_GUILD_ID: "456",
        DEATHLOG_API_URL: "https://deathlog.lol",
        DISCORD_BOT_API_SECRET: "short",
      }),
    /DISCORD_BOT_API_SECRET/
  );

  const cfg = loadConfig({
    DISCORD_BOT_TOKEN: "bot-token",
    DISCORD_CLIENT_ID: "111222333444555666",
    DISCORD_GUILD_ID: "999888777666555444",
    DEATHLOG_API_URL: "https://deathlog.lol/",
    DISCORD_BOT_API_SECRET: "super-secret-token-value-1234",
  });
  assert.equal(cfg.apiUrl, "https://deathlog.lol");
  assert.equal(cfg.batchSize, 50);
});

test("buildPresenceItem maps Spotify, game activity, decoration, boost & role badges", () => {
  const roleCache = new Map([
    ["r1", { id: "r1", name: "Developer" }],
    ["r2", { id: "r2", name: "Verified" }],
  ]);
  const mockMember = {
    id: "1333116759305093250",
    displayName: "Alex",
    premiumSince: new Date("2026-01-01T00:00:00Z"),
    roles: { cache: roleCache },
    user: {
      id: "1333116759305093250",
      username: "alexdev",
      globalName: "Alex",
      displayAvatarURL: () => "https://cdn.discordapp.com/avatars/1333/a.png",
      avatarDecorationURL: () => "https://cdn.discordapp.com/avatar-decoration-presets/dec.png",
    },
  };

  const mockPresence = {
    status: "dnd",
    activities: [
      { type: 4, state: "shipping v2", emoji: { name: "🔥" } },
      {
        type: 2,
        name: "Spotify",
        syncId: "track123",
        details: "After Hours",
        state: "The Weeknd",
        assets: { largeImage: "spotify:ab67616d0000b273", largeText: "After Hours" },
        timestamps: { start: 1700000000000, end: 1700000200000 },
      },
      {
        type: 0,
        name: "Visual Studio Code",
        applicationId: "383226320970055681",
        details: "Editing index.js",
        state: "Workspace: deathlog",
        assets: { largeImage: "vscode_icon" },
      },
    ],
  };

  const item = buildPresenceItem(mockMember, mockPresence, {}, true);
  assert.equal(item.isInGuild, true);
  assert.equal(item.isBoosting, true);
  assert.deepEqual(new Set(item.roleBadges), new Set(["developer", "verified", "booster"]));
  assert.equal(item.presence.ok, true);
  assert.equal(item.presence.status, "dnd");
  assert.equal(item.presence.spotify.song, "After Hours");
  assert.equal(item.presence.spotify.artist, "The Weeknd");
  assert.equal(item.presence.spotify.albumArtUrl, "https://i.scdn.co/image/ab67616d0000b273");
  assert.equal(item.presence.activity.name, "Visual Studio Code");
  assert.equal(
    item.presence.avatarDecorationUrl,
    "https://cdn.discordapp.com/avatar-decoration-presets/dec.png"
  );
});

test("buildPresenceItem marks isInGuild=false and presence.ok=false when member leaves", () => {
  const mockMember = {
    id: "1333116759305093250",
    user: { id: "1333116759305093250", username: "leaver" },
  };
  const left = buildPresenceItem(mockMember, null, {}, false);
  assert.equal(left.isInGuild, false);
  assert.equal(left.isBoosting, false);
  assert.equal(left.presence.ok, false);
  assert.equal(left.presence.status, "offline");
  assert.deepEqual(extractRoleBadges(mockMember, {}), []);
});

test("apiClient sends Bearer auth and retries transient 429 / 500 errors", async () => {
  let calls = 0;
  const mockFetch = async (url, init) => {
    calls++;
    assert.equal(init.headers.Authorization, "Bearer test-secret-1234567890");
    assert.ok(url.endsWith("/api/bot/presence-sync"));
    if (calls === 1) {
      return new Response(JSON.stringify({ error: "rate limited" }), {
        status: 429,
        headers: { "retry-after": "0.05" },
      });
    }
    if (calls === 2) {
      return new Response(JSON.stringify({ error: "temporary" }), { status: 502 });
    }
    return new Response(JSON.stringify({ ok: true, updated: 1 }), { status: 200 });
  };

  const api = createApiClient({
    apiUrl: "https://deathlog.lol",
    apiSecret: "test-secret-1234567890",
    fetchImpl: mockFetch,
    maxRetries: 4,
  });

  const res = await api.syncPresences([{ discordUserId: "1333116759305093250", presence: { ok: true } }]);
  assert.equal(res.ok, true);
  assert.equal(calls, 3);
});
