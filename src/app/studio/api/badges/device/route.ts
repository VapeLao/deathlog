import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifySameOrigin } from "@/lib/auth";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { checkDistributedRateLimit } from "@/lib/rate-limit";
import { getDb } from "@/lib/db";
import { OFFICIAL_BADGE_IDS, type OfficialBadgeId } from "@/lib/badges";

export const runtime = "nodejs";
const NO_STORE = { "Cache-Control": "no-store" };

const schema = z.object({
  device: z.enum(["iphone", "android", "none"]),
});

const ALLOWED_BADGE_SET = new Set<string>(OFFICIAL_BADGE_IDS);

function parseBadgeList(raw: unknown): OfficialBadgeId[] {
  let arr: unknown[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {
      arr = [];
    }
  }
  return Array.from(
    new Set(
      arr.filter((item): item is OfficialBadgeId => typeof item === "string" && ALLOWED_BADGE_SET.has(item))
    )
  );
}

export async function POST(request: NextRequest) {
  if (!verifySameOrigin(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403, headers: NO_STORE });
  }

  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const allowed = await checkDistributedRateLimit(`badge-device:${member.id}`, 20, 60_000);
  if (!allowed) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429, headers: NO_STORE });
  }

  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid device badge payload." }, { status: 400, headers: NO_STORE });
    }

    const { device } = parsed.data;
    const db = await getDb();
    const res = await db.query<{ official_badges: unknown; hidden_badges: unknown }>(
      "SELECT official_badges, hidden_badges FROM member_accounts WHERE id = $1 AND is_active = TRUE LIMIT 1",
      [member.id]
    );
    const row = res.rows[0];
    if (!row) {
      return NextResponse.json({ error: "Account not found." }, { status: 404, headers: NO_STORE });
    }

    const officialBadges: OfficialBadgeId[] = parseBadgeList(row.official_badges).filter(
      (id) => id !== "iphone" && id !== "android"
    );
    const hiddenBadges: OfficialBadgeId[] = parseBadgeList(row.hidden_badges).filter(
      (id) => id !== "iphone" && id !== "android"
    );

    if (device === "iphone" || device === "android") {
      officialBadges.push(device);
    }

    await db.query(
      "UPDATE member_accounts SET official_badges = $1::jsonb, hidden_badges = $2::jsonb, updated_at = NOW() WHERE id = $3",
      [JSON.stringify(officialBadges), JSON.stringify(hiddenBadges), member.id]
    );

    return NextResponse.json(
      { ok: true, device, officialBadges, hiddenBadges },
      { headers: NO_STORE }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not update device badge.";
    return NextResponse.json({ error: msg }, { status: 400, headers: NO_STORE });
  }
}
