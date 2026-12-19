import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get("username") || "").trim().replace(/^@/, "");
  if (!/^[a-zA-Z0-9_]{2,16}$/.test(raw)) {
    return NextResponse.json({ error: "Invalid username" }, { status: 400 });
  }

  const sources = [
    `https://mc-heads.net/skin/${encodeURIComponent(raw)}`,
    `https://minotar.net/skin/${encodeURIComponent(raw)}`,
  ];

  for (const url of sources) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    try {
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "DEATHLOG-SkinProxy/1.0" },
      });
      if (res.ok) {
        const buf = await res.arrayBuffer();
        if (buf.byteLength > 100) {
          return new NextResponse(buf, {
            status: 200,
            headers: {
              "Content-Type": "image/png",
              "Cache-Control": "public, max-age=600, s-maxage=600",
            },
          });
        }
      }
    } catch {
      // try next source
    } finally {
      clearTimeout(timer);
    }
  }

  return NextResponse.json({ error: "Skin not found" }, { status: 404 });
}
