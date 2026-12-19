import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import {
  createDiscordLinkCode,
  getMemberBootstrap,
  unlinkMemberDiscord,
} from "@/lib/member-store";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  const boot = await getMemberBootstrap(member.id);
  if (!boot) {
    return NextResponse.json({ error: "Not found" }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json(
    {
      discordVerified: boot.discordVerified,
      discordVerifiedId: boot.discordVerifiedId,
      activeLinkCode: boot.activeLinkCode,
    },
    { headers: NO_STORE }
  );
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  const ip = getClientIp(req);
  if (!checkRateLimit(`member-dlink:${member.id}:${ip}`, 10, 10 * 60_000)) {
    return NextResponse.json(
      { error: "Too many requests. Wait a moment and try again." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = await req.json().catch(() => null);
  const action = body?.action;

  if (action === "generate") {
    const info = await createDiscordLinkCode(member.id);
    return NextResponse.json({ ok: true, linkCode: info }, { headers: NO_STORE });
  }

  if (action === "unlink") {
    return NextResponse.json(
      { error: "Verification required. Disconnect Discord from Settings." },
      { status: 403, headers: NO_STORE }
    );
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400, headers: NO_STORE });
}
