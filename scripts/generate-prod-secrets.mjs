#!/usr/bin/env node
import crypto from "crypto";

const secret = (bytes = 32) => crypto.randomBytes(bytes).toString("hex");
const gateSlug = `dl-${crypto.randomBytes(8).toString("hex")}`;

console.log("\n=== DEATHLOG.LOL — Fresh Production Secrets ===");
console.log("Copy these into Vercel -> Project Settings -> Environment Variables");
console.log("(and copy DISCORD_BOT_API_SECRET into Railway/Fly for discord-bot/):\n");
console.log(`SESSION_SECRET=${secret(32)}`);
console.log(`ANALYTICS_SALT=${secret(24)}`);
console.log(`DISCORD_BOT_API_SECRET=${secret(32)}`);
console.log(`ADMIN_ACCESS_KEY=${secret(24)}`);
console.log(`ADMIN_GATE_SLUG=${gateSlug}`);
console.log("\nNever commit these values to GitHub.\n");
