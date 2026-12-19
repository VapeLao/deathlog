import { NextRequest, NextResponse } from "next/server";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { ensurePaymentOrdersTable, fulfillPaidOrder } from "@/lib/payments";
import { checkDistributedRateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function verifyOnChainTx(
  coin: "btc" | "ltc" | "eth" | "sol",
  txHash: string,
  expectedAddress: string,
  expectedAmountCoin: number,
  orderCreatedAtSec: number
): Promise<{ confirmed: boolean; reason?: string }> {
  const cleanHash = txHash.trim();
  if (!Number.isFinite(expectedAmountCoin) || expectedAmountCoin <= 0) {
    return { confirmed: false, reason: "Invalid order amount." };
  }
  const minAllowedTimeSec = Math.max(0, orderCreatedAtSec - 120);

  try {
    if (coin === "btc") {
      if (!/^[a-fA-F0-9]{64}$/.test(cleanHash)) {
        return { confirmed: false, reason: "Enter a valid 64-character BTC TXID." };
      }
      const res = await fetch(`https://blockstream.info/api/tx/${cleanHash}`, { cache: "no-store" });
      if (!res.ok) return { confirmed: false, reason: "BTC transaction not detected on-chain yet." };
      const tx = (await res.json()) as {
        status?: { confirmed?: boolean; block_time?: number };
        vout?: { scriptpubkey_address?: string; value?: number }[];
      };
      if (!tx.status?.confirmed) {
        return { confirmed: false, reason: "BTC transaction needs at least 1 confirmation on-chain." };
      }
      if (!tx.status.block_time || tx.status.block_time < minAllowedTimeSec) {
        return { confirmed: false, reason: "BTC transaction predates this order." };
      }
      const expectedSats = Math.floor(expectedAmountCoin * 1e8 * 0.95);
      const matched = (tx.vout || []).some(
        (o) => o.scriptpubkey_address === expectedAddress && (o.value || 0) >= expectedSats
      );
      return matched
        ? { confirmed: true }
        : { confirmed: false, reason: "BTC transaction does not match wallet address or amount." };
    }

    if (coin === "ltc") {
      if (!/^[a-fA-F0-9]{64}$/.test(cleanHash)) {
        return { confirmed: false, reason: "Enter a valid 64-character LTC TXID." };
      }
      const res = await fetch(`https://api.blockcypher.com/v1/ltc/main/txs/${cleanHash}`, {
        cache: "no-store",
      });
      if (!res.ok) return { confirmed: false, reason: "LTC transaction not detected on-chain yet." };
      const tx = (await res.json()) as {
        confirmations?: number;
        confirmed?: string;
        outputs?: { addresses?: string[]; value?: number }[];
      };
      if (!tx.confirmations || tx.confirmations < 1) {
        return { confirmed: false, reason: "LTC transaction needs at least 1 confirmation on-chain." };
      }
      const confirmedSec = tx.confirmed ? Math.floor(Date.parse(tx.confirmed) / 1000) : 0;
      if (!confirmedSec || confirmedSec < minAllowedTimeSec) {
        return { confirmed: false, reason: "LTC transaction predates this order." };
      }
      const expectedLitoshis = Math.floor(expectedAmountCoin * 1e8 * 0.95);
      const matched = (tx.outputs || []).some(
        (o) =>
          Array.isArray(o.addresses) &&
          o.addresses.includes(expectedAddress) &&
          (o.value || 0) >= expectedLitoshis
      );
      return matched
        ? { confirmed: true }
        : { confirmed: false, reason: "LTC transaction does not match wallet address or amount." };
    }

    if (coin === "eth") {
      if (!/^0x[a-fA-F0-9]{64}$/.test(cleanHash)) {
        return { confirmed: false, reason: "Enter a valid ETH transaction hash starting with 0x." };
      }
      const [txRes, receiptRes] = await Promise.all([
        fetch("https://ethereum-rpc.publicnode.com", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 1,
            method: "eth_getTransactionByHash",
            params: [cleanHash],
          }),
          cache: "no-store",
        }),
        fetch("https://ethereum-rpc.publicnode.com", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jsonrpc: "2.0",
            id: 2,
            method: "eth_getTransactionReceipt",
            params: [cleanHash],
          }),
          cache: "no-store",
        }),
      ]);

      const txData = (await txRes.json().catch(() => null)) as {
        result?: { to?: string; value?: string; blockNumber?: string | null };
      } | null;
      const receiptData = (await receiptRes.json().catch(() => null)) as {
        result?: { status?: string; blockNumber?: string | null };
      } | null;

      if (!txData?.result?.to || !receiptData?.result?.blockNumber) {
        return { confirmed: false, reason: "ETH transaction is not confirmed on-chain yet." };
      }
      if (receiptData.result.status !== "0x1") {
        return { confirmed: false, reason: "ETH transaction failed or was reverted on-chain." };
      }

      const blockRes = await fetch("https://ethereum-rpc.publicnode.com", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 3,
          method: "eth_getBlockByNumber",
          params: [receiptData.result.blockNumber, false],
        }),
        cache: "no-store",
      });
      const blockData = (await blockRes.json().catch(() => null)) as {
        result?: { timestamp?: string };
      } | null;
      const blockTimeSec = blockData?.result?.timestamp ? parseInt(blockData.result.timestamp, 16) : 0;
      if (!blockTimeSec || blockTimeSec < minAllowedTimeSec) {
        return { confirmed: false, reason: "ETH transaction predates this order." };
      }

      const toMatches = txData.result.to.toLowerCase() === expectedAddress.toLowerCase();
      const wei = BigInt(txData.result.value || "0x0");
      const minWei = BigInt(Math.floor(expectedAmountCoin * 1e9 * 0.95)) * BigInt(1e9);
      return toMatches && wei >= minWei
        ? { confirmed: true }
        : { confirmed: false, reason: "ETH transaction does not match wallet address or amount." };
    }

    if (coin === "sol") {
      if (!/^[1-9A-HJ-NP-Za-km-z]{64,96}$/.test(cleanHash)) {
        return { confirmed: false, reason: "Enter a valid Solana transaction signature." };
      }
      const res = await fetch("https://api.mainnet-beta.solana.com", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "getTransaction",
          params: [
            cleanHash,
            { encoding: "jsonParsed", commitment: "finalized", maxSupportedTransactionVersion: 0 },
          ],
        }),
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as {
        result?: {
          blockTime?: number | null;
          meta?: { err?: unknown; preBalances?: number[]; postBalances?: number[] };
          transaction?: { message?: { accountKeys?: Array<{ pubkey?: string } | string> } };
        };
      } | null;
      if (!data?.result || data.result.meta?.err) {
        return { confirmed: false, reason: "SOL transaction not finalized on-chain yet." };
      }
      if (!data.result.blockTime || data.result.blockTime < minAllowedTimeSec) {
        return { confirmed: false, reason: "SOL transaction predates this order." };
      }
      const keys = (data.result.transaction?.message?.accountKeys || []).map((k) =>
        typeof k === "string" ? k : k.pubkey || ""
      );
      const idx = keys.findIndex((k) => k === expectedAddress);
      if (idx === -1) {
        return { confirmed: false, reason: "SOL transaction does not match wallet address." };
      }
      const pre = data.result.meta?.preBalances?.[idx] ?? 0;
      const post = data.result.meta?.postBalances?.[idx] ?? 0;
      const minLamports = Math.floor(expectedAmountCoin * 1e9 * 0.95);
      return post - pre >= minLamports
        ? { confirmed: true }
        : { confirmed: false, reason: "SOL received amount is lower than required." };
    }

    return { confirmed: false, reason: "Unsupported coin." };
  } catch {
    return {
      confirmed: false,
      reason: "Could not verify automatically right now — open a Purchase ticket in Discord with your TXID.",
    };
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin." }, { status: 403 });
  }
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Sign in to confirm your order." }, { status: 401 });
  }
  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`crypto-confirm:${member.id}:${ip}`, 12, 10 * 60_000))) {
    return NextResponse.json({ error: "Too many verification attempts." }, { status: 429 });
  }

  await ensurePaymentOrdersTable();
  const body = (await req.json().catch(() => null)) as {
    orderId?: string;
    txHash?: string;
  } | null;

  const orderId = typeof body?.orderId === "string" ? body.orderId.trim() : "";
  const txHash = typeof body?.txHash === "string" ? body.txHash.trim() : "";
  if (!orderId || !txHash) {
    return NextResponse.json({ error: "Missing orderId or payment proof." }, { status: 400 });
  }

  const db = await getDb();
  const res = await db.query<{
    id: string;
    member_id: string | null;
    method: string;
    status: string;
    crypto_address: string;
    crypto_amount: string;
    created_at: string;
  }>(
    "SELECT id, member_id, method, status, crypto_address, crypto_amount, created_at FROM payment_orders WHERE id = $1 LIMIT 1",
    [orderId]
  );
  const order = res.rows[0];
  if (!order || order.member_id !== member.id) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  if (order.status === "paid") {
    return NextResponse.json({ ok: true, paid: true, discordRoleAssigned: true });
  }

  // Cash App proof submission -> stores receipt/tag & directs user to Discord Purchase ticket
  if (order.method === "cashapp") {
    await db.query(
      `UPDATE payment_orders SET tx_hash = $2 WHERE id = $1 AND status = 'pending'`,
      [order.id, txHash.slice(0, 120)]
    );
    return NextResponse.json({
      ok: true,
      paid: false,
      pendingTicket: true,
      message:
        "Cash App receipt saved! Open a Purchase ticket in our Discord server with your screenshot so Staff activates it instantly.",
      discordUrl: "https://discord.gg/rJCVxDmkm",
    });
  }

  if (order.method !== "btc" && order.method !== "ltc" && order.method !== "eth" && order.method !== "sol") {
    return NextResponse.json({ error: "Unsupported payment method for auto-verify." }, { status: 400 });
  }

  // Prevent TXID replay across orders
  const replayRes = await db.query<{ id: string }>(
    `SELECT id FROM payment_orders WHERE LOWER(tx_hash) = LOWER($1) AND status = 'paid' LIMIT 1`,
    [txHash]
  );
  if (replayRes.rows.length > 0) {
    return NextResponse.json(
      { error: "This transaction has already been redeemed." },
      { status: 409 }
    );
  }

  const orderCreatedSec = Math.floor(new Date(order.created_at).getTime() / 1000);
  const check = await verifyOnChainTx(
    order.method,
    txHash,
    order.crypto_address,
    Number(order.crypto_amount),
    orderCreatedSec
  );
  if (!check.confirmed) {
    return NextResponse.json(
      {
        error: check.reason || "Transaction not confirmed yet.",
        fallbackTicket: true,
        discordUrl: "https://discord.gg/rJCVxDmkm",
      },
      { status: 400 }
    );
  }

  try {
    const fulfilled = await fulfillPaidOrder(order.id, { txHash });
    return NextResponse.json({
      ok: fulfilled.ok,
      paid: true,
      discordRoleAssigned: fulfilled.discordRoleAssigned,
    });
  } catch {
    return NextResponse.json(
      { error: "This transaction has already been redeemed." },
      { status: 409 }
    );
  }
}
