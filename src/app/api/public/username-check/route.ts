import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth";
import { checkSlugAvailability } from "@/lib/member-store";

export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`slug-check:${ip}`, 45, 60_000)) {
    return NextResponse.json(
      { available: false, error: "Too many checks. Slow down." },
      { status: 429, headers: { "Cache-Control": "no-store" } }
    );
  }

  const raw = req.nextUrl.searchParams.get("u") ?? "";
  if (!raw.trim()) {
    return NextResponse.json(
      { available: false, slug: "", error: "Enter a username." },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const res = await checkSlugAvailability(raw);
  return NextResponse.json(res, { headers: { "Cache-Control": "no-store" } });
}
