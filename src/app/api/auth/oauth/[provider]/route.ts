import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { sanitizeNextPath } from "@/lib/safe-next";

export const dynamic = "force-dynamic";

type Provider = "google" | "discord";

function getSiteOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  if (configured && /^https?:\/\//i.test(configured)) {
    const reqHost = req.headers.get("host") || "";
    if (!reqHost.includes("localhost") && !reqHost.includes("127.0.0.1")) {
      return configured;
    }
  }
  const proto = req.headers.get("x-forwarded-proto") || "http";
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host") || "localhost:3000";
  return `${proto}://${host}`;
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider: rawProvider } = await context.params;
  const provider = rawProvider.toLowerCase() as Provider;
  const origin = getSiteOrigin(req);

  if (provider !== "google" && provider !== "discord") {
    return NextResponse.redirect(new URL("/login?oauth_error=invalid_provider", origin));
  }

  const clientId =
    provider === "google"
      ? process.env.GOOGLE_CLIENT_ID?.trim()
      : process.env.DISCORD_CLIENT_ID?.trim();
  const clientSecret =
    provider === "google"
      ? process.env.GOOGLE_CLIENT_SECRET?.trim()
      : process.env.DISCORD_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(
      new URL(`/login?oauth_setup=${encodeURIComponent(provider)}`, origin)
    );
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const redirectUri = `${origin}/api/auth/oauth/${provider}/callback`;

  const authUrl =
    provider === "google"
      ? new URL("https://accounts.google.com/o/oauth2/v2/auth")
      : new URL("https://discord.com/api/oauth2/authorize");

  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("state", state);

  if (provider === "google") {
    authUrl.searchParams.set("scope", "openid email profile");
    authUrl.searchParams.set("prompt", "select_account");
  } else {
    authUrl.searchParams.set("scope", "identify email guilds guilds.join");
  }

  const res = NextResponse.redirect(authUrl.toString());
  res.cookies.set(`dl_oauth_state_${provider}`, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/oauth",
    maxAge: 600,
  });

  // Preserve chosen handle from Step 1 of /register if provided
  const rawHandle = (req.nextUrl.searchParams.get("handle") || "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 32);
  if (rawHandle.length >= 3) {
    res.cookies.set("dl_oauth_handle", rawHandle, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth/oauth",
      maxAge: 600,
    });
  }

  // Preserve optional referral code (?ref=) across OAuth roundtrip
  const rawRef = (req.nextUrl.searchParams.get("ref") || "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 32);
  if (rawRef.length >= 2) {
    res.cookies.set("dl_oauth_ref", rawRef, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/api/auth/oauth",
      maxAge: 600,
    });
  }

  // Preserve the post-auth destination (e.g. a private profile) across the OAuth roundtrip
  const nextPath = sanitizeNextPath(req.nextUrl.searchParams.get("next"));
  res.cookies.set("dl_oauth_next", nextPath, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/api/auth/oauth",
    maxAge: nextPath ? 600 : 0,
  });
  res.headers.set("Cache-Control", "no-store");
  return res;
}
