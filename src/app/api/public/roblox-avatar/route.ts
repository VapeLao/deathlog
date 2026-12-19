import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const avatarCache = new Map<string, { url: string; expiresAt: number }>();

async function resolveRobloxAvatarUrl(username: string, headshot: boolean): Promise<string | null> {
  const key = `${username.toLowerCase()}:${headshot ? "headshot" : "body"}`;
  const cached = avatarCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.url;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const lookupRes = await fetch("https://users.roblox.com/v1/usernames/users", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "DEATHLOG-RobloxAvatar/1.0",
      },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: false }),
    });
    if (!lookupRes.ok) return null;
    const lookup = (await lookupRes.json()) as { data?: Array<{ id?: number }> };
    const userId = lookup?.data?.[0]?.id;
    if (typeof userId !== "number") return null;

    const thumbRes = await fetch(
      `https://thumbnails.roblox.com/v1/users/${headshot ? "avatar-headshot" : "avatar"}?userIds=${userId}&size=${headshot ? "150x150" : "420x420"}&format=Png&isCircular=false`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "DEATHLOG-RobloxAvatar/1.0" },
      }
    );
    if (!thumbRes.ok) return null;
    const thumb = (await thumbRes.json()) as { data?: Array<{ imageUrl?: string }> };
    const imageUrl = thumb?.data?.[0]?.imageUrl;
    if (!imageUrl || !/^https:\/\//i.test(imageUrl)) return null;

    avatarCache.set(key, { url: imageUrl, expiresAt: Date.now() + 10 * 60 * 1000 });
    return imageUrl;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(req: NextRequest) {
  const raw = (req.nextUrl.searchParams.get("username") || "")
    .trim()
    .replace(/^@/, "")
    .replace(/^https?:\/\/(www\.)?roblox\.com\/users\//i, "")
    .split(/[/?#]/)[0];

  if (!/^[a-zA-Z0-9_]{3,20}$/.test(raw)) {
    return NextResponse.json({ error: "Invalid Roblox username" }, { status: 400 });
  }

  const imageUrl = await resolveRobloxAvatarUrl(raw, req.nextUrl.searchParams.get("view") === "headshot");
  if (!imageUrl) {
    return NextResponse.json({ error: "Roblox avatar not found" }, { status: 404 });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6000);
  try {
    const imgRes = await fetch(imageUrl, { signal: controller.signal });
    if (!imgRes.ok) {
      return NextResponse.json({ error: "Failed to load avatar image" }, { status: 502 });
    }
    const buf = await imgRes.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        "Content-Type": imgRes.headers.get("content-type") || "image/png",
        "Cache-Control": "public, max-age=600, s-maxage=600",
      },
    });
  } catch {
    return NextResponse.json({ error: "Avatar fetch timeout" }, { status: 504 });
  } finally {
    clearTimeout(timer);
  }
}
