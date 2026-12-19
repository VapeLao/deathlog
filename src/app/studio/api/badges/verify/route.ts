import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp, verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import {
  getMemberBootstrap,
  submitVerificationRequest,
} from "@/lib/member-store";
import { VERIFICATION_MIN_FOLLOWERS, VERIFICATION_PLATFORMS } from "@/lib/badges";

const NO_STORE = { "Cache-Control": "no-store" };

const verifySchema = z.object({
  platform: z.enum(VERIFICATION_PLATFORMS),
  profileUrl: z.string().trim().min(8).max(260),
  followersCount: z.coerce.number().int().min(VERIFICATION_MIN_FOLLOWERS).max(999_999_999),
  note: z.string().trim().max(300).optional(),
});

export async function GET() {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }
  const boot = await getMemberBootstrap(member.id);
  if (!boot) {
    return NextResponse.json({ error: "Account not found" }, { status: 404, headers: NO_STORE });
  }
  return NextResponse.json(
    {
      officialBadges: boot.officialBadges,
      referrals: boot.referrals,
      verificationRequests: boot.verificationRequests,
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
  if (!checkRateLimit(`member-verify:${member.id}:${ip}`, 5, 30 * 60_000)) {
    return NextResponse.json(
      { error: "Too many verification requests. Please wait before trying again." },
      { status: 429, headers: NO_STORE }
    );
  }

  const body = await req.json().catch(() => null);
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid verification details." },
      { status: 400, headers: NO_STORE }
    );
  }

  const result = await submitVerificationRequest(member.id, parsed.data);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400, headers: NO_STORE });
  }

  return NextResponse.json({ ok: true, request: result.request }, { status: 201, headers: NO_STORE });
}
