import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildDiscordAuthorizeUrl,
  checkUserInDiscordGuild,
  resolveDiscordGuildMembership,
} from "../src/lib/discord-oauth.ts";

const TARGET_GUILD_ID = "1577757656557297684";
const OTHER_GUILD_ID = "999999999999999999";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

test("buildDiscordAuthorizeUrl includes guilds scope", () => {
  const urlNoEmail = new URL(
    buildDiscordAuthorizeUrl({
      clientId: "1580375076300132475",
      redirectUri: "http://localhost:3000/api/discord/callback",
      state: "test-state",
      includeEmail: false,
    })
  );
  const scopesNoEmail = (urlNoEmail.searchParams.get("scope") || "").split(" ");
  assert.ok(scopesNoEmail.includes("identify"));
  assert.ok(scopesNoEmail.includes("guilds"));
  assert.ok(scopesNoEmail.includes("guilds.join"));

  const urlWithEmail = new URL(
    buildDiscordAuthorizeUrl({
      clientId: "1580375076300132475",
      redirectUri: "http://localhost:3000/api/auth/oauth/discord/callback",
      state: "test-state",
      includeEmail: true,
    })
  );
  const scopesWithEmail = (urlWithEmail.searchParams.get("scope") || "").split(" ");
  assert.ok(scopesWithEmail.includes("identify"));
  assert.ok(scopesWithEmail.includes("email"));
  assert.ok(scopesWithEmail.includes("guilds"));
  assert.ok(scopesWithEmail.includes("guilds.join"));
});

test("member of target guild -> inGuild true", async () => {
  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    assert.ok(url.endsWith("/users/@me/guilds"));
    return jsonResponse([
      { id: OTHER_GUILD_ID, name: "Other" },
      { id: TARGET_GUILD_ID, name: "DEATHLOG" },
    ]);
  };

  const res = await resolveDiscordGuildMembership(
    {
      accessToken: "fake-token",
      userId: "123456789012345678",
      guildId: TARGET_GUILD_ID,
      retryDelayMs: 0,
    },
    mockFetch
  );

  assert.equal(res.inGuild, true);
  assert.equal(res.pendingJoin, false);
  assert.equal(res.alreadyMember, true);
  assert.equal(res.checkOk, true);
});

test("non-member (empty guild list) -> inGuild false", async () => {
  const mockFetch: typeof fetch = async () => jsonResponse([]);

  const res = await resolveDiscordGuildMembership(
    {
      accessToken: "fake-token",
      userId: "123456789012345678",
      guildId: TARGET_GUILD_ID,
      retryDelayMs: 0,
    },
    mockFetch
  );

  assert.equal(res.inGuild, false);
  assert.equal(res.pendingJoin, false);
  assert.equal(res.checkOk, true);
});

test("member of a different guild only -> inGuild false", async () => {
  const mockFetch: typeof fetch = async () =>
    jsonResponse([{ id: OTHER_GUILD_ID, name: "Unrelated Server" }]);

  const check = await checkUserInDiscordGuild(
    {
      accessToken: "fake-token",
      guildId: TARGET_GUILD_ID,
      retryDelayMs: 0,
    },
    mockFetch
  );

  assert.equal(check.ok, true);
  assert.equal(check.inGuild, false);
});

test("429 rate limit and 5xx errors do not throw or break login", async () => {
  let calls = 0;
  const mock429Then503: typeof fetch = async () => {
    calls++;
    if (calls === 1) return jsonResponse({ retry_after: 0.01 }, 429);
    return jsonResponse({ message: "Internal Server Error" }, 503);
  };

  const res = await resolveDiscordGuildMembership(
    {
      accessToken: "fake-token",
      userId: "123456789012345678",
      guildId: TARGET_GUILD_ID,
      maxAttempts: 2,
      retryDelayMs: 0,
    },
    mock429Then503
  );

  assert.equal(calls, 2);
  assert.equal(res.inGuild, false);
  assert.equal(res.checkOk, false);
  assert.equal(res.errorCode, "discord_error");
});

test("guilds.join without confirmation stays inGuild=false & pendingJoin=true", async () => {
  const calls: string[] = [];
  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = (init?.method || "GET").toUpperCase();
    calls.push(`${method} ${url}`);

    if (method === "GET" && url.endsWith("/users/@me/guilds")) {
      // Guild not visible yet in both initial and follow-up check
      return jsonResponse([{ id: OTHER_GUILD_ID }]);
    }
    if (method === "PUT" && url.includes(`/guilds/${TARGET_GUILD_ID}/members/`)) {
      return new Response(null, { status: 201 });
    }
    return jsonResponse({}, 404);
  };

  const res = await resolveDiscordGuildMembership(
    {
      accessToken: "fake-token",
      userId: "123456789012345678",
      guildId: TARGET_GUILD_ID,
      botToken: "fake-bot-token",
      retryDelayMs: 0,
    },
    mockFetch
  );

  assert.equal(res.joinAttempted, true);
  assert.equal(res.joinOk, true);
  assert.equal(res.inGuild, false);
  assert.equal(res.pendingJoin, true);
  assert.equal(calls.length, 3);
});

test("guilds.join confirmed by follow-up /users/@me/guilds -> inGuild=true", async () => {
  let guildsCalls = 0;
  const mockFetch: typeof fetch = async (input, init) => {
    const url = String(input);
    const method = (init?.method || "GET").toUpperCase();

    if (method === "GET" && url.endsWith("/users/@me/guilds")) {
      guildsCalls++;
      return guildsCalls === 1
        ? jsonResponse([])
        : jsonResponse([{ id: TARGET_GUILD_ID }]);
    }
    if (method === "PUT" && url.includes(`/guilds/${TARGET_GUILD_ID}/members/`)) {
      return new Response(null, { status: 201 });
    }
    return jsonResponse({}, 404);
  };

  const res = await resolveDiscordGuildMembership(
    {
      accessToken: "fake-token",
      userId: "123456789012345678",
      guildId: TARGET_GUILD_ID,
      botToken: "fake-bot-token",
      retryDelayMs: 0,
    },
    mockFetch
  );

  assert.equal(res.joinAttempted, true);
  assert.equal(res.inGuild, true);
  assert.equal(res.pendingJoin, false);
});

test("members-only profile wall remains enforced for unauthenticated guests", () => {
  const pageSrc = fs.readFileSync(
    path.join(process.cwd(), "src", "app", "[username]", "page.tsx"),
    "utf8"
  );
  assert.ok(
    !pageSrc.includes("ProfileLockGate"),
    "Verified profiles must be publicly viewable without login wall"
  );
  assert.ok(
    pageSrc.includes("resolved.isMember && resolved.discordServerPaused"),
    "Unactivated or non-guild member profiles must not appear until verified with Discord"
  );
});
