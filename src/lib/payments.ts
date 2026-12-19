import crypto from "crypto";
import { getDb } from "./db";
import { isEmailConfigured, sendPurchaseReceiptEmail } from "./email";
import type { OfficialBadgeId } from "./member-store";

export type PaymentMethod = "cashapp" | "btc" | "ltc" | "eth" | "sol" | "ticket";

export interface PaymentProductDef {
  id: "premium" | "custom-badge" | "verified-badge" | "donator-badge";
  name: string;
  description: string;
  unitAmountCents: number;
  originalAmountCents?: number;
  grantsPlan?: "premium";
  grantsBadge?: OfficialBadgeId;
  discordRoleEnvKey: string;
}

export const PAYMENT_PRODUCTS: Record<string, PaymentProductDef> = {
  premium: {
    id: "premium",
    name: "deathlog.lol Lifetime Premium",
    description:
      "One-time unlock: 60fps audio-reactive glow, music embeds, animated bios, custom metadata & favicon, all 71 fonts, HD video backgrounds & Premium Discord role.",
    unitAmountCents: 399,
    originalAmountCents: 699,
    grantsPlan: "premium",
    discordRoleEnvKey: "DISCORD_ROLE_PREMIUM",
  },
  "custom-badge": {
    id: "custom-badge",
    name: "Custom Badge",
    description: "Upload your own custom icon and label badge for your deathlog.lol profile + Discord role.",
    unitAmountCents: 499,
    discordRoleEnvKey: "DISCORD_ROLE_CUSTOM_BADGE",
  },
  "verified-badge": {
    id: "verified-badge",
    name: "Verified Badge",
    description: "Official Verified badge on your profile and automatic Verified Discord role.",
    unitAmountCents: 999,
    grantsBadge: "verified",
    discordRoleEnvKey: "DISCORD_ROLE_VERIFIED",
  },
  "donator-badge": {
    id: "donator-badge",
    name: "Donator Badge",
    description: "Support deathlog.lol and receive the animated Donator badge and automatic Discord role.",
    unitAmountCents: 499,
    grantsBadge: "donor",
    discordRoleEnvKey: "DISCORD_ROLE_DONOR",
  },
};

let paymentsSchemaReady = false;

export async function ensurePaymentOrdersTable() {
  if (paymentsSchemaReady) return;
  const db = await getDb();
  await db.query(`
    CREATE TABLE IF NOT EXISTS payment_orders (
      id TEXT PRIMARY KEY,
      member_id TEXT,
      handle TEXT NOT NULL,
      product_id TEXT NOT NULL,
      method TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      currency TEXT NOT NULL DEFAULT 'USD',
      status TEXT NOT NULL DEFAULT 'pending',
      provider_ref TEXT NOT NULL DEFAULT '',
      crypto_address TEXT NOT NULL DEFAULT '',
      crypto_amount TEXT NOT NULL DEFAULT '',
      tx_hash TEXT NOT NULL DEFAULT '',
      discord_role_assigned BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      paid_at TIMESTAMPTZ
    )
  `);
  await db.query("CREATE INDEX IF NOT EXISTS idx_payment_orders_member ON payment_orders(member_id)");
  await db.query("CREATE INDEX IF NOT EXISTS idx_payment_orders_ref ON payment_orders(provider_ref)");
  await db.query(
    "CREATE UNIQUE INDEX IF NOT EXISTS idx_payment_orders_tx_hash_unique ON payment_orders(LOWER(tx_hash)) WHERE status = 'paid' AND tx_hash <> ''"
  );
  paymentsSchemaReady = true;
}

export async function createPaymentOrder(opts: {
  memberId?: string | null;
  handle: string;
  productId: string;
  method: PaymentMethod;
  amountCents: number;
  providerRef?: string;
  cryptoAddress?: string;
  cryptoAmount?: string;
}): Promise<string> {
  await ensurePaymentOrdersTable();
  const db = await getDb();
  const id = `ord_${crypto.randomBytes(10).toString("hex")}`;
  await db.query(
    `INSERT INTO payment_orders (
      id, member_id, handle, product_id, method, amount_cents, status,
      provider_ref, crypto_address, crypto_amount
    ) VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8, $9)`,
    [
      id,
      opts.memberId || null,
      opts.handle.toLowerCase(),
      opts.productId,
      opts.method,
      opts.amountCents,
      opts.providerRef || "",
      opts.cryptoAddress || "",
      opts.cryptoAmount || "",
    ]
  );
  return id;
}

export async function assignDiscordRoleForProduct(
  discordUserId: string,
  productId: string
): Promise<{ assigned: boolean; reason?: string }> {
  const product = PAYMENT_PRODUCTS[productId];
  const botToken = process.env.DISCORD_BOT_TOKEN?.trim();
  const guildId = process.env.DISCORD_GUILD_ID?.trim();
  const roleId = product ? process.env[product.discordRoleEnvKey]?.trim() : "";

  if (!discordUserId || !botToken || !guildId || !roleId) {
    return { assigned: false, reason: "Missing Discord bot token, guild ID, role ID, or linked Discord user." };
  }

  try {
    const res = await fetch(
      `https://discord.com/api/v10/guilds/${encodeURIComponent(guildId)}/members/${encodeURIComponent(discordUserId)}/roles/${encodeURIComponent(roleId)}`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bot ${botToken}`,
          "X-Audit-Log-Reason": `DEATHLOG automatic purchase role (${productId})`,
        },
        cache: "no-store",
      }
    );
    if (res.ok || res.status === 204) {
      return { assigned: true };
    }
    return { assigned: false, reason: `Discord API HTTP ${res.status}` };
  } catch {
    return { assigned: false, reason: "Discord API network error" };
  }
}

export async function fulfillPaidOrder(
  orderId: string,
  extra?: { providerRef?: string; txHash?: string }
): Promise<{ ok: boolean; discordRoleAssigned: boolean; alreadyPaid?: boolean }> {
  await ensurePaymentOrdersTable();
  const db = await getDb();

  // Atomically claim the order (pending -> paid) before granting any perks to eliminate TOCTOU race conditions
  const claimRes = await db.query<{
    id: string;
    member_id: string | null;
    handle: string;
    product_id: string;
    status: string;
  }>(
    `UPDATE payment_orders
     SET status = 'paid',
         paid_at = NOW(),
         provider_ref = COALESCE(NULLIF($2, ''), provider_ref),
         tx_hash = COALESCE(NULLIF($3, ''), tx_hash)
     WHERE id = $1 AND status = 'pending'
     RETURNING id, member_id, handle, product_id, status`,
    [orderId, extra?.providerRef || "", extra?.txHash || ""]
  );
  const order = claimRes.rows[0];
  if (!order) {
    const existing = await db.query<{ status: string }>(
      "SELECT status FROM payment_orders WHERE id = $1 LIMIT 1",
      [orderId]
    );
    if (existing.rows[0]?.status === "paid") {
      return { ok: true, discordRoleAssigned: true, alreadyPaid: true };
    }
    return { ok: false, discordRoleAssigned: false };
  }

  const product = PAYMENT_PRODUCTS[order.product_id];
  if (!product) return { ok: false, discordRoleAssigned: false };

  // Find target member by member_id or username/slug
  const memberRes = await db.query<{
    id: string;
    username: string;
    email: string | null;
    official_badges: string[] | string | null;
    discord_verified_id: string | null;
  }>(
    order.member_id
      ? "SELECT id, username, email, official_badges, discord_verified_id FROM member_accounts WHERE id = $1 LIMIT 1"
      : "SELECT id, username, email, official_badges, discord_verified_id FROM member_accounts WHERE LOWER(username) = LOWER($1) OR LOWER(profile_slug) = LOWER($1) LIMIT 1",
    [order.member_id || order.handle]
  );
  const member = memberRes.rows[0];

  let discordRoleAssigned = false;

  if (member) {
    if (product.grantsPlan === "premium") {
      await db.query(
        "UPDATE member_accounts SET plan = 'premium', max_storage_mb = 25, updated_at = NOW() WHERE id = $1",
        [member.id]
      );
    }

    if (product.grantsBadge) {
      const currentBadges: string[] = Array.isArray(member.official_badges)
        ? member.official_badges
        : typeof member.official_badges === "string"
          ? JSON.parse(member.official_badges || "[]")
          : [];
      if (!currentBadges.includes(product.grantsBadge)) {
        const nextBadges = [...currentBadges, product.grantsBadge];
        await db.query(
          "UPDATE member_accounts SET official_badges = $1::jsonb, updated_at = NOW() WHERE id = $2",
          [JSON.stringify(nextBadges), member.id]
        );
      }
    }

    if (member.discord_verified_id) {
      const roleResult = await assignDiscordRoleForProduct(
        member.discord_verified_id,
        order.product_id
      );
      discordRoleAssigned = roleResult.assigned;
    }

    if (member.email && isEmailConfigured()) {
      void sendPurchaseReceiptEmail({
        to: member.email,
        username: member.username,
        productLabel: product.name,
        amountFormatted: `$${(product.unitAmountCents / 100).toFixed(2)} USD`,
        provider: extra?.txHash ? "Crypto" : "Online Payment",
        orderId,
      }).catch(() => {});
    }
  }

  await db.query(
    `UPDATE payment_orders
     SET discord_role_assigned = $2
     WHERE id = $1`,
    [orderId, discordRoleAssigned]
  );

  return { ok: true, discordRoleAssigned };
}

export async function fetchLiveCryptoAmount(
  coin: "btc" | "ltc" | "eth" | "sol",
  usdAmount: number
): Promise<{ cryptoAmount: string; usdRate: number }> {
  const cgMap = { btc: "bitcoin", ltc: "litecoin", eth: "ethereum", sol: "solana" } as const;
  const fallbackRates = { btc: 92000, ltc: 105, eth: 2800, sol: 145 };
  const decimals = coin === "btc" || coin === "eth" ? 6 : 4;
  try {
    const cgId = cgMap[coin];
    const res = await fetch(
      `https://api.coingecko.com/api/v3/simple/price?ids=${cgId}&vs_currencies=usd`,
      { next: { revalidate: 120 } }
    );
    if (res.ok) {
      const json = (await res.json()) as Record<string, { usd?: number }>;
      const rate = json?.[cgId]?.usd;
      if (typeof rate === "number" && rate > 0) {
        return {
          cryptoAmount: (usdAmount / rate).toFixed(decimals),
          usdRate: rate,
        };
      }
    }
  } catch {
    // fallback below
  }
  const rate = fallbackRates[coin];
  return {
    cryptoAmount: (usdAmount / rate).toFixed(decimals),
    usdRate: rate,
  };
}
