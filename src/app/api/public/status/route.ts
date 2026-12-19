import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
};

export type ServiceHealthStatus = "operational" | "degraded" | "outage";

export interface StatusServiceCheck {
  id: string;
  name: string;
  status: ServiceHealthStatus;
  latencyMs: number | null;
}

export interface PublicStatusResponse {
  overall: ServiceHealthStatus;
  checkedAt: string;
  services: StatusServiceCheck[];
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;
const DEGRADED_QUERY_MS = 1500;

export async function GET() {
  const reqStart = performance.now();
  const checkedAt = new Date().toISOString();

  const webCheck: StatusServiceCheck = {
    id: "web",
    name: "Website",
    status: "operational",
    latencyMs: Math.max(1, Math.round(performance.now() - reqStart)),
  };

  let profilesCheck: StatusServiceCheck;
  let dbCheck: StatusServiceCheck;
  let discordBotCheck: StatusServiceCheck;
  let mediaCheck: StatusServiceCheck;

  try {
    const db = await getDb();

    // Database
    const dbStart = performance.now();
    try {
      await db.query("SELECT 1 AS ok");
      const dbMs = Math.max(1, Math.round(performance.now() - dbStart));
      dbCheck = {
        id: "database",
        name: "Database",
        status: dbMs > DEGRADED_QUERY_MS ? "degraded" : "operational",
        latencyMs: dbMs,
      };
    } catch {
      dbCheck = { id: "database", name: "Database", status: "outage", latencyMs: null };
    }

    // Profiles
    const profStart = performance.now();
    try {
      await db.query("SELECT id FROM member_accounts LIMIT 1");
      const profMs = Math.max(1, Math.round(performance.now() - profStart));
      profilesCheck = {
        id: "profiles",
        name: "Profiles",
        status: profMs > DEGRADED_QUERY_MS ? "degraded" : "operational",
        latencyMs: profMs,
      };
    } catch {
      profilesCheck = { id: "profiles", name: "Profiles", status: "outage", latencyMs: null };
    }

    // Discord Bot
    const botStart = performance.now();
    try {
      const botRes = await db.query<{ last_updated_at: string | Date | null }>(
        "SELECT MAX(updated_at) AS last_updated_at FROM discord_presence_cache"
      );
      const botMs = Math.max(1, Math.round(performance.now() - botStart));
      const lastUpdatedRaw = botRes.rows[0]?.last_updated_at ?? null;
      const lastUpdatedMs = lastUpdatedRaw ? new Date(lastUpdatedRaw).getTime() : 0;
      const isFresh =
        Number.isFinite(lastUpdatedMs) &&
        lastUpdatedMs > 0 &&
        Date.now() - lastUpdatedMs <= FIFTEEN_MINUTES_MS;
      discordBotCheck = {
        id: "discord_bot",
        name: "Discord Bot",
        status: isFresh ? "operational" : "degraded",
        latencyMs: botMs,
      };
    } catch {
      discordBotCheck = { id: "discord_bot", name: "Discord Bot", status: "outage", latencyMs: null };
    }

    // Media
    const mediaStart = performance.now();
    try {
      await db.query("SELECT id FROM member_media_assets LIMIT 1");
      const mediaMs = Math.max(1, Math.round(performance.now() - mediaStart));
      mediaCheck = {
        id: "media",
        name: "Media",
        status: mediaMs > DEGRADED_QUERY_MS ? "degraded" : "operational",
        latencyMs: mediaMs,
      };
    } catch {
      mediaCheck = { id: "media", name: "Media", status: "outage", latencyMs: null };
    }
  } catch {
    dbCheck = { id: "database", name: "Database", status: "outage", latencyMs: null };
    profilesCheck = { id: "profiles", name: "Profiles", status: "outage", latencyMs: null };
    discordBotCheck = { id: "discord_bot", name: "Discord Bot", status: "outage", latencyMs: null };
    mediaCheck = { id: "media", name: "Media", status: "outage", latencyMs: null };
  }

  const apiCheck: StatusServiceCheck = {
    id: "api",
    name: "API",
    status: "operational",
    latencyMs: Math.max(1, Math.round(performance.now() - reqStart)),
  };

  const services: StatusServiceCheck[] = [
    webCheck,
    apiCheck,
    profilesCheck,
    dbCheck,
    discordBotCheck,
    mediaCheck,
  ];

  let overall: ServiceHealthStatus = "operational";
  if (services.some((s) => s.status === "outage")) {
    overall = "outage";
  } else if (services.some((s) => s.status === "degraded")) {
    overall = "degraded";
  }

  return NextResponse.json(
    { overall, checkedAt, services } satisfies PublicStatusResponse,
    { status: 200, headers: NO_STORE_HEADERS }
  );
}
