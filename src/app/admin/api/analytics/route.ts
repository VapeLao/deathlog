import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedOwner } from "@/lib/auth";
import { getAnalyticsSummary } from "@/lib/profile-store";

export async function GET(req: NextRequest) {
  const owner = await getAuthenticatedOwner();
  if (!owner) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const days = Number(req.nextUrl.searchParams.get("days") ?? 14);
  const analytics = await getAnalyticsSummary(Number.isFinite(days) ? days : 14);
  return NextResponse.json({ analytics });
}
