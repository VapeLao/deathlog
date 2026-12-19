# DEATHLOG Official Discord Bot (`discord.js v14`)

Always-on Node.js service that synchronizes live Discord status, Spotify playback, game activities, Server Boosters, official badges, and mandatory server membership with **https://deathlog.lol**.

## 1. Discord Developer Portal Setup

1. Open [Discord Developer Portal](https://discord.com/developers/applications) → select your **DEATHLOG** app.
2. **OAuth2 → Redirects**:
   - Production: `https://deathlog.lol/api/discord/callback`
   - Login/Signup OAuth: `https://deathlog.lol/api/auth/oauth/discord/callback`
   - Local dev: `http://localhost:3000/api/discord/callback`
3. **Bot → Privileged Gateway Intents** (enable BOTH):
   - **SERVER MEMBERS INTENT**
   - **PRESENCE INTENT**
4. **OAuth2 → URL Generator** to invite the bot to your official server:
   - Scopes: `bot`, `applications.commands`
   - Bot Permissions: `Create Instant Invite` (required for `guilds.join` auto-join!), `Manage Roles` (optional for role sync), `View Channels`.

## 2. Environment Variables

Copy `.env.example` → `.env` and fill in:
- `DISCORD_BOT_TOKEN`
- `DISCORD_CLIENT_ID`
- `DISCORD_GUILD_ID`
- `DEATHLOG_API_URL=https://deathlog.lol`
- `DISCORD_BOT_API_SECRET` (same 32+ char secret set on Vercel)

## 3. Run Locally

```bash
cd discord-bot
npm install
npm start
```

Health check endpoint: `GET http://localhost:8080/health` (returns HTTP 200 when Discord WS + initial guild sync are ready).

## 4. Production Deployment (Railway / Render / Fly.io / VPS)

This bot requires a persistent WebSocket connection and **cannot** run inside Vercel serverless functions.

### Railway / Render / Fly.io (Recommended)
1. Point a new service at the `discord-bot/` directory (uses `Dockerfile` or `npm start`).
2. Set the environment variables listed in `.env.example`.
3. Configure Health Check path: `/health` on port `8080`.
4. Set Restart Policy: **Always / On Failure**.

### VPS with PM2
```bash
cd discord-bot
npm ci --omit=dev
pm2 start src/index.js --name deathlog-bot --max-memory-restart 300M
pm2 save && pm2 startup
```
