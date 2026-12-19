# DEATHLOG (`deathlog.lol`)

Minimalist obsidian glassmorphism personal profile platform built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **PostgreSQL / Supabase**.

## Features
- **Public Profile (`/` and `/[username]`):** Zero admin UI exposed. Includes Click-to-Enter intro screen, customizable image/video/gradient backgrounds, Canvas particle effects, 5 selectable layouts (`Classic Glass`, `Minimal`, `Centered Monolith`, `Wide Split`, `Compact Dock`), custom badges with hover tooltips, social links, custom cursor, live timezone clock, and a real working audio player with animated equalizer bars.
- **Private Owner Admin (`/admin`):** Protected by server-side `scrypt` authentication + HTTP-only database sessions + CSRF checks. Edit everything with a real-time Desktop/Mobile Live Preview, Save Draft, Publish Now, Version History Restore, Media Uploader, and Privacy-Respecting Visitor Analytics.

## Local Development
```bash
npm install
npm run dev
```
- Public profile: `http://localhost:3000`
- Private admin panel: `http://localhost:3000/admin` (first visit opens the one-time owner account setup)

When `DATABASE_URL` is omitted locally, DEATHLOG automatically persists data in an embedded PostgreSQL engine (`./data/pgdata`) and stores uploaded files in `./storage/uploads`.

## Production Deployment (`deathlog.lol`)
1. Create a **Supabase** project (or any PostgreSQL database) and copy its connection string to `DATABASE_URL`.
2. *(Optional for cloud media)* Create a public bucket `deathlog-media` in Supabase Storage and set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `SUPABASE_STORAGE_BUCKET`.
3. Set `NEXT_PUBLIC_SITE_URL=https://deathlog.lol` and a strong random `ANALYTICS_SALT`.
4. Deploy to Vercel / Railway / VPS and point your `deathlog.lol` DNS A/CNAME records to your deployment with HTTPS enabled.
