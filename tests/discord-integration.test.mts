import test from "node:test";
import assert from "node:assert/strict";
import {
  buildDiscordAuthorizeUrl,
  exchangeDiscordCode,
  fetchDiscordIdentity,
  generateOAuthState,
  joinOfficialDiscordServer,
  verifyOAuthState,
} from "../src/lib/discord-oauth.ts";

test("1. OAuth authorization URL uses official Discord endpoint and required scopes", () => {
  const state = generateOAuthState();
  assert.ok(state.length >= 32);

  const authUrl = buildDiscordAuthorizeUrl({
    clientId: "123456789012345678",
    redirectUri: "https://deathlog.lol/api/discord/callback",
    state,
  });

  const parsed = new URL(authUrl);
  assert.equal(parsed.origin + parsed.pathname, "https://discord.com/api/oauth2/authorize");
  assert.equal(parsed.searchParams.get("client_id"), "123456789012345678");
  assert.equal(parsed.searchParams.get("redirect_uri"), "https://deathlog.lol/api/discord/callback");
  assert.equal(parsed.searchParams.get("response_type"), "code");
  assert.equal(parsed.searchParams.get("scope"), "identify guilds.join");
  assert.equal(parsed.searchParams.get("state"), state);
});

test("2. OAuth state validation prevents CSRF tampering", () => {
  const state = generateOAuthState();
  assert.equal(verifyOAuthState(state, state), true);
  assert.equal(verifyOAuthState(state, state + "x"), false);
  assert.equal(verifyOAuthState("", state), false);
  assert.equal(verifyOAuthState("short", "other"), false);
});

test("3. Code exchange & user identification parse Discord profile accurately", async () => {
  const mockTokenFetch = async (url: string | URL | Request, init?: RequestInit) => {
    assert.equal(url, "https://discord.com/api/v10/oauth2/token");
    assert.equal(init?.method, "POST");
    return new Response(
      JSON.stringify({
        access_token: "user_oauth_token_abc",
        token_type: "Bearer",
        scope: "identify guilds.join",
      }),
      { status: 200 }
    );
  };

  const token = await exchangeDiscordCode(
    {
      code: "auth_code_123",
      clientId: "cid",
      clientSecret: "csec",
      redirectUri: "https://deathlog.lol/api/discord/callback",
    },
    mockTokenFetch as typeof fetch
  );
  assert.equal(token.accessToken, "user_oauth_token_abc");

  const mockUserFetch = async (url: string | URL | Request, init?: RequestInit) => {
    assert.equal(url, "https://discord.com/api/v10/users/@me");
    assert.equal((init?.headers as Record<string, string>)?.Authorization, "Bearer user_oauth_token_abc");
    return new Response(
      JSON.stringify({
        id: "1333116759305093250",
        username: "deathlog_user",
        global_name: "Deathlog User",
        avatar: "a_animatedhash",
      }),
      { status: 200 }
    );
  };

  const id = await fetchDiscordIdentity(token.accessToken, mockUserFetch as typeof fetch);
  assert.equal(id.id, "1333116759305093250");
  assert.equal(id.username, "deathlog_user");
  assert.equal(
    id.avatarUrl,
    "https://cdn.discordapp.com/avatars/1333116759305093250/a_animatedhash.gif?size=256"
  );
});

test("4. Automatic server join handles 201 new join, 204 existing member, 429 retry & 403 permission error", async () => {
  // New member join (201 Created)
  const joinNew = await joinOfficialDiscordServer(
    {
      guildId: "999888777666555444",
      userId: "1333116759305093250",
      botToken: "bot_tok",
      userAccessToken: "user_tok",
    },
    async (url: string | URL | Request, init?: RequestInit) => {
      assert.equal(
        url,
        "https://discord.com/api/v10/guilds/999888777666555444/members/1333116759305093250"
      );
      assert.equal(init?.method, "PUT");
      assert.equal((init?.headers as Record<string, string>)?.Authorization, "Bot bot_tok");
      assert.deepEqual(JSON.parse(String(init?.body ?? "{}")), { access_token: "user_tok" });
      return new Response(null, { status: 201 });
    }
  );
  assert.deepEqual(joinNew, { ok: true, inGuild: true, alreadyMember: false, status: 201 });

  // Existing member (204 No Content)
  const joinExisting = await joinOfficialDiscordServer(
    {
      guildId: "999888777666555444",
      userId: "1333116759305093250",
      botToken: "bot_tok",
      userAccessToken: "user_tok",
    },
    async () => new Response(null, { status: 204 })
  );
  assert.deepEqual(joinExisting, { ok: true, inGuild: true, alreadyMember: true, status: 204 });

  // Transient 429 rate limit followed by 201 recovery
  let rateCalls = 0;
  const joinRecovered = await joinOfficialDiscordServer(
    {
      guildId: "999888777666555444",
      userId: "1333116759305093250",
      botToken: "bot_tok",
      userAccessToken: "user_tok",
      maxAttempts: 3,
    },
    async () => {
      rateCalls++;
      if (rateCalls === 1) {
        return new Response(JSON.stringify({ retry_after: 0.05 }), { status: 429 });
      }
      return new Response(null, { status: 201 });
    }
  );
  assert.equal(joinRecovered.ok, true);
  assert.equal(rateCalls, 2);

  // Bot permission failure (403)
  const joinPermError = await joinOfficialDiscordServer(
    {
      guildId: "999888777666555444",
      userId: "1333116759305093250",
      botToken: "bot_tok",
      userAccessToken: "user_tok",
    },
    async () => new Response(null, { status: 403 })
  );
  assert.equal(joinPermError.ok, false);
  assert.equal(joinPermError.errorCode, "permission_denied");
});

test("5. Live Next.js Discord endpoints fail closed without auth / bot secret", async () => {
  const statusRes = await fetch("http://localhost:3000/api/discord/status");
  assert.equal(statusRes.status, 401);

  const authRes = await fetch("http://localhost:3000/api/discord/authorize", {
    redirect: "manual",
  });
  assert.equal(authRes.status, 307);
  assert.ok(authRes.headers.get("location")?.includes("/login"));

  const botSyncRes = await fetch("http://localhost:3000/api/bot/presence-sync", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer wrong-token" },
    body: JSON.stringify({ items: [] }),
  });
  if (botSyncRes.status !== 401 && botSyncRes.status !== 503) {
    assert.fail(`Expected 401 or 503, got ${botSyncRes.status}`);
  }

  const botVerifyRes = await fetch("http://localhost:3000/api/bot/verify-discord", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer wrong-token" },
    body: JSON.stringify({ code: "DL-123456", discordUserId: "1333116759305093250" }),
  });
  if (botVerifyRes.status !== 401 && botVerifyRes.status !== 503) {
    assert.fail(`Expected 401 or 503, got ${botVerifyRes.status}`);
  }
});
