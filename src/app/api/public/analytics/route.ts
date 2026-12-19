import { NextRequest, NextResponse } from "next/server";
import {
  checkRateLimit,
  getClientIp,
  OWNER_IGNORE_VIEWS_COOKIE,
  verifySameOrigin,
} from "@/lib/auth";
import {
  getPublishedMemberBySlug,
  recordMemberLinkClick,
  recordMemberVisit,
} from "@/lib/member-store";
import { getPublishedProfile, recordLinkClick, recordVisit } from "@/lib/profile-store";

const BOT_PATTERN = /bot|crawler|spider|headless|lighthouse|pingdom|uptime/i;
const MAX_BODY_BYTES = 4096;
const OWNER_SEEN_COOKIE = "dl_v_owner";

function safeDecodeGeo(val: string | null): string {
  if (!val) return "";
  try {
    return decodeURIComponent(val).trim().slice(0, 64);
  } catch {
    return val.trim().slice(0, 64);
  }
}

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const contentLength = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(contentLength) && contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "Payload too large" }, { status: 413 });
  }

  const ip = getClientIp(req);
  if (!checkRateLimit(`pub-ana:${ip}`, 30, 60_000)) {
    return NextResponse.json({ ok: true });
  }

  const ua = req.headers.get("user-agent") ?? "";
  if (BOT_PATTERN.test(ua)) {
    return NextResponse.json({ ok: true });
  }

  const body = await req.json().catch(() => ({}));
  const requestedSlug =
    typeof body?.profileSlug === "string" && body.profileSlug.trim().length > 0
      ? body.profileSlug.trim().toLowerCase()
      : "";

  const trustCf = process.env.TRUST_CLOUDFLARE?.trim().toLowerCase() === "true";
  const country =
    safeDecodeGeo(trustCf ? req.headers.get("cf-ipcountry") : null) ||
    safeDecodeGeo(req.headers.get("x-vercel-ip-country")) ||
    "Local / Direct";
  const region = safeDecodeGeo(req.headers.get("x-vercel-ip-country-region"));
  const city = safeDecodeGeo(req.headers.get("x-vercel-ip-city"));
  const rawLat = Number(req.headers.get("x-vercel-ip-latitude"));
  const rawLng = Number(req.headers.get("x-vercel-ip-longitude"));
  const latitude = Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90 ? rawLat : null;
  const longitude = Number.isFinite(rawLng) && rawLng >= -180 && rawLng <= 180 ? rawLng : null;
  const referrer =
    typeof body?.referrer === "string"
      ? body.referrer.slice(0, 300)
      : req.headers.get("referer") ?? "";

  const secure = process.env.NODE_ENV === "production";

  // Isolated friend profile analytics (never touches owner analytics tables or raw IP logs)
  if (requestedSlug) {
    const member = await getPublishedMemberBySlug(requestedSlug);
    if (!member) {
      return NextResponse.json({ ok: true });
    }

    if (body?.type === "click" && typeof body.linkId === "string") {
      const cleanId = body.linkId.trim();
      if (!cleanId || cleanId.length > 64) return NextResponse.json({ ok: true });
      const matched = member.config.socials.find((s) => s.id === cleanId && s.visible);
      if (!matched) return NextResponse.json({ ok: true });
      await recordMemberLinkClick(member.memberId, matched.id, matched.label, matched.platform);
      return NextResponse.json({ ok: true });
    }

    const memberSeenCookie = `dl_v_m_${member.memberId.slice(4, 14)}`;
    const viewMode = member.config.profile.viewCountMode ?? "per-ip";
    const todayStr = new Date().toISOString().slice(0, 10);
    const seenVal = req.cookies.get(memberSeenCookie)?.value;
    if ((viewMode === "per-ip" && seenVal) || (viewMode === "per-ip-daily" && seenVal === todayStr)) {
      return NextResponse.json({ ok: true });
    }

    await recordMemberVisit(member.memberId, viewMode, {
      ip,
      userAgent: ua,
      referrer,
      country,
    });

    const res = NextResponse.json({ ok: true });
    res.cookies.set(memberSeenCookie, todayStr, {
      httpOnly: true,
      sameSite: "lax",
      secure,
      path: "/api/public/analytics",
      maxAge: viewMode === "per-ip-daily" ? 86400 : 365 * 86400,
    });
    return res;
  }

  // Owner profile link click
  if (body?.type === "click" && typeof body.linkId === "string") {
    const cleanId = body.linkId.trim();
    if (!cleanId || cleanId.length > 64) {
      return NextResponse.json({ ok: true });
    }
    const { config } = await getPublishedProfile();
    const matched = config.socials.find((s) => s.id === cleanId && s.visible);
    if (!matched) {
      return NextResponse.json({ ok: true });
    }
    await recordLinkClick(matched.id, matched.label, matched.platform);
    return NextResponse.json({ ok: true });
  }

  // Never count the owner's own visits to their own profile
  if (req.cookies.get(OWNER_IGNORE_VIEWS_COOKIE)?.value === "1") {
    return NextResponse.json({ ok: true, skipped: "owner" });
  }

  // Deduplicate even across IPv6/mobile IP changes using first-party seen cookie + DB IP hash
  const { config } = await getPublishedProfile();
  const viewMode = config.profile.viewCountMode ?? "per-ip";
  const todayStr = new Date().toISOString().slice(0, 10);
  const seenVal = req.cookies.get(OWNER_SEEN_COOKIE)?.value;
  if ((viewMode === "per-ip" && seenVal) || (viewMode === "per-ip-daily" && seenVal === todayStr)) {
    return NextResponse.json({ ok: true });
  }

  await recordVisit({
    ip,
    userAgent: ua,
    referrer,
    country,
    region,
    city,
    latitude,
    longitude,
  });

  const res = NextResponse.json({ ok: true });
  res.cookies.set(OWNER_SEEN_COOKIE, todayStr, {
    httpOnly: true,
    sameSite: "lax",
    secure,
    path: "/api/public/analytics",
    maxAge: viewMode === "per-ip-daily" ? 86400 : 365 * 86400,
  });
  return res;
}
