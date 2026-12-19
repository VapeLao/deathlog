import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedMember } from "@/lib/member-auth";
import { getMemberAnalyticsSummary } from "@/lib/member-store";

export async function GET(req: NextRequest) {
  const member = await getAuthenticatedMember();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const days = Number(req.nextUrl.searchParams.get("days") ?? 14);
  const analytics = await getMemberAnalyticsSummary(member.id, Number.isFinite(days) ? days : 14);
  return NextResponse.json({ analytics });
}
