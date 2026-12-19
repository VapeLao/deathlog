#!/usr/bin/env node
import fs from "fs";
import path from "path";

const root = process.cwd();

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return {};
  const out = {};
  const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (k) out[k] = v;
  }
  return out;
}

const fileEnv = loadEnvFile(path.join(root, ".env.local"));
const env = { ...fileEnv, ...process.env };

const isSet = (key) => Boolean(env[key] && String(env[key]).trim().length > 0);
const minLen = (key, n) => Boolean(env[key] && String(env[key]).trim().length >= n);

const checks = [
  { group: "Core & Security", key: "DEATHLOG_API_URL", required: true, check: () => isSet("DEATHLOG_API_URL") && String(env.DEATHLOG_API_URL).startsWith("https://") },
  { group: "Core & Security", key: "DATABASE_URL", required: true, check: () => isSet("DATABASE_URL") && String(env.DATABASE_URL).startsWith("postgres") },
  { group: "Core & Security", key: "SESSION_SECRET (>=32 chars)", required: true, check: () => minLen("SESSION_SECRET", 32) },
  { group: "Core & Security", key: "ANALYTICS_SALT (>=16 chars)", required: true, check: () => minLen("ANALYTICS_SALT", 16) },
  { group: "Core & Security", key: "FOUNDER_USERNAMES or FOUNDER_DISCORD_IDS", required: true, check: () => isSet("FOUNDER_USERNAMES") || isSet("FOUNDER_DISCORD_IDS") },
  { group: "Discord Official", key: "DISCORD_CLIENT_ID", required: true, check: () => isSet("DISCORD_CLIENT_ID") },
  { group: "Discord Official", key: "DISCORD_CLIENT_SECRET", required: true, check: () => isSet("DISCORD_CLIENT_SECRET") },
  { group: "Discord Official", key: "DISCORD_BOT_TOKEN", required: true, check: () => isSet("DISCORD_BOT_TOKEN") },
  { group: "Discord Official", key: "DISCORD_GUILD_ID", required: true, check: () => isSet("DISCORD_GUILD_ID") },
  { group: "Discord Official", key: "DISCORD_BOT_API_SECRET (>=24 chars)", required: true, check: () => minLen("DISCORD_BOT_API_SECRET", 24) },
  { group: "Cloud Storage (R2)", key: "R2_ACCOUNT_ID + R2_BUCKET_NAME + R2_PUBLIC_URL", required: false, check: () => isSet("R2_ACCOUNT_ID") && isSet("R2_ACCESS_KEY_ID") && isSet("R2_SECRET_ACCESS_KEY") && isSet("R2_BUCKET_NAME") && isSet("R2_PUBLIC_URL") },
  { group: "Distributed Rate Limit", key: "UPSTASH_REDIS_REST_URL + TOKEN", required: false, check: () => isSet("UPSTASH_REDIS_REST_URL") && isSet("UPSTASH_REDIS_REST_TOKEN") },
  { group: "Email (Resend)", key: "RESEND_API_KEY + EMAIL_FROM", required: false, check: () => isSet("RESEND_API_KEY") && isSet("EMAIL_FROM") },
  { group: "Payments (Stripe)", key: "STRIPE_SECRET_KEY + STRIPE_WEBHOOK_SECRET", required: false, check: () => isSet("STRIPE_SECRET_KEY") && isSet("STRIPE_WEBHOOK_SECRET") },
  { group: "Payments (PayPal)", key: "PAYPAL_CLIENT_ID + PAYPAL_CLIENT_SECRET", required: false, check: () => isSet("PAYPAL_CLIENT_ID") && isSet("PAYPAL_CLIENT_SECRET") },
  { group: "Payments (Crypto)", key: "CRYPTO_BTC_ADDRESS / CRYPTO_LTC_ADDRESS", required: false, check: () => isSet("CRYPTO_BTC_ADDRESS") || isSet("CRYPTO_LTC_ADDRESS") },
  { group: "Google Login", key: "GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET", required: false, check: () => isSet("GOOGLE_CLIENT_ID") && isSet("GOOGLE_CLIENT_SECRET") },
];

console.log("\n=== DEATHLOG.LOL — Production Preflight Report ===\n");

let requiredMissing = 0;
let optionalMissing = 0;

for (const c of checks) {
  const ok = c.check();
  if (ok) {
    console.log(`  [OK]   ${c.group.padEnd(24)} ${c.key}`);
  } else if (c.required) {
    requiredMissing++;
    console.log(`  [FAIL] ${c.group.padEnd(24)} ${c.key}`);
  } else {
    optionalMissing++;
    console.log(`  [WARN] ${c.group.padEnd(24)} ${c.key}`);
  }
}

// Verify .gitignore protects secrets
const gitignore = fs.existsSync(path.join(root, ".gitignore"))
  ? fs.readFileSync(path.join(root, ".gitignore"), "utf8")
  : "";
const gitignoreOk = gitignore.includes(".env") && gitignore.includes(".env*");
console.log(`\n  [${gitignoreOk ? "OK" : "FAIL"}]   Git Hygiene              .gitignore blocks .env files`);
if (!gitignoreOk) requiredMissing++;

console.log(
  `\nSummary: ${requiredMissing} required missing, ${optionalMissing} recommended/optional missing.\n`
);
process.exit(requiredMissing > 0 ? 1 : 0);
