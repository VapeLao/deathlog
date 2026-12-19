import { NextRequest, NextResponse } from "next/server";
import { getClientIp, verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import {
  createPaymentOrder,
  fetchLiveCryptoAmount,
  PAYMENT_PRODUCTS,
  type PaymentMethod,
} from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DISCORD_TICKET_URL = "https://discord.gg/rJCVxDmkm";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin." }, { status: 403 });
  }
  const ip = getClientIp(req);
  if (!(await checkDistributedRateLimit(`checkout:${ip}`, 15, 10 * 60_000))) {
    return NextResponse.json({ error: "Too many checkout requests." }, { status: 429 });
  }

  try {
    const body = (await req.json().catch(() => null)) as {
      productId?: string;
      handle?: string;
      method?: PaymentMethod;
    } | null;

    const productId = typeof body?.productId === "string" ? body.productId.trim() : "";
    const product = PAYMENT_PRODUCTS[productId];
    if (!product) {
      return NextResponse.json({ error: "Unknown product." }, { status: 400 });
    }

    const member = await getAuthenticatedMember();
    if (!member) {
      return NextResponse.json(
        { error: "Please sign in to your deathlog.lol account before checking out." },
        { status: 401 }
      );
    }
    const handle = member.username.trim().toLowerCase();

    const method: PaymentMethod =
      body?.method === "btc" ||
      body?.method === "ltc" ||
      body?.method === "eth" ||
      body?.method === "sol" ||
      body?.method === "ticket"
        ? body.method
        : "cashapp";

    const usdAmount = (product.unitAmountCents / 100).toFixed(2);

    // 1. CASH APP ($lightopx)
    if (method === "cashapp") {
      const cashtag = (process.env.CASHAPP_CASHTAG?.trim() || "$lightopx").replace(/^([^$])/, "$$$1");
      const orderId = await createPaymentOrder({
        memberId: member?.id || null,
        handle,
        productId: product.id,
        method: "cashapp",
        amountCents: product.unitAmountCents,
        cryptoAddress: cashtag,
        cryptoAmount: `$${usdAmount}`,
      });
      const shortCode = orderId.slice(-6).toUpperCase();
      return NextResponse.json({
        type: "cashapp",
        orderId,
        cashtag,
        payUrl: `https://cash.app/${cashtag}/${usdAmount}`,
        usdAmount: `$${usdAmount}`,
        note: `DL-${shortCode} (@${handle})`,
        discordUrl: DISCORD_TICKET_URL,
      });
    }

    // 2. CRYPTO (BTC, LTC, ETH, SOL) — auto on-chain detection + Discord ticket fallback
    if (method === "btc" || method === "ltc" || method === "eth" || method === "sol") {
      const envKeyMap = {
        btc: "CRYPTO_BTC_ADDRESS",
        ltc: "CRYPTO_LTC_ADDRESS",
        eth: "CRYPTO_ETH_ADDRESS",
        sol: "CRYPTO_SOL_ADDRESS",
      } as const;
      const address = process.env[envKeyMap[method]]?.trim() || "";
      if (!address) {
        return NextResponse.json(
          {
            error: `${method.toUpperCase()} wallet is not active yet — open a Purchase ticket in our Discord server to pay with ${method.toUpperCase()} right now.`,
            fallbackTicket: true,
            discordUrl: DISCORD_TICKET_URL,
          },
          { status: 503 }
        );
      }

      const { cryptoAmount } = await fetchLiveCryptoAmount(method, product.unitAmountCents / 100);
      const orderId = await createPaymentOrder({
        memberId: member?.id || null,
        handle,
        productId: product.id,
        method,
        amountCents: product.unitAmountCents,
        cryptoAddress: address,
        cryptoAmount,
      });

      return NextResponse.json({
        type: "crypto",
        orderId,
        coin: method.toUpperCase(),
        address,
        cryptoAmount,
        usdAmount: `$${usdAmount}`,
        discordUrl: DISCORD_TICKET_URL,
      });
    }

    // 3. OTHER / DISCORD TICKET (Apple Pay, Zelle, Gift Card, etc.)
    const orderId = await createPaymentOrder({
      memberId: member?.id || null,
      handle,
      productId: product.id,
      method: "ticket",
      amountCents: product.unitAmountCents,
    });

    return NextResponse.json({
      type: "ticket",
      orderId,
      shortCode: `DL-${orderId.slice(-6).toUpperCase()}`,
      usdAmount: `$${usdAmount}`,
      discordUrl: DISCORD_TICKET_URL,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not create checkout order. Please try again." },
      { status: 500 }
    );
  }
}
