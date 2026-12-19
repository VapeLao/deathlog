import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { OFFICIAL_BADGE_IDS } from "@/lib/badges";
import { toggleMemberBadgeVisibility } from "@/lib/member-store";

export const runtime = "nodejs";
const NO_STORE = { "Cache-Control": "no-store" };

const schema = z.object({
  badgeId: z.enum(OFFICIAL_BADGE_IDS),
  visible: z.boolean(),
});

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  if (!checkRateLimit(`badge-toggle:${member.id}`, 40, 60_000)) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: NO_STORE });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid badge toggle payload." }, { status: 400, headers: NO_STORE });
    }

    const result = await toggleMemberBadgeVisibility(
      member.id,
      parsed.data.badgeId,
      parsed.data.visible
    );
    return NextResponse.json({ ok: true, ...result }, { headers: NO_STORE });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not update badge visibility.";
    return NextResponse.json({ error: msg }, { status: 400, headers: NO_STORE });
  }
}
