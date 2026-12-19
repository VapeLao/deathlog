import { NextRequest, NextResponse } from "next/server";
import {
  computeGateCookieToken,
  constantTimeEqual,
  GATE_COOKIE_NAME,
  generateNonceHex,
  INTERNAL_GATE_HEADER_NONCE,
  INTERNAL_GATE_HEADER_SIG,
  INTERNAL_GATE_HEADER_TS,
  normalizeGateSlug,
  signInternalGateProof,
} from "@/lib/gate-crypto";

function getEdgeClientIp(req: NextRequest): string {
  const trustCf = process.env.TRUST_CLOUDFLARE?.trim().toLowerCase() === "true";
  if (trustCf) {
    const cfIp = req.headers.get("cf-connecting-ip")?.trim();
    if (cfIp) return cfIp;
  }
  return (
    req.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "127.0.0.1"
  );
}

function isIpAllowed(req: NextRequest): boolean {
  const allowedIpsRaw = process.env.ADMIN_ALLOWED_IPS?.trim();
  if (!allowedIpsRaw) return true;
  const allowed = allowedIpsRaw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (allowed.length === 0) return true;
  return allowed.includes(getEdgeClientIp(req));
}

function stripInternalGateHeaders(headers: Headers): Headers {
  const clean = new Headers(headers);
  clean.delete(INTERNAL_GATE_HEADER_TS);
  clean.delete(INTERNAL_GATE_HEADER_NONCE);
  clean.delete(INTERNAL_GATE_HEADER_SIG);
  return clean;
}

function stealthNotFound(req: NextRequest, cleanHeaders: Headers): NextResponse {
  if (req.nextUrl.pathname.startsWith("/api/") || req.nextUrl.pathname.startsWith("/admin/api/")) {
    return NextResponse.json(
      { error: "Not Found" },
      {
        status: 404,
        headers: {
          "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
        },
      }
    );
  }
  const url = req.nextUrl.clone();
  url.pathname = "/_deathlog_404_stealth";
  url.search = "";
  const res = NextResponse.rewrite(url, {
    status: 404,
    request: { headers: cleanHeaders },
  });
  res.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
  return res;
}

// Lightweight Edge-level Anti-DDoS & Scanner Shield (runs BEFORE Next.js pages & Postgres)
const EDGE_BURST_MAP = new Map<string, { count: number; resetAt: number }>();
const BLOCKED_SCANNER_UA =
  /(sqlmap|nikto|masscan|zgrab|nuclei|acunetix|nessus|dirbuster|gobuster|wpscan|hydra|nmap|havij|netsparker|openvas|scrapy|mj12bot|ahrefsbot|semrushbot|dotbot)/i;
const BLOCKED_PROBE_PATHS =
  /^\/(\.env|\.git|wp-admin|wp-login|wp-content|xmlrpc\.php|phpmyadmin|pma|adminer|cgi-bin|etc\/passwd)/i;

function edgeRateCheck(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = EDGE_BURST_MAP.get(key);
  if (!entry || now > entry.resetAt) {
    EDGE_BURST_MAP.set(key, { count: 1, resetAt: now + windowMs });
    if (EDGE_BURST_MAP.size > 4000) {
      const oldest = EDGE_BURST_MAP.keys().next().value;
      if (oldest) EDGE_BURST_MAP.delete(oldest);
    }
    return true;
  }
  entry.count += 1;
  return entry.count <= max;
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const cleanHeaders = stripInternalGateHeaders(req.headers);

  // 0. Edge Anti-DDoS & Scanner Blocker
  const ua = req.headers.get("user-agent") || "";

  if (
    search.length > 2048 ||
    (ua && BLOCKED_SCANNER_UA.test(ua))
  ) {
    return new NextResponse("Forbidden", {
      status: 403,
      headers: { "Cache-Control": "no-store" },
    });
  }

  // Silently return 404 for exploit / .env / wp-admin / legacy /admin probes
  if (
    BLOCKED_PROBE_PATHS.test(pathname) ||
    pathname.includes("..") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/")
  ) {
    return stealthNotFound(req, cleanHeaders);
  }

  if (!pathname.startsWith("/api/bot/") && !pathname.startsWith("/api/media/")) {
    const edgeIp = getEdgeClientIp(req);
    const isSensitiveApi =
      pathname.startsWith("/api/public/register") ||
      pathname.startsWith("/api/auth/send-email-code") ||
      pathname.startsWith("/studio/api/auth") ||
      pathname.startsWith("/api/checkout");

    const allowed = isSensitiveApi
      ? edgeRateCheck(`edge-api:${edgeIp}`, 25, 60_000)
      : edgeRateCheck(`edge-global:${edgeIp}`, 120, 30_000);

    if (!allowed) {
      return new NextResponse("Too Many Requests", {
        status: 429,
        headers: {
          "Retry-After": "30",
          "Cache-Control": "no-store",
        },
      });
    }
  }

  // Internal gate headers already stripped above so spoofing is impossible

  // Block direct access to internal gate routes and legacy /admin & /api/admin/* paths unconditionally
  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/gate-entry" ||
    pathname.startsWith("/gate-entry/") ||
    pathname === "/api/gate-unlock" ||
    pathname.startsWith("/api/gate-unlock/") ||
    pathname === "/api/admin" ||
    pathname.startsWith("/api/admin/")
  ) {
    return stealthNotFound(req, cleanHeaders);
  }

  const isLocked = process.env.ADMIN_LOCKED?.trim().toLowerCase() === "true";
  const accessKey = process.env.ADMIN_ACCESS_KEY?.trim() || "";
  const gateSlug = normalizeGateSlug(process.env.ADMIN_GATE_SLUG);

  // Private Stealth Gate entry (ADMIN_GATE_SLUG): ONLY hides the entry; authentication uses POST ADMIN_ACCESS_KEY
  if (gateSlug && pathname === `/${gateSlug}`) {
    if (isLocked || !isIpAllowed(req) || accessKey.length < 8) {
      return stealthNotFound(req, cleanHeaders);
    }

    if (req.method !== "GET" && req.method !== "POST") {
      return stealthNotFound(req, cleanHeaders);
    }

    const ts = String(Math.floor(Date.now() / 1000));
    const nonce = generateNonceHex();
    const sig = await signInternalGateProof(accessKey, req.method, gateSlug, ts, nonce);

    cleanHeaders.set(INTERNAL_GATE_HEADER_TS, ts);
    cleanHeaders.set(INTERNAL_GATE_HEADER_NONCE, nonce);
    cleanHeaders.set(INTERNAL_GATE_HEADER_SIG, sig);

    const rewriteUrl = req.nextUrl.clone();
    rewriteUrl.pathname = req.method === "POST" ? "/api/gate-unlock" : "/gate-entry";
    rewriteUrl.search = "";

    const res = NextResponse.rewrite(rewriteUrl, {
      request: { headers: cleanHeaders },
    });
    res.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  // Protect /admin and /admin/* (including /admin/api/*) — NO ?k= query unlocking!
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  if (isAdminPath) {
    if (isLocked || !isIpAllowed(req)) {
      return stealthNotFound(req, cleanHeaders);
    }

    if (accessKey.length >= 8) {
      const expectedToken = await computeGateCookieToken(accessKey);
      const cookieToken = req.cookies.get(GATE_COOKIE_NAME)?.value ?? "";
      const hasValidCookie =
        cookieToken.length === expectedToken.length &&
        constantTimeEqual(cookieToken, expectedToken);

      if (!hasValidCookie) {
        return stealthNotFound(req, cleanHeaders);
      }
    }

    const res = NextResponse.next({ request: { headers: cleanHeaders } });
    res.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  // Maintenance mode curtain: pauses all public pages & /studio while keeping Owner /admin & Stealth Gate accessible
  const isMaintenance = process.env.SITE_MAINTENANCE?.trim().toLowerCase() === "true";
  if (isMaintenance) {
    // Allow Owner's /admin live preview to still load uploaded media assets
    if (pathname.startsWith("/api/media/")) {
      return NextResponse.next({ request: { headers: cleanHeaders } });
    }
    if (pathname.startsWith("/api/") || pathname.startsWith("/studio/api/")) {
      return NextResponse.json(
        { error: "DEATHLOG is currently upgrading. Back soon." },
        {
          status: 503,
          headers: {
            "Retry-After": "3600",
            "Cache-Control": "private, no-cache, no-store, max-age=0, must-revalidate",
          },
        }
      );
    }
    const maintUrl = req.nextUrl.clone();
    maintUrl.pathname = "/maintenance";
    maintUrl.search = "";
    const res = NextResponse.rewrite(maintUrl, {
      status: 503,
      request: { headers: cleanHeaders },
    });
    res.headers.set("Retry-After", "3600");
    res.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  // Redirect direct visits to /maintenance back home when maintenance mode is off
  if (pathname === "/maintenance" || pathname.startsWith("/maintenance/")) {
    const homeUrl = req.nextUrl.clone();
    homeUrl.pathname = "/";
    homeUrl.search = "";
    return NextResponse.redirect(homeUrl);
  }

  // Rewrite /Custom (and /Custom/) to /custom so both casings work on Linux/Vercel
  if (pathname === "/Custom" || pathname === "/Custom/") {
    const customUrl = req.nextUrl.clone();
    customUrl.pathname = "/custom";
    const res = NextResponse.rewrite(customUrl, { request: { headers: cleanHeaders } });
    res.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  // Protect /overview, /account, /studio, /control, and direct member dashboard routes with strict no-store + noindex
  const MEMBER_SECTION_ROUTES = [
    "/account",
    "/studio",
    "/control",
    "/overview",
    "/settings",
    "/analytics",
    "/badges",
    "/links",
    "/profile",
    "/widgets",
    "/metadata",
    "/colors",
    "/background",
    "/interface",
    "/custom",
    "/Custom",
    "/music",
    "/files",
    "/referrals",
    "/upgrade",
  ];
  if (
    MEMBER_SECTION_ROUTES.some(
      (route) => pathname === route || pathname.startsWith(`${route}/`)
    )
  ) {
    const res = NextResponse.next({ request: { headers: cleanHeaders } });
    res.headers.set("Cache-Control", "private, no-cache, no-store, max-age=0, must-revalidate");
    res.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
    return res;
  }

  // For all other routes, forward with stripped internal headers
  return NextResponse.next({ request: { headers: cleanHeaders } });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.png|favicon\\.svg|logo\\.png|apple-touch-icon\\.png|icon\\.png|apple-icon\\.png|robots\\.txt|media/|3d/|fx/|fonts/|help-shots/).*)",
  ],
};
