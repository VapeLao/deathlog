# DEATHLOG.LOL — Production Launch Checklist

Follow these steps in order to deploy **deathlog.lol** cleanly and securely.

## 1. Generate Fresh Production Secrets
Run locally (never commit the output):
```bash
npm run secrets:generate
```

## 2. Database (PostgreSQL — Neon or Supabase)
1. Create a PostgreSQL database on [Neon](https://neon.tech) or [Supabase](https://supabase.com).
2. Enable automatic daily backups.
3. Copy the pooled connection string into `DATABASE_URL` in Vercel.
4. Copy the provider's CA certificate (PEM, or base64-encoded PEM) into `DATABASE_CA_CERT`. Production TLS is fail-closed and refuses to connect to PostgreSQL without it.
*(All tables and columns migrate automatically on first boot.)*

## 3. Cloud Media Storage (Cloudflare R2)
1. Create an R2 bucket (e.g. `deathlog-media`) and attach a public custom domain (`https://cdn.deathlog.lol`).
2. Create an R2 API Token (Object Read & Write for that bucket).
3. Add `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, and `R2_PUBLIC_URL` to Vercel.

## 4. Distributed Rate-Limiting (Upstash Redis)
1. Create a free Redis database on [Upstash](https://upstash.com).
2. Copy `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` into Vercel.

## 5. Email Recovery & Receipts (Resend)
1. Verify `deathlog.lol` DNS records (SPF/DKIM) on [Resend](https://resend.com).
2. Add `RESEND_API_KEY` and `EMAIL_FROM="DEATHLOG <noreply@deathlog.lol>"` to Vercel.

## 6. Discord Developer Portal & 24/7 Bot Hosting
1. In Discord Developer Portal → **OAuth2 → Redirects**, add:
   - `https://deathlog.lol/api/discord/callback`
   - `https://deathlog.lol/api/auth/oauth/discord/callback`
2. In your Discord server → **Roles**, drag the bot's role **above** `Premium`, `Donator`, `Verified`, `Early`, `Developer`, and `Staff`.
3. Deploy the `discord-bot/` folder to **Railway** (uses `discord-bot/railway.json`), **Fly.io** (`discord-bot/fly.toml`), or a VPS (`pm2 start discord-bot/ecosystem.config.cjs`) with:
   - `DISCORD_BOT_TOKEN`
   - `DISCORD_GUILD_ID`
   - `DEATHLOG_API_URL=https://deathlog.lol`
   - `DISCORD_BOT_API_SECRET` (must match Vercel exactly)

## 7. Payments (Stripe, PayPal, BTC/LTC)
1. **Stripe**: Add `STRIPE_SECRET_KEY` (Live) and create a webhook pointing to `https://deathlog.lol/api/payments/webhooks/stripe` (event: `checkout.session.completed`) → copy `STRIPE_WEBHOOK_SECRET`.
2. **PayPal**: Set `PAYPAL_ENV=live`, `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`.
3. **Crypto**: Set `CRYPTO_BTC_ADDRESS` and `CRYPTO_LTC_ADDRESS`.

## 8. Cloudflare DNS & Proxy
1. Point `deathlog.lol` to Vercel via Cloudflare (proxy ON).
2. Set `TRUST_CLOUDFLARE=true` in Vercel.
3. Add a Cloudflare WAF rate-limit rule on `/api/public/register` and `/studio/api/auth`.

## 9. Final Preflight Verification
```bash
npm run preflight
npm run typecheck
npm test
npm run build
```
